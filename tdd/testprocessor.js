// Jest transform: compiles .mamba spec files with the committed compiler in lib/.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// MAMBA_LIB=lib.stage2 runs the suite against a compiler that has not been swapped into lib/ yet
const libDir = process.env.MAMBA_LIB ? path.resolve(__dirname, '..', process.env.MAMBA_LIB) : path.join(__dirname, '..', 'lib');
const MambaScript = require(path.join(libDir, 'module'));

// Rebuilding the compiler (or switching parsers) must invalidate jest's transform cache.
function libStamp() {
  try {
    const parts = ['compiler.js', 'lexer.js', 'fast-parser.js', 'light-module.js'].map((f) => String(fs.statSync(path.join(libDir, f)).mtimeMs));
    parts.push(String(fs.statSync(__filename).mtimeMs), process.env.MAMBA_PARSER || '');
    return parts.join(':');
  } catch (e) {
    return 'nolib';
  }
}

module.exports = {
  process(src, filename) {
    // Pre-2.0 compilers leak the type-walker root scope between files in one worker.
    delete global._root_;
    const csAst = MambaScript.parse(src, {
      raw: true,
      inputSource: filename,
      filename,
      optimise: false,
      typeCheck: process.env.MAMBA_TYPECHECK || 'off',
      parser: process.env.MAMBA_PARSER
    });
    const jsAst = MambaScript.compile(csAst, { bare: true, stdlibPath: path.join(libDir, 'underscore') });
    return { code: MambaScript.js(jsAst) };
  },
  getCacheKey(src, filename) {
    return crypto.createHash('md5').update(src).update(filename).update(libStamp()).digest('hex');
  }
};

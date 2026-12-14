// Jest transform: compiles .mamba spec files with the committed compiler in lib/.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// MAMBA_LIB=lib.stage2 runs the suite against a compiler that has not been swapped into lib/ yet
const libDir = process.env.MAMBA_LIB ? path.resolve(__dirname, '..', process.env.MAMBA_LIB) : path.join(__dirname, '..', 'lib');
const MambaScript = require(path.join(libDir, 'module'));

// Rebuilding the compiler (or switching parsers) must invalidate jest's transform cache.
// libStamp fingerprints the active build so a rebuilt parser cannot reuse stale test code.
// Example    Include libStamp() in the transform cache key.
function libStamp() {
  try {
    const parts = ['compiler.js', 'lexer.js', 'fast-parser.js', 'light-module.js'].map((f) => String(fs.statSync(path.join(libDir, f)).mtimeMs));
    parts.push(String(fs.statSync(__filename).mtimeMs), process.env.MAMBA_PARSER || '',
      process.env.MAMBA_TYPECHECK || 'off', process.env.MAMBA_OPTIMISE || 'off');
    return parts.join(':');
  } catch (e) {
    return 'nolib';
  }
}

module.exports = {
  // process compiles a test file in isolation with the selected parser and type mode.
  // Example    transformer.process(source, filename).code is the JavaScript Jest executes.
  process(src, filename) {
    // Pre-2.0 compilers leak the type-walker root scope between files in one worker.
    delete global._root_;
    const csAst = MambaScript.parse(src, {
      raw: true,
      inputSource: filename,
      filename,
      optimise: process.env.MAMBA_OPTIMISE === 'on',
      typeCheck: process.env.MAMBA_TYPECHECK || 'off',
      parser: process.env.MAMBA_PARSER
    });
    const jsAst = MambaScript.compile(csAst, { bare: true, stdlibPath: path.join(libDir, 'underscore') });
    return { code: MambaScript.js(jsAst) };
  },
  // getCacheKey separates identical text from different paths and compiler builds.
  // Example    transformer.getCacheKey(source, filename) returns a stable digest for Jest.
  getCacheKey(src, filename) {
    return crypto.createHash('md5').update(src).update(filename).update(libStamp()).digest('hex');
  }
};

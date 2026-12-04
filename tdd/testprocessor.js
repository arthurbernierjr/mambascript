// Jest transform: compiles .mamba spec files with the committed compiler in lib/.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const libDir = path.join(__dirname, '..', 'lib');
const MambaScript = require(path.join(libDir, 'module'));

// Rebuilding the compiler must invalidate jest's transform cache.
function libStamp() {
  try {
    return String(fs.statSync(path.join(libDir, 'compiler.js')).mtimeMs) + ':' + String(fs.statSync(__filename).mtimeMs);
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
      typeCheck: process.env.MAMBA_TYPECHECK || 'off'
    });
    const jsAst = MambaScript.compile(csAst, { bare: true, stdlibPath: path.join(libDir, 'underscore') });
    return { code: MambaScript.js(jsAst) };
  },
  getCacheKey(src, filename) {
    return crypto.createHash('md5').update(src).update(filename).update(libStamp()).digest('hex');
  }
};

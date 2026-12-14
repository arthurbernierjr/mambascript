// Jest transform for .mamba files. In a project's package.json:
//   "jest": { "moduleFileExtensions": ["mamba", "js"],
//             "transform": { "\\.mamba$": "mambascript/jest" } }
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const MambaScript = require('./lib/module');

// The compiler's own files are part of the cache key: a project that links a
// checkout (`"mambascript": "file:../mambascript"`) must not be served output
// compiled by the previous build.
const libDir = path.join(__dirname, 'lib');
const compilerStamp = fs.readdirSync(libDir).filter((f) => f.endsWith('.js')).map((f) => fs.statSync(path.join(libDir, f)).mtimeMs).join(',');

module.exports = {
  // process compiles a spec using the module format supported by this Jest environment.
  // Example    transformer.process(source, filename, {supportsStaticESM: true}).code
  process(src, filename, options) {
    const esm = process.env.MAMBA_MODULES ? process.env.MAMBA_MODULES === 'esm' : !!(options && options.supportsStaticESM);
    const code = MambaScript.cs2js(src, {
      bare: true,
      raw: true,
      filename,
      inputSource: filename,
      typeCheck: process.env.MAMBA_TYPECHECK || 'warn',
      parser: process.env.MAMBA_PARSER,
      modules: esm ? 'esm' : 'cjs',
    });
    return { code };
  },
  // getCacheKey prevents stale results when a parser, type mode or module target changes.
  // Example    transformer.getCacheKey(source, filename, options) identifies this build.
  getCacheKey(src, filename, options) {
    const esm = process.env.MAMBA_MODULES || ((options && options.supportsStaticESM) ? 'esm' : 'cjs');
    return crypto.createHash('md5').update(src).update(filename).update(MambaScript.VERSION).update(compilerStamp).update(process.env.MAMBA_PARSER || '').update(process.env.MAMBA_TYPECHECK || '').update(esm).digest('hex');
  },
};

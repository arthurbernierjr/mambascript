// Jest transform for .mamba files. In a project's package.json:
//   "jest": { "moduleFileExtensions": ["mamba", "js"],
//             "transform": { "\\.mamba$": "mambascript/jest" } }
const crypto = require('crypto');
const MambaScript = require('./lib/module');

module.exports = {
  process(src, filename) {
    const code = MambaScript.cs2js(src, {
      bare: true,
      raw: true,
      filename,
      inputSource: filename,
      typeCheck: process.env.MAMBA_TYPECHECK || 'warn',
      parser: process.env.MAMBA_PARSER,
    });
    return { code };
  },
  getCacheKey(src, filename) {
    return crypto.createHash('md5').update(src).update(filename).update(MambaScript.VERSION).update(process.env.MAMBA_PARSER || '').digest('hex');
  },
};

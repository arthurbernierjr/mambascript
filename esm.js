// `node --import mambascript/esm app.mamba`: compile .mamba files on import.
// Uses the synchronous hooks API when the Node version has it, the async one otherwise.
const Module = require('module');
if (typeof Module.registerHooks === 'function') {
  Module.registerHooks(require('./lib/esm-hooks'));
} else {
  Module.register('./lib/esm-hooks.js', require('url').pathToFileURL(__filename));
}

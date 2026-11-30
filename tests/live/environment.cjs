const { TestEnvironment } = require('jest-environment-node');

const DISPATCHER = Symbol.for('undici.globalDispatcher.1');

/**
 * Node puts its fetch dispatcher on the real global, which Jest's sandbox can't
 * see. @google/genai looks it up there, so without this its requests fail
 * before they leave the machine.
 */
class LiveTestEnvironment extends TestEnvironment {
  constructor(config, context) {
    super(config, context);
    Object.defineProperty(this.global, DISPATCHER, {
      configurable: true,
      get: () => globalThis[DISPATCHER],
    });
  }
}

module.exports = LiveTestEnvironment;

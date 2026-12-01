const assert = require('node:assert/strict'); // https://nodejs.org/api/assert.html#assertrejectsasyncfn-error-message

(async () => {
    await assert.rejects( // [returns promise: assert.rejects]
        async () => {
            throw new Error('Expected error');
        },
        {
            message: 'Expected error'
        }
    );
})();

const { setTimeout } = require('node:timers/promises'); // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function*

async function* generate() {
    for (let i = 1; i <= 3; i++) {
        await setTimeout(100); // [returns promise: setTimeout]
        yield i; // [returns promise: yield]
    }
}

(async () => {
    for await (const value of generate()) { // [returns promise: for await]
        console.log('Value:', value);
    }
})();

const { createReadStream } = require('node:fs'); // https://nodejs.org/api/fs.html#fscreatereadstreampath-options
const { createInterface } = require('node:readline'); // https://nodejs.org/api/readline.html#rlsymbolasynciterator

(async () => {
    const rl = createInterface({
        input: createReadStream('./01-fs.mjs'),
        crlfDelay: Infinity,
    });

    // 4 iterations: 1 for each line in 01-fs.mjs
    for await (const line of rl) { // [returns promise: for await]
        console.log(line);
    }
})();
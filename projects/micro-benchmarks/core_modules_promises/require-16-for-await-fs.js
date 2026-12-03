const { glob } = require('node:fs/promises'); // https://nodejs.org/api/fs.html#fspromisesglobpattern-options

// 18 iterations: 1 for each .mjs file
(async () => {
    for await (const entry of glob('./*.mjs')) { // [returns promise: for await]
        console.log(entry);
    }
})();
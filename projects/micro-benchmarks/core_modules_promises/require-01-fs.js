const { readFile } = require('node:fs/promises'); // https://nodejs.org/api/fs.html#fspromisesreadfilepath-options

(async () => {
    const content = await readFile('./require-01-fs.js', 'utf8'); // [returns promise: readFile]
    console.log('Content:', content.slice(0, 10));
})();

const { Readable } = require('node:stream'); // https://nodejs.org/api/stream.html#streamreadablefromiterable-options

(async () => {
    const stream = Readable.from(['Hello, ', 'world using ', 'for await\n']);

    for await (const chunk of stream) { // [returns promise: for await]
        process.stdout.write(chunk);
    }
})();

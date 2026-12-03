const { Readable, Transform } = require('node:stream'); // https://nodejs.org/api/stream.html#readablesymbolasynciterator

(async () => {
    const upper = new Transform({
        transform(chunk, encoding, callback) {
            callback(null, chunk.toString().toUpperCase());
        },
    });

    const stream = Readable.from(['Hello, ', 'world using ', 'for await and Transform\n']).pipe(upper);

    // 3 iterations: 1 for each chunk in stream
    for await (const chunk of stream) { // [returns promise: for await]
        process.stdout.write(chunk);
    }
})();
const { pipeline } = require('node:stream/promises'); // https://nodejs.org/api/stream.html#streampipelinesource-transforms-destination-options

(async () => {
    await pipeline( // [returns promise: pipeline]
        ['Hello, ', 'world using ', 'streams\n'],
        process.stdout
    );
})();

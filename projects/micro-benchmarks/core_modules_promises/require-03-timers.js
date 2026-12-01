const { setTimeout } = require('node:timers/promises'); // https://nodejs.org/api/timers.html#timers-promises-api

(async () => {
    await setTimeout(1000); // [returns promise: setTimeout]
    console.log('One second elapsed');
})();

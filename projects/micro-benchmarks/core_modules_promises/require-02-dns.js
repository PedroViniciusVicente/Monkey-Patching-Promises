const { lookup } = require('node:dns/promises'); // https://nodejs.org/api/dns.html#dns-promises-api

(async () => {
    const result = await lookup('nodejs.org'); // [returns promise: lookup]
    console.log(result.address);
})();

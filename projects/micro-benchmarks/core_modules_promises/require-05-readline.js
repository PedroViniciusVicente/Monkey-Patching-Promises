const readline = require('node:readline/promises'); // https://nodejs.org/api/readline.html#rlquestionquery-options

(async () => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question('What is your name? '); // [returns promise: rl.question]
    console.log('Hello:', answer);
    rl.close();
})();

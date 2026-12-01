// https://nodejs.org/api/globals.html#fetch

(async () => {
    const res = await fetch('https://jsonplaceholder.typicode.com/todos/1'); // [returns promise: fetch]
    const data = await res.json(); // [returns promise: res.json]
    console.log(data.title);
})();

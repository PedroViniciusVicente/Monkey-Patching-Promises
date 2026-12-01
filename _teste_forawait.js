function delay(ms, value) {
    return new Promise(resolve => {
        setTimeout(() => {
            console.log(`Promise ${value} resolvida`);
            resolve(value);
        }, ms);
    });
}

async function main() {
    const promises = [
        delay(15000, 'A'),
        delay(10000, 'B'),
        delay(20000, 'C')
    ];

    for await (const result of promises) {
        console.log(`Resultado consumido: ${result}`);
    }

    console.log("oi");
}

main();
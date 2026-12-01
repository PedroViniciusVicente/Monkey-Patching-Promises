# promise-monkey-tracer-mini-v2

<!--

Protótipo didático: rastreia `new Promise`, `Promise.prototype.then`
(`catch` e `finally` passam por `then` dentro do V8) e as funções de core modules
que retornam Promise (29 patches: readline, fs, dns, stream, events, worker_threads, crypto, vm, zlib,
assert, timers, buffer, webstreams, net, http, node:test e outros; veja a tabela abaixo).

## Estrutura
    src/
      cli.js · child-process-runner.js   processo pai
      preload.js · tracer.js             processo filho
      patches/                           um arquivo por alvo de monkey patching
        patch-promise.js                 new Promise
        patch-promise-prototype.js       Promise.prototype.then
        wrap-promise-returning.js        mecanismo comum dos patches de core modules
        patch-<módulo>.js (27 arquivos)  só declaram QUAIS funções envolver (lista STATICS)

## Fluxo, do comando ao log

1. `cli.js` (pai) valida os argumentos, zera o log e chama o runner.
2. `child-process-runner.js` (pai) faz `spawn` do comando de teste com
   `NODE_OPTIONS=--require preload.js` e `PROMISE_TRACER_OUTPUT=<log>`.
3. `preload.js` (filho) carrega `tracer.js` (captura os originais), configura a saída,
   instala os patches e registra `flushPending` no `exit`.
4. `patches/patch-promise.js`: Proxy em `globalThis.Promise` → registro "constructor".
5. `patches/patch-promise-prototype.js`: sobrescreve `then` → registro "derived".
6. `patches/patch-<módulo>.js`: cada um declara em `STATICS` as funções do core module que
   retornam Promise e delega a `wrap-promise-returning.js`, que as envolve → registro "core-module".
   Cada patch roda em seu próprio `try/catch`; depois de todos, `syncBuiltinESMExports()`
   faz `import { readFile } from 'fs/promises'` enxergar as versões patchadas.
7. `tracer.js`: `begin` → `settle` → uma linha JSON por registro (ordem de fechamento).
8. No `exit`, o que ficou aberto é gravado como `pending-at-exit`.

## Regras de triggerAsyncId
- dentro do executor de `new Promise` → id dessa promise
- dentro de um callback de `then` → id da promise derivada
- promise derivada → id da promise pai (se rastreada)
- promise devolvida por função de core module → id do contexto atual no momento da chamada
- qualquer outro caso → 1 (raiz)

## Uso
    node src/cli.js --project-dir /abs/projeto --test-command "npx mocha test/x.js" --output ./logs/trace.jsonl

## Campo `stack`
Cada linha do log traz `stack`, no mesmo formato da ferramenta original: array de
`{functionName, file, line, column}` (frame mais interno primeiro, até 30 frames).
Frames do tracer e frames sem arquivo são removidos; frames `node:` são mantidos.

Uma chamada só é rastreada se algum frame síncrono não for do Node (`userInitiated` da original).
Diferença deliberada: frames de `node_modules` também não contam para essa decisão
(mas continuam aparecendo na stack gravada). `PROMISE_TRACER_INCLUDE_NODE_MODULES=1` desliga esse filtro.

## Registros de core modules (`origin: "core-module"`)
O `type` é `<rótulo>.<função>`, onde o rótulo é o da lista `STATICS` do patch. A lista de
cada módulo vem da documentação da v26.13.1: só entra o que declara `Returns: {Promise}`.

| Patch | Rótulos (o que é envolvido) |
|---|---|
| readline | `readlinePromises.Interface` (question), `readlinePromises.Readline` (commit) |
| fs | `fsPromises.*` (incl. `mkstemp`, Node >= 27), `fs.openAsBlob`, `fs.Dir`, `FileHandle` |
| dns | `dnsPromises.*` e `dnsPromises.Resolver` (lookup, lookupService, resolve*, reverse) |
| stream | `streamPromises` (pipeline, finished), `stream.Readable` (forEach, toArray, some, find, every, reduce), `[Symbol.asyncDispose]` |
| stream-consumers | `streamConsumers.*` (arrayBuffer, blob, buffer, bytes, json, text) |
| stream-iter | `streamIter.*` e `streamIter.Writer` (exige `--experimental-stream-iter`) |
| events | `events.once` |
| worker-threads | `worker_threads.postMessageToThread`, `Worker` (+ `[Symbol.asyncDispose]`), `LockManager` (request, query) |
| v8 | `v8.CPUProfileHandle` / `v8.HeapProfileHandle` (stop, asyncDispose), alcançados via `worker.start*Profile()` |
| crypto | `webcrypto.SubtleCrypto` (17 métodos) |
| vm | `vm.measureMemory`, `vm.Module` (evaluate, link; exige `--experimental-vm-modules`) |
| zlib | `zlib.ZipBuffer`, `zlib.ZipEntry` (+ `rawContent`, Node >= 27), `zlib.ZipFile` (Node >= 26.8) |
| assert | `assert.rejects`, `assert.doesNotReject` (inclui `assert.strict`) |
| timers | `timersPromises` (setTimeout, setImmediate) e `timersPromises.scheduler` (wait, yield) |
| util | `util.aborted` |
| buffer | `buffer.Blob` (arrayBuffer, bytes, text; `File` herda) |
| dgram | `dgram.Socket[Symbol.asyncDispose]` |
| net | `net.Server[Symbol.asyncDispose]`, `netPromises` (connect, listen; Node >= 27) |
| http | `Server[Symbol.asyncDispose]` de `http`, `https` e `http2` |
| inspector | `inspectorPromises.Session.post` |
| perf-hooks | `perf_hooks.Histogram.qrde` |
| sqlite | `sqlite.backup` (só Node >= 26, veja abaixo) |
| test | `test.test`, `test.suite`, `test.TestContext` (test, waitFor); veja limitação abaixo |
| bench | `bench.bench`, `bench.suite` (exige `--experimental-bench`) |
| webstreams | `ReadableStream`, readers (`read`, `cancel`), `WritableStream`, `WritableStreamDefaultWriter` |
| quic · dtls | **não testados** (exigem flags/builds indisponíveis); escritos a partir da doc da branch main |

Funções que retornam `this`, Readable, Iterator ou AsyncIterator, e as APIs de callback e
síncronas, não são patchadas. Funções ausentes na versão do Node em uso são ignoradas em silêncio.
O retorno que não for promise nativa passa direto sem registro (ex.: `dir.close(callback)`).

Pontos de atenção:
- Classes que o Node não exporta (`FileHandle`, handles de profiling, `TestContext`, writers do
  `stream/iter`, `QuicSession`) são patchadas a partir de uma instância assim que ela aparece
  (primeiro `fsPromises.open()`, `worker.startCpuProfile()`, `test()` etc.).
- `node:test`: `require('node:test')` devolve a própria função `test`, que não pode ser trocada. Só
  quem usa a propriedade (`const { test } = ...`, `import { test } from`, `test.test`) e `suite` é
  rastreado; `const test = require('node:test'); test(...)` e `import test from` não são.
- `dnsPromises.setServers()` re-vincula as funções do módulo: elas continuam rastreadas, mas com o
  rótulo `dnsPromises.Resolver.<função>`.
- `sqlite` só é patchado a partir do Node 26: antes disso `require('node:sqlite')` emite um
  ExperimentalWarning, e o preload o dispararia em todo processo.
- `bench` e `stream/iter` (flags experimentais): com a flag ligada o preload carrega o módulo e o Node
  emite o ExperimentalWarning dele na inicialização (em cada thread, pois o Worker herda o preload),
  mesmo que o script não os use.
- O wrapper devolve a promise encadeada, não a original: o resultado chega 1 microtask depois.
- Custo de startup: ~35 ms por processo Node (preload carrega ~29 módulos), distribuído entre eles.
- `zipFile.values()` retorna um Iterator *de* promises e `zipFile.forEach` não declara retorno: ficam de fora.

## Fora do escopo
`await`, combinadores, timers, nextTick, queueMicrotask e os core modules que não estão
na tabela acima, além de tudo que nasce fora de `new Promise`/`.then` (async functions, `await`,
`Promise.resolve/withResolvers`, `Response#json()`/`text()` do fetch, `util.promisify`, AsyncIterators). -->

## Commands:

```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 01-fs.mjs" \
  --output "./logs-src-mini-v2-december-01/01-fs-trace.jsonl"
```

```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 02-dns.mjs" \
  --output "./logs-src-mini-v2-december-01/02-dns-trace.jsonl"
```

```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 03-timers.mjs" \
  --output "./logs-src-mini-v2-december-01/03-timers-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 04-stream.mjs" \
  --output "./logs-src-mini-v2-december-01/04-stream-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 05-readline.mjs" \
  --output "./logs-src-mini-v2-december-01/05-readline-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 06-events.mjs" \
  --output "./logs-src-mini-v2-december-01/06-events-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 07-worker-threads.mjs" \
  --output "./logs-src-mini-v2-december-01/07-worker-threads-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 08-crypto.mjs" \
  --output "./logs-src-mini-v2-december-01/08-crypto-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 09-assert.mjs" \
  --output "./logs-src-mini-v2-december-01/09-assert-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node --experimental-vm-modules 10-vm.mjs" \
  --output "./logs-src-mini-v2-december-01/10-vm-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 11-zlib.mjs" \
  --output "./logs-src-mini-v2-december-01/11-zlib-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 12-fetch.mjs" \
  --output "./logs-src-mini-v2-december-01/12-fetch-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 13-for-await.mjs" \
  --output "./logs-src-mini-v2-december-01/13-for-await-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 14-for-await-yield.mjs" \
  --output "./logs-src-mini-v2-december-01/14-for-await-yield-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node 15-express-mongoose.mjs" \
  --output "./logs-src-mini-v2-december-01/15-express-mongoose-trace.jsonl"
```
### Require Commands

```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-01-fs.js" \
  --output "./logs-src-mini-v2-december-01/require-01-fs-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-02-dns.js" \
  --output "./logs-src-mini-v2-december-01/require-02-dns-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-03-timers.js" \
  --output "./logs-src-mini-v2-december-01/require-03-timers-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-04-stream.js" \
  --output "./logs-src-mini-v2-december-01/require-04-stream-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-05-readline.js" \
  --output "./logs-src-mini-v2-december-01/require-05-readline-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-06-events.js" \
  --output "./logs-src-mini-v2-december-01/require-06-events-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-07-worker-threads.js" \
  --output "./logs-src-mini-v2-december-01/require-07-worker-threads-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-08-crypto.js" \
  --output "./logs-src-mini-v2-december-01/require-08-crypto-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-09-assert.js" \
  --output "./logs-src-mini-v2-december-01/require-09-assert-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node --experimental-vm-modules require-10-vm.js" \
  --output "./logs-src-mini-v2-december-01/require-10-vm-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-11-zlib.js" \
  --output "./logs-src-mini-v2-december-01/require-11-zlib-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-12-fetch.js" \
  --output "./logs-src-mini-v2-december-01/require-12-fetch-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-13-for-await.js" \
  --output "./logs-src-mini-v2-december-01/require-13-for-await-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-14-for-await-yield.js" \
  --output "./logs-src-mini-v2-december-01/require-14-for-await-yield-trace.jsonl"
```
 
```bash
node src_mini_v2/cli.js \
  --project-dir "$(pwd)/projects/micro-benchmarks/core_modules_promises/" \
  --test-command "node require-15-express-mongoose.js" \
  --output "./logs-src-mini-v2-december-01/require-15-express-mongoose-trace.jsonl"
```
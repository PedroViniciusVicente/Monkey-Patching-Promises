'use strict';

/**
 * preload.js — roda DENTRO do processo filho, antes de qualquer código do projeto.
 * ---------------------------------------------------------------------------
 * Chegou aqui porque o runner definiu NODE_OPTIONS="--require <este arquivo>".
 * Todo processo Node criado pelo comando de teste (npx, mocha...) executa este
 * arquivo, e cada um grava no mesmo log (por isso cada linha tem o `pid`).
 *
 * Ordem importa:
 *   1. require('./tracer')  → captura os originais (Promise, then) ANTES dos patches
 *   2. configure            → diz ao tracer onde gravar o log
 *   3. instala os patches   → a partir daqui Promise, then e os core modules estão trocados
 *   4. syncBuiltinESMExports → `import { readFile } from 'fs/promises'` enxerga as versões patchadas
 *   5. 'exit'               → fecha os registros que nunca terminaram
 *
 * Tudo em try/catch: uma falha do tracer nunca pode derrubar os testes. Cada patch tem o
 * seu próprio try/catch, então um módulo indisponível não impede a instalação dos demais.
 */

try {
  const tracer = require('./tracer');

  // A ordem é a da instalação: primeiro Promise/then, depois os core modules.
  const patches = [
    ['patch-promise', require('./patches/patch-promise')],
    ['patch-promise-prototype', require('./patches/patch-promise-prototype')],
    ['patch-readline', require('./patches/patch-readline')],
    ['patch-fs', require('./patches/patch-fs')],
    ['patch-dns', require('./patches/patch-dns')],
    ['patch-stream', require('./patches/patch-stream')],
    ['patch-stream-consumers', require('./patches/patch-stream-consumers')],
    ['patch-stream-iter', require('./patches/patch-stream-iter')],
    ['patch-events', require('./patches/patch-events')],
    ['patch-worker-threads', require('./patches/patch-worker-threads')],
    ['patch-v8', require('./patches/patch-v8')],
    ['patch-crypto', require('./patches/patch-crypto')],
    ['patch-vm', require('./patches/patch-vm')],
    ['patch-zlib', require('./patches/patch-zlib')],
    ['patch-assert', require('./patches/patch-assert')],
    ['patch-timers', require('./patches/patch-timers')],
    ['patch-util', require('./patches/patch-util')],
    ['patch-buffer', require('./patches/patch-buffer')],
    ['patch-dgram', require('./patches/patch-dgram')],
    ['patch-net', require('./patches/patch-net')],
    ['patch-http', require('./patches/patch-http')],
    ['patch-inspector', require('./patches/patch-inspector')],
    ['patch-perf-hooks', require('./patches/patch-perf-hooks')],
    ['patch-sqlite', require('./patches/patch-sqlite')],
    ['patch-test', require('./patches/patch-test')],
    ['patch-bench', require('./patches/patch-bench')],
    ['patch-webstreams', require('./patches/patch-webstreams')],
    ['patch-quic', require('./patches/patch-quic')],
    ['patch-dtls', require('./patches/patch-dtls')],
  ];

  const outputPath = process.env.PROMISE_TRACER_OUTPUT;
  if (outputPath) {
    tracer.configure({ outputPath });

    for (const [name, patch] of patches) {
      try {
        patch.install();
      } catch (error) {
        console.error(`[promise-monkey-tracer-lite] falha ao instalar ${name}:`, error);
      }
    }

    require('module').syncBuiltinESMExports();
    process.on('exit', () => tracer.flushPending());
  }
} catch (error) {
  console.error('[promise-monkey-tracer-lite] falha ao inicializar:', error);
}

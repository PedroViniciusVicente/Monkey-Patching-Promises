'use strict';

/**
 * patch-worker-threads.js — funções de `worker_threads` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/worker_threads.html
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   worker_threads → postMessageToThread
 *   Worker         → terminate, getHeapSnapshot, getHeapStatistics, cpuUsage,
 *                    startCpuProfile, startHeapProfile, [Symbol.asyncDispose]
 *   LockManager    → request, query (`worker_threads.locks`, experimental)
 *
 * Os handles que `startCpuProfile`/`startHeapProfile` entregam têm `stop()` e
 * `[Symbol.asyncDispose]()` assíncronos: são patchados via patch-v8.js, a partir do valor
 * com que essas promises cumprem.
 * Ficam DE FORA: postMessage, ref, unref e receiveMessageOnPort (síncronos).
 * Cada worker roda este preload de novo (herda NODE_OPTIONS), então cada thread
 * patcha o seu próprio realm.
 */

const { patchStatics } = require('./wrap-promise-returning');
const { patchProfileHandle } = require('./patch-v8');

const STATICS = {
  worker_threads: ['postMessageToThread'],
  'worker_threads.Worker': ['terminate', 'getHeapSnapshot', 'getHeapStatistics', 'cpuUsage', 'startCpuProfile', 'startHeapProfile', Symbol.asyncDispose],
  'worker_threads.LockManager': ['request', 'query'],
};

function install() {
  const workerThreads = require('worker_threads');

  patchStatics(
    STATICS,
    {
      worker_threads: workerThreads,
      'worker_threads.Worker': workerThreads.Worker && workerThreads.Worker.prototype,
      // `locks` não existe em Node antigo; a classe LockManager não é exportada, só a instância.
      'worker_threads.LockManager': workerThreads.locks && Object.getPrototypeOf(workerThreads.locks),
    },
    {
      onFulfilled: {
        'worker_threads.Worker.startCpuProfile': patchProfileHandle,
        'worker_threads.Worker.startHeapProfile': patchProfileHandle,
      },
    }
  );
}

module.exports = { install };

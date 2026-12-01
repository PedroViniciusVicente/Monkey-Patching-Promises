'use strict';

/**
 * patch-v8.js — handles de profiling que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/v8.html (v8.CPUProfileHandle, v8.HeapProfileHandle)
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Os handles assíncronos (`stop()` e `[Symbol.asyncDispose]()` retornam Promise) só são
 * produzidos por `worker.startCpuProfile()` / `worker.startHeapProfile()`, e as classes
 * não são exportadas. Por isso não há nada a patchar na instalação: patch-worker-threads.js
 * chama `patchProfileHandle` com o handle que essas funções entregam, e o patch é aplicado
 * àquela instância (e, na primeira vez, ao prototype).
 * `v8.startCpuProfile()` NÃO entra: devolve outro tipo de handle, com `stop()` síncrono.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  'v8.CPUProfileHandle': ['stop', Symbol.asyncDispose],
  'v8.HeapProfileHandle': ['stop', Symbol.asyncDispose],
};

function patchProfileHandle(handle) {
  if (!handle) return;
  const isHeap = /Heap/.test(handle.constructor && handle.constructor.name);
  const label = isHeap ? 'v8.HeapProfileHandle' : 'v8.CPUProfileHandle';
  patchStatics({ [label]: STATICS[label] }, { [label]: handle });
}

function install() {
  // intencionalmente vazio: veja o cabeçalho
}

module.exports = { install, patchProfileHandle };

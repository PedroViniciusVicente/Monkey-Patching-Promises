'use strict';

/**
 * patch-perf-hooks.js — funções de `perf_hooks` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/perf_hooks.html (class Histogram)
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * `histogram.qrde([options])`. A classe Histogram não é exportada; o prototype é
 * alcançado a partir de um histograma descartável criado por `createHistogram()`
 * (a função é encontrada subindo a cadeia de protótipos da instância).
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  'perf_hooks.Histogram': ['qrde'],
};

function install() {
  const { createHistogram } = require('perf_hooks');

  patchStatics(STATICS, {
    'perf_hooks.Histogram': typeof createHistogram === 'function' ? createHistogram() : undefined,
  });
}

module.exports = { install };

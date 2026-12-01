'use strict';

/**
 * patch-buffer.js — funções de `buffer` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/buffer.html#class-blob
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * `buffer.Blob`: arrayBuffer, bytes, text. `buffer.File` herda de Blob e, por isso,
 * também é coberta. `blob.stream()` e `blob.slice()` não retornam Promise.
 * Atenção: `Response#text()`/`#json()` NÃO são o `Blob#text()`; são outras funções,
 * do undici (fora dos core modules documentados).
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  'buffer.Blob': ['arrayBuffer', 'bytes', 'text'],
};

function install() {
  const { Blob } = require('buffer');

  patchStatics(STATICS, { 'buffer.Blob': Blob && Blob.prototype });
}

module.exports = { install };

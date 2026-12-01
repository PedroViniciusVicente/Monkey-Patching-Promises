'use strict';

/**
 * patch-dgram.js — funções de `dgram` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/dgram.html#socketsymbolasyncdispose
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Só `socket[Symbol.asyncDispose]()` (usado por `await using`). `socket.close()`,
 * `send()` e `bind()` usam callback/eventos.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  'dgram.Socket': [Symbol.asyncDispose],
};

function install() {
  const { Socket } = require('dgram');

  patchStatics(STATICS, { 'dgram.Socket': Socket && Socket.prototype });
}

module.exports = { install };

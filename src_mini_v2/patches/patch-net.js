'use strict';

/**
 * patch-net.js — funções de `net` e `net/promises` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/net.html
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   net.Server   → [Symbol.asyncDispose] (http.Server e https.Server têm cópia própria,
 *                  tratada em patch-http.js; tls.Server herda desta)
 *   netPromises  → connect, listen (`net/promises`, Node >= 27: ausente em versões antigas)
 */

const { patchStatics, requireOptional } = require('./wrap-promise-returning');

const STATICS = {
  'net.Server': [Symbol.asyncDispose],
  netPromises: ['connect', 'listen'],
};

function install() {
  const { Server } = require('net');

  patchStatics(STATICS, {
    'net.Server': Server && Server.prototype,
    netPromises: requireOptional('net/promises'),
  });
}

module.exports = { install };

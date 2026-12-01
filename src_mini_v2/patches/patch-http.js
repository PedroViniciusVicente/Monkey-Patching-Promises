'use strict';

/**
 * patch-http.js — funções de `http`, `https` e `http2` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/http.html#serversymbolasyncdispose (e https, http2)
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Só `server[Symbol.asyncDispose]()`. Cada classe tem a sua cópia da função, então
 * cada uma precisa do seu patch. `Http2Server` não é exportada pelo Node: o prototype
 * vem de uma instância criada por `http2.createServer()`, que não abre socket enquanto
 * ninguém chama `listen`. `http2.Http2SecureServer` herda de `net.Server` (patch-net.js).
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  'http.Server': [Symbol.asyncDispose],
  'https.Server': [Symbol.asyncDispose],
  'http2.Http2Server': [Symbol.asyncDispose],
};

function install() {
  patchStatics(STATICS, {
    'http.Server': require('http').Server.prototype,
    'https.Server': require('https').Server.prototype,
    'http2.Http2Server': Object.getPrototypeOf(require('http2').createServer()),
  });
}

module.exports = { install };

'use strict';

/**
 * patch-stream-consumers.js — funções de `stream/consumers` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/webstreams.html#utility-consumers
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Todas as funções do módulo: arrayBuffer, blob, buffer, bytes, json, text.
 * (`bytes` só existe em Node recente; a ausente é ignorada.)
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  streamConsumers: ['arrayBuffer', 'blob', 'buffer', 'bytes', 'json', 'text'],
};

function install() {
  patchStatics(STATICS, { streamConsumers: require('stream/consumers') });
}

module.exports = { install };

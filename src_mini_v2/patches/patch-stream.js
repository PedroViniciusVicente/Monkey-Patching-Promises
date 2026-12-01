'use strict';

/**
 * patch-stream.js — funções de `stream` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/stream.html
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   streamPromises → `require('stream/promises')` (= `stream.promises`): pipeline e finished.
 *                    As versões com callback (stream.pipeline / stream.finished) NÃO entram.
 *   stream.Readable → operadores que consomem o stream e devolvem Promise
 *   [Symbol.asyncDispose] → "retorna uma promise que cumpre quando o stream termina"
 *
 * Ficam DE FORA (não retornam Promise): map, filter, flatMap, drop, take, asIndexedPairs,
 * compose, iterator e [Symbol.asyncIterator] (retornam stream/iterador).
 * `pipeline` com destino função pode devolver um AsyncIterable em vez de Promise; nesse
 * caso o retorno passa direto, sem registro.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  streamPromises: ['pipeline', 'finished'],
  'stream.Readable': ['forEach', 'toArray', 'some', 'find', 'every', 'reduce', Symbol.asyncDispose],
  'stream.Writable': [Symbol.asyncDispose],
};

function install() {
  const { Readable, Writable } = require('stream');

  patchStatics(STATICS, {
    streamPromises: require('stream/promises'),
    'stream.Readable': Readable.prototype,
    'stream.Writable': Writable.prototype,
  });
}

module.exports = { install };

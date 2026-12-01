'use strict';

/**
 * patch-webstreams.js — funções de Web Streams que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/webstreams.html
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * As classes de `stream/web` são as mesmas que existem como globais.
 *   ReadableStream                  → cancel, pipeTo
 *   ReadableStreamDefaultReader     → cancel, read
 *   ReadableStreamBYOBReader        → cancel, read
 *   WritableStream                  → abort, close
 *   WritableStreamDefaultWriter     → abort, close, write
 *
 * Atenção ao volume: `reader.read()` e `writer.write()` são chamados a cada chunk e
 * geram um registro por chamada. O consumo INTERNO (pipeTo, for await, Response#json)
 * usa funções internas, não estes métodos, e por isso não é rastreado.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  'webstreams.ReadableStream': ['cancel', 'pipeTo'],
  'webstreams.ReadableStreamDefaultReader': ['cancel', 'read'],
  'webstreams.ReadableStreamBYOBReader': ['cancel', 'read'],
  'webstreams.WritableStream': ['abort', 'close'],
  'webstreams.WritableStreamDefaultWriter': ['abort', 'close', 'write'],
};

function install() {
  const web = require('stream/web');
  const prototypeOf = (Class) => Class && Class.prototype;

  patchStatics(STATICS, {
    'webstreams.ReadableStream': prototypeOf(web.ReadableStream),
    'webstreams.ReadableStreamDefaultReader': prototypeOf(web.ReadableStreamDefaultReader),
    'webstreams.ReadableStreamBYOBReader': prototypeOf(web.ReadableStreamBYOBReader),
    'webstreams.WritableStream': prototypeOf(web.WritableStream),
    'webstreams.WritableStreamDefaultWriter': prototypeOf(web.WritableStreamDefaultWriter),
  });
}

module.exports = { install };

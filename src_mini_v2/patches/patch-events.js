'use strict';

/**
 * patch-events.js — funções de `events` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/events.html#eventsonceemitter-name-options
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Só `events.once(emitter, name[, options])` retorna Promise.
 * `events.on` retorna AsyncIterator e `emitter.once` retorna o emitter: ficam de fora.
 * `require('events')` é a própria classe EventEmitter, então `EventEmitter.once` é a
 * mesma função e também fica coberta.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  events: ['once'],
};

function install() {
  patchStatics(STATICS, { events: require('events') });
}

module.exports = { install };

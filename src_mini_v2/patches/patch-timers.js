'use strict';

/**
 * patch-timers.js — funções de `timers/promises` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/timers.html#timers-promises-api
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   timersPromises            → setTimeout, setImmediate
 *   timersPromises.scheduler  → wait, yield
 *
 * Fica DE FORA: `timersPromises.setInterval`, que retorna AsyncIterator.
 * `require('timers').promises` e `util.promisify(setTimeout)` chegam nestas mesmas
 * funções (o promisify.custom consulta o módulo em tempo de chamada).
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  timersPromises: ['setTimeout', 'setImmediate'],
  'timersPromises.scheduler': ['wait', 'yield'],
};

function install() {
  const timersPromises = require('timers/promises');

  patchStatics(STATICS, {
    timersPromises,
    'timersPromises.scheduler': timersPromises.scheduler,
  });
}

module.exports = { install };

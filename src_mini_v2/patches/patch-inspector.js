'use strict';

/**
 * patch-inspector.js — funções de `inspector/promises` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/inspector.html#inspector-promises-api
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Só `session.post(method[, params])` de `inspector/promises`. O `post` do módulo
 * `inspector` clássico é outra função (callback). Node compilado sem inspector não tem
 * o módulo: a entrada é ignorada.
 */

const { patchStatics, requireOptional } = require('./wrap-promise-returning');

const STATICS = {
  'inspectorPromises.Session': ['post'],
};

function install() {
  const inspectorPromises = requireOptional('inspector/promises');

  patchStatics(STATICS, {
    'inspectorPromises.Session': inspectorPromises && inspectorPromises.Session && inspectorPromises.Session.prototype,
  });
}

module.exports = { install };

'use strict';

/**
 * patch-util.js — funções de `util` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/util.html#utilabortedsignal-resource
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Só `util.aborted(signal, resource)`. `util.promisify` NÃO entra: ele cria a promise
 * dentro do `util`, para qualquer função de callback, sem ser uma função com retorno
 * fixo de Promise (o que ele devolve é uma função nova a cada chamada).
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  util: ['aborted'],
};

function materializeLazyProperty(object, key) {
  const descriptor = Object.getOwnPropertyDescriptor(object, key);
  if (!descriptor || !descriptor.get || !descriptor.configurable) return;

  Object.defineProperty(object, key, {
    value: object[key],
    writable: true,
    enumerable: descriptor.enumerable,
    configurable: true,
  });
}

function install() {
  const util = require('util');

  materializeLazyProperty(util, 'aborted');
  patchStatics(STATICS, { util });
}

module.exports = { install };

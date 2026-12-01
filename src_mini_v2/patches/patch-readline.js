'use strict';

/**
 * patch-readline.js — funções de `readline/promises` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/readline.html#promises-api
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Ficam DE FORA de propósito (não retornam Promise):
 *   - clearLine, clearScreenDown, cursorTo, moveCursor, rollback → retornam `this`
 *   - createInterface                                            → retorna a Interface
 *   - rl[Symbol.asyncIterator]()                                 → retorna AsyncIterator
 *   - readline.Interface#question (API de callback)              → retorna void
 *
 * Os métodos vivem no `prototype` das classes, então um único patch cobre todas as
 * instâncias — inclusive as de `require('readline').promises`, que é o mesmo módulo.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  'readlinePromises.Interface': ['question'],
  'readlinePromises.Readline': ['commit'],
};

function install() {
  let readlinePromises;
  try {
    readlinePromises = require('readline/promises');
  } catch {
    return; // Node < 17: o módulo não existe, não há o que rastrear
  }

  patchStatics(STATICS, {
    'readlinePromises.Interface': readlinePromises.Interface && readlinePromises.Interface.prototype,
    'readlinePromises.Readline': readlinePromises.Readline && readlinePromises.Readline.prototype,
  });
}

module.exports = { install };

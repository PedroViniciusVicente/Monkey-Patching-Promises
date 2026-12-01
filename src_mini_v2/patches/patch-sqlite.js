'use strict';

/**
 * patch-sqlite.js — funções de `node:sqlite` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/sqlite.html#sqlitebackupsourcedb-path-options
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Só `sqlite.backup(sourceDb, path[, options])`.
 * Em versões antigas, `require('node:sqlite')` emite um ExperimentalWarning na carga.
 * Como o preload roda em TODO processo, carregar o módulo ali poluiria o stderr de
 * quem nem usa sqlite. Por isso só patchamos a partir da primeira versão sem aviso.
 */

const { patchStatics, requireOptional } = require('./wrap-promise-returning');

const FIRST_MAJOR_WITHOUT_WARNING = 26;

const STATICS = {
  sqlite: ['backup'],
};

function install() {
  if (Number(process.versions.node.split('.')[0]) < FIRST_MAJOR_WITHOUT_WARNING) return;

  patchStatics(STATICS, { sqlite: requireOptional('node:sqlite') });
}

module.exports = { install };

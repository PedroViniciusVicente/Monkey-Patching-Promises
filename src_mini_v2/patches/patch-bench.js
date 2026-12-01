'use strict';

/**
 * patch-bench.js — funções de `node:bench` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/bench.html
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * `bench([name][, options], fn)` e `suite([name][, options], fn)`, mais `describe` (alias de `suite`).
 * O módulo é experimental e exige `--experimental-bench`; sem a flag ele não existe e a
 * entrada é ignorada. Com a flag, o Node emite o ExperimentalWarning dele ao carregar o
 * módulo, e isso passa a acontecer na inicialização do processo, e não no primeiro require.
 */

const { patchStatics, requireOptional } = require('./wrap-promise-returning');

const STATICS = {
  bench: ['bench', 'suite', 'describe'],
};

function install() {
  patchStatics(STATICS, { bench: requireOptional('node:bench') });
}

module.exports = { install };

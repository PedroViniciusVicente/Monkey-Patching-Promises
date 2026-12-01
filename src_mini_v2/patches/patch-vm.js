'use strict';

/**
 * patch-vm.js — funções de `vm` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/vm.html (vm.measureMemory)
 *        https://nodejs.org/api/vm.html#moduleevaluateoptions (vm.Module)
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   vm        → measureMemory
 *   vm.Module → evaluate, link (SourceTextModule e SyntheticModule herdam de vm.Module)
 *
 * `vm.Module` só existe com `--experimental-vm-modules`; sem a flag a entrada é ignorada.
 * Ficam DE FORA: runInContext, runInNewContext, compileFunction, `module.instantiate`,
 * `syntheticModule.setExport` (síncronos).
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  vm: ['measureMemory'],
  'vm.Module': ['evaluate', 'link'],
};

function install() {
  const vm = require('vm');

  patchStatics(STATICS, {
    vm,
    'vm.Module': vm.Module && vm.Module.prototype,
  });
}

module.exports = { install };

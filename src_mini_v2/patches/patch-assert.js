'use strict';

/**
 * patch-assert.js — funções de `assert` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/assert.html (assert.rejects, assert.doesNotReject)
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * `assert.strict` (= `require('assert/strict')`) guarda CÓPIAS das funções feitas na
 * carga do módulo; trocar só `assert.rejects` deixaria `assert.strict.rejects` sem patch.
 * Por isso os dois objetos são donos. O mesmo vale para a classe `assert.Assert`
 * (`new Assert().rejects(...)`), cujo prototype reaproveita estas funções.
 * As demais funções (equal, throws...) são síncronas.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  assert: ['rejects', 'doesNotReject'],
};

function install() {
  const assert = require('assert');

  patchStatics(STATICS, {
    assert: [assert, assert.strict, assert.Assert && assert.Assert.prototype],
  });
}

module.exports = { install };

'use strict';

/**
 * patch-test.js — funções de `node:test` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/test.html
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   test              → test, suite e os aliases `it` (= test) e `describe` (= suite)
 *   test.TestContext  → test (subtestes), waitFor
 *
 * LIMITAÇÃO: o que `require('node:test')` devolve É a função `test`; ela não pode ser
 * trocada. Só é rastreado quem usa a propriedade: `const { test, it, describe } = require('node:test')`,
 * `import { test } from 'node:test'` ou `test.test(...)`. A chamada direta
 * (`const test = require('node:test'); test(...)` e `import test from 'node:test'`) passa
 * pela função original, sem registro. `suite` não tem esse problema.
 *
 * TestContext não é exportado. O contexto é o 1º argumento do callback do teste, então
 * `test()` embrulha esse callback (mantendo `name` e `length`, de que o node:test depende
 * para detectar o estilo com `done`) só para pegar o contexto e patchar a classe.
 */

const { patchStatics, requireOptional } = require('./wrap-promise-returning');

const STATICS = {
  test: ['test', 'suite', 'it', 'describe'],
  'test.TestContext': ['test', 'waitFor'],
};

function patchTestContext(context) {
  if (!context) return;
  patchStatics({ 'test.TestContext': STATICS['test.TestContext'] }, { 'test.TestContext': context });
}

// test([name][, options], fn): o último argumento que é função recebe o TestContext.
function captureContext(args) {
  const index = args.map((arg) => typeof arg).lastIndexOf('function');
  if (index < 0) return args;

  const callback = args[index];
  const wrapped = function (context, ...rest) {
    patchTestContext(context);
    return Reflect.apply(callback, this, [context, ...rest]);
  };
  Object.defineProperty(wrapped, 'name', { value: callback.name });
  Object.defineProperty(wrapped, 'length', { value: callback.length });

  const replaced = args.slice();
  replaced[index] = wrapped;
  return replaced;
}

function install() {
  patchStatics(
    STATICS,
    { test: requireOptional('node:test') },
    { beforeCall: { 'test.test': captureContext, 'test.it': captureContext } }
  );
}

module.exports = { install };

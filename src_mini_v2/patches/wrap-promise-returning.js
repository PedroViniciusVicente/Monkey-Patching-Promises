'use strict';

/**
 * wrap-promise-returning.js — mecanismo comum dos patches de core modules
 * ---------------------------------------------------------------------------
 * Os patches de core modules só diferem em QUAIS funções envolver. O COMO é sempre
 * o mesmo e vive aqui.
 *
 * O Node cria as promises desses módulos por dentro (com o `Promise` interno, que não
 * passa pelo Proxy de patch-promise.js), então nem o construtor nem o `.then` as
 * enxergam. Por isso envolvemos a própria função. Em cada chamada:
 *   1. a função original roda normalmente (mesmo `this`, mesmos argumentos)
 *   2. se devolveu uma promise nativa, criamos um registro (origin "core-module")
 *   3. encadeamos um `then` ORIGINAL (tracer.originalThen, sem passar pelo patch de
 *      `then`) que fecha o registro e RE-LANÇA a rejeição
 *   4. devolvemos a promise encadeada (não a original) e a associamos ao registro,
 *      para que um `.then` do usuário a encontre como promise pai
 *
 * Por que devolver a encadeada: anexar um handler de rejeição à promise original a
 * marcaria como "tratada" e esconderia um `unhandledRejection` legítimo do usuário.
 * Ao devolver a promise que re-lança, o comportamento observável não muda. O custo é
 * um microtask a mais até o usuário receber o resultado.
 *
 * Retornos que NÃO são promise nativa (undefined quando se usa callback, AsyncIterator,
 * Readable, `this`, null...) passam direto, sem registro. Por isso é seguro listar
 * funções que só às vezes retornam Promise (ex.: fs.Dir#close, que aceita callback).
 *
 * Contrato dos patches (todos seguem o mesmo formato):
 *   const STATICS = { '<rótulo>': ['função', ...] }   → o que será envolvido
 *   owners        = { '<rótulo>': objeto | [objetos] } → onde as funções vivem
 * O rótulo vira o prefixo do `type` no log: `<rótulo>.<função>`.
 * O dono pode ser o próprio módulo/classe (estáticos), um `prototype` (instância) ou
 * uma instância já existente; com vários donos na lista, a função é patchada em TODOS
 * eles (cada um pode guardar a sua própria cópia). A busca sobe a cadeia de protótipos até achar quem DECLARA a função.
 * Um dono ausente (módulo ou classe que não existe nesta versão do Node, ou que exige
 * flag) é ignorado em silêncio, assim como uma função ausente nele.
 *
 * Opções de patchStatics, indexadas pelo `type` (`<rótulo>.<função>`):
 *   onFulfilled(valor)  chamado quando a promise cumpre. Serve para classes que o Node
 *                       não exporta: o valor entregue é uma instância, da qual o patch
 *                       alcança o prototype (veja patch-fs.js, patch-v8.js)
 *   beforeCall(args)    chamado antes da função original, pode devolver outro array de
 *                       argumentos (veja patch-test.js)
 * Ganchos com defeito são engolidos: nunca alteram o resultado da chamada do usuário.
 *
 * hookReturn: para funções SÍNCRONAS (não retornam Promise) que devolvem instâncias de
 * classes não exportadas. A função continua devolvendo exatamente o mesmo objeto.
 */

const tracer = require('../tracer');

// Wrappers que nós mesmos criamos: impede envolver duas vezes a mesma função.
const wrappers = new WeakSet();

// Propriedades que não devem ser copiadas do original para o wrapper.
const NOT_COPIED = new Set(['length', 'name', 'prototype', 'arguments', 'caller']);

/**
 * @param {Object<string, Array<string|symbol>>} statics  rótulo → funções a envolver
 * @param {Object<string, object|object[]|undefined>} owners  rótulo → onde procurá-las
 * @param {{ onFulfilled?: Object<string, Function>, beforeCall?: Object<string, Function> }} [options]
 */
function patchStatics(statics, owners, { onFulfilled = {}, beforeCall = {} } = {}) {
  for (const [label, keys] of Object.entries(statics)) {
    const targets = [].concat(owners[label] || []);
    for (const key of keys) {
      const type = typeName(label, key);
      const hooks = { onFulfilled: onFulfilled[type], beforeCall: beforeCall[type] };
      // Todos os donos são patchados: objetos diferentes podem guardar cópias separadas da
      // mesma função (ex.: `assert` e `assert.strict`). Se dois donos chegam à mesma função
      // (classe e prototype), a segunda tentativa vê o wrapper e não faz nada.
      for (const target of targets) patchMember(target, key, type, hooks);
    }
  }
}

/** Faz `hook(resultado)` rodar a cada retorno de `owner[key]`, sem alterar o resultado. */
function hookReturn(owner, key, hook) {
  const found = replaceableFunction(owner, key);
  if (!found) return false;

  const hooked = function (...args) {
    const result = Reflect.apply(found.original, this, args);
    runHook(hook, result);
    return result;
  };
  install(found, key, hooked);
  return true;
}

/** require que devolve undefined quando o módulo não existe (ou exige uma flag). */
function requireOptional(id) {
  try {
    return require(id);
  } catch {
    return undefined;
  }
}

// Em Node antigo `Symbol.asyncDispose.description` é "nodejs.asyncDispose"; o log usa sempre o nome legível.
const SYMBOL_NAMES = new Map(
  ['asyncDispose', 'dispose'].filter((name) => Symbol[name]).map((name) => [Symbol[name], `Symbol.${name}`])
);

function typeName(label, key) {
  if (typeof key !== 'symbol') return `${label}.${key}`;
  return `${label}[${SYMBOL_NAMES.get(key) || key.description}]`;
}

// Sobe a cadeia de protótipos até achar quem DECLARA `key`: algumas classes expostas
// (ex.: zlib.ZipFile) têm um `prototype` vazio e guardam os métodos um nível acima.
function findDescriptor(owner, key) {
  for (
    let holder = owner;
    holder && holder !== Object.prototype && holder !== Function.prototype;
    holder = Object.getPrototypeOf(holder)
  ) {
    const descriptor = Object.getOwnPropertyDescriptor(holder, key);
    if (descriptor) return { holder, descriptor };
  }
  return null;
}

// Acha `key` e confirma que é uma função que ainda podemos trocar.
function replaceableFunction(owner, key) {
  const found = findDescriptor(owner, key);
  if (!found) return null;

  const original = found.descriptor.value;
  if (typeof original !== 'function' || wrappers.has(original)) return null;
  if (!found.descriptor.writable && !found.descriptor.configurable) return null;
  return { ...found, original };
}

// Mantém os atributos originais (enumerable, writable, configurable); troca só o valor.
function install({ holder, descriptor, original }, key, wrapper) {
  preserveShape(original, wrapper);
  wrappers.add(wrapper);
  Object.defineProperty(holder, key, { ...descriptor, value: wrapper });
}

// O wrapper não deve ser distinguível da função do Node: mesmo `name`, `length` e as
// mesmas propriedades próprias (ex.: `test.skip`, `test.only` do node:test).
// Propriedade que aponta para a própria função (ex.: `fn[util.promisify.custom] === fn`)
// passa a apontar para o wrapper; senão ela devolveria o original, sem patch.
function preserveShape(original, wrapper) {
  Object.defineProperty(wrapper, 'name', { value: original.name });
  Object.defineProperty(wrapper, 'length', { value: original.length });
  for (const key of Reflect.ownKeys(original)) {
    if (NOT_COPIED.has(key)) continue;
    const descriptor = Object.getOwnPropertyDescriptor(original, key);
    if (descriptor.value === original) descriptor.value = wrapper;
    Object.defineProperty(wrapper, key, descriptor);
  }
}

function patchMember(owner, key, type, hooks) {
  const found = replaceableFunction(owner, key);
  if (!found) return false;
  install(found, key, wrapPromiseMethod(found.original, type, hooks));
  return true;
}

// Devolve uma versão de `original` que registra a promise retornada.
function wrapPromiseMethod(original, type, { onFulfilled, beforeCall }) {
  return function (...args) {
    const callArgs = beforeCall ? runBeforeCall(beforeCall, args) : args;
    const result = Reflect.apply(original, this, callArgs);
    // Se a chamada lançou, a exceção já propagou; se não devolveu promise nativa, não há o que rastrear.
    if (!tracer.isNativePromise(result)) return result;
    return traceReturnedPromise(result, type, onFulfilled);
  };
}

function traceReturnedPromise(promise, type, onFulfilled) {
  const record = tracer.begin({ type, origin: 'core-module' });
  if (!record) return promise; // chamada não iniciada pelo usuário (ex.: de dentro do Node ou de node_modules)

  const result = Reflect.apply(tracer.originalThen, promise, [
    (value) => {
      tracer.settleWithValue(record, value);
      runHook(onFulfilled, value);
      return value;
    },
    (reason) => {
      tracer.settle(record, 'rejected', { reason });
      throw reason;
    },
  ]);
  tracer.track(result, record);
  return result;
}

function runBeforeCall(beforeCall, args) {
  try {
    const replaced = beforeCall(args);
    return Array.isArray(replaced) ? replaced : args;
  } catch {
    return args;
  }
}

function runHook(hook, value) {
  if (!hook) return;
  try {
    hook(value);
  } catch {
    /* ignorado de propósito */
  }
}

module.exports = { patchStatics, hookReturn, requireOptional };

'use strict';

/**
 * patch-stream-iter.js — funções de `stream/iter` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/stream_iter.html
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   streamIter         → pipeTo, array, arrayBuffer, bytes, dump, text, ondrain
 *                        (ondrain devolve `null` quando não há o que aguardar: passa direto)
 *   streamIter.Writer  → end, write, writev, [Symbol.asyncDispose]
 *
 * No Node 27 o namespace `streamIter.Stream` repete as mesmas funções, mas é um objeto
 * CONGELADO: não dá para trocar as funções dentro dele. A propriedade `Stream` do módulo
 * é substituída por uma cópia congelada que usa as versões já patchadas do módulo.
 * O módulo é experimental e exige `--experimental-stream-iter`; sem a flag ele não
 * existe e tudo aqui é ignorado. Com a flag, o Node emite o ExperimentalWarning dele
 * na carga, e isso passa a acontecer na inicialização do processo.
 *
 * Writer é uma INTERFACE, não uma classe exportada. Os writers nascem em `push()`,
 * `duplex()` e `fromWritable()`; essas três funções (síncronas) são observadas e o
 * patch é aplicado ao writer devolvido: em `push()`/`duplex()` ele é instância de classe
 * (patcha o prototype), em `fromWritable()` as funções são próprias de cada objeto.
 * Writers criados à mão (uma classe sua que implementa a interface) não são tocados.
 */

const { patchStatics, hookReturn, requireOptional } = require('./wrap-promise-returning');

const STATICS = {
  streamIter: ['pipeTo', 'array', 'arrayBuffer', 'bytes', 'dump', 'text', 'ondrain'],
  'streamIter.Writer': ['end', 'write', 'writev', Symbol.asyncDispose],
};

function patchWriter(writer) {
  if (!writer) return;
  patchStatics({ 'streamIter.Writer': STATICS['streamIter.Writer'] }, { 'streamIter.Writer': writer });
}

// Chaves do namespace `Stream` que são a MESMA função exportada pelo módulo (antes do patch).
function mirroredKeys(streamIter) {
  const namespace = streamIter.Stream;
  if (!namespace) return [];
  return Reflect.ownKeys(namespace).filter((key) => typeof namespace[key] === 'function' && namespace[key] === streamIter[key]);
}

function refreshStreamNamespace(streamIter, mirrored) {
  const descriptor = Object.getOwnPropertyDescriptor(streamIter, 'Stream');
  if (!descriptor || !mirrored.length || !(descriptor.writable || descriptor.configurable)) return;

  const copy = {};
  for (const key of Reflect.ownKeys(descriptor.value)) {
    const original = Object.getOwnPropertyDescriptor(descriptor.value, key);
    if (mirrored.includes(key)) original.value = streamIter[key];
    Object.defineProperty(copy, key, original);
  }
  Object.defineProperty(streamIter, 'Stream', { ...descriptor, value: Object.freeze(copy) });
}

function install() {
  const streamIter = requireOptional('stream/iter');
  if (!streamIter) return;

  const mirrored = mirroredKeys(streamIter);

  patchStatics({ streamIter: STATICS.streamIter }, { streamIter });
  hookReturn(streamIter, 'push', (result) => patchWriter(result && result.writer));
  hookReturn(streamIter, 'duplex', (channels) => {
    for (const channel of channels || []) patchWriter(channel && channel.writer);
  });
  hookReturn(streamIter, 'fromWritable', patchWriter);

  refreshStreamNamespace(streamIter, mirrored);
}

module.exports = { install };

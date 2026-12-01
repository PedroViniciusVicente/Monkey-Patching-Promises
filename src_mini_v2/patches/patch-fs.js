'use strict';

/**
 * patch-fs.js — funções de `fs` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/fs.html#promises-api (+ fs.openAsBlob e fs.Dir)
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   fsPromises  → `require('fs/promises')`, que é o mesmo objeto de `fs.promises`
 *   FileHandle  → o que `fsPromises.open()` devolve
 *   fs.Dir      → `dir.close()` e `dir.read()` só retornam Promise sem callback
 *
 * Ficam DE FORA (não retornam Promise):
 *   - fsPromises.watch, fsPromises.glob              → AsyncIterator
 *   - filehandle.createReadStream / createWriteStream / readableWebStream / readLines
 *   - toda a API de callback e a síncrona (fs.readFile, fs.readFileSync...)
 *
 * FileHandle não é exportado pelo Node, então não dá para alcançar a classe na instalação.
 * Além disso, `close` é um campo de INSTÂNCIA (cada handle tem o seu), não um método do
 * prototype. Por isso, toda vez que um `fsPromises.open()` do usuário cumpre, aplicamos o
 * patch ao próprio handle devolvido: isso cobre o `close` dele e, na primeira vez, os
 * métodos do prototype (o helper ignora o que já foi envolvido).
 * Consequência: handles obtidos só por chamadas que o tracer ignora (ex.: node_modules)
 * não são rastreados até que o usuário faça um `open`.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  fs: ['openAsBlob'],
  fsPromises: [
    'access', 'appendFile', 'chmod', 'chown', 'copyFile', 'cp', 'lchmod', 'lchown', 'link', 'lstat',
    'lutimes', 'mkdir', 'mkdtemp', 'mkdtempDisposable', 'mkstemp', 'open', 'opendir', 'readdir', 'readFile',
    'readlink', 'realpath', 'rename', 'rm', 'rmdir', 'stat', 'statfs', 'symlink', 'truncate',
    'unlink', 'utimes', 'writeFile',
  ],
  'fs.Dir': ['close', 'read', Symbol.asyncDispose],
  FileHandle: [
    'appendFile', 'chmod', 'chown', 'close', 'datasync', 'read', 'readFile', 'readv', 'stat', 'sync',
    'truncate', 'utimes', 'write', 'writeFile', 'writev', Symbol.asyncDispose,
  ],
};

function patchFileHandle(fileHandle) {
  if (!fileHandle) return;
  patchStatics({ FileHandle: STATICS.FileHandle }, { FileHandle: fileHandle });
}

function install() {
  const fs = require('fs');

  patchStatics(
    STATICS,
    {
      fs,
      fsPromises: require('fs/promises'),
      'fs.Dir': fs.Dir && fs.Dir.prototype,
      // FileHandle: ausente de propósito, só existe depois de um `open` (veja acima)
    },
    { onFulfilled: { 'fsPromises.open': patchFileHandle } }
  );
}

module.exports = { install };

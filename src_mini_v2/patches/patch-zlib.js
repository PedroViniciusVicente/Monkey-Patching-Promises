'use strict';

/**
 * patch-zlib.js — funções de `zlib` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/zlib.html#static-method-zlibzipfileopenfilename-options
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Só a API de ZIP (zlib.ZipBuffer, zlib.ZipEntry e zlib.ZipFile, Node >= 26.8) declara
 * `Returns: Promise`. A API clássica (gzip, deflate, brotli...) usa callback ou streams.
 * Cada rótulo reúne estáticos (`ZipFile.open`) e métodos de instância (`zipFile.close`).
 * Em Node sem essas classes, as entradas são ignoradas.
 *
 * Ficam DE FORA (não retornam Promise): as variantes *Sync, createStream, createSymlink,
 * compact (Readable), contentIterator (AsyncIterator), zlib.zipFiles / createZipArchive
 * (Readable) e `zipFile.values()` (Iterator DE promises, não uma Promise).
 * `zipFile.forEach` também fica de fora: a documentação não declara o que retorna.
 * `zipEntry.rawContent` é um getter (propriedade) até o Node 26 e um método a partir do 27;
 * onde for getter, o patch o ignora.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  'zlib.ZipBuffer': ['add', 'toBuffer'],
  'zlib.ZipEntry': ['create', 'content', 'rawContent'],
  'zlib.ZipFile': ['open', 'add', 'addEntry', 'close', 'delete', 'get', 'stream'],
};

function install() {
  const { ZipBuffer, ZipEntry, ZipFile } = require('zlib');

  // [classe, prototype]: estáticos vivem na classe, métodos de instância no prototype
  patchStatics(STATICS, {
    'zlib.ZipBuffer': ZipBuffer && [ZipBuffer, ZipBuffer.prototype],
    'zlib.ZipEntry': ZipEntry && [ZipEntry, ZipEntry.prototype],
    'zlib.ZipFile': ZipFile && [ZipFile, ZipFile.prototype],
  });
}

module.exports = { install };

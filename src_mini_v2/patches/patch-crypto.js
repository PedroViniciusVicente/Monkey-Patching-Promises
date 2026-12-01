'use strict';

/**
 * patch-crypto.js — funções de `crypto` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/webcrypto.html#class-subtlecrypto
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Na documentação, só a classe SubtleCrypto (Web Crypto) declara `Returns: Promise`.
 * Nenhuma função de https://nodejs.org/api/crypto.html retorna Promise (generateKeyPair,
 * pbkdf2, scrypt... usam callback). `crypto.subtle`, `globalThis.crypto.subtle` e
 * `require('crypto').webcrypto.subtle` são a mesma instância, então um patch no
 * prototype cobre todos. `SubtleCrypto.supports` (síncrono) fica de fora.
 */

const { patchStatics } = require('./wrap-promise-returning');

const STATICS = {
  'webcrypto.SubtleCrypto': [
    'decapsulateBits', 'decapsulateKey', 'decrypt', 'deriveBits', 'deriveKey', 'digest',
    'encapsulateBits', 'encapsulateKey', 'encrypt', 'exportKey', 'generateKey', 'getPublicKey',
    'importKey', 'sign', 'unwrapKey', 'verify', 'wrapKey',
  ],
};

function install() {
  const { webcrypto } = require('crypto');

  // A classe não é exportada pelo módulo; o prototype vem da instância `subtle`.
  patchStatics(STATICS, {
    'webcrypto.SubtleCrypto': webcrypto && webcrypto.subtle && Object.getPrototypeOf(webcrypto.subtle),
  });
}

module.exports = { install };

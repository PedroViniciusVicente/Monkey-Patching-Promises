'use strict';

/**
 * patch-dtls.js — funções de `node:dtls` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/dtls.html
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   dtls.DTLSEndpoint → close, [Symbol.asyncDispose]
 *   dtls.DTLSSession  → close
 *
 * ATENÇÃO: NÃO TESTADO. O módulo exige um Node compilado com `--experimental-dtls`
 * (opção de configure), indisponível no ambiente de desenvolvimento deste patch. Foi
 * escrito a partir da documentação (branch main).
 * As classes não são o ponto de entrada: `dtls.listen()` devolve um DTLSEndpoint e
 * `dtls.connect()` devolve um DTLSSession, ambos de forma SÍNCRONA. Essas duas funções são
 * observadas (hookReturn) e o patch é aplicado ao objeto devolvido. Se as classes também
 * forem exportadas, o prototype delas é patchado já na instalação.
 * `session[Symbol.asyncDispose]` fica de fora: a lista de referência só inclui `session.close()`.
 */

const { patchStatics, hookReturn, requireOptional } = require('./wrap-promise-returning');

const STATICS = {
  'dtls.DTLSEndpoint': ['close', Symbol.asyncDispose],
  'dtls.DTLSSession': ['close'],
};

function install() {
  const dtls = requireOptional('node:dtls');
  if (!dtls) return;

  const patchInstance = (label) => (instance) => {
    if (instance) patchStatics({ [label]: STATICS[label] }, { [label]: instance });
  };

  patchStatics(STATICS, {
    'dtls.DTLSEndpoint': dtls.DTLSEndpoint && dtls.DTLSEndpoint.prototype,
    'dtls.DTLSSession': dtls.DTLSSession && dtls.DTLSSession.prototype,
  });

  hookReturn(dtls, 'listen', patchInstance('dtls.DTLSEndpoint'));
  hookReturn(dtls, 'connect', patchInstance('dtls.DTLSSession'));
}

module.exports = { install };

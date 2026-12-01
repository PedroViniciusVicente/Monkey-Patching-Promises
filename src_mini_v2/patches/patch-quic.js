'use strict';

/**
 * patch-quic.js — funções de `node:quic` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/quic.html
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 *   quic                → connect (→ QuicSession), listen (→ QuicEndpoint)
 *   quic.QuicEndpoint   → close, [Symbol.asyncDispose]
 *   quic.QuicSession    → close, sendDatagram, [Symbol.asyncDispose]
 *
 * ATENÇÃO: NÃO TESTADO. O módulo exige `--experimental-quic` e um Node compilado com
 * suporte, o que não estava disponível no ambiente de desenvolvimento deste patch. Foi
 * escrito a partir da documentação (branch main) e do mesmo mecanismo dos demais.
 * QuicEndpoint é exportada; QuicSession não, então o prototype dela é alcançado a partir
 * da sessão entregue por `quic.connect()`. Sessões que só chegam pelo callback de
 * `quic.listen()` só passam a ser rastreadas depois que alguma sessão de `connect()` existir.
 */

const { patchStatics, requireOptional } = require('./wrap-promise-returning');

const STATICS = {
  quic: ['connect', 'listen'],
  'quic.QuicEndpoint': ['close', Symbol.asyncDispose],
  'quic.QuicSession': ['close', 'sendDatagram', Symbol.asyncDispose],
};

function install() {
  const quic = requireOptional('node:quic');
  if (!quic) return;

  const patchInstance = (label) => (instance) => {
    if (instance) patchStatics({ [label]: STATICS[label] }, { [label]: instance });
  };

  patchStatics(
    STATICS,
    {
      quic,
      'quic.QuicEndpoint': quic.QuicEndpoint && quic.QuicEndpoint.prototype,
    },
    {
      onFulfilled: {
        'quic.connect': patchInstance('quic.QuicSession'),
        'quic.listen': patchInstance('quic.QuicEndpoint'),
      },
    }
  );
}

module.exports = { install };

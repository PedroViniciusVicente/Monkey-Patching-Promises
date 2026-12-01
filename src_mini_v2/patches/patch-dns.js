'use strict';

/**
 * patch-dns.js — funções de `dns/promises` que RETORNAM Promise
 * ---------------------------------------------------------------------------
 * Fonte: https://nodejs.org/api/dns.html#dns-promises-api
 * Mecanismo de rastreio: veja wrap-promise-returning.js.
 *
 * Nesta seção da documentação nenhuma função declara `Returns: Promise` (o texto inteiro
 * é "a API de promises"); a lista abaixo é a seção MENOS as exceções que a própria
 * documentação descreve como não-Promise:
 *   - getServers (retorna string[]), setServers, setDefaultResultOrder,
 *     getDefaultResultOrder, resolver.cancel, resolver.setLocalAddress
 *
 * `require('dns').promises` e `require('dns/promises')` são o mesmo objeto. As funções
 * do módulo (dnsPromises.resolve4) e as do Resolver (resolver.resolve4) são funções
 * diferentes, por isso as duas listas existem.
 * Depois de `dnsPromises.setServers()` (ou de outra troca do resolver padrão) o Node
 * re-vincula as funções do módulo ao `Resolver.prototype`. As chamadas continuam
 * rastreadas, mas passam a aparecer com o rótulo `dnsPromises.Resolver.<função>`.
 * A API de callback (dns.lookup, dns.Resolver) não é tocada.
 */

const { patchStatics } = require('./wrap-promise-returning');

const RESOLVE = [
  'resolve', 'resolve4', 'resolve6', 'resolveAny', 'resolveCaa', 'resolveCname', 'resolveMx',
  'resolveNaptr', 'resolveNs', 'resolvePtr', 'resolveSoa', 'resolveSrv', 'resolveTlsa',
  'resolveTxt', 'reverse',
];

const STATICS = {
  dnsPromises: ['lookup', 'lookupService', ...RESOLVE],
  'dnsPromises.Resolver': RESOLVE,
};

function install() {
  const dnsPromises = require('dns/promises');

  patchStatics(STATICS, {
    dnsPromises,
    'dnsPromises.Resolver': dnsPromises.Resolver && dnsPromises.Resolver.prototype,
  });
}

module.exports = { install };

// AI Skill Factory — loader opcional de telemetria (PREPARACAO, inerte sem token)
//
// Comportamento:
// - So carrega o Cloudflare Web Analytics se o elemento <script> que
//   chamou este arquivo tiver `data-site-id` NAO vazio.
// - Sem token (data-site-id=""), nao faz nenhuma requisicao externa.
// - Sem cookies proprios, sem localStorage, sem fingerprint e sem
//   tracker proprio. Qualquer erro e engolido: telemetria nunca
//   pode quebrar a pagina.
// - Ativacao (somente pelo titular, com token real do dashboard):
//   preencher data-site-id="<token>" no script em index.html /
//   loja/index.html. Ver tools/TELEMETRY-UTM.md ANTES de ativar.
(function () {
  'use strict';
  try {
    if (typeof document === 'undefined') return;
    var current = document.currentScript;
    var loader = (current && current.getAttribute('data-site-id') !== null)
      ? current
      : document.querySelector('script[src*="analytics.js"][data-site-id]');
    if (!loader) return;
    var token = (loader.getAttribute('data-site-id') || '').trim();
    if (!token) return;
    if (!/^[A-Za-z0-9_-]+$/.test(token)) return;
    if (document.querySelector('script[src*="static.cloudflareinsights.com/beacon.min.js"]')) return;
    var beacon = document.createElement('script');
    beacon.defer = true;
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    beacon.setAttribute('data-cf-beacon', JSON.stringify({ token: token }));
    (document.head || document.documentElement).appendChild(beacon);
  } catch (e) {
    // Telemetria opcional: falha silenciosa, pagina segue normal.
  }
})();

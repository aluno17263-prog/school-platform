/* Extras da página inicial: avisos, modo escuro, partilhar, instalar, atalhos. */
(function () {
  'use strict';
  var AV = window.AV = window.AV || {};

  // ----- Aviso curto no fundo do ecrã -----
  var toastEl = null, toastT = null;
  AV.toast = function (msg) {
    toastEl = toastEl || document.getElementById('toast');
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('visivel');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('visivel'); }, 3200);
  };

  // ----- Modo escuro -----
  var btTema = document.getElementById('btnTema');
  function rotuloTema() {
    if (!btTema || !window.AVTema) return;
    var esc = window.AVTema.escuro();
    btTema.textContent = esc ? '☀️ Modo claro' : '🌙 Modo escuro';
    btTema.setAttribute('aria-pressed', esc ? 'true' : 'false');
  }
  if (btTema && window.AVTema) {
    btTema.addEventListener('click', function () { window.AVTema.alternar(); rotuloTema(); });
    rotuloTema();
  } else if (btTema) {
    btTema.hidden = true;
  }

  // ----- Partilhar o site -----
  var btPart = document.getElementById('btnPartilhar');
  if (btPart) {
    btPart.addEventListener('click', function () {
      var url = location.href.split('#')[0];
      var dados = { title: document.title, text: 'Notícias da escola Álvaro Velho', url: url };
      if (navigator.share) {
        navigator.share(dados).catch(function () {});
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(
          function () { AV.toast('Link copiado!'); },
          function () { AV.toast(url); }
        );
      } else {
        AV.toast(url);
      }
    });
  }

  // ----- Instalar como aplicação (quando o navegador permite) -----
  var btInst = document.getElementById('btnInstalar');
  var adiado = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    adiado = e;
    if (btInst) btInst.hidden = false;
  });
  if (btInst) {
    btInst.addEventListener('click', function () {
      if (!adiado) return;
      adiado.prompt();
      adiado.userChoice.then(function () { adiado = null; btInst.hidden = true; });
    });
  }
  window.addEventListener('appinstalled', function () { if (btInst) btInst.hidden = true; });

  // ----- Ligação à internet -----
  window.addEventListener('offline', function () { AV.toast('Estás sem ligação à internet.'); });
  window.addEventListener('online', function () { AV.toast('Ligação restabelecida.'); });

  // ----- Imagens das notícias: carregam só quando for preciso -----
  var feed = document.getElementById('feed');
  if (feed) {
    var agendado = false;
    var afinar = function () {
      agendado = false;
      [].forEach.call(feed.querySelectorAll('img'), function (im) {
        if (!im.hasAttribute('loading')) im.setAttribute('loading', 'lazy');
        if (!im.hasAttribute('decoding')) im.setAttribute('decoding', 'async');
        if (!im.hasAttribute('alt')) im.setAttribute('alt', '');
      });
    };
    new MutationObserver(function () {
      if (!agendado) { agendado = true; requestAnimationFrame(afinar); }
    }).observe(feed, { childList: true, subtree: true });
    afinar();
  }

  // ----- Atalho: "/" vai para a pesquisa -----
  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    var modal = document.getElementById('modalFundo');
    if (modal && modal.classList.contains('visivel')) return;
    var p = document.getElementById('pesquisa');
    if (p) { e.preventDefault(); p.focus(); p.select(); }
  });

  // ----- Funciona também sem internet (só em https) -----
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }
})();

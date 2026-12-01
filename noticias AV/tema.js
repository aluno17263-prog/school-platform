/* Tema claro/escuro. Carregar no <head>, antes do CSS, para não piscar. */
(function () {
  var raiz = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function guardado() {
    try { return localStorage.getItem('av-tema'); } catch (e) { return null; }
  }
  function aplicar(escuro) {
    if (escuro) raiz.setAttribute('data-tema', 'escuro');
    else raiz.removeAttribute('data-tema');
  }

  var g = guardado();
  aplicar(g ? g === 'escuro' : !!(mq && mq.matches));

  // Sem escolha guardada, acompanha o telemóvel/computador
  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function (e) { if (!guardado()) aplicar(e.matches); });
  }

  window.AVTema = {
    escuro: function () { return raiz.getAttribute('data-tema') === 'escuro'; },
    alternar: function () {
      var novo = !this.escuro();
      aplicar(novo);
      try { localStorage.setItem('av-tema', novo ? 'escuro' : 'claro'); } catch (e) {}
      return novo;
    }
  };
})();

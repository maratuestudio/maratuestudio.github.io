/* ══ PASSAGEM DA LOJA PARA O PRODUTO ══
   Roda na home e em /produto/<id>. Duas tarefas:

   1. Preparar: quando a pessoa mostra intenção (mouse parado no card, dedo encostado,
      foco pelo teclado), a página e a foto grande já vêm baixando. No clique, abre na hora.
      Só baixa, não executa nada, então o GA4 não conta visita que não aconteceu.

   2. Dar o nome: a moldura clicada recebe view-transition-name "foto-produto", o mesmo da
      .pd-foto. O navegador leva a foto de um lugar ao outro. O CSS fica no <head> das duas
      páginas. Sem suporte, a troca é seca, como antes. */
(function () {
  'use strict';
  var NOME = 'foto-produto';
  var LINK = 'a[href^="/produto/"]';
  var CARD = '.produto-card, .reco-card';
  var poupa = !!(navigator.connection && navigator.connection.saveData);
  var feitos = {}, espera = 0, marcada = null, volta = 0;

  function linkDe(e) { return e.target.closest ? e.target.closest(LINK) : null; }
  function cardDe(a) { return a.closest(CARD); }

  function prepara(a) {
    if (poupa || feitos[a.href]) return;
    feitos[a.href] = 1;
    var l = document.createElement('link');
    if (l.relList && l.relList.supports && l.relList.supports('prefetch')) {
      l.rel = 'prefetch'; l.href = a.href;
      document.head.appendChild(l);
    } else {
      // Safari não tem prefetch: o fetch deixa a página no cache, que o clique aproveita
      fetch(a.href).catch(function () {});
    }
    var card = cardDe(a);
    var img = card && card.querySelector('.img-principal, .reco-card__img img');
    // ?t=1 é a miniatura do card, ?w=1 é a foto que a página do produto mostra
    if (img && /\?t=1$/.test(img.src)) new Image().src = img.src.replace(/\?t=1$/, '?w=1');
  }
  function agenda(a, ms) { clearTimeout(espera); espera = setTimeout(function () { prepara(a); }, ms); }
  function desiste() { clearTimeout(espera); }

  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    var a = linkDe(e);
    if (a) agenda(a, 80); else desiste();
  }, { passive: true });
  // no toque, espera um instante: se o dedo andar, era rolagem
  document.addEventListener('touchstart', function (e) { var a = linkDe(e); if (a) agenda(a, 50); }, { passive: true });
  document.addEventListener('touchmove', desiste, { passive: true });
  document.addEventListener('focusin', function (e) { var a = linkDe(e); if (a && a.matches(':focus-visible')) agenda(a, 150); });

  function naTela(el) {
    var r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = linkDe(e);
    if (!a) return;
    clearTimeout(volta);
    var card = cardDe(a);
    var moldura = card && card.querySelector('.produto-img-wrap, .reco-card__img');
    if (marcada) marcada.style.viewTransitionName = '';
    marcada = null;
    if (!moldura || !naTela(moldura)) return;
    // o nome só pode existir uma vez na página: a foto principal cede para a sugestão clicada
    var principal = document.querySelector('.pd-foto');
    if (principal) principal.style.viewTransitionName = 'none';
    moldura.style.viewTransitionName = NOME;
    marcada = moldura;
  });

  /* Ao voltar pelo navegador a moldura ainda está com o nome, e a foto retorna ao card.
     Na página do produto, depois da volta, o nome é devolvido à foto principal. */
  addEventListener('pageshow', function (e) {
    var principal = document.querySelector('.pd-foto');
    if (!e.persisted || !principal || !marcada) return;
    clearTimeout(volta);
    volta = setTimeout(function () {
      if (marcada) marcada.style.viewTransitionName = '';
      marcada = null;
      principal.style.viewTransitionName = '';
    }, 800);
  });

  /* "Continuar comprando" volta de verdade quando a pessoa veio da loja: a página retorna
     no mesmo ponto, sem baixar de novo. Quem chegou de outro lugar segue o link normal. */
  var continuar = document.querySelector('.pd-volta a');
  if (continuar) continuar.addEventListener('click', function (e) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var de;
    try { de = new URL(document.referrer); } catch (err) { return; }
    if (de.origin !== location.origin || de.pathname !== '/' || history.length < 2) return;
    e.preventDefault();
    history.back();
  });
})();

/* O MathJax monta as fórmulas uma vez, sozinho, ao carregar. Não chamar typeset de novo aqui: a segunda passada,
   quando coincide com a primeira, duplica as fórmulas na tela. */
window.MathJax = {
  loader: { load: ["ui/lazy"] },   // monta cada fórmula quando ela se aproxima da tela (há cadernos com 500)
  tex: {
    inlineMath: [["\\(", "\\)"]],
    displayMath: [["\\[", "\\]"]],
    processEscapes: true,
    processEnvironments: true
  },
  options: {
    lazyMargin: "600px",
    ignoreHtmlClass: ".*|",
    processHtmlClass: "arithmatex"
  }
};

/* As fórmulas montadas depois mudam a altura da página. Ao ir para um título (índice, link com #), segura a
   posição nele até a página assentar ou a pessoa rolar. */
(function () {
  var vez = 0;
  function segurar() {
    var id, alvo, minha = ++vez, fim = Date.now() + 2500;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
    alvo = id && document.getElementById(id);
    if (!alvo || !document.querySelector(".arithmatex")) return;
    (function passo() {
      if (minha !== vez || Date.now() > fim) return;
      alvo.scrollIntoView({ behavior: "instant", block: "start" });
      setTimeout(passo, 120);
    })();
  }
  function largar() { vez++; }
  ["wheel", "touchmove", "keydown", "mousedown"].forEach(function (t) { addEventListener(t, largar, { passive: true, capture: true }); });
  addEventListener("hashchange", segurar);
  addEventListener("load", segurar);
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"], .md-nav__link[href*="#"]');
    if (a) setTimeout(segurar, 0);
  });
})();

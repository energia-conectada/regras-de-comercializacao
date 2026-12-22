/* A busca do tema baixa e processa o índice inteiro ao abrir qualquer página, o que trava os cadernos grandes.
   Aqui o pedido do índice espera a pessoa usar a busca (clique, foco, atalho de teclado) ou chegar com ?q=. */
(function () {
  var soltar, espera = new Promise(function (r) { soltar = r; });
  if (/[?&][qh]=/.test(location.search)) soltar();
  ["focusin", "pointerdown"].forEach(function (t) {
    document.addEventListener(t, function (e) {
      if (e.target.closest && e.target.closest(".md-search, [for=__search]")) soltar();
    }, true);
  });
  document.addEventListener("pointerover", function (e) { if (e.target.closest && e.target.closest(".md-search__form")) soltar(); });
  document.addEventListener("keydown", function (e) {
    if (["/", "s", "f"].indexOf(e.key) >= 0 && !e.ctrlKey && !e.metaKey && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) soltar();
  }, true);

  var indice = function (u) { return /search\/search_index\.json/.test(String(u && u.url || u)); };
  var abrir = XMLHttpRequest.prototype.open, enviar = XMLHttpRequest.prototype.send, buscar = window.fetch;
  XMLHttpRequest.prototype.open = function (m, u) { this.rcIndice = indice(u); return abrir.apply(this, arguments); };
  XMLHttpRequest.prototype.send = function () {
    var x = this, a = arguments;
    if (x.rcIndice) espera.then(function () { enviar.apply(x, a); }); else enviar.apply(x, a);
  };
  window.fetch = function (u) {
    var a = arguments;
    return indice(u) ? espera.then(function () { return buscar.apply(window, a); }) : buscar.apply(window, a);
  };
})();

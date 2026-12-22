/* Em qualquer página: ao apontar para uma sigla com link, mostra um cartão com nome, unidade e origem. */
(function () {
  var dados, cartao, espera, atual;
  function carregar() {
    return dados || (dados = fetch(new URL("assets/siglas.json?v=4df77572", __md_scope)).then(function (r) { return r.json(); })
      .catch(function () { dados = null; }));
  }
  function alvo(e) {
    var a = e.target.closest && e.target.closest(".md-content a[href]");
    var m = a && a.origin === location.origin && a.pathname.match(/\/siglas\/([^/]+)\/$/);
    return m ? [a, decodeURIComponent(m[1])] : null;
  }
  function sumir() {
    clearTimeout(espera);
    if (cartao) cartao.hidden = true;
    if (atual) atual.removeAttribute("aria-describedby");
    atual = null;
  }
  function linha(rotulo, texto) {
    var p = document.createElement("p"), b = document.createElement("b");
    b.textContent = rotulo + " "; p.append(b, texto); return p;
  }
  function mostrar(a, s) {
    atual = a;
    Promise.resolve(carregar()).then(function (j) {
      var v = j && Object.prototype.hasOwnProperty.call(j.siglas, s) && j.siglas[s];
      if (!v || atual !== a) return;
      if (!cartao) {
        cartao = document.createElement("div");
        cartao.className = "rc-cartao"; cartao.id = "rc-cartao"; cartao.setAttribute("role", "tooltip");
        document.body.append(cartao);
      }
      function nomes(l) { return l.map(function (n) { return n + " " + j.cadernos[n]; }).join(", "); }
      var h = document.createElement("strong"); h.textContent = s;
      var n = document.createElement("p"); n.textContent = v[0] + (v[1] && v[1] !== "n.a." ? " (" + v[1] + ")" : "");
      cartao.replaceChildren(h, n);
      if (v[2].length) cartao.append(linha("Calculada em", nomes(v[2])));
      else if (v[4]) cartao.append(linha("Fornecida por", v[4]));
      if (v[3].length) cartao.append(linha("Usada em", nomes(v[3])));
      cartao.hidden = false;
      a.setAttribute("aria-describedby", "rc-cartao");
      var r = a.getBoundingClientRect(), c = cartao.getBoundingClientRect();
      cartao.style.left = Math.max(8, Math.min(r.left, innerWidth - c.width - 8)) + "px";
      cartao.style.top = (r.bottom + c.height + 12 > innerHeight ? r.top - c.height - 6 : r.bottom + 6) + "px";
    });
  }
  document.addEventListener("pointerover", function (e) {
    if (e.pointerType !== "mouse") return;
    var t = alvo(e);
    if (!t) return atual || espera ? sumir() : 0;
    if (t[0] === atual) return;
    sumir();
    espera = setTimeout(function () { mostrar(t[0], t[1]); }, 140);
  });
  document.addEventListener("focusin", function (e) { var t = alvo(e); sumir(); if (t && t[0].matches(":focus-visible")) mostrar(t[0], t[1]); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") sumir(); });
  addEventListener("scroll", sumir, { passive: true, capture: true });
})();

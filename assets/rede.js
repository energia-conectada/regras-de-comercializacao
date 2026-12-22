/* Página inicial (ícones), aba Ligações (um caderno por vez) e aba Mapa de siglas (uma sigla por vez). */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var parado = matchMedia("(prefers-reduced-motion: reduce)");
  var RAIZ = __md_scope;

  function el(tag, texto, classe) {
    var e = document.createElement(tag);
    if (texto) e.textContent = texto;
    if (classe) e.className = classe;
    return e;
  }

  /* ---------- Pausar as animações ---------- */
  var botoes = document.querySelectorAll(".rc-pausa");
  botoes.forEach(function (b) {
    b.hidden = parado.matches;
    b.addEventListener("click", function () {
      var p = document.body.classList.toggle("rc-pausado");
      botoes.forEach(function (x) { x.textContent = p ? "Retomar animação" : "Pausar animação"; });
    });
  });

  /* ---------- Ícones dos cards: animam uma vez ao aparecer; depois, ao apontar (CSS) ---------- */
  if (!parado.matches) {
    var ver = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        ver.unobserve(e.target);
        var i = [].indexOf.call(e.target.parentNode.children, e.target);
        setTimeout(function () {
          e.target.classList.add("rc-anima");
          setTimeout(function () { e.target.classList.remove("rc-anima"); }, 2200);
        }, 160 * i);
      });
    }, { threshold: .5 });
    document.querySelectorAll(".rc-cards li").forEach(function (li) { ver.observe(li); });
  }

  /* ---------- Desenho comum às duas abas: entradas, o escolhido, saídas ---------- */
  var fluxo = $("rc-fluxo");
  if (!fluxo) return;
  var R = JSON.parse($("rc-dados").textContent), cad = Object.assign(Object.create(null), R.cadernos), naMapa = !!$("rc-siglas");
  var svg = fluxo.querySelector("svg"), centro = $("rc-centro"), ent = $("rc-ent"), sai = $("rc-sai");
  var escolha = $("rc-escolha"), botoesCad = document.querySelectorAll(".rc-cad");
  var NS = "http://www.w3.org/2000/svg", LIMITE = 14;

  function quadro(o) { // {n, nome, nota, peso, ir, contorno}
    var li = el("li"), b = el(o.ir ? "button" : "div", "", "rc-no" + (o.contorno ? " rc-no--ext" : ""));
    if (o.ir) { b.type = "button"; b.addEventListener("click", o.ir); }
    if (o.n) b.append(el("b", o.n));
    b.append(el("span", o.nome));
    if (o.nota) { var s = el("small", o.nota); b.title = o.nota; b.append(s); }
    li.dataset.peso = o.peso || 1;
    li.append(b);
    return li;
  }
  function preencher(ul, itens, vazio) {
    if (!itens.length) return ul.replaceChildren(el("li", vazio, "rc-vazio"));
    ul.replaceChildren.apply(ul, itens.slice(0, LIMITE + 1 >= itens.length ? itens.length : LIMITE));
    if (itens.length > LIMITE + 1) {
      var li = el("li"), b = el("button", "Mostrar mais " + (itens.length - LIMITE), "rc-mais");
      b.type = "button";
      b.addEventListener("click", function () { ul.replaceChildren.apply(ul, itens); desenhar(); itens[LIMITE].firstChild.focus(); });
      li.append(b); ul.append(li);
    }
  }
  function link(texto, href) { var a = el("a", texto); a.href = new URL(href, RAIZ).href; return a; }
  function marcado(n) {
    botoesCad.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.n === n); });
    escolha.value = n || "";
  }
  function subir() {
    if (fluxo.getBoundingClientRect().top < 0 || fluxo.getBoundingClientRect().top > innerHeight * .7)
      scrollTo({ top: fluxo.getBoundingClientRect().top + scrollY - 130, behavior: parado.matches ? "auto" : "smooth" });
  }
  function ir(h) { if (atual() === h) mostrar(); else location.hash = encodeURIComponent(h); subir(); }
  function atual() { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ""; } }

  function desenhar() {
    svg.replaceChildren();
    if (getComputedStyle(svg).display === "none") return;
    var b = fluxo.getBoundingClientRect(), c = centro.getBoundingClientRect();
    svg.setAttribute("viewBox", "0 0 " + b.width + " " + b.height);
    [[ent, true], [sai, false]].forEach(function (lado) {
      var nos = lado[0].querySelectorAll(".rc-no"), entra = lado[1];
      nos.forEach(function (no, i) {
        var r = no.getBoundingClientRect(), x1 = (entra ? r.right : c.right) - b.left, x2 = (entra ? c.left : r.left) - b.left;
        var yn = r.top + r.height / 2 - b.top;
        // As linhas chegam espalhadas na borda do quadro central, na mesma ordem da lista: não se cruzam.
        var yc = c.top - b.top + c.height * (nos.length === 1 ? .5 : .12 + .76 * i / (nos.length - 1));
        var y1 = entra ? yn : yc, y2 = entra ? yc : yn, m = (x1 + x2) / 2;
        var d = "M" + x1 + " " + y1 + "C" + m + " " + y1 + " " + m + " " + y2 + " " + x2 + " " + y2;
        ["rc-linha", "rc-pulso"].forEach(function (k) {
          var p = document.createElementNS(NS, "path");
          p.setAttribute("d", d); p.setAttribute("class", k); p.setAttribute("pathLength", "100");
          if (k === "rc-linha") p.style.strokeWidth = Math.min(9, 1.5 + Math.sqrt(no.parentNode.dataset.peso - 1)) + "px";
          else p.style.animationDelay = (entra ? 0 : 1.1) + (i * .37 % 1.1) + "s";
          svg.append(p);
        });
      });
    });
  }

  var siglas = {};
  /* ---------- Busca de siglas ---------- */
  var campo = $("rc-sigla"), ops = $("rc-opcoes"), achadas = [], ativa = -1, pedido;
  function carregar() {
    return pedido || (pedido = fetch(new URL("assets/siglas.json?v=4df77572", RAIZ)).then(function (r) {
      if (!r.ok) throw 0;
      return r.json();
    }).then(function (j) { siglas = Object.assign(Object.create(null), j.siglas); }).catch(function () {
      pedido = null; centro.textContent = "Não foi possível carregar as siglas. Verifique a conexão e tente de novo.";
      throw 0;
    }));
  }
  function limpo(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }
  function procurar(q) {
    q = limpo(q.trim());
    if (!q) return [];
    return Object.keys(siglas).map(function (s) {
      var k = limpo(s), nome = limpo(siglas[s][0]);
      var p = k === q ? 0 : k.indexOf(q) === 0 ? 1 : k.indexOf(q) > 0 ? 2 : nome.indexOf(q) >= 0 ? 3 : 9;
      return [p, k.length, s];
    }).filter(function (x) { return x[0] < 9; })
      .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : 1); })
      .slice(0, 7).map(function (x) { return x[2]; });
  }
  function fechar() { ops.hidden = true; ativa = -1; campo.setAttribute("aria-expanded", "false"); campo.removeAttribute("aria-activedescendant"); }
  function escolher(s) { campo.value = s; fechar(); ir(s); }
  function marcar(i) {
    ativa = i;
    [].forEach.call(ops.children, function (li, k) { li.setAttribute("aria-selected", k === i); });
    campo.setAttribute("aria-activedescendant", "rc-op" + i);
  }
  function listar() {
    achadas = procurar(campo.value);
    ops.replaceChildren();
    ativa = -1;
    campo.removeAttribute("aria-activedescendant");
    if (!campo.value.trim()) return fechar();
    achadas.forEach(function (s, i) {
      var li = el("li"); li.id = "rc-op" + i;
      li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false");
      li.append(el("b", s), el("span", siglas[s][0]));
      li.addEventListener("pointerdown", function (e) { e.preventDefault(); escolher(s); });
      ops.append(li);
    });
    if (!achadas.length) {
      var li = el("li", "Nenhuma sigla encontrada. Tente parte do nome, como “garantia”.");
      li.setAttribute("role", "option"); li.setAttribute("aria-disabled", "true"); ops.append(li);
    }
    ops.hidden = false; campo.setAttribute("aria-expanded", "true");
  }
  campo.addEventListener("focus", function () { carregar().catch(function () {}); });
  campo.addEventListener("input", function () { carregar().then(listar, function () {}); });
  campo.addEventListener("blur", function () { fechar(); });
  campo.addEventListener("keydown", function (e) {
    e.stopPropagation(); // os atalhos de teclado do tema não devem agir aqui
    if (e.key === "Escape") { campo.value = ""; fechar(); }
    if (ops.hidden || !achadas.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); marcar((ativa + 1) % achadas.length); }
    if (e.key === "ArrowUp") { e.preventDefault(); marcar((ativa < 1 ? achadas.length : ativa) - 1); }
    if (e.key === "Enter") { e.preventDefault(); escolher(achadas[Math.max(0, ativa)]); }
  });

  /* ---------- Aba Ligações: um caderno por vez ---------- */
  function resumo(l) { return l.slice(0, 2).join(", ") + (l.length > 2 ? " e mais " + (l.length - 2) : ""); }
  function noCaderno(ref, lista) {
    var c = cad[ref];
    return quadro({ n: c && ref, nome: c ? c[1] : ref, nota: lista && resumo(lista), peso: lista && lista.length,
      contorno: !c, ir: c && function () { ir(ref); } });
  }
  function verCaderno(n) {
    var c = cad[n], F = R.fichas[n];
    marcado(n);
    preencher(ent, R.ligacoes.filter(function (l) { return l[1] === n; })
      .sort(function (a, b) { return !cad[a[0]] - !cad[b[0]] || b[2].length - a[2].length; })
      .map(function (l) { return noCaderno(l[0], l[2]); }), "Nenhum dado de fora");
    preencher(sai, R.ligacoes.filter(function (l) { return l[0] === n; })
      .sort(function (a, b) { return b[2].length - a[2].length; })
      .map(function (l) { return noCaderno(l[1], l[2]); }), "Nenhum outro caderno usa as saídas dele");
    var acoes = el("p"), ent2 = el("a", "Entender este caderno");
    ent2.href = "#entenda";
    ent2.addEventListener("click", function (e) { e.preventDefault(); $("entenda").scrollIntoView(); });
    acoes.append(ent2, link("Ler o texto completo", "regras/" + c[3] + "/"), link("Ver todas as siglas trocadas", "regras/" + c[3] + "/#conexoes-com-outros-cadernos"));
    centro.replaceChildren(el("b", n), el("strong", c[0]), el("span", c[2]), acoes);

    var esq = el("div"), dir = el("div"), ol = el("ol");
    esq.append(el("h2", c[0]), el("p", F.explicacao, "rc-ficha__lide"));
    F.como_funciona.forEach(function (x) { ol.append(el("li", x)); });
    var fonte = el("p", "Resumo escrito para este site a partir do caderno; não é texto da CCEE. ", "rc-ficha__fonte");
    fonte.append(link("Ler a introdução do caderno", "regras/" + c[3] + "/#1-introducao"));
    dir.append(el("h3", "Como funciona"), ol, fonte);
    $("rc-ficha").replaceChildren(esq, dir);
    desenhar();
  }
  function siglaNaRede(s) {
    var v = siglas[s], acoes = el("p");
    marcado("");
    preencher(ent, v[2].length ? v[2].map(function (n) { return noCaderno(n); }) :
      v[4] ? v[4].split(", ").map(function (n) { return noCaderno(n); }) : [], "Origem não indicada nas tabelas");
    preencher(sai, v[3].map(function (n) { return noCaderno(n); }), "Nenhum outro caderno usa");
    acoes.append(link("Ver no mapa de siglas", "mapa/#" + encodeURIComponent(s)), link("Abrir a nota", "siglas/" + encodeURIComponent(s) + "/"));
    centro.replaceChildren(el("strong", s), el("span", v[0] + unidade(v)), acoes);
    desenhar();
  }
  function unidade(v) { return v[1] && v[1] !== "n.a." ? " (" + v[1] + ")" : ""; }

  /* ---------- Aba Mapa: uma sigla por vez ---------- */
  var contas = {}, usos = {}, trilha = [];
  function abrirCaderno(n) { return function () { location.href = new URL("ligacoes/#" + n, RAIZ).href; }; }
  function noSigla(s) { return quadro({ nome: s, nota: siglas[s][0], ir: function () { ir(s); } }); }
  function noCad(n) { return quadro({ n: n, nome: cad[n][1], contorno: true, ir: abrirCaderno(n) }); }
  function verSigla(s) {
    var v = siglas[s], k = contas[s], deps = k ? k[2] : [];
    var fora = v[4] && !v[2].length ? v[4].split(", ").map(function (f) { return quadro({ nome: f, contorno: true, nota: "fonte externa" }); }) : [];
    preencher(ent, deps.length ? deps.map(noSigla) : fora.length ? fora : v[2].map(noCad), "Origem não indicada nas tabelas");
    preencher(sai, (usos[s] || []).map(noSigla).concat(v[3].map(noCad)), "Nenhum outro caderno usa");
    var acoes = el("p");
    var frente = el("a", "Ver o impacto à frente");
    frente.href = "#impacto";
    frente.addEventListener("click", function (e) { e.preventDefault(); $("impacto").scrollIntoView(); });
    acoes.append(frente, link("Abrir a nota completa", "siglas/" + encodeURIComponent(s) + "/"));
    centro.replaceChildren(el("strong", s), el("span", v[0] + unidade(v)));
    if (v[2].length) centro.append(el("span", "Calculada em " + v[2].map(function (n) { return n + " " + cad[n][1]; }).join(", ") + ".", "rc-centro__onde"));
    centro.append(acoes);

    var c = $("rc-conta");
    c.hidden = !k;
    if (k) {
      var f = el("div", "\\[" + k[0] + "\\]", "arithmatex");
      c.replaceChildren(el("h2", "A fórmula, no caderno " + k[1] + " " + cad[k[1]][1]), f);
      if (!deps.length) c.append(el("p", "As parcelas desta fórmula são siglas internas do caderno ou não aparecem nas tabelas de entrada e saída."));
      if (k[3] > 1) c.append(el("p", "Há " + k[3] + " fórmulas para esta sigla. A nota completa mostra todas."));
      if (window.MathJax && MathJax.typesetPromise) MathJax.typesetPromise([f]).catch(function () {});
    }
    impacto(s);
    // A lista abaixo acompanha: caderno que calcula a sigla ou, se ela vem de fora, um que a usa.
    var onde = v[2].length ? v[2] : v[3];
    if (onde.length) listarCaderno(onde.indexOf(noCadernoLista) >= 0 ? noCadernoLista : onde[0]);
    marcarNaLista(s);
    trilha = trilha.filter(function (x) { return x !== s; }).concat(s).slice(-7);
    var t = $("rc-trilha");
    t.replaceChildren(el("span", "Seu caminho"));
    trilha.forEach(function (x) {
      var b = el("button", x); b.type = "button";
      if (x === s) b.setAttribute("aria-current", "true");
      b.addEventListener("click", function () { ir(x); });
      t.append(b);
    });
    desenhar();
  }
  /* ---------- Impacto à frente: o que muda depois, se a sigla mudar ---------- */
  var imp = null, impId = Object.create(null);
  function impacto(s) {
    var corpo = $("rc-imp-corpo"), frase = $("rc-imp-frase"), i = impId[s], n = imp.n;
    var passo = Object.create(null), pai = Object.create(null), fila = [i];
    passo[i] = 0;
    for (var q = 0; q < fila.length; q++) imp.e[fila[q]].forEach(function (v) {
      if (passo[v] === undefined) { passo[v] = passo[fila[q]] + 1; pai[v] = fila[q]; fila.push(v); }
    });
    var total = fila.length - 1, usa = siglas[s][3];
    corpo.hidden = !total;
    if (!total) {
      frase.replaceChildren(el("strong", s), ": não encontramos fórmula que use esta sigla mais à frente no cálculo. " +
        (usa.length ? "Ela é usada em " + usa.map(function (c) { return c + " " + cad[c][1]; }).join(", ") + ", mas em condições, regras de texto ou etapas anteriores." : ""));
      return;
    }
    var porCad = Object.create(null);
    fila.slice(1).forEach(function (v) { (porCad[n[v][1]] = porCad[n[v][1]] || []).push(v); });
    var cads = Object.keys(cad).filter(function (c) { return porCad[c]; });
    cads.sort(function (a, b) { return R.ordem.indexOf(a) - R.ordem.indexOf(b); });
    // Destino: o resultado do agente; se não chega lá, a sigla das tabelas mais distante.
    var res = impId.RESULTADO, fim = res !== undefined && passo[res] > 0 ? res : fila.slice(1).reduce(function (m, v) {
      var a = n[v].length === 2, b = n[m].length === 2;
      return a !== b ? (a ? v : m) : passo[v] >= passo[m] ? v : m;
    });
    frase.replaceChildren("Se ", el("strong", s), " mudar, ", el("strong", total + (total === 1 ? " sigla pode mudar" : " siglas podem mudar")), " depois, em " +
      cads.length + (cads.length === 1 ? " caderno" : " cadernos") + ". " +
      (fim === res ? "O efeito chega ao resultado do agente em " + passo[res] + (passo[res] === 1 ? " passo." : " passos.") : s === "RESULTADO" ? "Daqui a conta segue para a liquidação e os ajustes." : "Não encontramos caminho, pelas fórmulas, até o resultado do agente."));

    function nome(v) { return n[v].length === 3 ? n[v][2] || "Sigla interna do caderno" : siglas[n[v][0]][0]; }
    function caminho(v) {
      var l = [v]; while (pai[l[0]] !== undefined) l.unshift(pai[l[0]]);
      $("rc-imp-cam").textContent = "Caminho até " + n[v][0] + ", em " + passo[v] + (passo[v] === 1 ? " passo" : " passos");
      $("rc-caminho").replaceChildren.apply($("rc-caminho"), l.map(function (x, k) {
        var li = el("li", "", k === 0 ? "rc-ini" : k === l.length - 1 ? "rc-fim" : ""), tab = n[x].length === 2, b = el(tab && k ? "button" : "div");
        b.append(el("b", n[x][0]), el("span", nome(x)));
        if (n[x][1]) b.append(el("small", "Caderno " + n[x][1]));
        if (tab && k) { b.type = "button"; b.title = "Abrir " + n[x][0] + " no mapa"; b.addEventListener("click", function () { ir(n[x][0]); }); }
        li.append(b); return li;
      }));
      document.querySelectorAll("#rc-imp-sig button").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.v === v); });
    }
    function abrir(c) {
      document.querySelectorAll("#rc-imp-cad button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.c === c); });
      $("rc-imp-sig").replaceChildren.apply($("rc-imp-sig"), porCad[c].map(function (v) {
        var li = el("li"), b = el("button"); b.type = "button"; b.dataset.v = v;
        b.append(el("b", n[v][0]), el("span", nome(v)), el("small", passo[v] + (passo[v] === 1 ? " passo" : " passos")));
        b.addEventListener("click", function () {
          caminho(v);
          $("rc-imp-cam").scrollIntoView({ block: "nearest", behavior: parado.matches ? "auto" : "smooth" });
        });
        li.append(b); return li;
      }));
    }
    var maior = Math.max.apply(0, cads.map(function (c) { return porCad[c].length; }));
    $("rc-imp-cad").replaceChildren.apply($("rc-imp-cad"), cads.map(function (c) {
      var b = el("button"), barra = el("i"); b.type = "button"; b.dataset.c = c;
      barra.style.width = Math.max(2, 100 * porCad[c].length / maior) + "%";
      b.append(el("b", c), el("span", cad[c][1]), el("em", String(porCad[c].length)), barra);
      b.addEventListener("click", function () { abrir(c); });
      return b;
    }));
    abrir(n[fim][1] && porCad[n[fim][1]] ? n[fim][1] : cads[0]);
    caminho(fim);
  }

  var noCadernoLista = "", naTela = "";
  function marcarNaLista(s) {
    naTela = s;
    document.querySelectorAll("#rc-siglas button").forEach(function (b) {
      if (b.dataset.s === s) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
  }
  function listarCaderno(n) {
    marcado(n);
    if (n === noCadernoLista) return;
    noCadernoLista = n;
    var alvo = $("rc-siglas"), todas = Object.keys(siglas).sort();
    function grupo(titulo, l) {
      if (!l.length) return;
      var ul = el("ul");
      l.forEach(function (s) {
        var li = el("li"), b = el("button"); b.type = "button"; b.dataset.s = s;
        b.append(el("b", s), el("span", siglas[s][0]));
        b.addEventListener("click", function () { ir(s); });
        li.append(b); ul.append(li);
      });
      alvo.append(el("h3", titulo + " (" + l.length + ")"), ul);
    }
    alvo.replaceChildren();
    grupo("Calculadas em " + cad[n][0], todas.filter(function (s) { return siglas[s][2].indexOf(n) >= 0; }));
    grupo("Recebidas de fontes externas", todas.filter(function (s) { return !siglas[s][2].length && siglas[s][4] && siglas[s][3].indexOf(n) >= 0; }));
    marcarNaLista(naTela);
  }

  /* ---------- Início e navegação pelo endereço (#06, #NET) ---------- */
  function mostrar() {
    var h = atual();
    if (naMapa) { if (siglas[h]) verSigla(h); return; }
    if (cad[h]) verCaderno(h);
    else if (h && R.notas.indexOf(h) >= 0) carregar().then(function () { siglaNaRede(h); }, function () {});
  }
  addEventListener("hashchange", mostrar);
  botoesCad.forEach(function (b) { b.addEventListener("click", function () { if (naMapa) listarCaderno(b.dataset.n); else ir(b.dataset.n); }); });
  escolha.addEventListener("change", function () { var n = escolha.value; if (n) { if (naMapa) listarCaderno(n); else ir(n); } });
  if (naMapa) {
    Promise.all([carregar()].concat(["formulas", "impacto"].map(function (a) {
      return fetch(new URL("assets/" + a + ".json?v=4df77572", RAIZ)).then(function (r) { if (!r.ok) throw 0; return r.json(); });
    }))).then(function (x) {
      imp = x[2];
      imp.n.forEach(function (k, i) { if (k.length === 2) impId[k[0]] = i; });
      contas = Object.assign(Object.create(null), x[1]);
      Object.keys(contas).forEach(function (s) { contas[s][2].forEach(function (d) { (usos[d] = usos[d] || []).push(s); }); });
      verSigla(siglas[atual()] ? atual() : "NET");
    }, function () { centro.textContent = "Não foi possível carregar as siglas. Verifique a conexão e recarregue a página."; });
  } else {
    if (!cad[atual()]) verCaderno("06");
    mostrar();
  }

  var espera;
  new ResizeObserver(function () { clearTimeout(espera); espera = setTimeout(desenhar, 80); }).observe(fluxo);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(desenhar);
})();

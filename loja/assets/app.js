/* AI Skill Factory — site de produtos. JS local, sem script externo.
   Polimento v2 — 2026-12-08.
   1) Index: busca, filtro por categoria e por preço, ordenação, contador.
   2) Páginas de produto: lightbox (galeria da arte v2) via <dialog>. */
(function () {
  "use strict";

  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  /* ---------- Catálogo (index.html) ---------- */
  var grade = document.getElementById("grade");
  if (grade) {
    var busca = document.getElementById("busca");
    var filtroCategoria = document.getElementById("filtro-categoria");
    var filtroPreco = document.getElementById("filtro-preco");
    var ordem = document.getElementById("ordem");
    var contador = document.getElementById("contador");
    var vazio = document.getElementById("sem-resultado");
    var cartoes = Array.prototype.slice.call(grade.querySelectorAll(".cartao"));
    var total = cartoes.length;

    function precoOk(valor, faixa) {
      if (faixa === "todos") return true;
      if (faixa === "ate10") return valor <= 10;
      if (faixa === "10a30") return valor > 10 && valor < 30;
      if (faixa === "30mais") return valor >= 30;
      return true;
    }

    function aplicar() {
      var q = norm(busca.value.trim());
      var cat = filtroCategoria.value;
      var faixa = filtroPreco.value;
      var modo = ordem.value;
      var visiveis = [];

      cartoes.forEach(function (card) {
        var texto = norm(card.getAttribute("data-nome") + " " + card.getAttribute("data-sub"));
        var okBusca = !q || texto.indexOf(q) !== -1;
        var okCat = cat === "todos" || card.getAttribute("data-categoria") === cat;
        var okPreco = precoOk(parseFloat(card.getAttribute("data-preco")), faixa);
        var ok = okBusca && okCat && okPreco;
        card.style.display = ok ? "" : "none";
        if (ok) visiveis.push(card);
      });

      visiveis.sort(function (a, b) {
        if (modo === "menor") return parseFloat(a.getAttribute("data-preco")) - parseFloat(b.getAttribute("data-preco"));
        if (modo === "maior") return parseFloat(b.getAttribute("data-preco")) - parseFloat(a.getAttribute("data-preco"));
        if (modo === "nome") return norm(a.getAttribute("data-nome")).localeCompare(norm(b.getAttribute("data-nome")), "pt-BR");
        return parseInt(a.getAttribute("data-ordem"), 10) - parseInt(b.getAttribute("data-ordem"), 10);
      });
      visiveis.forEach(function (card) { grade.appendChild(card); });

      contador.textContent = visiveis.length + (visiveis.length === 1 ? " produto" : " produtos") + " de " + total;
      if (vazio) vazio.hidden = visiveis.length !== 0;
    }

    [busca, filtroCategoria, filtroPreco, ordem].forEach(function (el) {
      el.addEventListener("input", aplicar);
      el.addEventListener("change", aplicar);
    });
    aplicar();
  }

  /* ---------- Lightbox da arte v2 (páginas de produto) ---------- */
  var dialogo = document.getElementById("galeria-dialogo");
  if (dialogo) {
    var imagem = document.getElementById("galeria-imagem");
    var fonte = document.getElementById("galeria-fonte");
    var botoes = document.querySelectorAll("[data-ampliar]");
    botoes.forEach(function (btn) {
      btn.addEventListener("click", function () {
        imagem.src = btn.getAttribute("data-imagem");
        if (fonte) fonte.srcset = btn.getAttribute("data-imagem").replace(/\.jpg$/i, ".webp");
        imagem.alt = btn.getAttribute("data-alt") || "Arte do produto";
        if (typeof dialogo.showModal === "function") dialogo.showModal();
      });
    });
    var fechar = document.getElementById("galeria-fechar");
    if (fechar) fechar.addEventListener("click", function () { dialogo.close(); });
    dialogo.addEventListener("click", function (e) { if (e.target === dialogo) dialogo.close(); });
  }
})();

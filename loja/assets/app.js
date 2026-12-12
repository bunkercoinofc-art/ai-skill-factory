(() => {
  const grid = document.getElementById('grade');
  if (grid) {
    const filters = document.getElementById('filtros');
    const query = document.getElementById('busca');
    const category = document.getElementById('filtro-categoria');
    const price = document.getElementById('filtro-preco');
    const sort = document.getElementById('ordem');
    const counter = document.getElementById('contador');
    const noResults = document.getElementById('sem-resultado');
    const reset = document.getElementById('limpar');
    const cards = [...grid.querySelectorAll('.cartao')];
    const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const options = new URL(location.href).searchParams;
    const categoryFromLink = options.get('categoria');
    if ([...category.options].some(option => option.value === categoryFromLink)) {
      category.value = categoryFromLink;
    }
    const matchPrice = (value, group) => {
      if (group === 'ate10') return value <= 10;
      if (group === '10a30') return value > 10 && value < 30;
      if (group === '30mais') return value >= 30;
      return true;
    };
    function apply() {
      const words = normalize(query.value.trim()).split(/\s+/);
      const rows = cards.filter(card => {
        const data = card.dataset;
        const field = normalize(data.nome + ' ' + data.sub + ' ' + card.querySelector('.etiqueta').textContent);
        const visible = words.every(term => field.includes(term))
          && (category.value === 'todos' || category.value === data.categoria)
          && matchPrice(Number(data.preco), price.value);
        card.hidden = !visible;
        return visible;
      });
      rows.sort((a,b) => {
        if (sort.value === 'menor') return Number(a.dataset.preco) - Number(b.dataset.preco);
        if (sort.value === 'maior') return Number(b.dataset.preco) - Number(a.dataset.preco);
        if (sort.value === 'nome') return a.dataset.nome.localeCompare(b.dataset.nome, 'pt-BR');
        return Number(a.dataset.ordem) - Number(b.dataset.ordem);
      });
      rows.forEach(card => grid.appendChild(card));
      counter.textContent = rows.length === cards.length ? cards.length + ' produtos' :
        rows.length + (rows.length === 1 ? ' produto' : ' produtos') + ' de ' + cards.length;
      noResults.hidden = rows.length !== 0;
      reset.hidden = !(query.value || category.value !== 'todos' || price.value !== 'todos' || sort.value !== 'relevancia');
    }
    function updateUrl() {
      const url = new URL(location.href);
      if (category.value === 'todos') url.searchParams.delete('categoria');
      else url.searchParams.set('categoria', category.value);
      try { history.replaceState(null, '', url); } catch {}
    }
    filters.hidden = false;
    query.addEventListener('input', apply);
    [category, price, sort].forEach(control => control.addEventListener('change', apply));
    category.addEventListener('change', updateUrl);
    reset.addEventListener('click', () => {
      query.value = '';
      category.value = price.value = 'todos';
      sort.value = 'relevancia';
      updateUrl();
      apply();
      query.focus();
    });
    apply();
  }

  const modal = document.getElementById('galeria-dialogo');
  if (modal && typeof modal.showModal === 'function') {
    // Use the matching WebP and fallback from the same product. Their hashes differ.
    const open = document.querySelector('[data-ampliar]');
    open.hidden = false;
    open.addEventListener('click', () => modal.showModal());
    document.getElementById('galeria-fechar').addEventListener('click', () => modal.close());
    modal.addEventListener('click', event => {
      if (event.target === modal) modal.close();
    });
  }
})();

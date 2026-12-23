// Lista de faltantes ("o que comprar") do painel admin.
// Depende de common.js (contarAdquiridos) e estatisticas.js (el, numero, reais). Textos entram via textContent.

let faltantesDados = [];

function renderizarFaltantes(dados) {
    faltantesDados = dados;
    const alvo = document.getElementById('faltantesConteudo');
    if (!alvo) return;
    alvo.classList.add('viz');
    alvo.replaceChildren();

    const minimo = parseInt(document.getElementById('faltantesMin').value) || 0;
    const itens = dados
        .map(item => {
            const custoUnit = parseFloat((item.CUSTO || '').toString().replace('R$', '').trim().replace(',', '.')) || 0;
            const qtd = contarAdquiridos(item.FALTANTE);
            return { item, qtd, pct: parseInt(item.PORCENTAGEM) || 0, estimado: custoUnit * qtd };
        })
        .filter(x => x.qtd > 0 && x.pct >= minimo)
        .sort((a, b) => b.pct - a.pct || String(a.item.TITULO).localeCompare(String(b.item.TITULO), 'pt-BR'));

    if (itens.length === 0) {
        alvo.append(el('p', 'viz-vazio', minimo ? 'Nenhuma obra com esse nível de completude tem volumes faltantes.' : 'Nenhum volume faltante cadastrado.'));
        return;
    }

    const totalVolumes = itens.reduce((s, x) => s + x.qtd, 0);
    const totalEstimado = itens.reduce((s, x) => s + x.estimado, 0);
    const resumo = el('div', 'viz-faltantes-resumo');
    resumo.append(el('span', '', `${numero(itens.length)} obra(s) · ${numero(totalVolumes)} volume(s) · estimativa ${reais(totalEstimado)}`));
    const copiar = el('button', 'viz-alternar', 'Copiar lista');
    copiar.type = 'button';
    copiar.addEventListener('click', async () => {
        const texto = itens.map(x => `${x.item.TITULO}${x.item.FORMATO ? ` (${x.item.FORMATO})` : ''} - faltam: ${x.item.FALTANTE}`).join('\n');
        try {
            await navigator.clipboard.writeText(texto);
            copiar.textContent = 'Copiado!';
        } catch (e) {
            copiar.textContent = 'Não foi possível copiar';
        }
        setTimeout(() => { copiar.textContent = 'Copiar lista'; }, 1800);
    });
    resumo.append(copiar);
    alvo.append(resumo);

    const tabela = el('table', 'viz-tabela');
    const cab = el('tr');
    ['Obra', 'Formato', 'Faltam', 'Qtd', 'Completa', 'Custo estimado', ''].forEach(c => cab.append(el('th', '', c)));
    tabela.append(cab);
    itens.forEach(x => {
        const tr = el('tr');
        tr.append(
            el('td', '', x.item.TITULO),
            el('td', '', x.item.FORMATO || ''),
            el('td', '', x.item.FALTANTE),
            el('td', '', numero(x.qtd)),
            el('td', '', x.pct + '%'),
            el('td', '', x.estimado > 0 ? reais(x.estimado) : 'sem custo')
        );
        const acao = el('td');
        const editar = el('button', 'viz-alternar', 'Editar');
        editar.type = 'button';
        editar.setAttribute('aria-label', `Editar ${x.item.TITULO}`);
        editar.addEventListener('click', () => abrirModalEditar(x.item));
        acao.append(editar);
        tr.append(acao);
        tabela.append(tr);
    });
    const rolagem = el('div', 'viz-rolagem');
    rolagem.append(tabela);
    alvo.append(rolagem);
    alvo.append(el('p', 'viz-nota', 'Estimativa = custo da obra × volumes faltantes (assume que o custo é por volume).'));
}

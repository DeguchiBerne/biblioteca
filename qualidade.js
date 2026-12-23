// Painel de qualidade dos dados (admin): aponta cadastros com campos faltando, inválidos ou inconsistentes.
// Depende de common.js (contarAdquiridos, normalizar) e estatisticas.js (el, numero). Textos entram via textContent.

const TIPOS_QUALIDADE = {
    total: 'Volumes (Totais)',
    excede: 'Soma acima do total',
    identico: 'Possível duplicata',
    custo: 'Custo',
    ano: 'Ano',
    formato: 'Formato',
    repetido: 'Mesmo título (informativo)', // edições diferentes são normais; fora da visão "todos"
    capa: 'Sem capa' // informativo: fora da visão "todos", pois quase todo o acervo não tem capa
};

let qualidadeDados = [];
let qualidadeFiltro = 'todos';
let qualidadeLimite = 50;

function verificarQualidade(dados) {
    // Mesmo título pode ser edição diferente (normal). Só é suspeito se TODOS os campos forem iguais.
    const assinatura = i => ['TITULO', 'FORMATO', 'EDICAO', 'ANO', 'VOLUMES (TOTAIS)', 'ADQUIRIDO', 'FALTANTE', 'CUSTO'].map(c => normalizar(i[c])).join('|');
    const repeticoes = new Map();
    const iguais = new Map();
    dados.forEach(i => {
        const k = normalizar(i.TITULO);
        repeticoes.set(k, (repeticoes.get(k) || 0) + 1);
        iguais.set(assinatura(i), (iguais.get(assinatura(i)) || 0) + 1);
    });

    return dados.map(item => {
        const problemas = [];
        const add = (tipo, msg) => problemas.push({ tipo, msg });

        const total = String(item['VOLUMES (TOTAIS)'] ?? item.VOLUMES ?? '').trim();
        let totalNumerico = 0;
        if (!total) {
            add('total', 'Volumes (Totais) vazio');
        } else if (/^(único|unico|completo)$/i.test(total)) {
            totalNumerico = 0;
        } else if (/^\d+$/.test(total)) {
            totalNumerico = parseInt(total);
        } else if (/^[\d\s,-]+$/.test(total)) {
            totalNumerico = contarAdquiridos(total);
        } else {
            add('total', `Volumes (Totais) não reconhecido: "${total}"`);
        }

        if (totalNumerico) {
            const soma = contarAdquiridos(item.ADQUIRIDO) + contarAdquiridos(item.FALTANTE);
            if (soma > totalNumerico) add('excede', `Adquiridos + faltantes (${soma}) passam do total (${totalNumerico})`);
        }

        const k = repeticoes.get(normalizar(item.TITULO));
        if (k > 1) {
            add('repetido', `Mesmo título de outras ${k - 1} obra(s)` + (String(item.EDICAO ?? '').trim() ? '' : ' (Edição vazia: preencher ajuda a diferenciar)'));
            const n = iguais.get(assinatura(item));
            if (n > 1) add('identico', `Cadastro idêntico a outros ${n - 1} (mesmos campos): possível duplicata`);
        }

        const custo = String(item.CUSTO ?? '').trim();
        if (!custo) add('custo', 'Custo vazio');
        else if (isNaN(parseFloat(custo.replace('R$', '').replace(',', '.')))) add('custo', `Custo inválido: "${custo}"`);

        const ano = String(item.ANO ?? '').trim();
        if (!ano) add('ano', 'Ano vazio');
        else if (!/\d{4}/.test(ano)) add('ano', `Ano sem 4 dígitos: "${ano}"`);

        if (!String(item.FORMATO ?? '').trim()) add('formato', 'Formato vazio');
        if (!String(item.CAPA ?? '').startsWith('http')) add('capa', 'Sem capa');

        return { item, problemas };
    }).filter(x => x.problemas.length);
}

function renderizarQualidade(dados) {
    qualidadeDados = dados;
    const alvo = document.getElementById('qualidadeConteudo');
    if (!alvo) return;
    alvo.classList.add('viz');
    alvo.replaceChildren();

    const achados = verificarQualidade(dados);
    const importa = p => p.tipo !== 'capa' && p.tipo !== 'repetido';
    const contagem = tipo => achados.filter(x => x.problemas.some(p => p.tipo === tipo)).length;
    const comProblema = achados.filter(x => x.problemas.some(importa)).length;

    const resumo = el('p', 'viz-faltantes-resumo');
    resumo.append(el('span', '', comProblema
        ? `${numero(comProblema)} de ${numero(dados.length)} obra(s) com algum problema (sem contar capa)`
        : 'Nenhum problema encontrado nos dados.'));
    alvo.append(resumo);

    const chips = el('div', 'viz-chips');
    const chip = (tipo, rotulo, n) => {
        const b = el('button', 'viz-chip', `${rotulo} (${numero(n)})`);
        b.type = 'button';
        b.setAttribute('aria-pressed', String(qualidadeFiltro === tipo));
        b.addEventListener('click', () => { qualidadeFiltro = tipo; qualidadeLimite = 50; renderizarQualidade(qualidadeDados); });
        chips.append(b);
    };
    chip('todos', 'Todos os problemas', comProblema);
    Object.entries(TIPOS_QUALIDADE).forEach(([tipo, rotulo]) => { const n = contagem(tipo); if (n) chip(tipo, rotulo, n); });
    alvo.append(chips);

    if (qualidadeFiltro === 'repetido' || qualidadeFiltro === 'identico') {
        alvo.append(el('p', 'viz-nota', 'Títulos iguais são normais (edições diferentes). Mas editar e excluir usam o título como chave, então a alteração pode atingir a outra obra. Preencher Edição ajuda a diferenciar; a correção definitiva é usar um ID no Apps Script.'));
    }

    const lista = achados
        .map(x => ({ ...x, mostrados: qualidadeFiltro === 'todos' ? x.problemas.filter(importa) : x.problemas.filter(p => p.tipo === qualidadeFiltro) }))
        .filter(x => x.mostrados.length)
        .sort((a, b) => String(a.item.TITULO).localeCompare(String(b.item.TITULO), 'pt-BR'));

    if (!lista.length) return;

    const tabela = el('table', 'viz-tabela');
    const cab = el('tr');
    ['Obra', 'Formato', 'Problemas', ''].forEach(c => cab.append(el('th', '', c)));
    tabela.append(cab);
    lista.slice(0, qualidadeLimite).forEach(x => {
        const tr = el('tr');
        const td = el('td', 'viz-quebra');
        td.append(...x.mostrados.flatMap((p, i) => i ? [document.createElement('br'), document.createTextNode(p.msg)] : [document.createTextNode(p.msg)]));
        const acao = el('td');
        const editar = el('button', 'viz-alternar', 'Editar');
        editar.type = 'button';
        editar.setAttribute('aria-label', `Editar ${x.item.TITULO}`);
        editar.addEventListener('click', () => abrirModalEditar(x.item));
        acao.append(editar);
        tr.append(el('td', '', x.item.TITULO), el('td', '', x.item.FORMATO || ''), td, acao);
        tabela.append(tr);
    });
    const rolagem = el('div', 'viz-rolagem');
    rolagem.append(tabela);
    alvo.append(rolagem);

    if (lista.length > qualidadeLimite) {
        const mais = el('button', 'viz-alternar', `Mostrar mais (${numero(lista.length - qualidadeLimite)} restantes)`);
        mais.type = 'button';
        mais.addEventListener('click', () => { qualidadeLimite += 50; renderizarQualidade(qualidadeDados); });
        alvo.append(mais);
    }
}

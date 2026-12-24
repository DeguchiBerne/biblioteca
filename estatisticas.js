// Estatísticas do painel admin: gráficos em HTML/CSS, sem biblioteca.
// Depende de common.js (contarAdquiridos). Textos vindos da planilha entram sempre via textContent.

const el = (tag, classe, texto) => {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
};

const numero = n => n.toLocaleString('pt-BR');
const reais = n => 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reaisCompacto = n => n >= 1000
    ? 'R$ ' + (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil'
    : 'R$ ' + Math.round(n).toLocaleString('pt-BR');

// Mesma regra usada nas métricas do topo do painel
function quantidadeDe(item) {
    return item.QUANTIDADE ? (parseInt(item.QUANTIDADE) || 1) : (contarAdquiridos(item.ADQUIRIDO) || 1);
}

// CUSTO é o total pago pela obra/coleção, não o preço de cada volume
function investimentoDe(item) {
    const custo = item.CUSTO ? item.CUSTO.toString().replace('R$', '').trim().replace(',', '.') : '0';
    return parseFloat(custo) || 0;
}

// ---- Dica (tooltip): uma só para todos os gráficos; mesmo conteúdo no hover e no foco ----
let dica = null;
function mostrarDica(linha, x, y) {
    dica = dica || document.body.appendChild(el('div', 'viz-dica'));
    dica.replaceChildren(el('strong', '', linha.valorTexto), el('span', '', linha.rotulo));
    if (linha.detalhe) dica.append(el('span', '', linha.detalhe));
    dica.hidden = false;
    dica.style.left = Math.max(8, Math.min(x + 12, window.innerWidth - dica.offsetWidth - 8)) + 'px';
    dica.style.top = Math.max(8, Math.min(y + 12, window.innerHeight - dica.offsetHeight - 8)) + 'px';
}
const esconderDica = () => { if (dica) dica.hidden = true; };

function ligarDica(alvo, linha) {
    alvo.tabIndex = 0;
    alvo.setAttribute('role', 'img');
    alvo.setAttribute('aria-label', `${linha.rotulo}: ${linha.valorTexto}` + (linha.detalhe ? `, ${linha.detalhe}` : ''));
    alvo.addEventListener('pointermove', e => mostrarDica(linha, e.clientX, e.clientY));
    alvo.addEventListener('pointerleave', esconderDica);
    alvo.addEventListener('focus', () => { const r = alvo.getBoundingClientRect(); mostrarDica(linha, r.left + r.width / 2, r.top); });
    alvo.addEventListener('blur', esconderDica);
}

// ---- Formas ----
function barrasHorizontais(linhas) {
    const maximo = Math.max(...linhas.map(l => l.valor));
    const caixa = el('div', 'viz-barras');
    linhas.forEach(l => {
        const linha = el('div', 'viz-linha');
        const rotulo = el('span', 'viz-rotulo', l.rotulo);
        rotulo.title = l.rotulo;
        const barra = el('span', 'viz-barra');
        barra.style.width = (l.valor > 0 ? Math.max(l.valor / maximo * 80, 1) : 0) + '%'; // 20% livre para o valor
        barra.style.background = l.cor;
        const trilho = el('div', 'viz-trilho');
        trilho.append(barra, el('span', 'viz-valor', l.valorTexto));
        linha.append(rotulo, trilho);
        ligarDica(linha, l);
        caixa.append(linha);
    });
    return caixa;
}

// Maior valor "redondo" (1, 2, 2,5, 5 x 10^k) que cobre o máximo, para o eixo
function limiteRedondo(m) {
    const exp = Math.pow(10, Math.floor(Math.log10(m)));
    const f = m / exp;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * exp;
}

function colunasVerticais(linhas, formatarEixo) {
    const maximo = Math.max(...linhas.map(l => l.valor));
    const topo = limiteRedondo(maximo);
    const caixa = el('div', 'viz-colunas');

    const eixoY = el('div', 'viz-eixo-y');
    const area = el('div', 'viz-area');
    [0, 0.5, 1].forEach(f => {
        const tick = el('span', 'viz-tick', formatarEixo(topo * f));
        tick.style.bottom = f * 100 + '%';
        eixoY.append(tick);
        if (f > 0) {
            const g = el('div', 'viz-grid');
            g.style.bottom = f * 100 + '%';
            area.append(g);
        }
    });

    const cols = el('div', 'viz-cols');
    const x = el('div', 'viz-x');
    const indiceMax = linhas.findIndex(l => l.valor === maximo);
    linhas.forEach((l, i) => {
        const col = el('div', 'viz-col');
        const altura = l.valor / topo * 100;
        const barra = el('span', 'viz-barra');
        barra.style.height = altura + '%';
        barra.style.background = l.cor;
        col.append(barra);
        if (i === indiceMax) { // rótulo só no maior; o resto fica no eixo e na dica
            const rotuloTopo = el('span', 'viz-topo', l.valorTexto);
            rotuloTopo.style.bottom = `calc(${altura}% + 3px)`;
            col.append(rotuloTopo);
        }
        ligarDica(col, l);
        cols.append(col);
        // Com muitas colunas, rotula uma sim, uma não (a dica e a tabela têm todas)
        x.append(el('span', '', linhas.length > 8 && i % 2 ? '' : l.rotulo));
    });
    area.append(cols);
    caixa.append(eixoY, area, x);
    return caixa;
}

function tabelaDe(linhas, cabecalho) {
    const t = el('table', 'viz-tabela');
    const cab = el('tr');
    cabecalho.forEach(c => cab.append(el('th', '', c)));
    t.append(cab);
    linhas.forEach(l => {
        const tr = el('tr');
        [l.rotulo, l.valorTexto, l.detalhe || ''].forEach(v => tr.append(el('td', '', v)));
        t.append(tr);
    });
    return t;
}

function criarGrafico({ titulo, nota, tipo, linhas, formatarEixo, vazio, cabecalhoTabela, largo }) {
    const fig = el('figure', 'viz-cartao' + (largo ? ' viz-largo' : ''));
    const cab = el('div', 'viz-cab');
    cab.append(el('h3', 'viz-titulo', titulo));
    fig.append(cab);
    if (nota) fig.append(el('p', 'viz-nota', nota));
    if (!linhas.length) {
        fig.append(el('p', 'viz-vazio', vazio));
        return fig;
    }
    const grafico = tipo === 'colunas' ? colunasVerticais(linhas, formatarEixo) : barrasHorizontais(linhas);
    const tabela = tabelaDe(linhas, cabecalhoTabela);
    tabela.hidden = true;
    const botao = el('button', 'viz-alternar', 'Ver como tabela');
    botao.type = 'button';
    botao.setAttribute('aria-pressed', 'false');
    botao.addEventListener('click', () => {
        const mostrarTabela = tabela.hidden;
        tabela.hidden = !mostrarTabela;
        grafico.hidden = mostrarTabela;
        botao.textContent = mostrarTabela ? 'Ver como gráfico' : 'Ver como tabela';
        botao.setAttribute('aria-pressed', String(mostrarTabela));
        esconderDica();
    });
    cab.append(botao);
    fig.append(grafico, tabela);
    return fig;
}

function criarTile(rotulo, valor, sub) {
    const t = el('div', 'viz-tile');
    t.append(el('div', 'viz-tile-rotulo', rotulo), el('div', 'viz-tile-valor', valor), el('div', 'viz-tile-sub', sub));
    return t;
}

// ---- Montagem ----
function renderizarEstatisticas(dados) {
    const alvo = document.getElementById('estatisticasConteudo');
    if (!alvo) return;
    alvo.classList.add('viz');
    alvo.replaceChildren();

    const total = dados.length;
    const pct = item => parseInt(item.PORCENTAGEM) || 0;
    const semAdquirido = item => String(item.ADQUIRIDO ?? '').trim() === '';

    // Cartões de resumo
    const completas = dados.filter(i => pct(i) >= 100).length;
    const faltantes = dados.reduce((s, i) => s + contarAdquiridos(i.FALTANTE), 0);
    const investido = dados.reduce((s, i) => s + investimentoDe(i), 0);
    const tiles = el('div', 'viz-tiles');
    tiles.append(
        criarTile('Coleções completas', numero(completas), `de ${numero(total)} obras (${total ? Math.round(completas / total * 100) : 0}%)`),
        criarTile('Volumes faltantes', numero(faltantes), 'soma do campo Faltante'),
        criarTile('Investimento médio por obra', total ? reais(investido / total) : reais(0), `total ${reais(investido)}`)
    );
    alvo.append(tiles);

    const grade = el('div', 'viz-grade');

    // 1) Obras por formato: nominal, ordenado por tamanho, uma cor só (+ "Outros" em cinza)
    const porFormato = new Map();
    dados.forEach(i => {
        const f = (i.FORMATO || '').toString().trim() || 'Indefinido';
        const a = porFormato.get(f) || { obras: 0, volumes: 0 };
        a.obras += 1;
        a.volumes += quantidadeDe(i);
        porFormato.set(f, a);
    });
    const ordenados = [...porFormato].sort((a, b) => b[1].obras - a[1].obras);
    const LIMITE = 7;
    const principais = ordenados.slice(0, LIMITE).map(([f, a]) => ({ rotulo: f, ...a, cor: 'var(--series-1)' }));
    const resto = ordenados.slice(LIMITE);
    if (resto.length) {
        principais.push({
            rotulo: `Outros (${resto.length} formatos)`,
            obras: resto.reduce((s, [, a]) => s + a.obras, 0),
            volumes: resto.reduce((s, [, a]) => s + a.volumes, 0),
            cor: 'var(--outros)'
        });
    }
    grade.append(criarGrafico({
        titulo: 'Obras por formato',
        nota: 'Quantidade de obras cadastradas em cada formato',
        tipo: 'barras',
        linhas: principais.map(p => ({ rotulo: p.rotulo, valor: p.obras, valorTexto: numero(p.obras), detalhe: `${numero(p.volumes)} volume(s)`, cor: p.cor })),
        vazio: 'Nenhuma obra cadastrada.',
        cabecalhoTabela: ['Formato', 'Obras', 'Volumes']
    }));

    // 2) Completude: categorias ordenadas -> rampa ordinal de um só tom
    const faixas = [
        { rotulo: '100% (completas)', teste: p => p >= 100, cor: 'var(--ord-4)' },
        { rotulo: '50% a 99%', teste: p => p >= 50 && p < 100, cor: 'var(--ord-3)' },
        { rotulo: '1% a 49%', teste: p => p >= 1 && p < 50, cor: 'var(--ord-2)' },
        { rotulo: '0% ou sem total informado', teste: p => p < 1, cor: 'var(--ord-1)' },
        { rotulo: 'Adquirido não informado', cor: 'var(--outros)' }
    ];
    grade.append(criarGrafico({
        titulo: 'Completude das coleções',
        nota: 'Obras por faixa de porcentagem de volumes adquiridos',
        tipo: 'barras',
        linhas: total ? faixas.map(f => {
            const n = dados.filter(i => f.teste ? !semAdquirido(i) && f.teste(pct(i)) : semAdquirido(i)).length;
            return { rotulo: f.rotulo, valor: n, valorTexto: numero(n), detalhe: `${Math.round(n / total * 100)}% das obras`, cor: f.cor };
        }) : [],
        vazio: 'Nenhuma obra cadastrada.',
        cabecalhoTabela: ['Faixa', 'Obras', 'Participação']
    }));

    // 3) Investimento por ano (campo Ano); com muitos anos, agrupa por década
    const comAno = dados.map(i => ({ ano: parseInt((String(i.ANO || '').match(/\d{4}/) || [])[0]), valor: investimentoDe(i) }))
        .filter(x => x.ano && x.valor > 0);
    const anos = new Set(comAno.map(x => x.ano));
    const porDecada = anos.size > 14;
    const grupos = new Map();
    comAno.forEach(x => {
        const k = porDecada ? Math.floor(x.ano / 10) * 10 : x.ano;
        const g = grupos.get(k) || { valor: 0, obras: 0 };
        g.valor += x.valor;
        g.obras += 1;
        grupos.set(k, g);
    });
    const semAno = dados.filter(i => investimentoDe(i) > 0).length - comAno.length;
    grade.append(criarGrafico({
        titulo: porDecada ? 'Investimento por década' : 'Investimento por ano',
        nota: 'Custo × volumes adquiridos, agrupado pelo campo Ano' + (semAno > 0 ? ` (${semAno} obra(s) sem ano válido ficam de fora)` : ''),
        tipo: 'colunas',
        largo: true,
        linhas: [...grupos].sort((a, b) => a[0] - b[0]).map(([k, g]) => ({
            rotulo: porDecada ? `${k}s` : String(k), valor: g.valor, valorTexto: reais(g.valor),
            detalhe: `${numero(g.obras)} obra(s)`, cor: 'var(--series-1)'
        })),
        formatarEixo: reaisCompacto,
        vazio: 'Preencha os campos Ano e Custo para ver este gráfico.',
        cabecalhoTabela: [porDecada ? 'Década' : 'Ano', 'Investimento', 'Obras']
    }));

    alvo.append(grade);
}

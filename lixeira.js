// Lixeira do painel admin: lista as obras excluídas e restaura.
// Depende de common.js (postar, obterSenha) e estatisticas.js (el). Textos entram via textContent.

async function carregarLixeira() {
    const alvo = document.getElementById('lixeiraConteudo');
    const senha = await obterSenha('Ver a lixeira');
    if (!senha) return;
    alvo.classList.add('viz');
    alvo.replaceChildren(el('p', 'viz-vazio', 'Carregando...'));

    let resposta;
    try {
        resposta = await postar({ acao: 'listarLixeira', senha });
    } catch (e) {
        alvo.replaceChildren(el('p', 'viz-vazio', 'Não foi possível conectar com a API.'));
        return;
    }
    if (!resposta.sucesso) {
        alvo.replaceChildren(el('p', 'viz-vazio', resposta.mensagem || resposta.erro || 'Erro ao abrir a lixeira.'));
        return;
    }
    if (!resposta.dados.length) {
        alvo.replaceChildren(el('p', 'viz-vazio', 'A lixeira está vazia.'));
        return;
    }

    const tabela = el('table', 'viz-tabela');
    const cab = el('tr');
    ['Obra', 'Formato', 'Ano', 'Excluída em', ''].forEach(c => cab.append(el('th', '', c)));
    tabela.append(cab);
    resposta.dados.reverse().forEach(obra => { // mais recentes primeiro
        const tr = el('tr');
        const acao = el('td');
        const botao = el('button', 'viz-alternar', 'Restaurar');
        botao.type = 'button';
        botao.setAttribute('aria-label', `Restaurar ${obra.TITULO}`);
        botao.addEventListener('click', () => restaurarObra(obra, botao));
        acao.append(botao);
        tr.append(el('td', '', obra.TITULO), el('td', '', obra.FORMATO), el('td', '', obra.ANO), el('td', '', obra['Data de Exclusão']), acao);
        tabela.append(tr);
    });
    const rolagem = el('div', 'viz-rolagem');
    rolagem.append(tabela);
    alvo.replaceChildren(rolagem);
}

async function restaurarObra(obra, botao) {
    const senha = await obterSenha('Restaurar obra');
    if (!senha) return;
    botao.disabled = true;
    try {
        const resposta = await postar({ acao: 'restaurar', original: obra, senha });
        alert(resposta.mensagem || resposta.erro);
        if (resposta.sucesso) {
            carregarDados(false);
            carregarLixeira();
        }
    } catch (e) {
        alert('Erro ao conectar com a API.');
    } finally {
        botao.disabled = false;
    }
}

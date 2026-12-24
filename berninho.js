// Berninho: o ajudante que fica no canto da tela. A roupa segue o tema da página (temas.css).
// Para mudar o que ele diz, edite FALAS_BERNINHO.
const FALAS_BERNINHO = {
    biblioteca: {
        ola: 'Saudações, nobre visitante! Sou o Berninho, guardião destes livros. Em que posso ajudar?',
        menu: 'Em que posso ajudar, nobre leitor?',
        chegada: 'Bem-vindo à ala dos livros! Troquei até de roupa para a ocasião.',
        vazio: 'Procurei até no porão e não achei nada. Quer que eu limpe a busca?',
        fatos: [
            'Na Idade Média, muitas bibliotecas prendiam os livros à estante com correntes, para ninguém levar embora.',
            'Antes da imprensa, os monges copiavam os livros à mão. Uma Bíblia inteira podia levar mais de um ano!',
            'Por muito tempo os livros foram guardados com a lombada virada para dentro da estante.',
            'A palavra "livro" vem do latim "liber", nome da casca interna das árvores, onde já se escreveu.'
        ]
    },
    banca: {
        ola: 'E aí, beleza? Eu sou o Berninho, o dono do pedaço! Quer uma mão para explorar a banca?',
        menu: 'Manda aí! O que você quer fazer?',
        chegada: 'Chegamos na banca! Aperte o play, que aqui é só gibi.',
        vazio: 'Putz, game over! Não achei nada com isso. Quer que eu limpe a busca?',
        fatos: [
            '"Gibi" era o nome de uma revista lançada no Brasil em 1939. Ela fez tanto sucesso que virou apelido de todo quadrinho!',
            'O Superman estreou em 1938, na revista Action Comics nº 1.',
            'O Batman apareceu pela primeira vez em 1939, na Detective Comics nº 27.',
            'O Homem-Aranha estreou em 1962, na Amazing Fantasy nº 15, justamente a última edição da revista.',
            'X-Men nº 1, de 1991, vendeu cerca de 8 milhões de exemplares. É o recorde de um gibi americano!',
            'A primeira revista da Mônica chegou às bancas em 1970.'
        ]
    }
};

// Curiosidades tiradas do próprio acervo (itens com as chaves em minúsculas)
function curiosidadesDoAcervo(lista) {
    if (!lista.length) return [];
    const livros = lista.filter(o => normalizar(o.formato) === 'livro').length;
    const edicoes = lista.reduce((soma, o) => soma + numerosDe(o.adquirido).length, 0);
    const familia = lista.filter(o => !normalizar(o['estilo literário']).includes('erotic'));
    const maiores = familia.map(o => [String(o.titulo).trim(), numerosDe(o.adquirido).length])
        .filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const estilos = {};
    familia.forEach(o => { const e = String(o['estilo literário'] || '').trim(); if (e) estilos[e] = (estilos[e] || 0) + 1; });
    const [estilo] = Object.entries(estilos).sort((a, b) => b[1] - a[1]);
    const fatos = [`O acervo do Berne tem ${lista.length} obras: ${lista.length - livros} de quadrinhos e ${livros} livro${livros === 1 ? '' : 's'}.`];
    if (edicoes > lista.length) fatos.push(`Contando cada número das coleções, são ${edicoes} edições na estante!`);
    maiores.forEach(([titulo, n], i) => fatos.push(`${i ? 'Uma das maiores coleções' : 'A maior coleção'} daqui é "${titulo}", com ${n} edições.`));
    if (estilo) fatos.push(`O estilo que mais aparece por aqui é "${estilo[0]}", com ${estilo[1]} obras.`);
    return fatos;
}

let avisarSemResultado = () => {}; // o acervo chama a cada busca

(function iniciarBerninho() {
    if (typeof document === 'undefined') return; // teste no Node
    const noAcervo = !!document.getElementById('searchInput');
    const lembrar = (chave, valor) => { try { localStorage.setItem(chave, valor); } catch (e) { /* sem espaço: só não lembra */ } };
    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');

    const raiz = document.createElement('aside');
    raiz.className = 'berninho';
    raiz.setAttribute('aria-label', 'Berninho, o ajudante');
    raiz.innerHTML = `
        <div class="berninho-balao painel" hidden>
            <button type="button" class="berninho-fechar" aria-label="Fechar o balão">✕</button>
            <p role="status"></p>
            <div class="berninho-opcoes"></div>
        </div>
        <button type="button" class="berninho-corpo" aria-expanded="false"></button>`;
    document.body.append(raiz);
    const balao = raiz.querySelector('.berninho-balao'), texto = raiz.querySelector('p');
    const opcoes = raiz.querySelector('.berninho-opcoes'), corpo = raiz.querySelector('.berninho-corpo');

    const tema = () => (raiz.closest('.tema-banca, .tema-biblioteca') || document.body).classList.contains('tema-banca') ? 'banca' : 'biblioteca';
    const falas = () => FALAS_BERNINHO[tema()];

    // Movimentos, na ordem das linhas da imagem: 36 quadros cada, todos começando com ele em pé
    const MOVIMENTOS = ['parado', 'falando', 'festa', 'enrolar'];
    let quadros, sono, dormindo = false, despertando = false, proximo;
    function mover(nome, { vezes = 1, volta = false, depois = null } = {}) {
        if (quadros) quadros.cancel();
        corpo.style.backgroundPositionY = MOVIMENTOS.indexOf(nome) * 100 / 3 + '%';
        if (semMovimento.matches) { corpo.style.backgroundPositionX = nome === 'enrolar' ? '100%' : '0%'; return; }
        quadros = corpo.animate({ backgroundPositionX: ['0%', '100%'] }, {
            duration: volta ? 1200 : 3000, iterations: vezes, direction: volta ? 'reverse' : 'normal', easing: 'steps(36, jump-none)', fill: 'forwards'
        });
        quadros.onfinish = depois;
    }
    const ficarParado = () => mover('parado', { vezes: 4, depois: () => mover('festa', { depois: ficarParado }) });
    function animar(nome, mensagem = '') {
        const falarUmPouco = () => mover('falando', { vezes: Math.ceil(mensagem.length / 45) || 1, depois: ficarParado });
        proximo = nome === 'parado' ? ficarParado : nome === 'festa' ? () => mover('festa', { depois: falarUmPouco }) : falarUmPouco;
        if (dormindo && !semMovimento.matches) { // desenrola antes de fazer o que foi pedido
            despertando = true;
            mover('enrolar', { volta: true, depois: () => { despertando = false; proximo(); } });
        } else if (!despertando) proximo();
        dormindo = false;
        raiz.classList.remove('berninho-dormindo');
    }
    function dormir() {
        if (!balao.hidden || quieto()) return;
        dormindo = true;
        raiz.classList.add('berninho-dormindo');
        mover('enrolar');
    }
    function acordar() {
        clearTimeout(sono);
        sono = setTimeout(dormir, 25000);
    }

    // botoes: [[rótulo, ação], ...]
    function falar(mensagem, botoes = [], nome = 'falando') {
        const tinhaFoco = opcoes.contains(document.activeElement);
        texto.textContent = mensagem;
        opcoes.replaceChildren(...botoes.map(([rotulo, acao]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'botao';
            b.textContent = rotulo;
            b.addEventListener('click', acao);
            return b;
        }));
        balao.hidden = false;
        corpo.setAttribute('aria-expanded', 'true');
        if (tinhaFoco) (opcoes.querySelector('button') || corpo).focus({ preventScroll: true });
        animar(nome, mensagem);
        acordar();
    }
    function calar() {
        const tinhaFoco = balao.contains(document.activeElement);
        balao.hidden = true;
        corpo.setAttribute('aria-expanded', 'false');
        if (tinhaFoco) corpo.focus({ preventScroll: true });
        animar('parado');
        acordar();
    }

    const VOLTAR = ['Outra ajuda', () => menu()];
    function mostrar(seletor, mensagem, botoes = [VOLTAR]) {
        const alvo = document.querySelector(seletor);
        falar(mensagem, botoes);
        if (!alvo) return;
        alvo.scrollIntoView({ block: 'center', behavior: semMovimento.matches ? 'auto' : 'smooth' });
        alvo.classList.add('berninho-alvo');
        setTimeout(() => alvo.classList.remove('berninho-alvo'), 4000);
    }

    function acervo() {
        if (typeof colecao !== 'undefined') return colecao;
        try { // na entrada, usa a lista guardada da última visita
            return JSON.parse(localStorage.getItem('acervoCache')).map(o => Object.fromEntries(Object.entries(o).map(([c, v]) => [c.trim().toLowerCase(), v])));
        } catch (e) { return []; }
    }
    let contados = [];
    function curiosidade() {
        const todos = [...falas().fatos, ...curiosidadesDoAcervo(acervo())];
        let novos = todos.filter(f => !contados.includes(f));
        if (!novos.length) { contados = []; novos = todos; }
        const fato = novos[Math.floor(Math.random() * novos.length)];
        contados.push(fato);
        falar(fato, [['Conte outra', curiosidade], VOLTAR], 'festa');
    }

    function menu() {
        const ajuda = noAcervo ? [
            ['Como eu busco?', () => {
                mostrar('#searchInput', 'Escreva aqui o título, o estilo ou a edição. Nem precisa de acento! Os botões logo abaixo filtram por formato.',
                    [['Quero buscar', () => { calar(); document.getElementById('searchInput').focus(); }], VOLTAR]);
            }],
            ['O que são as salas?', () => mostrar('#salas', 'Cada sala junta as obras de um tema, como Gotham City ou a Cripta do Terror. Clique em uma para entrar.')],
            ['Como vejo uma obra?', () => mostrar('.movel', 'Clique em uma obra para tirá-la da estante. Nas coleções, aparece um álbum com a capa de cada número.')],
            ['Me surpreenda', () => { calar(); surpreender(); }]
        ] : [
            ['Que porta eu escolho?', () => mostrar('main .grid', 'À Biblioteca Antiga vão os livros. Na Banca & Fliperama ficam os quadrinhos. Dá para trocar de lado quando quiser!')],
            ['Quem é você?', () => falar('Sou um berne, ué! O mascote do Berne. Moro nesta coleção e só devoro histórias.', [VOLTAR])]
        ];
        falar(falas().menu, [...ajuda, ['Conte uma curiosidade', curiosidade], ['Esconder o Berninho', esconder]]);
    }

    function pintarCorpo() {
        const escondido = raiz.classList.contains('berninho-escondido');
        corpo.setAttribute('aria-label', escondido ? 'Chamar o Berninho' : 'Berninho: pedir ajuda');
        corpo.title = corpo.getAttribute('aria-label');
    }
    function esconder() {
        calar();
        if (quadros) quadros.cancel();
        despertando = false;
        raiz.classList.add('berninho-escondido');
        lembrar('berninhoEscondido', '1');
        pintarCorpo();
    }

    corpo.addEventListener('click', () => {
        if (raiz.classList.contains('berninho-escondido')) {
            raiz.classList.remove('berninho-escondido');
            lembrar('berninhoEscondido', '');
            pintarCorpo();
            menu();
        } else if (balao.hidden) menu(); else calar();
    });
    ['mouseenter', 'focus'].forEach(evento => corpo.addEventListener(evento, () => { if (dormindo) { animar('parado'); acordar(); } }));
    raiz.querySelector('.berninho-fechar').addEventListener('click', calar);
    raiz.addEventListener('keydown', e => { if (e.key === 'Escape' && !balao.hidden) calar(); });

    // Na entrada, ele veste a roupa da porta em que o visitante está
    document.querySelectorAll('.porta').forEach(porta => ['mouseenter', 'focus'].forEach(evento => porta.addEventListener(evento, () => {
        const banca = porta.classList.contains('tema-banca');
        raiz.classList.toggle('tema-banca', banca);
        raiz.classList.toggle('tema-biblioteca', !banca);
    })));

    const quieto = () => raiz.classList.contains('berninho-escondido');
    let vazio = false;
    avisarSemResultado = semNada => {
        if (semNada && !vazio && !quieto()) falar(falas().vazio, [['Limpar a busca', () => {
            document.getElementById('searchInput').value = '';
            calar();
            entrarNaSala('');
        }], VOLTAR]);
        else if (!semNada && vazio && !quieto()) calar();
        vazio = semNada;
    };

    // Ao trocar de ala no acervo, comenta uma vez por visita
    if (noAcervo) {
        let anterior = tema();
        new MutationObserver(() => {
            if (tema() === anterior) return;
            anterior = tema();
            if (!pronto || quieto() || !balao.hidden || sessionStorage.getItem('berninhoTrocou')) return;
            sessionStorage.setItem('berninhoTrocou', '1');
            falar(falas().chegada, [VOLTAR], 'festa');
        }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    let visto = '', pronto = false;
    try { visto = localStorage.getItem('berninhoVisto'); if (localStorage.getItem('berninhoEscondido')) raiz.classList.add('berninho-escondido'); } catch (e) { /* sem armazenamento: trata como primeira visita */ }
    if (!quieto()) animar('parado');
    pintarCorpo();
    acordar();
    // Só puxa conversa sozinho na primeira visita; depois espera ser chamado
    setTimeout(() => {
        pronto = true;
        if (visto || quieto() || !balao.hidden || document.querySelector('#modalDetalhes:not(.hidden)')) return;
        lembrar('berninhoVisto', '1');
        falar(falas().ola, [['Quero ajuda', () => menu()], ['Agora não', calar]]);
    }, 1800);
})();

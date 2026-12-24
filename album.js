// Álbum do painel: uma foto por edição da coleção. Depende de common.js, estatisticas.js (el) e comprimirImagem (admin.html).

function abrirAlbum(item) {
    const numeros = numerosDe(item.ADQUIRIDO);
    const dlg = el('dialog', 'tema-banca rounded-xl border border-purple-900/50 bg-slate-900 text-purple-100 p-5 shadow-2xl backdrop:bg-black/70 max-w-4xl w-full');
    dlg.setAttribute('aria-label', `Álbum de ${item.TITULO}`);
    const arquivos = el('input', 'hidden');
    arquivos.type = 'file';
    arquivos.accept = 'image/*';
    arquivos.multiple = true;
    const botao = (texto, acao, classe = 'px-4 py-2 bg-purple-700 hover:bg-purple-600 text-white rounded font-semibold text-xs disabled:opacity-50') => {
        const b = el('button', classe, texto);
        b.type = 'button';
        b.addEventListener('click', acao);
        return b;
    };
    const minha = numero => fotos[item.CODIGO]?.[numero];
    const vazios = () => numeros.filter(n => !minha(n));

    let primeiro = ''; // espaço clicado; vazio = começar no primeiro sem foto
    let enviando = false;
    const escolher = numero => { primeiro = numero; arquivos.value = ''; arquivos.click(); };
    const varias = botao('Enviar várias fotos', () => escolher(''));
    const fechar = botao('Fechar', () => dlg.close(), 'px-4 py-2 bg-slate-800 hover:bg-slate-700 text-purple-300 rounded font-semibold text-xs');
    const aviso = el('p', 'text-xs text-amber-300 min-h-[1rem] my-2');
    aviso.setAttribute('role', 'status');
    const grade = el('div', 'album max-h-[60vh] overflow-y-auto');

    function desenhar() {
        grade.replaceChildren(...numeros.map(numero => {
            const espaco = el('div', 'text-center');
            const url = fotoDa(item.CODIGO, item.TITULO, numero);
            const b = botao('', () => escolher(numero), 'album-espaco');
            b.disabled = enviando;
            b.setAttribute('aria-label', `${minha(numero) ? 'Trocar' : 'Enviar'} a foto da edição ${numero}`);
            if (url) {
                const img = el('img');
                img.src = miniatura(url);
                img.alt = '';
                img.loading = 'lazy';
                b.append(img);
            } else b.append(el('span', '', '+'));
            espaco.append(b, el('span', 'block text-[11px]', `nº ${numero}${url && !minha(numero) ? ' (internet)' : ''}`));
            if (minha(numero)) {
                const tirar = botao('Remover', () => remover(numero), 'text-[11px] text-rose-300 underline');
                tirar.setAttribute('aria-label', `Remover a foto da edição ${numero}`);
                tirar.disabled = enviando;
                espaco.append(tirar);
            }
            return espaco;
        }));
        varias.disabled = fechar.disabled = enviando;
    }

    async function remover(numero) {
        if (!confirm(`Remover do álbum a foto da edição ${numero}?`)) return;
        const senha = await obterSenha('Remover foto');
        if (!senha) return;
        try {
            const r = await postar({ acao: 'removerFoto', codigo: item.CODIGO, numero, senha });
            if (!r.sucesso) throw new Error(r.erro || r.mensagem);
            delete fotos[item.CODIGO][numero];
            guardarFotos();
            aviso.innerText = `Foto da edição ${numero} removida.`;
        } catch (e) { aviso.innerText = 'Não removi a foto: ' + e.message; }
        desenhar();
    }

    // Em ordem de nome (a câmera numera em sequência): a primeira vai para o espaço clicado, as outras para os vazios seguintes
    arquivos.addEventListener('change', async () => {
        const lista = [...arquivos.files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
        const alvos = primeiro
            ? [primeiro, ...numeros.slice(numeros.indexOf(primeiro) + 1).filter(n => !minha(n))]
            : vazios();
        const total = Math.min(lista.length, alvos.length);
        const senha = total && await obterSenha('Enviar fotos');
        if (!senha) { if (!total) aviso.innerText = 'Todos os espaços já têm foto. Clique em um deles para trocar.'; return; }

        enviando = true;
        desenhar();
        let enviadas = 0, erro = '';
        for (; enviadas < total; enviadas++) {
            const numero = alvos[enviadas];
            aviso.innerText = `Enviando ${enviadas + 1} de ${total} (nº ${numero})...`;
            try {
                const imagemBase64 = (await comprimirImagem(lista[enviadas], 500, 0.85)).split(',')[1];
                const r = await postar({ acao: 'salvarFoto', codigo: item.CODIGO, numero, imagemBase64, senha });
                if (!r.sucesso) throw new Error(r.erro || r.mensagem);
                (fotos[item.CODIGO] ??= {})[numero] = r.url;
                guardarFotos();
                desenhar();
            } catch (e) {
                erro = ` Parei no nº ${numero}: ${e.message || 'não consegui abrir a imagem'}. As anteriores estão salvas.`;
                break;
            }
        }
        enviando = false;
        const sobras = lista.length - total;
        aviso.innerText = `${enviadas} ${enviadas === 1 ? 'foto enviada' : 'fotos enviadas'}.${erro}${sobras ? ` ${sobras} sem espaço livre não foram enviadas.` : ''}`;
        desenhar();
    });

    dlg.addEventListener('cancel', e => { if (enviando) e.preventDefault(); });
    dlg.addEventListener('close', () => dlg.remove());
    const topo = el('div', 'flex flex-wrap gap-2');
    topo.append(varias, fechar);
    dlg.append(
        el('h2', 'text-lg font-bold text-purple-300', `Álbum: ${item.TITULO}`),
        el('p', 'text-xs text-purple-200 my-2', `${numeros.length} edições. Clique em um número para enviar ou trocar a foto dele, ou envie várias: elas preenchem os espaços vazios em ordem.`),
        topo, aviso, arquivos, grade);
    desenhar();
    document.body.append(dlg);
    dlg.showModal();
}

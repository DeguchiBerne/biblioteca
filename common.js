// Código compartilhado por acervo.html e admin.html
const API_URL = 'https://script.google.com/macros/s/AKfycbyxuYyKRAKJXYIGU-4tx8nq9i1C53QAKTgcvFzgMYhPgaf5UXEkPIGsfYmm1eGcq9oGiQ/exec';

// Escapa texto vindo da planilha antes de usar em innerHTML/atributos
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Conta volumes possuídos: "1-5,7" => 6; "único"/"completo" => 1; vazio => 0
function contarAdquiridos(adquirido) {
    const s = String(adquirido ?? '').trim().toLowerCase();
    if (!s) return 0;
    if (s === 'único' || s === 'completo' || s === '100%') return 1;
    let n = 0;
    s.split(',').forEach(parte => {
        parte = parte.trim();
        if (parte.includes('-')) {
            const [ini, fim] = parte.split('-').map(parseFloat);
            if (!isNaN(ini) && !isNaN(fim)) n += fim - ini + 1;
        } else if (!isNaN(parseFloat(parte))) {
            n += 1;
        }
    });
    return n;
}

// Números das edições que tenho: "1-3,7,extra" => ['1','2','3','7','extra']; vazio ou "único" => ['1']
function numerosDe(adquirido) {
    const s = String(adquirido ?? '').trim();
    if (!s || /^(único|completo|100%)$/i.test(s)) return ['1'];
    const numeros = [];
    s.split(',').map(parte => parte.trim()).filter(Boolean).forEach(parte => {
        const [, ini, fim] = (parte.match(/^(\d+)\s*-\s*(\d+)$/) || []).map(Number);
        if (fim >= ini && fim - ini < 1000) for (let n = ini; n <= fim; n++) numeros.push(String(n));
        else numeros.push(parte);
    });
    return [...new Set(numeros)];
}

// Pede a senha de admin num <dialog> com campo mascarado; guarda só na aba (sessionStorage)
function obterSenha(motivo) {
    const salva = sessionStorage.getItem('senhaAdmin');
    if (salva) return Promise.resolve(salva);
    return new Promise(resolve => {
        const dlg = document.createElement('dialog');
        dlg.className = 'rounded-xl border border-purple-900/50 bg-slate-900 text-purple-100 p-5 shadow-2xl backdrop:bg-black/70';
        dlg.innerHTML = `
            <form method="dialog" class="space-y-3 text-xs w-72">
                <label class="block text-purple-300 font-semibold">🔑 Senha de administrador
                    <span class="block font-normal text-purple-400/80 mt-0.5">${esc(motivo)}</span>
                    <input type="password" autocomplete="current-password" required class="mt-2 w-full px-3 py-2 bg-slate-950 border border-purple-900/60 rounded text-white focus:outline-none focus:border-purple-500">
                </label>
                <div class="flex justify-end gap-2">
                    <button type="button" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-purple-300 rounded font-semibold">Cancelar</button>
                    <button type="submit" value="ok" class="px-4 py-1.5 bg-purple-700 hover:bg-purple-600 text-white rounded font-semibold">Confirmar</button>
                </div>
            </form>`;
        dlg.querySelector('button[type=button]').onclick = () => dlg.close();
        dlg.addEventListener('close', () => {
            const v = dlg.returnValue === 'ok' ? dlg.querySelector('input').value.trim() : '';
            dlg.remove();
            if (v) sessionStorage.setItem('senhaAdmin', v);
            resolve(v || null);
        });
        document.body.appendChild(dlg);
        dlg.showModal();
    });
}

const limparSenha = () => sessionStorage.removeItem('senhaAdmin');

// Envia uma ação para a API (sempre com a senha nos dados) e devolve a resposta
async function postar(dados) {
    const res = await fetch(API_URL, { method: 'POST', redirect: 'follow', body: JSON.stringify(dados) });
    const resposta = await res.json();
    if (/^Acesso negado/.test(resposta.mensagem)) limparSenha(); // só pede de novo se a senha estava errada
    return resposta;
}

// Capas encontradas na internet (capas.json: título -> URL). A capa cadastrada na planilha sempre vence.
let capasDaInternet = {};
const capaDe = (titulo, capa) => String(capa || '').startsWith('http') ? capa : (capasDaInternet[String(titulo ?? '').trim()] || capa || '');
// Versão pequena (200px) da capa, nas lojas que oferecem; nas outras, a própria capa
const miniatura = url => String(url).replace(/(\.vtex(?:assets|img)\.com(?:\.br)?\/arquivos\/ids\/\d+)\//, '$1-200-auto/');
// Foto enviada pelo painel fica no Drive; qualquer outro endereço é imagem da internet.
const ehFotoReal = url => /^https:\/\/(lh\d+\.googleusercontent|drive\.google)\.com\//.test(url);
const seloCapa = url => !String(url || '').startsWith('http') ? '' : ehFotoReal(url)
    ? '<span class="absolute top-0 inset-x-0 rounded-t bg-emerald-800/90 text-white text-[11px] font-bold text-center py-1">Foto real do meu exemplar</span>'
    : '<span class="absolute top-0 inset-x-0 rounded-t bg-black/80 text-amber-300 text-[11px] font-bold text-center py-1">Imagem da internet, não é minha foto</span>';

// Fotos do álbum: { codigo da obra: { numero: url } }. Mostra as guardadas e atualiza em seguida.
let fotos = {};
const guardarFotos = () => { try { localStorage.setItem('fotosCache', JSON.stringify(fotos)); } catch (e) { /* cache cheio: segue sem */ } };
async function buscarFotos() {
    try { fotos = JSON.parse(localStorage.getItem('fotosCache')) || {}; } catch (e) { /* cache estragado: vale a rede */ }
    try {
        const resposta = await (await fetch(API_URL + '?fotos=1')).json();
        if (Array.isArray(resposta) || resposta.erro) return; // servidor antigo ou com erro
        fotos = resposta;
        guardarFotos();
    } catch (e) { console.warn('Fotos do álbum indisponíveis.', e); }
}
// Foto de uma edição: a minha ou, na falta dela, a da internet (capas.json, chave "Título#número")
const fotoDa = (codigo, titulo, numero) => fotos[codigo]?.[numero] || capasDaInternet[`${String(titulo ?? '').trim()}#${numero}`] || '';

async function listaPublica() {
    const resposta = await fetch(API_URL, { method: 'GET', redirect: 'follow' });
    if (!resposta.ok) throw new Error('Erro na resposta do servidor (Status: ' + resposta.status + ')');
    const bruto = await resposta.json();
    return Array.isArray(bruto) ? bruto : (bruto.dados || bruto.resultado || []);
}

async function listaCompleta() {
    const senha = await obterSenha('Abrir o painel');
    if (!senha) throw new Error('O painel só abre com a senha.');
    const resposta = await postar({ acao: 'listar', senha });
    if (!resposta.sucesso) throw new Error(resposta.mensagem || resposta.erro || 'Erro ao carregar o acervo.');
    return resposta.dados;
}

// Busca a lista de obras. Com cache, mostra a última resposta na hora (aoReceber(lista)) e
// chama aoReceber de novo só se a resposta nova for diferente. Sem cache, só chama com a resposta nova.
// Com comSenha (painel), traz também custo e observação, e a cópia guardada some ao fechar a aba.
async function buscarLista(aoReceber, usarCache = true, comSenha = false) {
    const CHAVE = comSenha ? 'acervoPainel' : 'acervoCache';
    const guarda = comSenha ? sessionStorage : localStorage;
    const guardado = usarCache ? guarda.getItem(CHAVE) : null;
    let mostrou = false;
    try { capasDaInternet = await (await fetch('capas.json')).json(); } catch (e) { /* sem o arquivo, vale só a planilha */ }
    if (guardado) {
        try { aoReceber(JSON.parse(guardado)); mostrou = true; } catch (e) { guarda.removeItem(CHAVE); }
    }
    try {
        const lista = await (comSenha ? listaCompleta() : listaPublica());
        const texto = JSON.stringify(lista);
        if (texto !== guardado) {
            try { guarda.setItem(CHAVE, texto); } catch (e) { /* cache cheio: segue sem */ }
            aoReceber(lista);
        }
    } catch (erro) {
        if (!mostrou) throw erro; // com cache na tela, a falha de rede é silenciosa
        console.warn('Falha ao atualizar; mantendo dados em cache.', erro);
    }
}

// Minúsculas e sem acentos, para busca ("sênhor" encontra "Senhor")
const normalizar = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Torna um elemento não-botão (ex.: lombada) acessível: foco por Tab, Enter/Espaço e rótulo
function tornarClicavel(el, rotulo) {
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', rotulo);
    el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
    });
}

// Modal acessível: role=dialog, foco vai para dentro ao abrir e volta ao gatilho ao fechar,
// Tab fica preso no modal e Esc fecha. O modal abre/fecha pela classe "hidden" (sem mudar quem abre).
function tornarModalAcessivel(id, fechar, rotulo) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', rotulo);
    const aberto = () => !modal.classList.contains('hidden');
    const focaveis = () => [...modal.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
        .filter(e => e.offsetParent !== null);
    let estavaAberto = false, gatilho = null;
    new MutationObserver(() => {
        if (aberto() === estavaAberto) return;
        estavaAberto = aberto();
        if (estavaAberto) {
            gatilho = document.activeElement;
            (focaveis()[0] || modal).focus();
        } else if (gatilho) {
            if (gatilho.isConnected) gatilho.focus();
            gatilho = null;
        }
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('keydown', e => {
        // Se outro <dialog> (ex.: senha) está por cima, o Esc e o Tab são dele
        if (!aberto() || document.querySelector('dialog[open]')) return;
        if (e.key === 'Escape') { fechar(); return; }
        if (e.key !== 'Tab') return;
        const itens = focaveis();
        if (!itens.length) return;
        const primeiro = itens[0], ultimo = itens[itens.length - 1];
        if (e.shiftKey && (document.activeElement === primeiro || !modal.contains(document.activeElement))) { e.preventDefault(); ultimo.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus(); }
    });
}

// Estado dos filtros na URL (ex.: acervo.html?q=naruto&formato=americano), para compartilhar e recarregar.
// Usa replaceState: não enche o histórico do navegador. Valores vazios ficam de fora.
const lerParametros = () => new URLSearchParams(location.search);
function gravarParametros(valores) {
    const p = new URLSearchParams();
    for (const [chave, valor] of Object.entries(valores)) {
        (Array.isArray(valor) ? valor : [valor]).forEach(v => { if (v !== '' && v !== null && v !== undefined) p.append(chave, v); });
    }
    const qs = p.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
}

// PWA: registra o service worker (só funciona em https ou localhost)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker não registrado:', e));
    });
}

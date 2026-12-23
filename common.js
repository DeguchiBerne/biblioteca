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

// Chamar quando o servidor recusar uma ação, para pedir a senha de novo
const limparSenha = () => sessionStorage.removeItem('senhaAdmin');

// Busca a lista de obras. Com cache, mostra a última resposta na hora (aoReceber(lista)) e
// chama aoReceber de novo só se a resposta nova for diferente. Sem cache, só chama com a resposta nova.
async function buscarLista(aoReceber, usarCache = true) {
    const CHAVE = 'acervoCache';
    const guardado = usarCache ? localStorage.getItem(CHAVE) : null;
    let mostrou = false;
    if (guardado) {
        try { aoReceber(JSON.parse(guardado)); mostrou = true; } catch (e) { localStorage.removeItem(CHAVE); }
    }
    try {
        const resposta = await fetch(API_URL, { method: 'GET', redirect: 'follow' });
        if (!resposta.ok) throw new Error('Erro na resposta do servidor (Status: ' + resposta.status + ')');
        const bruto = await resposta.json();
        const lista = Array.isArray(bruto) ? bruto : (bruto.dados || bruto.resultado || []);
        const texto = JSON.stringify(lista);
        if (texto !== guardado) {
            try { localStorage.setItem(CHAVE, texto); } catch (e) { /* cache cheio: segue sem */ }
            aoReceber(lista);
        }
    } catch (erro) {
        if (!mostrou) throw erro; // com cache na tela, a falha de rede é silenciosa
        console.warn('Falha ao atualizar; mantendo dados em cache.', erro);
    }
}

// Minúsculas e sem acentos, para busca ("sênhor" encontra "Senhor")
const normalizar = v => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

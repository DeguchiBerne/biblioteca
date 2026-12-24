// Testa os .gs com uma planilha de mentira: node appscript/testes.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');

class Aba {
    constructor(linhas) { this.l = linhas; }
    getDataRange() { return this.getRange(1, 1, this.getLastRow(), this.getLastColumn()); }
    getLastRow() { return this.l.length; }
    getLastColumn() { return Math.max(0, ...this.l.map(x => x.length)); }
    getRange(r, c, nr = 1, nc = 1) {
        const l = this.l;
        return {
            getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => l[r - 1 + i][c - 1 + j] ?? '')),
            setValues: v => v.forEach((x, i) => x.forEach((y, j) => { l[r - 1 + i][c - 1 + j] = y; })),
            setValue: v => { l[r - 1][c - 1] = v; },
            setNumberFormat() {}
        };
    }
    insertColumnAfter() {}
    insertRowAfter(n) { this.l.splice(n, 0, []); }
    appendRow(x) { this.l.push(x); }
    deleteRow(n) { this.l.splice(n - 1, 1); }
}

const CAB = ['TITULO', 'FORMATO', 'VOLUMES (TOTAIS)', 'EDICAO', 'ANO', 'CUSTO', 'ADQUIRIDO', 'FALTANTE', 'PORCENTAGEM', 'OBSERVACAO', 'CAPA', 'RARIDADE', 'ESTILO LITERÁRIO', 'EXTRA'];
const obra = (t, ano, custo, adq, tot) => [t, 'americano', tot, '', ano, custo, adq, '', '#NAME?', 'obs', 'capa.jpg', '', '', 'manter'];

function montar() {
    const abas = { biblioteca: new Aba([[...CAB], obra('Batman', 1990, 10, '1', '4'), obra('Batman', 2010, 20, '1-2', '1-8'), obra('Groo', 1990, 5.5, 1, 1)]) };
    const ss = { getSheetByName: n => abas[n] || null, getSheets: () => Object.values(abas), insertSheet: n => (abas[n] = new Aba([])) };
    let uuid = 0;
    const enviados = [];
    const ctx = vm.createContext({
        processarUploadDrive: (b64, nome, tipo, titulo) => { enviados.push(titulo); return 'https://foto/' + enviados.length; },
        SpreadsheetApp: { getActiveSpreadsheet: () => ss, flush() {} },
        PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'teste' }) },
        LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
        ContentService: { MimeType: {}, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
        Utilities: { formatDate: () => '23/12/2026 10:00:00', getUuid: () => String(++uuid).padStart(8, '0') + '-resto' }, Session: { getScriptTimeZone: () => '' }
    });
    for (const f of ['Codigo', 'Planilha', 'Lixeira', 'Calculos', 'Fotos']) vm.runInContext(fs.readFileSync(path.join(__dirname, f + '.gs'), 'utf8'), ctx);
    const post = (d, senha = 'teste') => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ senha, ...d }) } }).t);
    const listar = () => post({ acao: 'listar' }).dados;
    const publica = parameter => JSON.parse(ctx.doGet({ parameter }).t);
    return { abas, ctx, post, listar, publica, enviados };
}

let t = montar();
assert.equal(t.post({ acao: 'listar' }, 'errada').sucesso, false);
assert.equal(t.post({ acao: 'listar' }, null).sucesso, false);
assert.equal(t.post({ acao: 'listar' }).dados.length, 3);
assert.equal(t.listar()[0].CUSTO, 10);

// Lista pública: todas as obras, sem custo nem observação (com ou sem acento no cabeçalho)
assert.deepEqual(Object.keys(t.publica()[0]), [...CAB.filter(c => !['CUSTO', 'OBSERVACAO'].includes(c)), 'CODIGO']);
assert.equal(t.publica().length, 3);
t.abas.biblioteca.l[0][9] = ' Observação';
assert.equal('Observação' in t.publica()[0], false);
t = montar();

// Editar a segunda edição não toca na primeira e mantém capa e colunas desconhecidas
let o = t.listar()[1];
assert.equal(t.post({ original: o, tituloOriginal: 'Batman', titulo: 'Batman', volumes: '1-8', adquirido: '1-4', ano: 2010, custo: 20 }).sucesso, true);
assert.equal(t.listar()[0].ADQUIRIDO, '1');
assert.deepEqual([t.listar()[1].ADQUIRIDO, t.listar()[1].PORCENTAGEM, t.listar()[1].CAPA, t.listar()[1].EXTRA], ['1-4', '50%', 'capa.jpg', 'manter']);
// O mesmo registro, agora desatualizado, é recusado
assert.equal(t.post({ original: o, titulo: 'Batman' }).sucesso, false);
// Registro sem o custo (lista pública) é recusado em vez de apagar o custo
assert.equal(t.post({ original: t.publica()[2], titulo: 'Groo' }).sucesso, false);

// Obra nova com título repetido é criada, não sobrescreve
assert.equal(t.post({ tituloOriginal: '', titulo: 'Batman', ano: 2020 }).sucesso, true);
assert.equal(t.listar().length, 4);
assert.equal(t.listar()[0].ANO, 1990);

// Site antigo (sem original): título único funciona, repetido é recusado sem alterar nada
assert.equal(t.post({ tituloOriginal: 'groo', titulo: 'Groo', custo: 7 }).sucesso, true);
assert.match(t.post({ tituloOriginal: 'Batman', titulo: 'X' }).erro, /3 obras/);
assert.match(t.post({ acao: 'excluir', titulo: 'Batman' }).erro, /3 obras/);
assert.equal(t.post({ acao: 'lote', tituloOriginal: 'Groo', campoAlvo: 'RARIDADE', novoValor: 'raro' }).sucesso, true);

// Lote com vários itens, um deles inexistente
t = montar();
let r = t.post({ acao: 'lote', itens: [...t.listar().slice(1), { TITULO: 'Sumiu' }], campoAlvo: 'ADQUIRIDO', novoValor: '1-4' });
assert.deepEqual([r.atualizadas, r.falhas], [2, ['Sumiu']]);
assert.deepEqual(t.listar().map(x => x.PORCENTAGEM), ['#NAME?', '50%', '100% ⭐']);

// Excluir e restaurar a edição certa, inclusive com coluna criada depois da lixeira
o = t.listar()[1];
assert.equal(t.post({ acao: 'excluir', titulo: 'Batman', original: o }).sucesso, true);
assert.deepEqual(t.listar().map(x => x.ANO), [1990, 1990]);
t.abas.biblioteca.l[0].push('NOVA');
t.post({ acao: 'excluir', original: t.listar()[1] });
const lixo = t.post({ acao: 'listarLixeira' }).dados;
assert.deepEqual(lixo.map(x => [x.ANO, x['Data de Exclusão']]), [[2010, '23/12/2026 10:00:00'], [1990, '23/12/2026 10:00:00']]);
assert.equal(t.post({ acao: 'restaurar', original: lixo[0] }).sucesso, true);
assert.equal(t.post({ acao: 'listarLixeira' }).dados.length, 1);
assert.deepEqual({ ...t.listar()[1], NOVA: undefined }, { ...o, NOVA: undefined });

// Códigos: um por obra, estáveis; linha copiada na planilha ganha outro; linha sem título fica sem
t = montar();
let codigos = t.listar().map(x => x.CODIGO);
assert.equal(new Set(codigos).size, 3);
assert.deepEqual(t.listar().map(x => x.CODIGO), codigos);
t.abas.biblioteca.l.push([...t.abas.biblioteca.l[1]], []);
assert.equal(new Set(t.listar().slice(0, 4).map(x => x.CODIGO)).size, 4);
assert.equal(t.listar()[4].CODIGO, '');
assert.deepEqual(t.listar().slice(0, 3).map(x => x.CODIGO), codigos);

// Álbum: grava, troca e remove a foto de uma edição, sem senha não grava
const foto = { acao: 'salvarFoto', codigo: codigos[1], numero: '2', imagemBase64: 'x' };
assert.deepEqual(t.publica({ fotos: '1' }), {});
assert.equal(t.post(foto, 'errada').sucesso, false);
assert.equal(t.post({ ...foto, codigo: 'nada' }).sucesso, false);
assert.equal(t.post({ ...foto, imagemBase64: '' }).sucesso, false);
assert.deepEqual(t.enviados, []);
assert.equal(t.post(foto).url, 'https://foto/1');
t.post({ ...foto, numero: 1 });
t.post(foto);
assert.deepEqual(t.publica({ fotos: '1' }), { [codigos[1]]: { 2: 'https://foto/3', 1: 'https://foto/2' } });
assert.equal(t.post({ acao: 'removerFoto', codigo: codigos[1], numero: '2' }).sucesso, true);
assert.equal(t.post({ acao: 'removerFoto', codigo: codigos[1], numero: '2' }).sucesso, false);
assert.deepEqual(t.publica({ fotos: '1' }), { [codigos[1]]: { 1: 'https://foto/2' } });

// Capa de duas edições com o mesmo título vai para arquivos diferentes
t = montar();
t.listar().slice(0, 2).forEach(original => t.post({ original, titulo: 'Batman', imagemBase64: 'x', nomeArquivo: 'a.jpg', tipoMime: 'image/jpeg' }));
assert.equal(new Set(t.enviados).size, 2);

console.log('appscript: todos os testes passaram');

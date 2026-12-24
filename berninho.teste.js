// node berninho.teste.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const comum = fs.readFileSync(__dirname + '/common.js', 'utf8');
const ctx = vm.createContext({});
vm.runInContext(comum.match(/const normalizar.*/)[0] + comum.match(/function numerosDe[\s\S]*?\n}/)[0] + fs.readFileSync(__dirname + '/berninho.js', 'utf8')
    + ';this.fatos = curiosidadesDoAcervo; this.falas = FALAS_BERNINHO;', ctx);

assert.strictEqual(ctx.fatos([]).length, 0);
const fatos = [...ctx.fatos([
    { titulo: 'Groo', formato: 'americano', adquirido: '1-24', 'estilo literário': 'Humor', custo: 999 },
    { titulo: 'Solaris', formato: 'Livro', adquirido: '', 'estilo literário': 'Ficção Científica' },
    { titulo: 'Só para adultos', formato: 'americano', adquirido: '1-50', 'estilo literário': 'Erótico' }
])];
assert.ok(fatos[0].includes('3 obras') && fatos[0].endsWith('1 livro.'));
assert.ok(fatos.some(f => f.includes('75 edições')));
assert.ok(fatos.some(f => f.startsWith('A maior coleção') && f.includes('Groo') && f.includes('24')), 'obra erótica não pode ser citada');
assert.ok(!fatos.some(f => /999|custo|R\$|adultos/i.test(f)), 'custo ou obra adulta vazou');
assert.deepStrictEqual(Object.keys(ctx.falas.banca), Object.keys(ctx.falas.biblioteca));
console.log('berninho: todos os testes passaram');

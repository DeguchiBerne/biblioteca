// node colecoes.teste.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(__dirname + '/colecoes.js', 'utf8') + ';this.colecoes = COLECOES; this.juntar = juntarColecoes;', ctx);
const codigos = ctx.colecoes.flatMap(c => [...c.codigos]);
assert.strictEqual(new Set(codigos).size, codigos.length, 'obra em duas coleções');
assert.strictEqual(new Set(ctx.colecoes.map(c => c.nome)).size, ctx.colecoes.length, 'nome de coleção repetido');
assert.ok(ctx.colecoes.every(c => c.codigos.length > 1), 'coleção com menos de 2 volumes');

const [a, b] = ctx.colecoes[0].codigos;
const todas = [{ codigo: 'x', titulo: 'X' }, { codigo: b, titulo: 'B', capa: 'http://b' }, { codigo: 'y', titulo: 'Y' }, { codigo: a, titulo: 'A' }];
const estante = ctx.juntar(todas, todas);
assert.strictEqual(estante.map(o => o.titulo).join(), 'X,' + ctx.colecoes[0].nome + ',Y');
assert.strictEqual(estante[1].volumes.map(o => o.titulo).join(), 'A,B'); // ordem da coleção, não da planilha
assert.strictEqual(estante[1].capa, 'http://b');
assert.strictEqual(ctx.juntar([todas[1]], todas)[0], todas[1]); // um volume só: sem box
assert.strictEqual(ctx.juntar([], todas).length, 0);
console.log('colecoes: todos os testes passaram');

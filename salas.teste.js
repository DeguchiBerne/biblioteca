// node salas.teste.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = vm.createContext({});
const normalizar = fs.readFileSync(__dirname + '/common.js', 'utf8').match(/const normalizar.*/)[0];
vm.runInContext(normalizar + fs.readFileSync(__dirname + '/salas.js', 'utf8') + ';this.salas = SALAS; this.contem = salaContem;', ctx);
const em = item => ctx.salas.filter(s => ctx.contem(s, item)).map(s => s.id).sort().join();

assert.strictEqual(em({ titulo: 'Batman vs Aliens' }), 'batman,encontros,monstros');
assert.strictEqual(em({ titulo: 'Turma da Mônica Laços' }), 'monica');
assert.strictEqual(em({ titulo: 'Super-homem 2ª série' }), 'superman');
assert.strictEqual(em({ titulo: 'Solaris', formato: 'Livro', 'estilo literário': 'Ficção Científica' }), 'livros');
assert.strictEqual(em({ titulo: 'Creepshow', 'estilo literário': 'Terror / Humor' }), 'terror');
assert.strictEqual(em({ titulo: 'Army of Darkness 1' }), '');
assert.strictEqual(em({ titulo: 'Ex Machina 3 - Fato vs Ficção' }), '');
assert.strictEqual(em({ titulo: 300 }), '');
assert.strictEqual(new Set(ctx.salas.map(s => s.id)).size, ctx.salas.length, 'id de sala repetido');
console.log('salas: todos os testes passaram');

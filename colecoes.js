// Obras que são volumes da mesma coleção: na estante viram um box só, que abre e mostra os volumes nesta ordem.
// "codigos" é a coluna CODIGO da planilha. O "nome" vai no link (acervo.html?colecao=Hellboy): não troque depois de divulgar.
const COLECOES = [
    { nome: 'Army of Darkness', codigos: ['o5550108b', 'od3045dec'] },
    { nome: 'Astro City', codigos: ['o046176f8', 'o256d273b', 'o895e07e8', 'oa68870c6', 'oe2c17ac3', 'oda2731fc', 'o7768cef2', 'o0fb2b916', 'o6ed47b2b'] },
    { nome: 'The Authority', codigos: ['o053a5e73', 'o692a7cf6'] },
    { nome: 'Barbarella', codigos: ['o818fd602', 'ofd866df7'] },
    { nome: 'Contos de Batman', codigos: ['o10921fef', 'o45a11910'] },
    { nome: 'Battle Angel', codigos: ['o5d6c794b', 'o72fb5459', 'o63eaf128', 'o988425a2'] },
    { nome: 'The Boys omnibus', codigos: ['oe11ad4c6', 'od5de2278'] },
    { nome: 'Casanova', codigos: ['o13018661', 'o6e0421df', 'o48ed849a'] },
    { nome: 'A Casta dos Metabarões', codigos: ['of36fb02c', 'o38571966'] },
    { nome: 'Clã Destino', codigos: ['o06dee8fb', 'o929c22da'] },
    { nome: 'Clássicos do Cinema - Turma da Mônica', codigos: ['o2d393035', 'oa7201f01', 'obd9d5f41', 'o22178a13', 'o695a7e31'] },
    { nome: 'The Collected Toppi', codigos: ['oe03fca3d', 'o3961a3bc', 'o3b66bc48', 'o2b9a210f', 'oa679ae77', 'o15bbe5cc', 'o322f56b9', 'o24e7572c'] },
    { nome: 'Coleção Histórica Marvel', codigos: ['o98896dd0', 'o5a4817f9'] },
    { nome: 'DC Comics & Dark Horse - Justice League', codigos: ['o7ea07427', 'obac55441'] },
    { nome: 'DC vs Marvel', codigos: ['obc85c224', 'oe3b3aa3d', 'o0a4f5619'] },
    { nome: 'Demolidor', codigos: ['ob916db9f', 'o99fcc30c', 'o1289bde2'] },
    { nome: 'Dylan Dog', codigos: ['oeaca8fc1', 'o5b732143', 'o1275f0f7', 'o80c153bd', 'oddca4dff', 'od7c66934', 'o98d535d8', 'oc907d15a', 'odf3f89e5'] },
    { nome: 'Eagle Moss', codigos: ['o6bbd149c', 'ofc638058', 'oeb16caaf', 'odd4bf987', 'oce4f3970', 'off562a7c', 'o29c84cd8'] },
    { nome: 'A Espada Selvagem de Conan', codigos: ['oba39453f', 'o04a8ab41'] },
    { nome: 'Ex Machina', codigos: ['o897a7ea2', 'o5a0e9b1a', 'o1449ed16', 'o19cd0d83', 'oc18119fe', 'od59c56d0', 'o3fe85e21', 'o9da42b52', 'ocaa1632e', 'o48eb86db'] },
    { nome: 'Excalibur - Uma Aventura no Tempo', codigos: ['oed80ceff', 'o6f759a9a'] },
    { nome: 'Fabulous Furry Freak Brothers', codigos: ['o6e08ae87', 'o8ba59cac'] },
    { nome: 'Face Oculta', codigos: ['o374a9025', 'od11ab1ba', 'o98cffdab'] },
    { nome: 'Flinch', codigos: ['ode0a7781', 'o274d2e49'] },
    { nome: 'Os Flintstones', codigos: ['oe1ff276e', 'oa3f0f73b'] },
    { nome: 'George', codigos: ['o4d9d67b6', 'o18c63245'] },
    { nome: 'Gerações', codigos: ['o581249b5', 'oc4293e62'] },
    { nome: 'Graphic MSP', codigos: ['o2cc40380', 'o572b9839', 'o0c1a2b45', 'o4421900f', 'oc378e7c0', 'o47e9b6c3'] },
    { nome: 'Groo - Amigos e Inimigos', codigos: ['o31e62a77', 'o6802302d', 'o0c5e255f'] },
    { nome: 'Hellblazer', codigos: ['o4ecdf5c1', 'o139675a9', 'of19787ba', 'occ8b99b9'] },
    { nome: 'Hellboy', codigos: ['od7cce0fa', 'o770853fe', 'o6af35d19', 'o39e8fa41', 'ode06c6ca', 'oefb7a8b0', 'ob9f4c4f4', 'oc69fe6c9'] },
    { nome: 'Jonah Hex', codigos: ['o52c37f85', 'o4f089306', 'o5bc4615b'] },
    { nome: 'Lendas do Universo DC - Jack Kirby', codigos: ['o785f96d5', 'oa90aa65d'] },
    { nome: 'Mochileiro das Galáxias', codigos: ['ob527c8d4', 'o1af80b4d'] },
    { nome: 'Monstro do Pântano', codigos: ['o31eb9f0d', 'ofb0f10f4'] },
    { nome: 'MSP 50', codigos: ['o2873283e', 'o2a8fa111', 'o085d0ac2'] },
    { nome: 'Nathan Never', codigos: ['o76d61fc7', 'o0e5c31ad', 'o4423d8a3', 'o9b936594', 'ob8a2efff', 'oca1fe23f'] },
    { nome: 'O Corvo', codigos: ['o3b9103fe', 'o51a6099d'] },
    { nome: 'Origem', codigos: ['o900ddc20', 'o20624f7b'] },
    { nome: 'Perry Rhodan', codigos: ['o8d69dc53', 'o1f624351', 'o3c6d770c', 'od6dc70da', 'ofc2451ec'] },
    { nome: 'Promethea', codigos: ['oe8095096', 'o5c42ec18'] },
    { nome: 'Rick and Morty', codigos: ['o563b6d4d', 'o0ba71b7a'] },
    { nome: 'Robocop', codigos: ['ob9aeb556', 'o741b26b0'] },
    { nome: 'Senhor Milagre', codigos: ['o82c094d9', 'oe7b50b05'] },
    { nome: 'The Spectre', codigos: ['o4844b02d', 'oc8d5785b'] },
    { nome: 'Star Wars - Episódios I a VII', codigos: ['o3391a02f', 'o1ec59ae1', 'o094c839a', 'of45433a6', 'o7692f3c9', 'o24dccd2b', 'oab189bc6'] },
    { nome: 'Star Wars Legends - Infinitos', codigos: ['of55a1f42', 'o8454115b', 'oc4c1fc26'] },
    { nome: 'Star Wars Legends - Trilogia Thrawn', codigos: ['o55df7e8c', 'o1e6a608a', 'o39f32069'] },
    { nome: 'Super-homem 1ª série', codigos: ['oe6bfd9f7', 'o8a284d84'] },
    { nome: 'Superman Terra Um', codigos: ['o0973f4f0', 'o2f889eac', 'oa6923986'] },
    { nome: 'Terra X / Universo X', codigos: ['obbfcc763', 'o627d05e9', 'ofd3c260b'] },
    { nome: 'Thanos - Trilogia Infinita', codigos: ['o62d4e264', 'ob64f1df4', 'o40f4b174'] },
    { nome: 'Vampiro Americano', codigos: ['o153750fc', 'oe455793d', 'o6d7b3fc6'] },
    { nome: 'Vigor Mortis Comics', codigos: ['o0421d8a0', 'oee35fbc5'] },
    { nome: 'Witchblade', codigos: ['o3f915e76', 'oe09142b3', 'o54641b6b', 'o7c9b5eec'] },
    { nome: 'Zenith', codigos: ['o61d152ed', 'o11f21c3d', 'o1bcc7037', 'od23efcda'] }
];

const colecaoDoCodigo = new Map(COLECOES.flatMap(c => c.codigos.map(codigo => [codigo, c])));

// Item da estante que representa a coleção inteira
function criarBox(colecao, todas) {
    const volumes = colecao.codigos.map(codigo => todas.find(o => o.codigo === codigo)).filter(Boolean);
    const comCapa = volumes.find(o => String(o.capa || '').startsWith('http'));
    return { titulo: colecao.nome, formato: volumes[0]?.formato, capa: comCapa?.capa, volumes };
}

// Troca os volumes pelo box, no lugar do primeiro deles. Se só um volume passou no filtro, ele aparece sozinho.
function juntarColecoes(filtradas, todas) {
    const quantos = new Map();
    filtradas.forEach(o => { const c = colecaoDoCodigo.get(o.codigo); if (c) quantos.set(c, (quantos.get(c) || 0) + 1); });
    const postos = new Set();
    return filtradas.flatMap(o => {
        const c = colecaoDoCodigo.get(o.codigo);
        if (!c || quantos.get(c) < 2) return [o];
        if (postos.has(c)) return [];
        postos.add(c);
        return [criarBox(c, todas)];
    });
}

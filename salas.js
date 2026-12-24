// Salas temáticas da estante. Cada sala pega as obras por palavras do título ("titulo", já sem acento e em
// minúsculas) ou por uma regra própria ("regra"). Uma obra pode estar em várias salas ou em nenhuma.
// Para criar uma sala, copie um bloco. O "id" vai no link (acervo.html?sala=batman): não troque depois de divulgar.
const SALAS = [
    { id: 'batman', nome: 'Gotham City', frase: 'Batman, seus aliados e seus vilões.',
        titulo: /batman|gotham|coringa|mulher-gato|asa noturna|knightfall|longo dia das bruxas/ },
    { id: 'superman', nome: 'Metrópolis', frase: 'O Superman, da morte ao retorno.',
        titulo: /super-? ?homem(?! ?-?aranha)|supe?r?man\b|superboy|supergirl|clark kent|kr[iy]pton/ },
    { id: 'aranha', nome: 'O Amigo do Bairro', frase: 'Homem-Aranha, Venom e companhia.',
        titulo: /homem.?aranha|spider.?man|veno[mn]\b|carnage|carnificina/ },
    { id: 'mutantes', nome: 'Escola de Mutantes', frase: 'X-Men, Wolverine e os filhos do átomo.',
        titulo: /\bx-?men|wolverine|mutante|x-?force|x-?factor|excalibur|\bcable\b|gambit|deadpool|era do apocal|fenix/ },
    { id: 'liga', nome: 'Sala da Justiça', frase: 'Liga da Justiça, Lanterna Verde, Flash e as grandes crises da DC.',
        titulo: /liga da justica|\blja?\b|lanterna verde|\bflash\b|mulher.maravilha|aquaman|arqueiro verde|(?<!grande )\bcrise\b|novos titas|crepusculo esmeralda|darkseid|\bdc\b/ },
    { id: 'vingadores', nome: 'Torre dos Vingadores', frase: 'Hulk, Demolidor, Justiceiro e o resto da Marvel.',
        titulo: /vingador|avengers|\bhulk|demolidor|justiceiro|\bthor\b|capitao america|homem de ferro|quarteto fantastico|surfista prateado|thanos|motoqueiro fantasma|doutor estranho|\bmarvel\b/ },
    { id: 'encontros', nome: 'Grandes Encontros', frase: 'Quando dois universos se cruzam na mesma capa.',
        titulo: /(?<!fato )\b(vs|vc|versus)\b|amalgam|dark horse.*dc|dc.*dark ?horse/ },
    { id: 'image', nome: 'Anos 90', frase: 'Spawn, Witchblade, WildC.A.T.s e a explosão da Image.',
        titulo: /spawn|witchblade|(?<!army of )darkness|wildcats|wild c|gen ?13|tomb raider|youngblood|savage dragon|fanthom|fathom|authority|stormwatch/ },
    { id: 'vertigo', nome: 'Lado Sombrio', frase: 'Sandman, Hellblazer, Preacher e os quadrinhos para adultos.',
        titulo: /sandman|hellblazer|constantine|monstro do pantano|swamp thing|preacher|vertigo|\bmorte\b.*gaiman|santos dos assassinos|livros da magia|hellboy|y:? o ultimo homem|100 balas/ },
    { id: 'europeus', nome: 'Mestres Europeus', frase: 'Moebius, Manara, Bilal, Toppi e o quadrinho de arte.',
        titulo: /moebius|manara|bilal|toppi|\bincal|metabaro|meriberica|valerian|edena|technopriest|metal hurlant|dylan dog|asterix|tintin|corto maltese|\btex\b|jodorowsky/ },
    { id: 'monica', nome: 'Bairro do Limoeiro', frase: 'Turma da Mônica e as releituras da Graphic MSP.',
        titulo: /monica|cascao|cebolinha|magali|chico bento|\bbidu\b|astronauta|penadinho|piteco|\bmsp\b|louco - fuga|horacio|cyberparodias|monicop|terrir/ },
    { id: 'starwars', nome: 'Galáxia Muito Distante', frase: 'Star Wars em quadrinhos e livros.',
        titulo: /star wars/ },
    { id: 'monstros', nome: 'Aliens e Predadores', frase: 'O cinema de ficção dos anos 80 em quadrinhos.',
        titulo: /(?<!um |legiao )\baliens?\b|predador|predator|(?<!jogo do )exterminador|terminator|robocop|blade runner/ },
    { id: 'barbaros', nome: 'Espada e Feitiçaria', frase: 'Conan, Kull, Sonja e, claro, Groo.',
        titulo: /conan\b|\bkull\b|sonja|\bgroo\b|elric/ },
    { id: 'terror', nome: 'Cripta do Terror', frase: 'Para ler com a luz acesa.',
        regra: o => /terror/.test(o.estilo) },
    { id: 'livros', nome: 'Biblioteca', frase: 'Os livros sem quadrinhos, com muita ficção científica.',
        regra: o => o.formato === 'livro' }
];

// item com as chaves em minúsculas, como no acervo.html
function salaContem(sala, item) {
    const titulo = normalizar(item.titulo);
    return sala.titulo ? sala.titulo.test(titulo) : sala.regra({
        estilo: normalizar(item['estilo literário']), formato: normalizar(item.formato)
    });
}

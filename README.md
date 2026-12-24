# Biblioteca do Berne

Catálogo web da biblioteca pessoal (HTML, CSS e JavaScript puros, sem build). Os dados ficam numa planilha Google acessada por um Google Apps Script.

## Páginas

| Arquivo | Para quê |
|---|---|
| `index.html` | Portal: escolhe entre Visitante e Área Restrita |
| `acervo.html` | Estante pública: busca, filtro por formato, detalhes de cada obra |
| `admin.html` | Painel de gestão: CRUD, ações em lote, estatísticas, lista de faltantes, qualidade dos dados, exportação CSV/JSON |

## Código compartilhado

| Arquivo | Conteúdo |
|---|---|
| `common.js` | URL da API, escape de HTML, contagem de volumes, busca sem acento, cache local, diálogo de senha, helpers de acessibilidade e de filtros na URL |
| `temas.css` | Os dois visuais: biblioteca antiga (livros) e banca/fliperama (quadrinhos), com móveis, lombadas e álbum |
| `moveis/` | Fotos da estante e da banca, em topo, prateleira (repetida) e base |
| `album.js` | Álbum do painel: uma foto por edição da coleção |
| `estatisticas.js` / `.css` | Gráficos do painel (feitos em HTML/CSS) |
| `faltantes.js` | Lista de faltantes ("o que comprar") |
| `qualidade.js` | Painel de qualidade dos dados |
| `capas.json` | Capas achadas na internet (título → URL da imagem em lojas e editoras). Aparecem com o aviso "Imagem da internet"; foto enviada pelo painel (Drive) aparece como "Foto real". Usada só quando a CAPA da planilha está vazia; para trocar uma, cadastre a capa no painel. A chave `Título#número` vale para uma edição do álbum |
| `salas.js` | Salas temáticas da estante: nome, frase e regra de cada uma. Teste: `node salas.teste.js` |
| `colecoes.js` | Obras que são volumes da mesma coleção e viram um box só na estante. Teste: `node colecoes.teste.js` |
| `lixeira.js` | Lista e restaura obras excluídas |
| `appscript/` | Cópia do código do Apps Script (backend) e testes |

## Como rodar

Abra `index.html` no navegador ou sirva a pasta com qualquer servidor estático (para o modo offline/PWA é preciso `https` ou `localhost`). Todos os caminhos são relativos e o site não precisa de build para rodar.

## Estilos (Tailwind)

O CSS do Tailwind já vem pronto em `tailwind.css` (arquivo gerado, mantido no repositório). **Ao usar uma classe Tailwind nova** em qualquer `.html` ou `.js`, gere o arquivo de novo:

```
npm install      # só na primeira vez
npm run build:css
```

Sem isso, a classe nova não terá efeito. A configuração está em `tailwind.config.js` e `tailwind.input.css`.

## Offline (PWA)

`manifest.json` e `sw.js` deixam o site instalável e abrindo sem internet. Ao adicionar ou renomear arquivos, atualize `ARQUIVOS` e aumente `VERSAO` em `sw.js`.

## Backend

- A URL do Apps Script fica em `API_URL`, no `common.js`.
- `GET` devolve a lista pública, sem `CUSTO` nem `OBSERVACAO`. `POST` devolve a lista completa (é a que o painel usa), grava, exclui ou altera em lote e exige a senha de administrador, que é validada no servidor (não está neste repositório). `GET ?fotos=1` devolve as fotos do álbum.
- **Álbum:** a aba `FOTOS` tem uma linha por edição (`CODIGO`, `NUMERO`, `FOTO`). A coluna `CODIGO` das obras é criada e preenchida sozinha quando o painel abre. Os espaços do álbum vêm de `ADQUIRIDO` (`1-10` = 10 fotos).
- O código fica em `appscript/`, menos o `Imagens.gs` (upload de capas), que só existe no editor. Editar aqui **não** publica: cole no editor do Apps Script e use Implantar > Gerenciar implantações > editar > Nova versão (mantém a mesma URL).
- Testes: `node appscript/testes.js`.
- **Voltar atrás:** na mesma tela, escolha uma versão anterior. A 41 é a original, de antes das mudanças de dezembro de 2026.
- `CUSTO` é o total pago pela obra ou coleção, não o preço por volume.
- A última resposta é guardada em `localStorage` (`acervoCache`) para a estante abrir rápido. A do painel, com custos, fica só na aba (`sessionStorage`).

## Pontos de atenção

- Editar, excluir e alterar em lote enviam o registro original completo, e o servidor só grava se ele ainda for igual ao da planilha. Assim, edições com o mesmo título não se confundem.
- Coluna nova na planilha aparece na lista pública. Se for particular, acrescente o nome em `doGet`, no `Codigo.gs`.

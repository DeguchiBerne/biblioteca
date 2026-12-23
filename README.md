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
| `estante.css` | Visual da estante (prateleiras e lombadas) |
| `estatisticas.js` / `.css` | Gráficos do painel (feitos em HTML/CSS) |
| `faltantes.js` | Lista de faltantes ("o que comprar") |
| `qualidade.js` | Painel de qualidade dos dados |

## Como rodar

Abra `index.html` no navegador ou sirva a pasta com qualquer servidor estático. Todos os caminhos são relativos. Não há dependências para instalar (o Tailwind vem por CDN).

## Backend

- A URL do Apps Script fica em `API_URL`, no `common.js`.
- `GET` devolve a lista de obras. `POST` grava, exclui ou altera em lote e exige a senha de administrador, que é validada no servidor (não está neste repositório).
- O código do Apps Script não faz parte deste repositório.
- A última resposta é guardada em `localStorage` (`acervoCache`) para a estante abrir rápido.

## Pontos de atenção

- Editar e excluir identificam a obra pelo **título**. Obras com o mesmo título podem ser confundidas; o painel de qualidade lista esses casos.
- A API pública devolve todos os campos, inclusive custo e observações.

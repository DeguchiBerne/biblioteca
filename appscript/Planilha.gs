// --- LÓGICA DE PROCESSAMENTO E GRAVAÇÃO NA PLANILHA ---

function calcularPorcentagemBackend(adquiridoStr, totalStr) {
  if (!adquiridoStr || !totalStr) return "0%";
  var adq = adquiridoStr.toString().trim().toLowerCase();
  var tot = totalStr.toString().trim().toLowerCase();

  if (adq === 'único' || adq === 'completo' || adq === '100%') return "100% ⭐";
  if (tot === 'único' || tot === 'completo') return adq ? "100% ⭐" : "0%";

  var total = contarVolumes(tot, true);
  if (!(total > 0)) return "0%";
  var pct = (contarVolumes(adq, false) / total) * 100;
  return pct >= 100 ? "100% ⭐" : Math.round(pct) + "%";
}

function normalizarTexto(texto) {
  if (!texto) return "";
  return texto.toString().trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

// { "titulo": 0, "formato": 1, ... } a partir da linha de cabeçalho
function mapearColunas(cabecalho) {
  var mapa = {};
  cabecalho.forEach(function(h, i) { mapa[normalizarTexto(h)] = i; });
  return mapa;
}

// Número da linha da obra na planilha (0 = não achou).
// Com "original" (o registro como o site o recebeu), todos os campos precisam bater: diferencia
// edições com o mesmo título e recusa registro que mudou depois que a página foi aberta.
// Sem ele (site antigo), procura pelo título e recusa se houver mais de uma obra com esse nome.
function acharLinha(valores, original, titulo) {
  var cabecalho = valores[0].map(function(h) { return h.toString().trim(); });
  var colunaTitulo = mapearColunas(cabecalho)["titulo"];
  // Passa pelo JSON para comparar no formato em que o site recebeu (datas viram texto)
  var texto = function(v) { return v == null ? "" : String(JSON.parse(JSON.stringify(v))); };
  var achadas = [];

  for (var i = 1; i < valores.length; i++) {
    var bate = original
      ? cabecalho.every(function(h, c) {
          return normalizarTexto(h) === "porcentagem" || texto(valores[i][c]) === texto(original[h]);
        })
      : normalizarTexto(valores[i][colunaTitulo]) === normalizarTexto(titulo);
    if (bate) achadas.push(i + 1);
  }
  if (!original && achadas.length > 1) {
    throw new Error("Há " + achadas.length + " obras com o título \"" + titulo + "\". Nada foi alterado, para não mexer na edição errada.");
  }
  return achadas[0] || 0;
}

var NAO_ENCONTRADA = "Obra não encontrada: ela pode ter sido alterada ou excluída. Recarregue a página e tente de novo.";

// Grava a linha; numeroLinha 0 cria uma nova no fim
function gravarLinha(sheet, numeroLinha, cabecalho, linha) {
  if (!numeroLinha) {
    var ultima = sheet.getLastRow();
    sheet.insertRowAfter(ultima);
    numeroLinha = ultima + 1;
  }
  // Texto puro, senão o Sheets transforma "1-5" em data e "1,2" em decimal
  var mapa = mapearColunas(cabecalho);
  ["volumes (totais)", "adquirido", "faltante", "edicao"].forEach(function(nome) {
    if (mapa[nome] !== undefined) sheet.getRange(numeroLinha, mapa[nome] + 1).setNumberFormat("@");
  });
  sheet.getRange(numeroLinha, 1, 1, linha.length).setValues([linha]);
}

function processarDadosPlanilha(dados, urlCapaFinal, sheet) {
  var valores = sheet.getDataRange().getValues();
  var editando = dados.original || dados.tituloOriginal;
  var numeroLinha = editando ? acharLinha(valores, dados.original, dados.tituloOriginal) : 0;
  if (editando && !numeroLinha) return { sucesso: false, erro: NAO_ENCONTRADA };

  // Parte da linha existente: colunas que o formulário não conhece são mantidas
  var linha = numeroLinha ? valores[numeroLinha - 1].slice() : valores[0].map(function() { return ""; });
  var campos = {
    "titulo": dados.titulo,
    "formato": dados.formato,
    "volumes (totais)": dados.volumes,
    "edicao": dados.edicao,
    "ano": dados.ano,
    "custo": dados.custo,
    "adquirido": dados.adquirido,
    "faltante": dados.faltante,
    "porcentagem": calcularPorcentagemBackend(dados.adquirido, dados.volumes),
    "observacao": dados.observacao,
    "raridade": dados.raridade,
    "estilo literario": dados.estiloLiterario
  };
  if (urlCapaFinal) campos["capa"] = urlCapaFinal; // sem capa nova, mantém a atual

  var mapa = mapearColunas(valores[0]);
  Object.keys(campos).forEach(function(nome) {
    if (mapa[nome] !== undefined) linha[mapa[nome]] = campos[nome] || "";
  });

  gravarLinha(sheet, numeroLinha, valores[0], linha);
  return { sucesso: true, mensagem: numeroLinha ? "Obra atualizada com sucesso!" : "Nova obra cadastrada com sucesso!" };
}

// Muda um campo em várias obras. dados.itens = registros originais; sem ele (site antigo), uma obra por título.
function processarLote(dados, sheet) {
  var valores = sheet.getDataRange().getValues();
  var mapa = mapearColunas(valores[0]);
  var coluna = mapa[normalizarTexto(dados.campoAlvo)];
  if (coluna === undefined) return { sucesso: false, erro: "Coluna não encontrada: " + dados.campoAlvo };

  var falhas = [];
  var itens = dados.itens || [null];
  itens.forEach(function(original) {
    var numeroLinha = acharLinha(valores, original, dados.tituloOriginal);
    if (!numeroLinha) {
      falhas.push(original ? original["TITULO"] : dados.tituloOriginal);
      return;
    }
    var linha = valores[numeroLinha - 1];
    linha[coluna] = dados.novoValor;
    sheet.getRange(numeroLinha, coluna + 1).setValue(dados.novoValor);
    if ((coluna === mapa["adquirido"] || coluna === mapa["volumes (totais)"]) && mapa["porcentagem"] !== undefined) {
      sheet.getRange(numeroLinha, mapa["porcentagem"] + 1)
        .setValue(calcularPorcentagemBackend(linha[mapa["adquirido"]], linha[mapa["volumes (totais)"]]));
    }
  });

  var atualizadas = itens.length - falhas.length;
  return { sucesso: atualizadas > 0, atualizadas: atualizadas, falhas: falhas, erro: atualizadas ? undefined : NAO_ENCONTRADA };
}

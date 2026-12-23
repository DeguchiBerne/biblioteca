// --- EXCLUSÃO (MOVE PARA A ABA LIXEIRA) E RESTAURAÇÃO ---

var COLUNA_DATA_EXCLUSAO = "Data de Exclusão";

function processarExclusao(dados, ss, sheet) {
  var valores = sheet.getDataRange().getValues();
  var numeroLinha = acharLinha(valores, dados.original, dados.titulo);
  if (!numeroLinha) return { sucesso: false, erro: NAO_ENCONTRADA };

  var lixeira = ss.getSheetByName("LIXEIRA");
  if (!lixeira) {
    lixeira = ss.insertSheet("LIXEIRA");
    lixeira.appendRow(valores[0].concat([COLUNA_DATA_EXCLUSAO]));
  }

  // Coluna nova na aba principal entra no fim da lixeira, sem deslocar as que já existem
  var cabecalho = lixeira.getRange(1, 1, 1, lixeira.getLastColumn()).getValues()[0];
  var mapa = mapearColunas(cabecalho);
  valores[0].forEach(function(h) {
    if (mapa[normalizarTexto(h)] === undefined) {
      cabecalho.push(h);
      lixeira.getRange(1, cabecalho.length).setValue(h);
    }
  });

  var data = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");
  var linha = reordenar(valores[numeroLinha - 1], valores[0], cabecalho);
  linha[mapearColunas(cabecalho)[normalizarTexto(COLUNA_DATA_EXCLUSAO)]] = data;

  gravarLinha(lixeira, 0, cabecalho, linha);
  sheet.deleteRow(numeroLinha);
  return { sucesso: true };
}

function restaurarDaLixeira(dados, ss, sheet) {
  var lixeira = ss.getSheetByName("LIXEIRA");
  if (!lixeira || !dados.original) return { sucesso: false, erro: NAO_ENCONTRADA };
  var valores = lixeira.getDataRange().getValues();
  var numeroLinha = acharLinha(valores, dados.original);
  if (!numeroLinha) return { sucesso: false, erro: NAO_ENCONTRADA };

  var cabecalho = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  gravarLinha(sheet, 0, cabecalho, reordenar(valores[numeroLinha - 1], valores[0], cabecalho));
  lixeira.deleteRow(numeroLinha);
  return { sucesso: true, mensagem: "Obra restaurada com sucesso!" };
}

// Reorganiza uma linha de um cabeçalho para outro, pelo nome da coluna
function reordenar(linha, cabecalhoOrigem, cabecalhoDestino) {
  var origem = mapearColunas(cabecalhoOrigem);
  return cabecalhoDestino.map(function(h) {
    var i = origem[normalizarTexto(h)];
    return i === undefined ? "" : linha[i];
  });
}

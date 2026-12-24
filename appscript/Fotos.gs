// --- ÁLBUM: UMA FOTO POR EDIÇÃO, NA ABA FOTOS (CODIGO, NUMERO, FOTO) ---

function novoCodigo() {
  return "o" + Utilities.getUuid().slice(0, 8); // a letra impede o Sheets de ler o código como número
}

// Toda obra precisa de um código único (títulos se repetem). Cria a coluna, preenche vazios e refaz repetidos.
function garantirCodigos(sheet) {
  sheet = sheet || abaPrincipal(); // sem parâmetro ao rodar pelo editor
  var valores = sheet.getDataRange().getValues();
  var mapa = mapearColunas(valores[0]);
  var coluna = mapa["codigo"];
  if (coluna === undefined) {
    coluna = valores[0].length;
    sheet.insertColumnAfter(coluna);
    sheet.getRange(1, coluna + 1).setValue("CODIGO");
  }
  var vistos = {}, mudou = false;
  var codigos = valores.slice(1).map(function(linha) {
    var codigo = String(linha[coluna] || "");
    if (linha[mapa["titulo"]] !== "" && (!codigo || vistos[codigo])) {
      codigo = novoCodigo();
      mudou = true;
    }
    vistos[codigo] = true;
    return [codigo];
  });
  if (mudou) sheet.getRange(2, coluna + 1, codigos.length, 1).setValues(codigos);
}

// { codigo: { numero: url } }
function listarFotos(ss) {
  var aba = ss.getSheetByName("FOTOS");
  var fotos = {};
  if (aba) aba.getDataRange().getValues().slice(1).forEach(function(linha) {
    var codigo = String(linha[0]);
    if (!fotos[codigo]) fotos[codigo] = {};
    fotos[codigo][String(linha[1])] = linha[2];
  });
  return fotos;
}

function acharFoto(aba, codigo, numero) {
  var linhas = aba.getDataRange().getValues();
  for (var i = 1; i < linhas.length; i++) {
    if (String(linhas[i][0]) === codigo && String(linhas[i][1]) === numero) return i + 1;
  }
  return 0;
}

function salvarFoto(dados, ss, sheet) {
  var codigo = String(dados.codigo || ""), numero = String(dados.numero || "").trim();
  var valores = sheet.getDataRange().getValues();
  var coluna = mapearColunas(valores[0])["codigo"];
  var existe = codigo && valores.slice(1).some(function(linha) { return String(linha[coluna]) === codigo; });
  if (!existe) return { sucesso: false, erro: NAO_ENCONTRADA };
  if (!numero || numero.length > 20 || !dados.imagemBase64) return { sucesso: false, erro: "Falta o número ou a imagem." };

  var url = processarUploadDrive(dados.imagemBase64, "foto.jpg", "image/jpeg", codigo + " n" + numero);

  var aba = ss.getSheetByName("FOTOS");
  if (!aba) {
    aba = ss.insertSheet("FOTOS");
    aba.appendRow(["CODIGO", "NUMERO", "FOTO"]);
  }
  var numeroLinha = acharFoto(aba, codigo, numero);
  if (numeroLinha) aba.getRange(numeroLinha, 3).setValue(url);
  else aba.appendRow([codigo, numero, url]);
  return { sucesso: true, url: url };
}

// Tira a foto do álbum; o arquivo continua no Drive
function removerFoto(dados, ss) {
  var aba = ss.getSheetByName("FOTOS");
  var numeroLinha = aba ? acharFoto(aba, String(dados.codigo), String(dados.numero)) : 0;
  if (!numeroLinha) return { sucesso: false, erro: "Foto não encontrada. Recarregue a página." };
  aba.deleteRow(numeroLinha);
  return { sucesso: true };
}

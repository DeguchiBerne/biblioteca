// --- SCRIPT PARA CALCULAR PORCENTAGENS AUTOMATICAMENTE EM LOTE ---
function calcularTodasPorcentagens() {
  var sheet = abaPrincipal();
  var valores = sheet.getDataRange().getValues();
  var mapa = mapearColunas(valores[0]);
  var iTot = mapa["volumes (totais)"], iAdq = mapa["adquirido"], iPct = mapa["porcentagem"];
  if (iTot === undefined || iAdq === undefined || iPct === undefined) {
    SpreadsheetApp.getUi().alert("Colunas VOLUMES (TOTAIS), ADQUIRIDO ou PORCENTAGEM não encontradas.");
    return;
  }

  var alteracoesFeitas = 0;
  // Preserva fórmulas existentes nas linhas que não mudam
  var coluna = sheet.getRange(2, iPct + 1, valores.length - 1, 1);
  var novaColuna = coluna.getFormulas();
  valores.slice(1).forEach(function(linha, i) {
    var atual = linha[iPct];
    var nova = linha[iTot] !== "" && linha[iAdq] !== "" ? calcularPorcentagemBackend(linha[iAdq], linha[iTot]) : atual;
    if (nova !== atual) alteracoesFeitas++;
    if (nova !== atual || !novaColuna[i][0]) novaColuna[i][0] = nova;
  });

  if (alteracoesFeitas > 0) {
    coluna.setValues(novaColuna);
    SpreadsheetApp.getUi().alert("✅ Cálculo concluído! " + alteracoesFeitas + " linha(s) atualizada(s).");
  } else {
    SpreadsheetApp.getUi().alert("Nenhuma alteração necessária. As porcentagens já estão corretas!");
  }
}

// --- INTERPRETA HIFENS E VÍRGULAS: "1-4" = 4 volumes, "1,2,5" = 3 volumes ---
function contarVolumes(textoOriginal, isTotal) {
  if (!textoOriginal) return 0;
  var texto = textoOriginal.toString().trim();

  // No total, um número puro (ex: "4") significa 4 edições
  if (isTotal && !texto.includes('-') && !texto.includes(',')) {
    var num = parseFloat(texto);
    if (!isNaN(num)) return num;
  }

  var qtd = 0;
  texto.split(',').forEach(function(parte) {
    parte = parte.trim();
    if (parte.includes('-')) {
      var lim = parte.split('-');
      var inicio = parseFloat(lim[0]);
      var fim = parseFloat(lim[1]);
      if (!isNaN(inicio) && !isNaN(fim)) qtd += fim - inicio + 1;
    } else if (!isNaN(parseFloat(parte))) {
      qtd += 1;
    }
  });
  return qtd;
}

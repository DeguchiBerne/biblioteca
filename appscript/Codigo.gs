function doGet(e) {
  try {
    if (e && e.parameter && e.parameter.fotos) return criarRespostaCORS(listarFotos(SpreadsheetApp.getActiveSpreadsheet()));

    // Público: sem custo nem observação. A lista completa só sai pelo doPost, com senha
    return criarRespostaCORS(listarObras(abaPrincipal()).map(function(obra) {
      Object.keys(obra).forEach(function(campo) {
        if (["custo", "observacao"].indexOf(normalizarTexto(campo)) >= 0) delete obra[campo];
      });
      return obra;
    }));
  } catch (erro) {
    return criarRespostaCORS({ erro: erro.toString() });
  }
}

function doPost(e) {
  try {
    var dados = JSON.parse(e.postData.contents);

    var senhaCorreta = PropertiesService.getScriptProperties().getProperty('SENHA_ADMIN');
    if (!senhaCorreta || dados.senha !== senhaCorreta) {
      return criarRespostaCORS({ sucesso: false, mensagem: "Acesso negado. Senha incorreta ou ausente." });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = abaPrincipal();

    if (dados.acao === "listarLixeira") {
      var lixeira = ss.getSheetByName("LIXEIRA");
      return criarRespostaCORS({ sucesso: true, dados: lixeira ? listarObras(lixeira) : [] });
    }

    // Uma gravação por vez: duas ao mesmo tempo poderiam mexer na linha errada
    var trava = LockService.getScriptLock();
    trava.waitLock(20000);
    try {
      if (dados.acao === "listar") {
        garantirCodigos(sheet);
        return criarRespostaCORS({ sucesso: true, dados: listarObras(sheet) });
      }
      if (dados.acao === "salvarFoto") return criarRespostaCORS(salvarFoto(dados, ss, sheet));
      if (dados.acao === "removerFoto") return criarRespostaCORS(removerFoto(dados, ss));
      if (dados.acao === "excluir") return criarRespostaCORS(processarExclusao(dados, ss, sheet));
      if (dados.acao === "restaurar") return criarRespostaCORS(restaurarDaLixeira(dados, ss, sheet));
      if (dados.acao === "lote") return criarRespostaCORS(processarLote(dados, sheet));

      // Processa o upload da imagem para o Drive se houver dados em Base64
      var urlCapaFinal = dados.capa || dados.urlCapa || "";
      if (dados.imagemBase64 && dados.nomeArquivo && dados.tipoMime) {
        try {
          // O código no nome do arquivo evita que uma edição apague a capa de outra com o mesmo título
          urlCapaFinal = processarUploadDrive(
            dados.imagemBase64,
            dados.nomeArquivo,
            dados.tipoMime,
            (dados.titulo || dados.tituloOriginal || "livro") + " " + ((dados.original && dados.original.CODIGO) || novoCodigo())
          );
        } catch (errImg) {
          return criarRespostaCORS({ sucesso: false, mensagem: "Erro ao fazer upload da imagem: " + errImg.toString() });
        }
      }
      return criarRespostaCORS(processarDadosPlanilha(dados, urlCapaFinal, sheet));
    } finally {
      SpreadsheetApp.flush();
      trava.releaseLock();
    }
  } catch (erro) {
    return criarRespostaCORS({ sucesso: false, erro: erro.toString() });
  }
}

function abaPrincipal() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName("biblioteca") || ss.getSheets()[0];
}

function listarObras(sheet) {
  var valores = sheet.getDataRange().getValues();
  return valores.slice(1).map(function(linha) {
    var objeto = {};
    valores[0].forEach(function(titulo, i) {
      objeto[titulo.toString().trim()] = linha[i];
    });
    return objeto;
  });
}

function criarRespostaCORS(objetoDados) {
  var saida = ContentService.createTextOutput(JSON.stringify(objetoDados));
  saida.setMimeType(ContentService.MimeType.JSON);
  return saida;
}

function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT);
}

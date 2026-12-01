// server.js — Entrada principal do Chatbot PhotoMusic (Z-API)

const express = require("express");
const bodyParser = require("body-parser");
const { handleIncomingMessage } = require("./index");
const { inicializarScheduler } = require("./jobs/mensagensComemorativas");
const { inicializarDiaFesta } = require("./jobs/mensagemDiaFesta");   // 26/11: "Chegou o grande dia"
const { inicializarFollowupLeads } = require("./jobs/followupLeads");
const { inicializarLembreteOrcamento } = require("./jobs/lembreteOrcamento");
const { inicializarEnvioAgendado } = require("./jobs/envioAgendado");
const { inicializarAvisosGaleria } = require("./jobs/avisosGaleria");
// 🚨 Este estava FORA da lista e por isso nunca rodou. Ver jobs/lembreteTarefas.js.
const { inicializarLembreteTarefas } = require("./jobs/lembreteTarefas");
// 📤 16/11/2026: relógio do envio programado da reativação de empresas (quem manda é o PhotoMusic Pro)
const { inicializarReativacaoTick } = require("./jobs/reativacaoTick");
const { inicializarPausaEspecial } = require("./utils/index.js");
const { extrairRespostaDeClique, extrairPedidoDeCatalogo, avisoDoWhatsapp } = require("./utils/webhookPayload.js");
// Comando do operador nao pode ficar preso atras do envio de um cliente.
const { escolherChaveFila } = require("./utils/filaWebhook.js");

const app = express();
// 12/11/2026: midia do proprio bot (imagem do menu de servicos), servida em /midia
app.use("/midia", express.static(require("path").join(__dirname, "midia"), { maxAge: "7d" }));
// Limite alto p/ o upload de documentos do batismo (foto em base64, já
// comprimida no navegador). Os webhooks da Z-API são pequenos; a folga só
// habilita o anexo. Na produção (gru) troca por storage de objeto + signed URL.
app.use(bodyParser.json({ limit: "25mb" }));
// Forms HTML (tela da secretaria em /psj) enviam urlencoded.
app.use(bodyParser.urlencoded({ extended: true, limit: "25mb" }));

// ⛪ Tela da secretaria da paróquia: APOSENTADA em 24/07/2026. Migrou para o app
// próprio da Rapha Lumen (`paroquia-pro`, gru) -> https://paroquia-pro.fly.dev/psj/
// Aviso no lugar da tela, p/ ninguém cadastrar no sistema velho por engano.
app.all(/^\/psj(\/.*)?$/, (_req, res) => res.status(410).send(
  `<!doctype html><meta charset="utf-8"><title>Mudou de endereço</title>
   <div style="font-family:system-ui;max-width:520px;margin:60px auto;padding:24px;text-align:center">
     <h1>⛪ Este endereço foi desativado</h1>
     <p>O Sistema de Gestão Paroquial agora tem endereço próprio:</p>
     <p><a href="https://paroquia-pro.fly.dev/psj/">paroquia-pro.fly.dev/psj</a></p>
     <p style="color:#6b7280;font-size:.9rem">Atualize seu favorito. 🙏</p>
   </div>`
));

// ======================================================
// NORMALIZAÇÃO DO TEXTO RECEBIDO
// Alguns aparelhos/encaminhamentos entregam o texto percent-encoded
// (%20, %C3%A1...) e/ou com acento quebrado (UTF-8 lido como Latin-1:
// "OlÃ¡" em vez de "Olá"). Sem tratar, uma mensagem como
// "Olá! Recebi seu orçamento e desejo contratar" chega ilegível e o bot
// não entende a intenção. Esta função conserta os dois casos com segurança.
// ======================================================
function temMojibakeUtf8(s){
  // marcadores de UTF-8 lido como Latin-1: 0xC2/0xC3 seguidos de 0x80-0xBF
  for (let i = 0; i < s.length - 1; i++) {
    const a = s.charCodeAt(i), b = s.charCodeAt(i + 1);
    if ((a === 0xC2 || a === 0xC3) && b >= 0x80 && b <= 0xBF) return true;
  }
  return false;
}

function normalizarTextoRecebido(raw) {
  let s = String(raw == null ? "" : raw);

  // 1) Percent-encoding (%20, %C3%A1...). So tenta se houver o padrao %XX.
  if (/%[0-9A-Fa-f]{2}/.test(s)) {
    try { s = decodeURIComponent(s); } catch (_) { /* mantem como esta */ }
  }

  // 2) Mojibake: UTF-8 lido como Latin-1 ("OlÃ¡" -> "Ola"). So age se houver
  //    marcadores e se o conserto NAO introduzir caractere de substituicao
  //    (evita corromper texto que ja estava correto).
  if (temMojibakeUtf8(s)) {
    try {
      const fixed = Buffer.from(s, "latin1").toString("utf8");
      if (fixed.indexOf(String.fromCharCode(0xFFFD)) === -1) s = fixed;
    } catch (_) { /* mantem como esta */ }
  }

  return s;
}

// ================= INICIALIZAR SISTEMAS =================
console.log("\n🚀 Iniciando sistema integrado (ChatBot + Comemorações + Pausa Especial)...\n");
inicializarPausaEspecial();
inicializarScheduler();
inicializarDiaFesta();   // 26/11: so envia com a chave ligada no PhotoMusic Pro
require("./utils/conexaoZapi.js").iniciar();   // 27/11: vigia do WhatsApp (a cada 3 min; avisa o PhotoMusic Pro quando cai/volta)
inicializarFollowupLeads();
inicializarLembreteOrcamento();
inicializarEnvioAgendado();
inicializarAvisosGaleria();
inicializarLembreteTarefas();
inicializarReativacaoTick();

// ================= FILA SEQUENCIAL POR USUÁRIO =================
// Garante que duas mensagens do mesmo número nunca sejam processadas
// ao mesmo tempo — a segunda sempre espera a primeira terminar.
// Isso evita race conditions quando o usuário digita rápido
// (ex: "7" e "1" antes do bot responder com as opções de evento).
const userQueues = new Map(); // Map<telefone, Promise>

function processarComFila(telefone, fn) {
  const atual = userQueues.get(telefone) || Promise.resolve();

  const proxima = atual
    .then(() => fn())
    .catch(err => console.error(`🚨 Erro na fila [${telefone}]:`, err));

  userQueues.set(telefone, proxima);

  // Auto-limpeza: remove da Map quando a fila deste usuário esvazia
  proxima.finally(() => {
    if (userQueues.get(telefone) === proxima) {
      userQueues.delete(telefone);
    }
  });

  return proxima;
}

/**
 * A pessoa REAGIU à mensagem (o coração que fica colado na bolha).
 *
 * 🚨 CASO REAL, 15/10/2026: a Patrícia recebeu o "feliz aniversário", reagiu
 * com um ❤️ - e o bot abriu o MENU DE BOAS-VINDAS, depois disse "Opção
 * inválida" e, duas horas depois, cobrou "Vamos montar o seu orçamento?".
 * Ela só agradeceu um carinho. Mario: *"não era para acontecer"*.
 *
 * O porquê: reação não tem `text.message`. O corpo chegava VAZIO, o bot via
 * conversa nova e fazia o que faz com conversa nova.
 *
 * 📌 Reação NÃO é pergunta: o bot não responde nada a ela.
 */
function extrairReacao(payload) {
  const r = payload?.reaction || payload?.reactionMessage || payload?.message?.reaction || null;
  if (!r) return null;
  const valor = typeof r === "string" ? r : (r.value || r.emoji || r.reaction || r.text || "");
  return { valor: String(valor || "") };
}

// Função central de processamento do webhook Z-API
async function processarWebhook(req, res) {
  try {
    // Log detalhado do payload bruto recebido da Z-API
    console.log("📩 Payload recebido da Z-API:", JSON.stringify(req.body, null, 2));

    const payload = req.body;

    /* ❤️ REAÇÃO NÃO É MENSAGEM. Para aqui, antes de fila e de sessão: sem isto
       o bot abre o menu de boas-vindas para quem só mandou um coração. */
    /* 🔕 01/12/2026: aviso do proprio WhatsApp (criptografia, chamada, codigo de seguranca...) nao e mensagem.
       Para aqui, antes de fila e de sessao: sem isto o bot abria o menu do Rapha para quem nao escreveu nada. */
    const aviso = avisoDoWhatsapp(payload);
    if (aviso) {
      console.log(`🔕 [webhook] ${aviso} de ${payload.phone} - nao e mensagem, o bot nao responde.`);
      res.sendStatus(200);
      return;
    }

    const reacao = extrairReacao(payload);
    if (reacao) {
      console.log(`❤️ [webhook] Reação de ${payload.phone}: "${reacao.valor}" - o bot não responde a reação.`);
      res.sendStatus(200);
      return;
    }

    // Clique em lista/botão vira o mesmo texto que a digitação produziria.
    // Null quando a mensagem é comum (aí segue o caminho de sempre).
    const respostaClique = extrairRespostaDeClique(payload);
    if (respostaClique) {
      console.log(`👆 [webhook] Clique recebido de ${payload.phone}: "${respostaClique}" (tratado como texto digitado)`);
    }

    /* Pedido feito pelo CATÁLOGO do WhatsApp (2026-09-07). Não tem
       `text.message`: sem isto o corpo chega vazio e o bot fica mudo.
       Os nomes dos produtos viram o texto da mensagem — é o mesmo caminho
       de quem escreve "quero cabine e 360" — e o pedido cru segue junto em
       `pedidoCatalogo` para o index.js agradecer citando o que foi pedido. */
    const pedidoCatalogo = extrairPedidoDeCatalogo(payload);
    if (pedidoCatalogo) {
      console.log(`🛒 [webhook] Pedido do catálogo de ${payload.phone}: ` +
        JSON.stringify(pedidoCatalogo.itens));
    }

    // Monta o objeto message no formato que o index.js espera
    const message = {
      // Número de quem enviou a mensagem
      from: payload.phone ? payload.phone + "@c.us" : null,
      phone: payload.phone || null,

      // Número da instância (bot)
      to: payload.connectedPhone ? payload.connectedPhone + "@c.us" : null,

      // Texto da mensagem (normalizado: corrige percent-encoding e mojibake).
      // `respostaClique` entra na frente: um clique em lista/botão é tratado
      // exatamente como se o cliente tivesse digitado aquele número.
      body: respostaClique
        || pedidoCatalogo?.texto
        || normalizarTextoRecebido(payload.text?.message || payload.body || ""),
      text: respostaClique
        ? { message: respostaClique }
        : pedidoCatalogo
          ? { message: pedidoCatalogo.texto }
          : payload.text
            ? { ...payload.text, message: normalizarTextoRecebido(payload.text.message || "") }
            : null,

      // Pedido do catálogo (null quando a mensagem é comum).
      pedidoCatalogo: pedidoCatalogo || null,

      // Indica se é grupo
      isGroup: payload.isGroup || false,
      isGroupMsg: payload.isGroup || payload.isGroupMsg || false,

      // Em grupo, quem REALMENTE enviou a mensagem (autor). No privado fica
      // nulo e usamos o phone. Usado para autorizar operadores por número.
      participantPhone: payload.participantPhone || payload.participantLid || null,

      // ESSENCIAL: distingue bot (fromApi=true) de operador (fromApi=false/undefined)
      fromMe: payload.fromMe || false,
      fromApi: payload.fromApi || false,

      // ID único da mensagem (deduplicador)
      messageId: payload.messageId || payload.id || null,
      id: payload.messageId || payload.id || null,

      // Tipo e metadados
      type: payload.type || null,
      isNewsletter: payload.isNewsletter || false,
      isEdit: payload.isEdit || false,
      chatName: payload.chatName || null,
      senderName: payload.senderName || null,

      // ESSENCIAL: captura mensagens citadas (para pegar o cliente automaticamente)
      // 📸 18/11/2026: o bloco do toque em lista/botao (o titulo do item separa "evento 1" de "opcao 1")
      listResponseMessage: payload.listResponseMessage || null,
      buttonsResponseMessage: payload.buttonsResponseMessage || null,

      quotedMsg: payload.quotedMsg || payload.quotedMessage || null,
      quotedMessage: payload.quotedMessage || payload.quotedMsg || null
    };

    // Log do objeto message já normalizado
    console.log("📩 Objeto message montado:", JSON.stringify(message, null, 2));

    // ✅ Responde ao webhook IMEDIATAMENTE para não dar timeout na Z-API.
    // O processamento real acontece de forma assíncrona na fila do usuário.
    res.sendStatus(200);

    /* Chave da fila. 🚨 O que vem da linha do operador (fromMe) ganha fila
       PRÓPRIA: quando o Mario digita dentro do chat do cliente, a Z-API manda
       phone = número do CLIENTE, e o comando dele ficava atrás do envio em
       andamento, chegando só quando não adiantava mais. Ver
       utils/filaWebhook.js. */
    const chaveFilai = escolherChaveFila(payload);

    // Enfileira o processamento desta mensagem — garante ordem FIFO por usuário
    processarComFila(chaveFilai, () => handleIncomingMessage(message));

  } catch (error) {
    console.error("🚨 Erro ao processar mensagem:", error);
    // res.sendStatus já foi chamado — não chamar novamente
  }
}

// Rotas do webhook — /webhook e /message são equivalentes
app.post("/webhook", processarWebhook);
app.post("/message", processarWebhook);

// Porta configurável via variável de ambiente (Fly.io injeta PORT=8080)
const PORT = process.env.PORT || 8080;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Servidor rodando na porta ${PORT}`);
  console.log(`✅ ChatBot + Comemorações rodando juntos em 1 processo\n`);
});

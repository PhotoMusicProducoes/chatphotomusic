// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\teste-aviso-whatsapp.js
// 01/12/2026: aviso do proprio WhatsApp (criptografia, chamada, codigo de seguranca...) nao abre o menu do Rapha.
// Rodar: node teste-aviso-whatsapp.js (saida 0 = ok)
const fs = require("fs");
const { avisoDoWhatsapp } = require("./utils/webhookPayload.js");
let ok = 0, falhas = 0;
function checa(c, n) { if (c) ok++; else { falhas++; console.log("FALHOU: " + n); } }
const base = { type: "ReceivedCallback", phone: "5521999990000", fromMe: false, isGroup: false, momment: 1 };

// avisos do WhatsApp: ignorados
checa(avisoDoWhatsapp({ ...base, notification: "E2E_ENCRYPTED" }) !== "", "1) aviso de criptografia (conversa nova)");
checa(avisoDoWhatsapp({ ...base, notification: "CALL_MISSED_VOICE" }) !== "", "2) chamada perdida");
checa(avisoDoWhatsapp({ ...base, notification: "REVOKE" }) !== "", "3) mensagem apagada");
checa(avisoDoWhatsapp({ ...base, notification: "SECURITY_CODE_CHANGED", notificationParameters: [] }) !== "", "4) codigo de seguranca alterado");
checa(avisoDoWhatsapp({ ...base, waitingMessage: true }) !== "", "5) aguardando mensagem (ainda nao decifrada)");
checa(avisoDoWhatsapp({ ...base, type: "MessageStatusCallback", status: "READ" }) !== "", "6) status de leitura");
checa(avisoDoWhatsapp({ ...base, type: "PresenceChatCallback", status: "COMPOSING" }) !== "", "7) digitando...");

// mensagens de verdade: seguem
checa(avisoDoWhatsapp({ ...base, text: { message: "Oi, quero orçamento" } }) === "", "8) texto do cliente continua mensagem");
checa(avisoDoWhatsapp({ ...base, image: { imageUrl: "x" } }) === "", "9) foto continua mensagem");
checa(avisoDoWhatsapp({ ...base, audio: { audioUrl: "x" } }) === "", "10) audio continua mensagem");
checa(avisoDoWhatsapp({ ...base, listResponseMessage: { selectedRowId: "1" } }) === "", "11) clique em lista continua mensagem");
checa(avisoDoWhatsapp({ ...base, waitingMessage: false, text: { message: "1" } }) === "", "12) waitingMessage=false e mensagem normal");
checa(avisoDoWhatsapp({ ...base, fromMe: true, fromApi: true, text: { message: "orcamento" } }) === "", "13) mensagem do proprio bot segue o caminho de sempre");
checa(avisoDoWhatsapp(null) === "" && avisoDoWhatsapp({}) === "", "14) payload vazio nao quebra");

// ligacao no webhook: antes da fila/sessao e antes da reacao
const srv = fs.readFileSync(__dirname + "/server.js", "utf8");
const iA = srv.indexOf("const aviso = avisoDoWhatsapp(payload)"), iR = srv.indexOf("const reacao = extrairReacao(payload)"), iF = srv.lastIndexOf("processarComFila(");
checa(iA > 0 && iA < iR && iA < iF, "15) o webhook barra o aviso antes de qualquer resposta");

console.log(`${ok} ok, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);

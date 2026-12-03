// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\teste-voltou-depois-do-sair.js
// 03/12/2026 (Mario, caso Jonathas): o cliente digitou "Sair", depois "Oi" e pediu "o mesmo orçamento com
// apenas 4 horas". O bot ficou mudo esperando o operador. Agora quem volta a escrever é atendido de novo.
// Rodar:  node teste-voltou-depois-do-sair.js   (conferir o CÓDIGO DE SAÍDA)

const fs = require("fs");
const path = require("path");
const ARQ_SESSOES = path.join(__dirname, "sessions.json");
const ARQ_RR = path.join(__dirname, "followupRespostaRapida.json");
const guardar = (a) => (fs.existsSync(a) ? fs.readFileSync(a, "utf8") : null);
const sessoesAntes = guardar(ARQ_SESSOES), rrAntes = guardar(ARQ_RR);
function devolver(a, c) { if (c === null) { try { fs.unlinkSync(a); } catch (e) {} } else fs.writeFileSync(a, c, "utf8"); }

const enviados = [];
const utils = require("./utils/index.js");
const numerado = (t, o) => t + "\n\n" + (o || []).map(x => `*${x.id}* - ${x.label || x.title}`).join("\n");
utils.sendText       = async (c, t) => { enviados.push([String(c), String(t)]); return true; };
utils.sendTyping     = async () => {};
utils.sendButtonList = async (c, t, o) => { enviados.push([String(c), "BOTOES: " + numerado(t, o)]); return true; };
utils.sendOptionList = async (c, t, o) => { enviados.push([String(c), "LISTA: " + numerado(t, o)]); return true; };
utils.sendFileByUrl  = async () => true;
utils.enviarPdfComLink = async () => true;
require("./utils/intervaloEnvio.js").esperaEntreEnvios = () => 0;
require("./services/avaliacaoEmpresa.js").enviarAvaliacaoEmpresa = async () => {};

const axios = require("axios");
axios.post = async (url) => ({ data: /lead-cliente-respondeu/.test(url) ? { v2: true, status: "bloqueado", id: 7, nome: "Jonathas Silva" } : {} });
axios.get  = async () => ({ data: {} });

const bot = require("./index.js");
const { sessions } = require("./utils/sessions");
const OPERADOR = "5521964428172@c.us";

let falhas = 0, seq = 0;
function checar(nome, ok, detalhe = "") {
  console.log(`${ok ? "✅" : "❌"} ${nome}${ok ? "" : "  → " + String(detalhe).slice(0, 600)}`);
  if (!ok) falhas++;
}
async function cliente(chat, texto) {
  enviados.length = 0;
  await bot.handleIncomingMessage({ phone: chat, messageId: "vs-" + (++seq), text: { message: texto }, fromMe: false });
  await new Promise(r => setTimeout(r, 30));
}
const paraCliente = (chat) => enviados.filter(e => e[0].replace(/\D/g, "").endsWith(chat.slice(-8))).map(e => e[1]).join("\n");
const paraOperador = () => enviados.filter(e => e[0] === OPERADOR).map(e => e[1]).join("\n");

function sessao(chat, step, orc) {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  sessions[chat] = { step, menuInicialEnviado: true, clienteEscreveuTexto: true, nome: "Jonathas",
    orcamento: Object.assign({ nome: "Jonathas", celebracaoId: 2, convidados: 100, data: "20/12/2026", dias: 1,
      bairro: "Barra da Tijuca", cidade: "Rio de Janeiro", horaInicio: "13:00", horaFim: "22:00", duracao: "9 horas", horas: 9,
      servicosEnviados: [3], servicosDetalhados: [], situacao: "definitivo" }, orc || {}),
    servicosEnviados: [3] };
  return sessions[chat];
}

(async () => {
  const A = "5521900001601";

  console.log("— caso Jonathas: Sair, Oi —");
  sessao(A, "orcamento_escolher_servico");
  await cliente(A, "Sair");
  checar("'Sair': despede e para", /Não vamos mais enviar mensagens/.test(paraCliente(A)) && sessions[A].step === "pausado_followup", sessions[A].step + " | " + paraCliente(A));
  await cliente(A, "Oi");
  checar("'Oi' depois: o bot volta e pergunta como pode ajudar", /Que bom ter você de volta, \*Jonathas\*! 😊 Como posso te ajudar\?/.test(paraCliente(A)) && sessions[A].step === "retorno_como_ajudar", sessions[A].step + " | " + paraCliente(A));
  checar("não manda 'assuma o atendimento' ao operador", !/assuma o atendimento/.test(paraOperador()), paraOperador());
  checar("lembretes automáticos continuam desligados", sessions[A].optOutLembretes === true);
  await cliente(A, "Boa tarde! Gostaria de obter o mesmo orçamento pra um período de apenas 4 horas, por favor");
  checar("entendeu o pedido e resolve sozinho (mesmo orçamento com 4h)", sessions[A].orcamento.horas === 4 && sessions[A].orcamento.horaFim === "17:00", JSON.stringify({ h: sessions[A].orcamento.horas, f: sessions[A].orcamento.horaFim }));

  console.log("\n— voltou já pedindo —");
  sessao(A, "orcamento_pos");
  await cliente(A, "Sair");
  await cliente(A, "Quero o mesmo orçamento com apenas 4 horas");
  checar("pedido direto depois do Sair: refaz com 4h, sem perguntar", sessions[A].orcamento.horas === 4 && !/Que bom ter você de volta/.test(paraCliente(A)), paraCliente(A));

  console.log("\n— não entendeu —");
  sessao(A, "orcamento_pos");
  await cliente(A, "Sair");
  await cliente(A, "Oi");
  await cliente(A, "meu primo vai casar ano que vem, vocês fazem drone?");
  checar("não entendeu: avisa que vai chamar alguém e passa para a equipe", /Vou chamar alguém da nossa equipe/.test(paraCliente(A)) && /voltou a escrever depois do "Sair"/.test(paraOperador()) && sessions[A].step === "pausado_followup", sessions[A].step + " | " + paraCliente(A) + " | " + paraOperador());
  await cliente(A, "alô?");
  checar("depois disso o bot fica quieto (a equipe atende)", paraCliente(A) === "", paraCliente(A));

  console.log("\n— entendeu outras coisas —");
  sessao(A, "orcamento_pos");
  await cliente(A, "Sair");
  await cliente(A, "Oi");
  await cliente(A, "quero ver mais detalhes dos serviços");
  checar("'detalhes': manda os detalhes e o menu", (sessions[A].orcamento.servicosDetalhados || []).includes(3) && sessions[A].step === "orcamento_pos", sessions[A].step);

  console.log("\n— Sair no meio do questionário, sem orçamento —");
  sessao(A, "orcamento_convidados", { servicosEnviados: [] });
  sessions[A].servicosEnviados = [];
  sessions[A].ultimaPerguntaNaoRespondida = "Quantos convidados?";
  await cliente(A, "Sair");
  await cliente(A, "oi");
  checar("'oi': pergunta como pode ajudar", /Como posso te ajudar\?/.test(paraCliente(A)), paraCliente(A));
  await cliente(A, "quero continuar o orçamento");
  checar("'continuar o orçamento': volta para a pergunta onde parou", sessions[A].step === "orcamento_convidados" && /Quantos convidados\?/.test(paraCliente(A)), sessions[A].step + " | " + paraCliente(A));

  console.log("\n— pausa do operador continua igual —");
  sessao(A, "pausado_followup");
  await cliente(A, "Oi");
  checar("sem 'Sair' (follow-up/operador): bot segue quieto e avisa o operador", sessions[A].step === "pausado_followup" && paraCliente(A) === "" && /assuma o atendimento/.test(paraOperador()), paraCliente(A) + " | " + paraOperador());

  devolver(ARQ_SESSOES, sessoesAntes); devolver(ARQ_RR, rrAntes);
  console.log(`\n${falhas === 0 ? "✅ TUDO CERTO" : "❌ " + falhas + " FALHA(S)"}`);
  process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { console.error(e); devolver(ARQ_SESSOES, sessoesAntes); devolver(ARQ_RR, rrAntes); process.exit(2); });

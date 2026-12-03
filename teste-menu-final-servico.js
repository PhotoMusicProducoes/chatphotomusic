// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\teste-menu-final-servico.js
// 03/12/2026 (Mario): no menu final a cliente da Foto Cabine perguntou "Vocês tem a plataforma 360º?" e o bot
// respondeu "Não entendi". Agora: serviço citado que ela ainda não recebeu = orçamento dele na hora;
// pergunta escrita que o menu não entende = vai para a equipe (não prende no "responda com o número").
// Rodar:  node teste-menu-final-servico.js   (conferir o CÓDIGO DE SAÍDA)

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
axios.post = async () => ({ data: {} });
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
  await bot.handleIncomingMessage({ phone: chat, messageId: "ms-" + (++seq), text: { message: texto }, fromMe: false });
  await new Promise(r => setTimeout(r, 30));
}
const paraCliente = (chat) => enviados.filter(e => e[0].replace(/\D/g, "").endsWith(chat.slice(-8))).map(e => e[1]).join("\n");
const paraOperador = () => enviados.filter(e => e[0] === OPERADOR).map(e => e[1]).join("\n");

async function comMenu(chat) {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  sessions[chat] = { step: "orcamento_pos", menuInicialEnviado: true, clienteEscreveuTexto: true, nome: "Carla",
    orcamento: { nome: "Carla", celebracaoId: 2, convidados: 100, data: "20/12/2026", dias: 1, bairro: "Barra da Tijuca", cidade: "Rio de Janeiro",
      horaInicio: "19:00", horaFim: "23:00", duracao: "4 horas", horas: 4, servicosEnviados: [1], servicosDetalhados: [], situacao: "definitivo" },
    servicosEnviados: [1] };
  enviados.length = 0;
  await bot.perguntarPosOrcamento(chat, sessions[chat]);
}

(async () => {
  const A = "5521900001701";

  console.log("— serviço citado no menu final —");
  await comMenu(A);
  await cliente(A, "Vocês tem a plataforma 360º?");
  checar("responde 'Temos sim' e manda o orçamento da Plataforma 360", /Temos sim! 😊 Já te mando o orçamento de \*Plataforma 360/.test(paraCliente(A)) && sessions[A].orcamento.servicosEnviados.includes(3), paraCliente(A));
  checar("não responde 'Não entendi'", !/Não entendi/.test(paraCliente(A)), paraCliente(A));
  checar("e volta ao menu final", sessions[A].step === "orcamento_pos", sessions[A].step);

  console.log("\n— pergunta que o menu não entende —");
  await comMenu(A);
  await cliente(A, "Vocês fazem drone?");
  checar("vai para a equipe como dúvida", /Recebi a sua dúvida/.test(paraCliente(A)) && /DÚVIDA sobre o orçamento/.test(paraOperador()) && /drone/.test(paraOperador()), paraCliente(A) + " | " + paraOperador());
  await comMenu(A);
  await cliente(A, "A cabine tem impressão na hora?");
  checar("serviço que já recebeu + pergunta: equipe responde (não manda orçamento de novo)", /Recebi a sua dúvida/.test(paraCliente(A)) && sessions[A].orcamento.servicosEnviados.join() === "1", paraCliente(A));

  console.log("\n— agradecimento / 'vou passar e retorno' —");
  await comMenu(A);
  await cliente(A, "Ok, obrigada!\nVou está passando para o setor financeiro da empresa e entro em contato!");
  checar("caso real: NÃO vira dúvida, encerra com 'fico no aguardo'", /Fico no aguardo/.test(paraCliente(A)) && !/Recebi a sua dúvida/.test(paraCliente(A)) && paraOperador() === "" && sessions[A].step === "finalizado", paraCliente(A) + " | " + paraOperador());
  await comMenu(A);
  await cliente(A, "Muito obrigada pela atenção, vou ver com meu marido");
  checar("'vou ver com meu marido': encerra, sem chamar a equipe", sessions[A].step === "finalizado" && paraOperador() === "", paraCliente(A));
  await comMenu(A);
  await cliente(A, "Obrigada! Mas a cabine imprime na hora?");
  checar("agradecimento COM pergunta continua indo para a equipe", /Recebi a sua dúvida/.test(paraCliente(A)), paraCliente(A));

  console.log("\n— o de sempre —");
  await comMenu(A);
  await cliente(A, "xyz");
  checar("resposta curta sem sentido: 'Não entendi' + menu (como antes)", /Não entendi/.test(paraCliente(A)), paraCliente(A));
  await comMenu(A);
  await cliente(A, "4");
  checar("'4' continua sendo 'outro orçamento'", sessions[A].step === "orcamento_escolher_servico", sessions[A].step);

  devolver(ARQ_SESSOES, sessoesAntes); devolver(ARQ_RR, rrAntes);
  console.log(`\n${falhas === 0 ? "✅ TUDO CERTO" : "❌ " + falhas + " FALHA(S)"}`);
  process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { console.error(e); devolver(ARQ_SESSOES, sessoesAntes); devolver(ARQ_RR, rrAntes); process.exit(2); });

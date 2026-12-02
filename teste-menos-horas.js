// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\teste-menos-horas.js
// 02/12/2026 (Mario, caso Jonathas): evento de 7h ou mais orçado inteiro -> menu final oferece
// "Quero este orçamento com menos horas", pergunta quantas e refaz os MESMOS serviços com esse período.
// Também: "22:0" é 22:00 (antes virava 22h + meia-noite).
// Rodar:  node teste-menos-horas.js   (conferir o CÓDIGO DE SAÍDA)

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
const posts = [];
axios.post = async (url, body) => { posts.push([url, body]); return { data: {} }; };
axios.get  = async () => ({ data: {} });

const bot = require("./index.js");
const { sessions } = require("./utils/sessions");
const { normalizarHorario, normalizarIntervaloHorario } = require("./services/fluxoOrcamento.js");

let falhas = 0, seq = 0;
function checar(nome, ok, detalhe = "") {
  console.log(`${ok ? "✅" : "❌"} ${nome}${ok ? "" : "  → " + String(detalhe).slice(0, 600)}`);
  if (!ok) falhas++;
}
async function cliente(chat, texto) {
  enviados.length = 0; posts.length = 0;
  await bot.handleIncomingMessage({ phone: chat, messageId: "mh-" + (++seq), text: { message: texto }, fromMe: false });
  await new Promise(r => setTimeout(r, 30));
}
const paraCliente = (chat) => enviados.filter(e => e[0].replace(/\D/g, "").endsWith(chat.slice(-8))).map(e => e[1]).join("\n");

function sessao(chat, orc) {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  sessions[chat] = { step: "orcamento_pos", menuInicialEnviado: true, clienteEscreveuTexto: true,
    orcamento: Object.assign({ nome: "Jonathas", celebracaoId: 2, convidados: 100, data: "20/12/2026", dias: 1,
      bairro: "Barra da Tijuca", cidade: "Rio de Janeiro", servicosEnviados: [3], servicosDetalhados: [], situacao: "definitivo" }, orc),
    servicosEnviados: [3] };
  return sessions[chat];
}
async function comMenu(chat, orc) {
  const s = sessao(chat, orc);
  enviados.length = 0;
  await bot.perguntarPosOrcamento(chat, s);
  return s;
}
const LONGO = { horaInicio: "13:00", horaFim: "22:00", duracao: "9 horas", horas: 9 };

(async () => {
  const A = "5521900001501";

  console.log("— horário digitado pela metade —");
  checar("'22:0' é 22:00 (não 22h + meia-noite)", normalizarHorario("22:0") === "22:00" && normalizarIntervaloHorario("22:0") === null, JSON.stringify(normalizarIntervaloHorario("22:0")));
  checar("'22:3' é 22:30", normalizarHorario("22:3") === "22:30");
  checar("o de sempre continua: 19h às 23h, 18h30min, 24h, data", JSON.stringify(normalizarIntervaloHorario("19h às 23h")) === '{"inicio":"19:00","fim":"23:00"}'
    && normalizarHorario("18h30min") === "18:30" && normalizarHorario("24h") === "00:00" && normalizarHorario("01/06/2026") === null);

  console.log("\n— menu final —");
  await comMenu(A, LONGO);
  let m = paraCliente(A);
  checar("orçamento de 9h: aparece 'com menos horas' antes de 'outro orçamento'", /\*4\* - Quero este orçamento com \*menos horas\*/.test(m) && /\*5\* - Quero outro orçamento/.test(m) && /\*6\* - Por enquanto/.test(m), m);
  await comMenu(A, { horaInicio: "19:00", horaFim: "23:00", duracao: "4 horas", horas: 4 });
  m = paraCliente(A);
  checar("orçamento de 4h: menu de sempre (5 opções)", !/menos horas/.test(m) && /\*4\* - Quero outro orçamento/.test(m) && /\*5\* - Por enquanto/.test(m), m);
  await comMenu(A, Object.assign({}, LONGO, { dias: 2 }));
  checar("evento de vários dias: não oferece", !/menos horas/.test(paraCliente(A)), paraCliente(A));

  console.log("\n— escolhendo a opção —");
  await comMenu(A, LONGO);
  await cliente(A, "4");
  checar("pergunta quantas horas, lembrando o que foi orçado", sessions[A].step === "orcamento_menos_horas" && /9 horas/.test(paraCliente(A)) && /Quantas horas/.test(paraCliente(A)), paraCliente(A));
  await cliente(A, "12");
  checar("mais horas que o orçado: pede um número menor e espera", sessions[A].step === "orcamento_menos_horas" && /número menor/.test(paraCliente(A)), paraCliente(A));
  await cliente(A, "4 horas");
  let o = sessions[A].orcamento;
  checar("refaz com 4h a partir do início do evento", o.horas === 4 && o.horaInicio === "13:00" && o.horaFim === "17:00" && o.duracao === "4 horas", JSON.stringify(o));
  checar("guarda o horário do evento", o.horarioEvento && o.horarioEvento.inicio === "13:00" && o.horarioEvento.fim === "22:00", JSON.stringify(o.horarioEvento));
  checar("avisa o cliente do novo período", /refazer o orçamento com \*4 horas\*/.test(paraCliente(A)), paraCliente(A));
  checar("manda de novo os MESMOS serviços e volta ao menu final (sem a opção, já é curto)", (o.servicosEnviados || []).includes(3) && sessions[A].step === "orcamento_pos" && !/menos horas/.test(paraCliente(A)), sessions[A].step + " | " + JSON.stringify(o.servicosEnviados));

  console.log("\n— escrito, como o Jonathas escreveu —");
  await comMenu(A, LONGO);
  await cliente(A, "Boa tarde! Gostaria de obter o mesmo orçamento pra um período de apenas 4 horas, por favor");
  o = sessions[A].orcamento;
  checar("frase com as horas: refaz direto, sem perguntar de novo", o.horas === 4 && o.horaFim === "17:00" && !/Quantas horas/.test(paraCliente(A)), JSON.stringify({ h: o.horas, f: o.horaFim }) + " | " + paraCliente(A));
  await comMenu(A, LONGO);
  await cliente(A, "quero com menos horas");
  checar("'com menos horas' sem número: pergunta quantas", sessions[A].step === "orcamento_menos_horas", sessions[A].step);
  await cliente(A, "voltar");
  checar("'voltar' devolve ao menu final", sessions[A].step === "orcamento_pos", sessions[A].step);

  devolver(ARQ_SESSOES, sessoesAntes); devolver(ARQ_RR, rrAntes);
  console.log(`\n${falhas === 0 ? "✅ TUDO CERTO" : "❌ " + falhas + " FALHA(S)"}`);
  process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { console.error(e); devolver(ARQ_SESSOES, sessoesAntes); devolver(ARQ_RR, rrAntes); process.exit(2); });

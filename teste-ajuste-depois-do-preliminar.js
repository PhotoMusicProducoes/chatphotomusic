// teste-ajuste-depois-do-preliminar.js - cliente 21 99672-3874 (12-14/12/2026)
// Mandou "Oi", nao escolheu nada, recebeu o PRELIMINAR (enxuto). Dois dias depois tocou "Sim, quero" (ajustar com os dados
// do evento) e parou no nome. Regra do Mario: quem JA recebeu o preliminar so recebe LEMBRETE do que falta; o orcamento
// PERSONALIZADO sai quando tudo estiver informado (ou se travar so no e-mail/aniversario, com o resto completo);
// o PRELIMINAR nunca vai de novo. O plugin e simulado. Rodar:  node teste-ajuste-depois-do-preliminar.js  (CODIGO DE SAIDA)
const registro = [];
const utils = require("./utils/index.js");
utils.sendText       = async (_c, t) => { registro.push("TEXTO: " + String(t)); return true; };
utils.sendTyping     = async () => {};
utils.sendFileByUrl  = async () => { registro.push("ARQUIVO"); return true; };
utils.sendButtonList = async (_c, t) => { registro.push("BOTOES: " + String(t)); return true; };
utils.sendOptionList = async (_c, t) => { registro.push("LISTA: " + String(t)); return true; };
utils.enviarPdfComLink = async () => { registro.push("PDF"); };
const gerados = [];
utils.gerarOrcamento = async (_s, _c, slugs, op) => { gerados.push({ slugs, op: op || {} }); return { id: "T9", url: "https://exemplo/t.pdf", total: 1 }; };
require("./utils/intervaloEnvio.js").esperaEntreEnvios = () => 0;
require("./services/avaliacaoEmpresa.js").enviarAvaliacaoEmpresa = async () => {};
const axios = require("axios");
axios.post = async () => ({ data: {} });
axios.get  = async () => ({ data: {} });
const fs = require("fs");
const ARQ = require("path").join(__dirname, "sessions.json");
const antes = fs.existsSync(ARQ) ? fs.readFileSync(ARQ, "utf8") : null;
const bot = require("./index.js");
const { sessions } = require("./utils/sessions");
const job = require("./jobs/lembreteOrcamento.js");
const DTF = Intl.DateTimeFormat;
global.Intl.DateTimeFormat = function (l, o) { if (o && o.hour && !o.minute) return { format: () => "15" }; return new DTF(l, o); };
let falhas = 0, seq = 0;
function checar(n, ok, d = "") { console.log(`${ok ? "✅" : "❌"} ${n}${ok ? "" : "  → " + String(d).slice(0, 500)}`); if (!ok) falhas++; }
const CHAT = "5521900000387";
const MIN = 60000;
const sess = () => sessions[CHAT] || {};
async function cliente(t) { registro.length = 0; await bot.handleIncomingMessage({ phone: CHAT, messageId: "aj-" + (++seq), text: { message: t }, fromMe: false }); return registro.join("\n"); }
async function passaTempo(min) {
  const s = sess(); s.ultimaInteracao -= min * MIN; if (s.lembreteOrcUltimoEnvio) s.lembreteOrcUltimoEnvio -= min * MIN;
  registro.length = 0; gerados.length = 0; await job.executarLembreteOrcamento(); return registro.join("\n");
}
function depoisDoPreliminar(orc) {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  sessions[CHAT] = { step: "lembrete_retomar", lembreteRetomarStep: "aguardando_opcao", menuInicialEnviado: true, clienteEscreveuTexto: true,
    ultimaInteracao: Date.now() - 2 * 24 * 60 * MIN, lembreteOrcEstagio: 9, lembreteOrcamentoEnviado: true, envioEnxutoOk: true,
    orcamento: Object.assign({ servicosEnviados: [1, 13, 3, 7], situacao: "preliminar", enviadoSemDados: true, preliminarEnviadoEm: Date.now() - 2 * 24 * 60 * MIN }, orc || {}) };
}
(async () => {
  console.log("\n— 'Oi' e sumiu: o preliminar sai e fica marcado como SEM os dados do evento —");
  Object.keys(sessions).forEach(k => delete sessions[k]);
  await cliente("Oi");
  await passaTempo(31); await passaTempo(40);
  checar("preliminar enviado", /Este é um orçamento \*preliminar\*/.test(registro.join("\n")) || !!sess().orcamento.preliminarEnviadoEm, registro.join("\n"));
  checar("marcado como sem os dados do evento", sess().orcamento.enviadoSemDados === true, JSON.stringify(sess().orcamento));

  console.log("\n— o caso dela: 'Sim, quero' e parou no nome —");
  depoisDoPreliminar();
  let r = await cliente("Sim, quero");
  checar("pergunta o nome (começa a personalizar)", /Qual o seu nome/.test(r), r);
  r = await passaTempo(31);
  checar("30 min: só LEMBRA a pergunta que falta", /Qual o seu nome/.test(r) && !/(ARQUIVO|PDF)/.test(r) && gerados.length === 0, r);
  r = await passaTempo(40);
  checar("1h: NÃO manda o preliminar de novo", !/(ARQUIVO|PDF)/.test(r) && gerados.length === 0 && !/preliminar/i.test(r), r);
  r = await passaTempo(24 * 60);
  checar("dias depois: continua sem preliminar", gerados.length === 0 && !/(ARQUIVO|PDF)/.test(r), r);

  console.log("\n— respondeu tudo e travou no e-mail: sai o PERSONALIZADO —");
  depoisDoPreliminar({ nome: "Carla", celebracaoId: 3, celebracao: "Aniversário Adulto", convidados: 90, data: "20/03/2027",
    horaInicio: "19:00", horaFim: "23:00", horas: 4, duracao: "4 horas", bairro: "Tijuca", cidade: "Rio de Janeiro", servicosPrevios: [1, 3] });
  sess().step = "coletar_email_opcional"; sess().ultimaInteracao = Date.now(); sess().lembreteOrcEstagio = 0; delete sess().lembreteOrcUltimoEnvio;
  await passaTempo(31);
  r = await passaTempo(40);
  checar("orçamento enviado com os dados dela", gerados.length >= 1 || /(ARQUIVO|PDF)/.test(r), r);
  checar("sem o convite de 'preliminar' de novo", !/Este é um orçamento \*preliminar\*/.test(r), r);

  if (antes !== null) fs.writeFileSync(ARQ, antes);
  console.log(falhas ? `\n❌ ${falhas} falha(s)` : "\n✅ tudo certo");
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); if (antes !== null) fs.writeFileSync(ARQ, antes); process.exit(1); });

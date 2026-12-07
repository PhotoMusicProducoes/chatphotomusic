// teste-valor-evento-completo.js - pediu o valor com o evento JÁ completo (07/12/2026, PM, caso Rafael / orçamento 871)
// Rodar:  node teste-valor-evento-completo.js   (conferir o CODIGO DE SAIDA)

const registro = [];
const utils = require("./utils/index.js");
utils.sendText       = async (_c, t) => { registro.push("TEXTO: " + String(t)); return true; };
utils.sendTyping     = async () => {};
utils.sendFileByUrl  = async () => { registro.push("ARQUIVO"); return true; };
utils.sendButtonList = async (_c, t) => { registro.push("BOTOES: " + String(t)); return true; };
utils.sendOptionList = async (_c, t) => { registro.push("LISTA: " + String(t)); return true; };
utils.enviarPdfComLink = async () => { registro.push("PDF"); };
const chamadasGerar = [];
utils.gerarOrcamento = async (s, _c, slugs, opcoes) => {
  chamadasGerar.push({ slugs, opcoes: opcoes || {}, celebracaoId: s && s.orcamento ? s.orcamento.celebracaoId : null, convidados: s && s.orcamento ? s.orcamento.convidados : null });
  return { id: "T1", url: "https://exemplo/teste.pdf", total: 1 };
};
require("./utils/intervaloEnvio.js").esperaEntreEnvios = () => 0;
require("./services/avaliacaoEmpresa.js").enviarAvaliacaoEmpresa = async () => { registro.push("AVALIACOES"); };
const axios = require("axios");
axios.post = async () => ({ data: {} });
let agenda = "livre";
axios.get  = async (u) => /data-livre/.test(String(u)) ? { data: agenda ? { estado: agenda, titulo: "Data disponível", texto: "ok" } : {} } : { data: {} };

const fs = require("fs");
const ARQ_SESSOES = require("path").join(__dirname, "sessions.json");
const sessoesAntes = fs.existsSync(ARQ_SESSOES) ? fs.readFileSync(ARQ_SESSOES, "utf8") : null;
function devolverSessoes() {
  if (sessoesAntes === null) { try { fs.unlinkSync(ARQ_SESSOES); } catch (e) {} }
  else fs.writeFileSync(ARQ_SESSOES, sessoesAntes, "utf8");
}

const bot = require("./index.js");
const { sessions } = require("./utils/sessions");
const { clientePedeValor, clienteNaoSabe } = require("./utils/pedidoDeValor.js");

let falhas = 0, seq = 0, CHAT = "5521900000131", n = 0;
function checar(nome, ok, detalhe = "") {
  console.log(`${ok ? "✅" : "❌"} ${nome}${ok ? "" : "  → " + String(detalhe).slice(0, 400)}`);
  if (!ok) falhas++;
}
const sess = () => sessions[CHAT] || {};
async function cliente(texto) {
  registro.length = 0;
  await bot.handleIncomingMessage({ phone: CHAT, messageId: "vi-" + (++seq), text: { message: texto }, fromMe: false });
  if (process.env.DEPURAR) console.log(`   [${texto}] -> ${sess().step} | ${registro.join(" / ").slice(0, 120)}`);
  return registro.join("\n");
}
async function ate(r) { for (const t of r) await cliente(t); }
function zerar() { Object.keys(sessions).forEach(k => delete sessions[k]); chamadasGerar.length = 0; CHAT = "55219000001" + String(40 + (++n)); }

const ANO = new Date().getFullYear() + 1;   // sem data fixa: não vence
const FRASE = "So gostaria de saber o valor do orçamento e se tem disponibilidade para a data.\nObrigado";
async function preparar(step, extra = {}) {
  zerar();
  await cliente("oi");
  const s = sess();
  s.step = step;
  s.orcamento = Object.assign({ servicosEnviados: [], servicosPrevios: [3], nome: "Rafael", perfil: "pessoal", celebracaoId: 2, celebracao: "Casamento",
    convidados: 80, dias: 1, data: `19/12/${ANO}`, horaInicio: "18:00", horaFim: "22:00", duracao: "4 horas", horas: 4,
    bairro: "Camboinhas", cidade: "Niterói", salao: "Quiosque Harmonia", local: "Quiosque Harmonia, Camboinhas, Niterói" }, extra);
}

(async () => {
  console.log("\n— CASO REAL: 'Onde nos encontrou?' com tudo informado —");
  await preparar("orcamento_onde_encontrou");
  const r = await cliente(FRASE);
  checar("não fala em 4 e 5 horas nem pede dados de novo", !/4 e 5 horas|quando souber|preliminar/i.test(r), r);
  checar("mostra os dados do cliente", /Casamento/.test(r) && r.includes(`19/12/${ANO}`) && /18:00 às 22:00/.test(r) && /80 convidados/.test(r) && /Quiosque Harmonia, Camboinhas, Niterói/.test(r), r);
  checar("responde a disponibilidade, sem convidar a digitar 1", /Data disponível/.test(r) && /verificação inicial/.test(r) && !/Quer que eu monte o seu orçamento/.test(r), r);
  const g = chamadasGerar[0] || {};
  checar("UM orçamento, definitivo, só do serviço escolhido", chamadasGerar.length === 1 && g.slugs.length === 1 && g.opcoes.situacao !== "preliminar" && sess().orcamento.situacao === "definitivo", JSON.stringify(chamadasGerar));
  checar("a frase não virou 'onde nos encontrou'", !sess().orcamento.ondeEncontrou, sess().orcamento.ondeEncontrou);
  checar("termina no menu pós-orçamento, não em retomar", sess().step !== "lembrete_retomar" && sess().step !== "orcamento_onde_encontrou", sess().step);

  console.log("\n— Agenda sem resposta —");
  agenda = "";
  await preparar("coletar_email_opcional");
  const r2 = await cliente(FRASE);
  checar("avisa que a equipe confirma, avisa o operador e manda o orçamento", /equipe confirmar a disponibilidade/.test(r2) && /Confirmar disponibilidade/.test(r2) && chamadasGerar.length === 1, r2);

  console.log("\n— Só o valor, na conferência dos dados —");
  await preparar("orcamento_confirmar");
  const r3 = await cliente("qual o valor?");
  checar("orçamento direto, sem falar de disponibilidade", chamadasGerar.length === 1 && /18:00 às 22:00/.test(r3) && !/disponibilidade/i.test(r3), r3);

  console.log("\n— Falta só o local —");
  await preparar("orcamento_bairro", { bairro: "", cidade: "", salao: null, local: "" });
  const r4 = await cliente("qual o valor?");
  checar("usa o horário dele e pede só o local", /das \*18:00 às 22:00\*/.test(r4) && /quando souber o local,/.test(r4) && !/4 e 5 horas/.test(r4), r4);

  console.log("\n— Resposta comum continua igual —");
  await preparar("orcamento_onde_encontrou");
  await cliente("Instagram");
  checar("'Instagram' é gravado e o questionário segue", sess().orcamento.ondeEncontrou === "Instagram" && sess().step === "orcamento_detalhes" && chamadasGerar.length === 0, sess().step);

  devolverSessoes();
  console.log(`\n${falhas === 0 ? "✅ TUDO CERTO" : "❌ " + falhas + " FALHA(S)"}`);
  process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { devolverSessoes(); console.error(e); process.exit(1); });

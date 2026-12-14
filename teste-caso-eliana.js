// teste-caso-eliana.js - caso ELIANA (14/12/2026, cliente 21 99430-8880)
// Respondeu TODAS as perguntas do evento; na pergunta do e-mail tocou "Sim" e escreveu "Mas nao da pra falar com alguem???".
// O bot so avisou a equipe e parou. Agora: avisa a equipe E envia o orcamento; o e-mail que ela manda depois (com o bot
// pausado) e guardado e o orcamento vai tambem por e-mail (lead com e-mail no PhotoMusic Pro). O plugin e simulado.
// Rodar:  node teste-caso-eliana.js   (conferir o CODIGO DE SAIDA)
const registro = [];
const utils = require("./utils/index.js");
utils.sendText       = async (c, t) => { registro.push((String(c).startsWith("55219") || /operador/i.test(String(c)) ? "" : "") + "TEXTO[" + c + "]: " + String(t)); return true; };
utils.sendTyping     = async () => {};
utils.sendFileByUrl  = async () => { registro.push("ARQUIVO"); return true; };
utils.sendButtonList = async (_c, t) => { registro.push("BOTOES: " + String(t)); return true; };
utils.sendOptionList = async (_c, t) => { registro.push("LISTA: " + String(t)); return true; };
utils.enviarPdfComLink = async () => { registro.push("PDF"); };
utils.gerarOrcamento = async () => ({ id: "T1", url: "https://exemplo/teste.pdf", total: 1 });
require("./utils/intervaloEnvio.js").esperaEntreEnvios = () => 0;
require("./services/avaliacaoEmpresa.js").enviarAvaliacaoEmpresa = async () => {};
const leads = [];
const axios = require("axios");
axios.post = async (url, body) => { if (/lead-capturar/.test(url)) leads.push(body); return { data: {} }; };
axios.get  = async () => ({ data: {} });
const fs = require("fs");
const ARQ = require("path").join(__dirname, "sessions.json");
const antes = fs.existsSync(ARQ) ? fs.readFileSync(ARQ, "utf8") : null;
const bot = require("./index.js");
const { sessions } = require("./utils/sessions");
let falhas = 0, seq = 0;
function checar(n, ok, d = "") { console.log(`${ok ? "✅" : "❌"} ${n}${ok ? "" : "  → " + String(d).slice(0, 700)}`); if (!ok) falhas++; }
const CHAT = "5521900000881";
const sess = () => sessions[CHAT] || {};
async function cliente(texto) {
  registro.length = 0;
  await bot.handleIncomingMessage({ phone: CHAT, messageId: "el-" + (++seq), text: { message: texto }, fromMe: false });
  return registro.join("\n");
}
function sessao(step, extra) {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  sessions[CHAT] = Object.assign({
    step, menuInicialEnviado: true, clienteEscreveuTexto: true, ultimaInteracao: Date.now(), nome: "Eliana",
    orcamento: { nome: "Eliana", celebracaoId: 2, celebracao: "Casamento", convidados: 100, data: "20/03/2027",
      horaInicio: "19:00", horaFim: "23:00", horas: 4, duracao: "4 horas", bairro: "Tijuca", cidade: "Rio de Janeiro",
      servicosPrevios: [1, 3], servicosEnviados: [], perfil: "social", ondeEncontrou: "Instagram" }
  }, extra || {});
}
(async () => {
  console.log("\n— pediu atendente na pergunta do e-mail, com o evento completo —");
  sessao("coletar_email_valor");
  let r = await cliente("Mas nao da pra falar com alguém???");
  checar("avisa que a equipe vai falar", /Já avisei a nossa equipe/.test(r), r);
  checar("e já envia o orçamento", /Enquanto isso, já te envio o seu orçamento/.test(r) && /(ARQUIVO|PDF)/.test(r), r);
  checar("sem 'Claro!' repetido", (r.match(/Claro/g) || []).length === 1, r);
  checar("orçamento registrado como enviado", (sess().orcamento.servicosEnviados || []).length >= 1, JSON.stringify(sess().orcamento.servicosEnviados));
  checar("bot pausado para a equipe", sess().step === "pausado_followup", sess().step);
  leads.length = 0;
  r = await cliente("Lilicarvalho1100@gmail.com");
  checar("e-mail depois: guardado", sess().orcamento.email === "lilicarvalho1100@gmail.com", JSON.stringify(sess().orcamento.email));
  checar("e-mail depois: orçamento vai por e-mail (lead com e-mail)", leads.some(l => l.email === "lilicarvalho1100@gmail.com" && (l.servicos || []).length), JSON.stringify(leads));
  checar("e-mail depois: avisa a cliente", /Anotei o seu e-mail/.test(r), r);
  r = await cliente("obrigada");
  checar("depois disso o bot volta a ficar quieto", !/Anotei|orçamento/.test(r.replace(/TEXTO\[(?!5521900000881)[^\]]*\][\s\S]*/,"")), r);

  console.log("\n— pediu atendente SEM o evento completo: igual a antes (pede o que falta, sem orçamento) —");
  sessao("orcamento_data");
  sess().orcamento.data = null;
  r = await cliente("quero falar com uma pessoa");
  checar("sem orçamento e pede os dados", !/Enquanto isso/.test(r) && /Qual a data do evento/.test(r), r);

  if (antes !== null) fs.writeFileSync(ARQ, antes);
  console.log(falhas ? `\n❌ ${falhas} falha(s)` : "\n✅ tudo certo");
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); if (antes !== null) fs.writeFileSync(ARQ, antes); process.exit(1); });

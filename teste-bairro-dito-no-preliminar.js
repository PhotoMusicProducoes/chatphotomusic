// teste-bairro-dito-no-preliminar.js - caso Gávea (30/11/2026, cliente 21 98384-1944)
// Recebeu o preliminar, respondeu "gostaria de fazer um orçamento para o dia 6 de dezembro, 14h as 22h  na gávea",
// não respondeu o nome, e às 17h o preliminar automático saiu com data e horário, mas SEM o local e sem deslocamento.
// O plugin é simulado. Rodar:  node teste-bairro-dito-no-preliminar.js   (conferir o CODIGO DE SAIDA)

const registro = [];
const utils = require("./utils/index.js");
utils.sendText       = async (_c, t) => { registro.push("TEXTO: " + String(t)); return true; };
utils.sendTyping     = async () => {};
utils.sendFileByUrl  = async () => { registro.push("ARQUIVO"); return true; };
utils.sendButtonList = async (_c, t) => { registro.push("BOTOES: " + String(t)); return true; };
utils.sendOptionList = async (_c, t) => { registro.push("LISTA: " + String(t)); return true; };
require("./utils/intervaloEnvio.js").esperaEntreEnvios = () => 0;
const axios = require("axios");
axios.post = async () => ({ data: {} });
// /deslocamento-consultar igual ao PhotoMusic Pro no ar (medido 30/11): Gávea = encontrado, Rio de Janeiro, R$ 100
axios.get = async (_u, cfg) => {
  const b = String((cfg && cfg.params && cfg.params.bairro) || "");
  if (/^g[aá]vea$/i.test(b)) return { data: { status: "encontrado", bairro: "Gávea", cidade: "Rio de Janeiro", regiao: "Zona Sul", valor: 100, gratis: false, corrigido: false, cidades_do_bairro: ["Rio de Janeiro"] } };
  return { data: { status: "nao_encontrado", bairro: b, cidade: "" } };
};

const fs = require("fs");
const ARQ = require("path").join(__dirname, "sessions.json");
const antes = fs.existsSync(ARQ) ? fs.readFileSync(ARQ, "utf8") : null;
const bot = require("./index.js");
const { sessions } = require("./utils/sessions");

let falhas = 0, seq = 0;
function checar(n, ok, d = "") { console.log(`${ok ? "✅" : "❌"} ${n}${ok ? "" : "  → " + String(d).slice(0, 400)}`); if (!ok) falhas++; }
const CHAT = "5521900000391";
const sess = () => sessions[CHAT] || {};
async function cliente(texto) {
  registro.length = 0;
  await bot.handleIncomingMessage({ phone: CHAT, messageId: "bd-" + (++seq), text: { message: texto }, fromMe: false });
  return registro.join("\n");
}

(async () => {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  // estado de quem já recebeu o 1º preliminar (sem nada do evento) e está no convite "quer que eu ajuste?"
  sessions[CHAT] = {
    step: "lembrete_retomar", lembreteRetomarStep: "orcamento_nome", menuInicialEnviado: true,
    orcamento: { servicosEnviados: [], situacao: "preliminar", preliminarEnviadoEm: Date.now() },
  };

  await cliente("gostaria de fazer um orçamento para o dia 6 de dezembro, 14h as 22h  na gávea");
  const o = sess().orcamento || {};
  checar("data entrou (06/12)", /^06\/12\/\d{4}$/.test(o.data || ""), JSON.stringify(o));
  checar("horário entrou (14:00 às 22:00)", o.horaInicio === "14:00" && o.horaFim === "22:00", JSON.stringify(o));
  checar("bairro reconhecido (Gávea, Rio de Janeiro)", (sess().dadosLivres || {}).bairro === "Gávea" && (sess().dadosLivres || {}).cidade === "Rio de Janeiro", JSON.stringify(sess().dadosLivres));

  // ele não respondeu o nome: às 17h o job manda o preliminar
  registro.length = 0;
  await bot.enviarOrcamentosAutomaticos(CHAT, sess(), null, { enxuto: true });
  const saida = registro.join("\n");
  const o2 = sess().orcamento || {};
  checar("o preliminar usou o bairro dito", o2.bairro === "Gávea" && o2.cidade === "Rio de Janeiro", JSON.stringify(o2));
  checar("deslocamento calculado (R$ 100)", o2.deslocamento && o2.deslocamento.valor === 100, JSON.stringify(o2.deslocamento));
  checar("NÃO diz mais 'deslocamento não está incluído'", !/deslocamento não está incluído/.test(saida), saida.slice(0, 600));
  checar("resumo mostra o local", /Local do Evento: \*Gávea, Rio de Janeiro\*/.test(saida), saida);
  checar("e não pergunta de novo 'o evento é em Gávea, certo?'", (sess().dadosLivres || {}).bairroUsado === true);

  // quem já tem local no orçamento: o bairro dito NÃO troca
  sessions[CHAT].orcamento.bairro = "Leblon"; sessions[CHAT].orcamento.cidade = "Rio de Janeiro";
  sessions[CHAT].dadosLivres = { bairro: "Gávea", cidade: "Rio de Janeiro" };
  registro.length = 0;
  await bot.enviarOrcamentosAutomaticos(CHAT, sess(), null, { enxuto: true });
  checar("local já respondido não é trocado pelo dito", sess().orcamento.bairro === "Leblon", sess().orcamento.bairro);

  // palpite do Google (bairro fora da tabela) NÃO entra sozinho: só na confirmação
  sessions[CHAT].orcamento = { servicosEnviados: [] };
  sessions[CHAT].dadosLivres = { bairro: "Piabetá", cidade: "Magé", bairroDoTexto: false };
  registro.length = 0;
  await bot.enviarOrcamentosAutomaticos(CHAT, sess(), null, { enxuto: true });
  checar("palpite do Google não entra sozinho", !sess().orcamento.bairro && /deslocamento não está incluído/.test(registro.join("\n")), JSON.stringify(sess().orcamento));

  // cliente que VOLTOU: o bairro do evento anterior não entra sozinho no orçamento novo
  sessions[CHAT].orcamento = { servicosEnviados: [] };
  sessions[CHAT].dadosLivres = { bairro: "Leblon", cidade: "Rio de Janeiro", bairroUsado: false, bairroDoTexto: false };
  registro.length = 0;
  await bot.enviarOrcamentosAutomaticos(CHAT, sess(), null, { enxuto: true });
  checar("bairro do evento anterior não entra sozinho", !sess().orcamento.bairro, JSON.stringify(sess().orcamento));

  // sem bairro nenhum: segue avisando que o deslocamento não está incluído
  sessions[CHAT].orcamento = { servicosEnviados: [] }; sessions[CHAT].dadosLivres = {};
  registro.length = 0;
  await bot.enviarOrcamentosAutomaticos(CHAT, sess(), null, { enxuto: true });
  checar("sem bairro: continua o aviso do deslocamento", /deslocamento não está incluído/.test(registro.join("\n")));

  if (antes === null) { try { fs.unlinkSync(ARQ); } catch (e) {} } else fs.writeFileSync(ARQ, antes, "utf8");
  console.log(falhas === 0 ? "\n🎉 Banco passou." : `\n🚨 ${falhas} falha(s).`);
  process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { console.error("💥", e); process.exit(1); });

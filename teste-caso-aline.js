// teste-caso-aline.js - caso ALINE (14/12/2026, cliente 21 98625-5405)
// 1) "orcamento para festa 80 pessoas dia 23/01/2027" -> IA propos a opcao 1 -> "Sim, e isso" -> o bot pediu a MESMA confirmacao de novo.
// 2) "Vai ser na minha casa no Itanhanga" (no lugar do nome) -> o bairro foi ignorado e o preliminar saiu "deslocamento nao incluido".
// O plugin e a IA sao simulados. Rodar:  node teste-caso-aline.js   (conferir o CODIGO DE SAIDA)
const registro = [];
const rot = require("./utils/roteadorIA.js");
rot.criarRoteador = () => ({ interpretar: async (t) => /or[cç]amento|sim, [eé] isso/i.test(t) ? { acao: "menu", servicos: [], opcaoMenu: "1", confianca: 0.9 } : null });
const utils = require("./utils/index.js");
utils.sendText       = async (_c, t) => { registro.push("TEXTO: " + String(t)); return true; };
utils.sendTyping     = async () => {};
utils.sendFileByUrl  = async () => { registro.push("ARQUIVO"); return true; };
utils.sendButtonList = async (_c, t) => { registro.push("BOTOES: " + String(t)); return true; };
utils.sendOptionList = async (_c, t) => { registro.push("LISTA: " + String(t)); return true; };
require("./utils/intervaloEnvio.js").esperaEntreEnvios = () => 0;
const axios = require("axios");
axios.post = async () => ({ data: {} });
axios.get = async (_u, cfg) => {
  const b = String((cfg && cfg.params && cfg.params.bairro) || "");
  if (/itanhang/i.test(b)) return { data: { status: "encontrado", bairro: "Itanhangá", cidade: "Rio de Janeiro", regiao: "Zona Oeste", valor: 100, gratis: false, corrigido: false, cidades_do_bairro: ["Rio de Janeiro"] } };
  return { data: { status: "nao_encontrado", bairro: b, cidade: "" } };
};
const fs = require("fs");
const ARQ = require("path").join(__dirname, "sessions.json");
const antes = fs.existsSync(ARQ) ? fs.readFileSync(ARQ, "utf8") : null;
const bot = require("./index.js");
const { sessions } = require("./utils/sessions");
let falhas = 0, seq = 0;
function checar(n, ok, d = "") { console.log(`${ok ? "✅" : "❌"} ${n}${ok ? "" : "  → " + String(d).slice(0, 600)}`); if (!ok) falhas++; }
const CHAT = "5521900000521";
const sess = () => sessions[CHAT] || {};
async function cliente(texto) {
  registro.length = 0;
  await bot.handleIncomingMessage({ phone: CHAT, messageId: "al-" + (++seq), text: { message: texto }, fromMe: false });
  return registro.join("\n");
}
(async () => {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  let r = await cliente("Bom dia! Poderia enviar um orçamento para uma festa para 80 pessoas no dia 23/01/2027 pfv?");
  console.log("--- 1a resposta ---\n" + r + "\n--- passo: " + sess().step);
  r = await cliente("Sim, é isso");
  console.log("--- 2a resposta ---\n" + r + "\n--- passo: " + sess().step);
  checar("'Sim, é isso' entra no orçamento (não repete a confirmação)", !/Só pra confirmar/.test(r) && /Qual o seu nome/.test(r), r);
  r = await cliente("Vai ser na minha casa no Itanhangá");
  console.log("--- 3a resposta ---\n" + r + "\n--- dadosLivres: " + JSON.stringify(sess().dadosLivres));
  checar("depois do bairro, pede só o nome", /Só me diga o \*seu nome\*/.test(r) || /seu nome/i.test(r), r);
  checar("bairro dito sozinho é guardado (Itanhangá)", ((sess().dadosLivres || {}).bairro || "") === "Itanhangá", JSON.stringify(sess().dadosLivres));
  if (antes !== null) fs.writeFileSync(ARQ, antes);
  console.log(falhas ? `\n❌ ${falhas} falha(s)` : "\n✅ tudo certo");
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); if (antes !== null) fs.writeFileSync(ARQ, antes); process.exit(1); });

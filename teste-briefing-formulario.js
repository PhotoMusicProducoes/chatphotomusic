// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\teste-briefing-formulario.js
// 01/12/2026 (caso Agencia Fuego): pedido completo em linhas "Rotulo: valor" no meio do orcamento (passo do nome
// da agencia). Antes o bot so viu os convidados. Agora usa data, horario, local, publico, servico e empresa.
// Rodar: node teste-briefing-formulario.js (conferir o CODIGO DE SAIDA)

const registro = [];
const utils = require("./utils/index.js");
utils.sendText       = async (c, t) => { registro.push("TEXTO: " + String(t)); return true; };
utils.sendTyping     = async () => {};
utils.sendFileByUrl  = async () => { registro.push("ARQUIVO"); return true; };
utils.sendButtonList = async (_c, t) => { registro.push("BOTOES: " + String(t)); return true; };
utils.sendOptionList = async (_c, t) => { registro.push("LISTA: " + String(t)); return true; };
utils.enviarPdfComLink = async () => { registro.push("PDF"); };
utils.gerarOrcamento = async () => ({ id: "T9", url: "https://exemplo/t9.pdf", total: 1 });
require("./utils/intervaloEnvio.js").esperaEntreEnvios = () => 0;
require("./services/avaliacaoEmpresa.js").enviarAvaliacaoEmpresa = async () => {};
const axios = require("axios");
axios.post = async () => ({ data: {} });
axios.get = async (_u, cfg) => {
  const b = String((cfg && cfg.params && cfg.params.bairro) || "");
  if (/^barra da tijuca$/i.test(b)) return { data: { status: "encontrado", bairro: "Barra da Tijuca", cidade: "Rio de Janeiro", valor: 100, cidades_do_bairro: ["Rio de Janeiro"] } };
  return { data: { status: "nao_encontrado", bairro: b, cidade: "" } };
};
const fs = require("fs");
const ARQ = require("path").join(__dirname, "sessions.json");
const antes = fs.existsSync(ARQ) ? fs.readFileSync(ARQ, "utf8") : null;
const bot = require("./index.js");
const { sessions } = require("./utils/sessions");
const { extrairBriefing } = require("./utils/briefingLivre.js");

let falhas = 0, seq = 0;
function checar(n, ok, d = "") { console.log(`${ok ? "✅" : "❌"} ${n}${ok ? "" : "  → " + String(d).slice(0, 400)}`); if (!ok) falhas++; }
let CHAT = "5521900000091";
const sess = () => sessions[CHAT] || {};
async function cliente(texto) {
  registro.length = 0;
  await bot.handleIncomingMessage({ phone: CHAT, messageId: "bf-" + (++seq), text: { message: texto }, fromMe: false });
  return registro.join("\n");
}
function novo(step) {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  CHAT = "55219000009" + String(10 + (++seq)).slice(-2);
  sessions[CHAT] = { step, menuInicialEnviado: true, clienteEscreveuTexto: true,
    orcamento: { nome: "Juliana", perfil: "agencia", celebracaoId: 8, servicosEnviados: [] } };
}

const FORM = "🏢 Nome da empresa: AGENCIA FUEGO - CLIENTE EMBELLEZE\n📅 Data do evento:11/12/2026\n⏰ Horário (início e término): MONTAGEM NECESSARIA ANTES DAS 7H DA MANHA POR NORMA DO PREDIO - EVENTO DAS 12H ÁS 17H\n📍 Local: BARRA DA TIJUCA\n🎯 Objetivo do evento: LANÇAMENTO DO NOVO ESCRITORIO\n👥 Público estimado: 120 PAX\n📷 Serviços desejados: PLATAFORMA 360";

(async () => {
  console.log("— leitura do formulario —");
  const b = extrairBriefing(FORM);
  checar("empresa pelo rotulo, legivel", b.empresa === "Agencia Fuego - Cliente Embelleze", b.empresa);
  checar("data 11/12/2026", b.dataTxt === "11/12/2026", b.dataTxt);
  checar("horario do EVENTO (12h ÁS 17h), nao o da montagem", b.horario && b.horario.inicio === "12:00" && b.horario.fim === "17:00", JSON.stringify(b.horario));
  checar("publico 120 PAX", b.convidados.join() === "120", b.convidados.join());
  checar("local do rotulo na frente", b.local[0] === "BARRA DA TIJUCA", b.local.join("|"));
  checar("montagem e objetivo vao para as observacoes", b.observacoes.length === 2 && /montagem/i.test(b.observacoes[0]) && /escritorio/i.test(b.observacoes[1]), b.observacoes.join("|"));
  checar("texto corrido continua igual (Raquel)", extrairBriefing("evento corporativo, dia 17/12, das 17h30 às 20h, aproximadamente 300 pessoas").convidados.join() === "300");
  checar("'das 10h ás 14h' com acento agudo", JSON.stringify(extrairBriefing("festa das 10h ás 14h").horario) === '{"inicio":"10:00","fim":"14:00"}');

  console.log("\n— CASO REAL: 'agencia fuego' e depois o formulario —");
  novo("orcamento_empresa");
  await cliente("agencia fuego");
  let r = await cliente(FORM);
  let o = sess().orcamento;
  checar("aproveita convidados, data, horario e servico", o.convidados === 120 && /^11\/12\/2026$/.test(o.data || "") && o.horaInicio === "12:00" && o.horaFim === "17:00" && (o.servicosPrevios || []).length >= 1, JSON.stringify(o));
  checar("empresa completa (agencia + cliente)", o.empresa === "Agencia Fuego - Cliente Embelleze", o.empresa);
  checar("montagem antes das 7h fica nos detalhes para a equipe", /montagem/i.test(o.detalhes || ""), o.detalhes);
  checar("pergunta so o local, ja sugerindo a Barra", /Barra da Tijuca/.test(r) && !/Quantos convidados|Qual a data|horário do evento/i.test(r), r);
  r = await cliente("1");
  checar("confirmado o local, vai ao RESUMO com os dados dela", sess().step === "orcamento_confirmar" && /120/.test(r) && /11\/12/.test(r), sess().step + " | " + r);

  console.log("\n— o formulario no proprio passo do nome da agencia —");
  novo("orcamento_empresa");
  r = await cliente(FORM);
  o = sess().orcamento;
  checar("o formulario NAO vira o nome da empresa", o.empresa === "Agencia Fuego - Cliente Embelleze" && o.convidados === 120, JSON.stringify(o));
  checar("e pergunta so o local", /Barra da Tijuca/.test(r), r);

  console.log("\n— resposta normal no passo continua normal —");
  novo("orcamento_empresa");
  await cliente("Agência Fuego");
  checar("nome curto da agencia segue o caminho de sempre", sess().orcamento.empresa === "Agência Fuego" && /convidados/i.test(registro.join(" ")), sess().orcamento.empresa + " | " + registro.join(" "));
  novo("orcamento_convidados");
  await cliente("uns 120 convidados mais ou menos, ainda vamos fechar a lista");
  checar("frase longa com 1 dado so nao vira briefing", sess().orcamento.convidados === 120, JSON.stringify(sess().orcamento));

  if (antes !== null) fs.writeFileSync(ARQ, antes);
  console.log(falhas ? `\n❌ ${falhas} falha(s)` : "\n🎉 Banco passou.");
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

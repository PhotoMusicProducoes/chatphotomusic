// teste-contato-evento-recente.js - caso PALOMA (09/12/2026, evento corporativo de 07/12)
// Quem esta ligado a um evento recente (contratante, representante ou a caixa "Tambem recebem o link do contratante") e so recebeu o
// MENU: sem lembrete "Vamos montar o seu orcamento?" e sem orcamento preliminar. Se escolher pedir orcamento, a regua segue como sempre.
// O plugin e o WhatsApp sao simulados. Rodar:  node teste-contato-evento-recente.js   (conferir o CODIGO DE SAIDA)

const registro = [];
const utils = require("./utils/index.js");
utils.sendText       = async (_c, t) => { registro.push("TEXTO: " + String(t)); return true; };
utils.sendTyping     = async () => {};
utils.sendFileByUrl  = async () => { registro.push("ARQUIVO"); return true; };
utils.sendButtonList = async (_c, t) => { registro.push("BOTOES: " + String(t)); return true; };
utils.sendOptionList = async (_c, t) => { registro.push("LISTA: " + String(t)); return true; };
utils.enviarPdfComLink = async () => { registro.push("PDF"); };
const chamadasGerar = [];
utils.gerarOrcamento = async (_s, _c, slugs, opcoes) => { chamadasGerar.push({ slugs, opcoes: opcoes || {} }); return { id: "T1", url: "https://exemplo/teste.pdf", total: 1 }; };
require("./utils/intervaloEnvio.js").esperaEntreEnvios = () => 0;
require("./services/avaliacaoEmpresa.js").enviarAvaliacaoEmpresa = async () => { registro.push("AVALIACOES"); };

const consultas = [];
let contatoEvento = null, siteForaDoAr = false;
const axios = require("axios");
axios.post = async () => ({ data: {} });
axios.get  = async (url, cfg) => {
  if (/cliente-retorno/.test(url)) {
    consultas.push(cfg.params.telefone);
    if (siteForaDoAr) throw new Error("fora do ar");
    return { data: { ativo: true, bloqueado: false, contratou: false, orcamentos: [], eventos: [], contato_evento: contatoEvento } };
  }
  return { data: {} };
};

const fs = require("fs");
const ARQ_SESSOES = require("path").join(__dirname, "sessions.json");
const sessoesAntes = fs.existsSync(ARQ_SESSOES) ? fs.readFileSync(ARQ_SESSOES, "utf8") : null;
function devolverSessoes() {
  if (sessoesAntes === null) { try { fs.unlinkSync(ARQ_SESSOES); } catch (e) {} }
  else fs.writeFileSync(ARQ_SESSOES, sessoesAntes, "utf8");
}

const bot = require("./index.js");
const { sessions } = require("./utils/sessions");
const job = require("./jobs/lembreteOrcamento.js");
const { limparCache, contatoDeEventoRecente } = require("./utils/contatoEvento.js");

const DTF = Intl.DateTimeFormat;
global.Intl.DateTimeFormat = function (l, o) {   // o job so roda 10h-22h: fixa 15h
  if (o && o.hour && !o.minute) return { format: () => "15" };
  return new DTF(l, o);
};

let falhas = 0, seq = 0;
function checar(nome, ok, detalhe = "") {
  console.log(`${ok ? "✅" : "❌"} ${nome}${ok ? "" : "  → " + String(detalhe).slice(0, 300)}`);
  if (!ok) falhas++;
}
const MIN = 60 * 1000;
let CHAT = "5521971334928";
const sess = () => sessions[CHAT] || {};
function parado(step, minutos, extra) {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  CHAT = "55219" + String(10000000 + (++seq)).slice(-8);
  sessions[CHAT] = Object.assign({ step, menuInicialEnviado: true, clienteEscreveuTexto: true, ultimaInteracao: Date.now() - minutos * MIN,
    orcamento: { servicosEnviados: [] } }, extra || {});
  registro.length = 0; consultas.length = 0; chamadasGerar.length = 0; limparCache();
}
const PALOMA = { id: 890, data_evento: "07/12/2026", motivo: "Evento Corporativo", origem: "destinatario_link", ate: "06/01/2027" };

(async () => {
  console.log("\n— Paloma: só o MENU, parada no menu inicial —");
  contatoEvento = PALOMA; siteForaDoAr = false;
  parado("aguardando_opcao", 31);
  await job.executarLembreteOrcamento();
  checar("30 min: NÃO recebe 'Vamos montar o seu orçamento?'", registro.length === 0, registro.join("\n"));
  checar("o bot perguntou ao PhotoMusic Pro pelo telefone dela", consultas.length === 1, JSON.stringify(consultas));
  sessions[CHAT].ultimaInteracao = Date.now() - 62 * MIN; sessions[CHAT].lembreteOrcUltimoEnvio = Date.now() - 61 * MIN;
  registro.length = 0;
  await job.executarLembreteOrcamento();
  checar("1h: NÃO recebe o orçamento preliminar", registro.length === 0 && chamadasGerar.length === 0, registro.join("\n") + JSON.stringify(chamadasGerar));
  checar("a consulta fica guardada (não pergunta ao site a cada 30 min)", consultas.length === 1, JSON.stringify(consultas));

  console.log("\n— Quem NÃO tem relação com evento recente: lembrete e orçamento como sempre —");
  contatoEvento = null;
  parado("aguardando_opcao", 31);
  await job.executarLembreteOrcamento();
  checar("30 min: recebe o lembrete 'Vamos montar o seu orçamento?'", /Vamos montar o seu orçamento/.test(registro.join("\n")), registro.join("\n"));
  sessions[CHAT].ultimaInteracao = Date.now() - 62 * MIN; sessions[CHAT].lembreteOrcUltimoEnvio = Date.now() - 61 * MIN;
  registro.length = 0;
  await job.executarLembreteOrcamento();
  checar("1h: recebe o orçamento preliminar", chamadasGerar.length >= 1, JSON.stringify(chamadasGerar));

  console.log("\n— Paloma ESCOLHEU pedir orçamento e parou: a régua segue como sempre —");
  contatoEvento = PALOMA;
  parado("orcamento_nome", 31, { orcamento: { servicosEnviados: [] } });
  await job.executarLembreteOrcamento();
  checar("parou no questionário (não só no menu): recebe o lembrete da pergunta pendente", registro.length > 0, registro.join("\n"));
  checar("nem precisou consultar o site (só vale para quem parou no menu)", consultas.length === 0, JSON.stringify(consultas));

  console.log("\n— Site fora do ar ou plugin antigo: fluxo de sempre (nunca deixa de atender) —");
  siteForaDoAr = true; contatoEvento = PALOMA;
  parado("aguardando_opcao", 31);
  await job.executarLembreteOrcamento();
  checar("sem resposta do site: o lembrete sai como antes", /Vamos montar o seu orçamento/.test(registro.join("\n")), registro.join("\n"));
  siteForaDoAr = false;

  console.log("\n— Função: cache de 6h e telefone inválido —");
  limparCache(); consultas.length = 0; contatoEvento = PALOMA;
  const a = await contatoDeEventoRecente("5521971334928@c.us");
  const b = await contatoDeEventoRecente("5521971334928");
  checar("devolve o evento e consulta uma vez só", a && a.id === 890 && b && consultas.length === 1, JSON.stringify(consultas));
  checar("telefone curto: null, sem consultar", (await contatoDeEventoRecente("123")) === null && consultas.length === 1);
  const dep = { agora: () => Date.now() + 7 * 60 * MIN };
  await contatoDeEventoRecente("5521971334928", dep);
  checar("depois de 6h consulta de novo", consultas.length === 2, JSON.stringify(consultas));

  devolverSessoes();
  console.log(falhas === 0 ? "\n🎉 Banco passou." : `\n🚨 ${falhas} falha(s).`);
  process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { devolverSessoes(); console.error("💥", e); process.exit(1); });

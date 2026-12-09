// teste-rapha-orcamento-completo.js - caso RAFAEL (Casamento 19/12, 07-08/12/2026)
// Dados essenciais completos + orcamento entregue = o bot NAO volta a perguntar detalhes/e-mail/aniversario, responde a
// pergunta de disponibilidade pela agenda, entende "nao quero corrigir mais nada", nao reenvia o orcamento e parte para a
// contratacao. O plugin (PDF, agenda) e simulado.
// Rodar:  node teste-rapha-orcamento-completo.js   (conferir o CODIGO DE SAIDA)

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
const agenda = [];
const axios = require("axios");
axios.post = async () => ({ data: {} });
axios.get  = async (url, cfg) => {
  if (/data-livre/.test(url)) { agenda.push(cfg.params); return { data: { estado: "livre", titulo: "Temos disponibilidade para essa data", texto: "Boa notícia: podemos atender o seu evento nesse dia. A data só fica reservada de verdade com o contrato assinado." } }; }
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
let CHAT = "5535300000001";
const sess = () => sessions[CHAT] || {};
async function cliente(texto) {
  registro.length = 0;
  await bot.handleIncomingMessage({ phone: CHAT, messageId: "rf-" + (++seq), text: { message: texto }, fromMe: false });
  return registro.join("\n");
}
const MIN = 60 * 1000;
function dadosDoRafael(extra) {
  return Object.assign({
    nome: "Rafael", celebracaoId: 2, celebracao: "Casamento", convidados: 80, data: "19/12/2026",
    horaInicio: "18:00", horaFim: "22:00", horas: 4, duracao: "4 horas",
    bairro: "Camboinhas", cidade: "Niterói", salao: "Quiosque Harmonia",
    servicosPrevios: [3], servicosEnviados: [], perfil: "social"
  }, extra || {});
}
function novaSessao(step, orc, extra) {
  Object.keys(sessions).forEach(k => delete sessions[k]);
  CHAT = "55353000" + String(10000 + (++seq)).slice(-5);
  sessions[CHAT] = Object.assign({
    step, orcamento: orc, ultimaInteracao: Date.now(), clienteEscreveuTexto: true, menuInicialEnviado: true,
    nome: "Rafael"
  }, extra || {});
  agenda.length = 0; chamadasGerar.length = 0;
}

(async () => {
  const entregue = { servicosEnviados: [3], preliminarEnviadoEm: Date.now() - 20 * 60 * MIN, situacao: "preliminar" };

  console.log("\n— 07/12: parou numa pergunta extra COM todos os dados: o orçamento sai definitivo e parte para contratar —");
  novaSessao("orcamento_detalhes", dadosDoRafael(), { ultimaInteracao: Date.now() - 61 * MIN, lembreteOrcStep: "orcamento_detalhes", lembreteOrcEstagio: 1, lembreteOrcUltimoEnvio: Date.now() - 61 * MIN });
  registro.length = 0;
  await job.executarLembreteOrcamento();
  let r = registro.join("\n");
  const g = chamadasGerar[chamadasGerar.length - 1] || { slugs: [], opcoes: {} };
  checar("o orçamento saiu (só Plataforma 360)", g.slugs.join() === "plataforma-360", JSON.stringify(g));
  checar("saiu como DEFINITIVO, não preliminar", g.opcoes.situacao === "definitivo", JSON.stringify(g.opcoes));
  checar("sem a nota de 'orçamento preliminar' e sem 'quer que eu ajuste'", !/preliminar/i.test(r) && !/ajuste com os dados/i.test(r), r);
  checar("diz que os dados já estão no orçamento e como contratar", /já estão no orçamento/.test(r) && /forma de pagamento/.test(r), r);
  checar("oferece o menu pós-orçamento (Quero contratar)", /Quero contratar/.test(r) && sess().step === "orcamento_pos", sess().step + " | " + r.slice(-200));
  checar("NÃO perguntou detalhes, e-mail nem aniversário", !/Deseja informar|Qual o seu \*e-mail|feliz aniversário|Podemos lembrar de você/i.test(r), r);

  console.log("\n— 08/12: já recebeu o preliminar; respondeu '1 - Sim, quero' ao convite de ajustar —");
  novaSessao("lembrete_retomar", dadosDoRafael(entregue), { lembreteRetomarStep: "orcamento_detalhes" });
  r = await cliente("1");
  checar("NÃO volta a 'Deseja informar mais detalhes'", !/mais detalhes do seu evento/i.test(r), r);
  checar("vai para a contratação e para o menu pós-orçamento", /forma de pagamento/.test(r) && sess().step === "orcamento_pos", sess().step + " | " + r);
  checar("NÃO reenviou o orçamento", chamadasGerar.length === 0, JSON.stringify(chamadasGerar));

  console.log("\n— 08/12 14:42: a pergunta dele caiu no passo 'detalhes adicionais' —");
  novaSessao("orcamento_detalhes_texto", dadosDoRafael(entregue));
  r = await cliente("Acho q ontem passei tds os detalhes, minha duvida é se vcs tem a disponibilidade p dia 19/12");
  checar("consultou a agenda na data 19/12", agenda.length === 1 && /^19\/12\/\d{4}$/.test(agenda[0].data), JSON.stringify(agenda));
  checar("respondeu a disponibilidade", /Temos disponibilidade/.test(r), r);
  checar("avisou a equipe para confirmar", /Consulta de disponibilidade/.test(r), r);
  checar("NÃO guardou a pergunta como detalhe do evento", !sess().orcamento.detalhes, String(sess().orcamento.detalhes));
  checar("NÃO pediu e-mail nem aniversário; foi para a contratação", !/Deseja informar|Qual o seu \*e-mail|feliz aniversário|Podemos lembrar de você/i.test(r) && /forma de pagamento/.test(r) && sess().step === "orcamento_pos", sess().step + " | " + r);

  console.log("\n— 08/12 15:43: 'Não quero corrigir mais nada' na tela de correção —");
  novaSessao("orcamento_corrigir_escolher", dadosDoRafael(entregue));
  r = await cliente("Nao quero corrigir mais nada");
  checar("NÃO responde 'Digite os números dos itens'", !/Digite os números/.test(r), r);
  checar("segue para a contratação, sem reenviar o orçamento", /forma de pagamento/.test(r) && chamadasGerar.length === 0 && sess().step === "orcamento_pos", sess().step + " | " + r);

  console.log("\n— Revisão final: '1' sem nada alterado não reenvia; depois de corrigir, reenvia —");
  novaSessao("orcamento_confirmar", dadosDoRafael(entregue));
  r = await cliente("1");
  checar("'1' sem alteração: não reenvia o orçamento", chamadasGerar.length === 0 && /forma de pagamento/.test(r), r);
  novaSessao("orcamento_confirmar", dadosDoRafael(Object.assign({ alteradoDepoisDoOrcamento: true }, entregue)));
  r = await cliente("1");
  checar("depois de uma correção, o '1' manda a proposta atualizada", chamadasGerar.length >= 1, JSON.stringify(chamadasGerar));

  console.log("\n— 17:00: o job NÃO reenvia o mesmo orçamento nem cobra 'continuar de onde paramos' —");
  novaSessao("orcamento_corrigir_escolher", dadosDoRafael(entregue), { ultimaInteracao: Date.now() - 95 * MIN, lembreteOrcStep: "orcamento_corrigir_escolher", lembreteOrcEstagio: 1, lembreteOrcUltimoEnvio: Date.now() - 65 * MIN });
  registro.length = 0;
  await job.executarLembreteOrcamento();
  checar("nenhuma mensagem do job para ele", registro.length === 0 && chamadasGerar.length === 0, registro.join("\n"));
  // preliminar ja entregue e dados INCOMPLETOS: tambem nao reenvia o mesmo
  novaSessao("orcamento_hora_inicio", dadosDoRafael(Object.assign({ horaInicio: undefined, horaFim: undefined }, entregue)), { ultimaInteracao: Date.now() - 95 * MIN, lembreteOrcStep: "orcamento_hora_inicio", lembreteOrcEstagio: 1, lembreteOrcUltimoEnvio: Date.now() - 65 * MIN });
  registro.length = 0;
  await job.executarLembreteOrcamento();
  checar("preliminar já enviado + dados incompletos: não manda o mesmo orçamento de novo", chamadasGerar.length === 0, JSON.stringify(chamadasGerar));

  console.log("\n— Quem NÃO recebeu orçamento ainda segue o fluxo de sempre (detalhes viram detalhes) —");
  novaSessao("orcamento_detalhes_texto", dadosDoRafael());
  r = await cliente("buffet serve até as 19h e a entrada do salão é pela lateral");
  checar("texto livre vira detalhe, sem Maiúscula em Toda Palavra", sess().orcamento.detalhes === "Buffet serve até as 19h e a entrada do salão é pela lateral", String(sess().orcamento.detalhes));
  checar("e o fluxo segue para o e-mail (orçamento ainda não saiu)", sess().step === "coletar_email_opcional" || /e-mail/i.test(r), sess().step);

  console.log("\n— Disponibilidade depois do orçamento (menu final) —");
  novaSessao("orcamento_pos", dadosDoRafael(Object.assign({}, entregue, { situacao: "definitivo" })));
  r = await cliente("vcs tem disponibilidade para o dia 19/12?");
  checar("responde a disponibilidade e leva para contratar", /Temos disponibilidade/.test(r) && /forma de pagamento/.test(r), r);

  console.log("\n— Pergunta de disponibilidade sem data no texto usa a data do orçamento —");
  novaSessao("orcamento_detalhes_texto", dadosDoRafael(entregue));
  agenda.length = 0;
  r = await cliente("vocês tem disponibilidade?");
  checar("usou a data do orçamento (19/12)", agenda.length >= 1 && /^19\/12\/\d{4}$/.test(agenda[0].data), JSON.stringify(agenda));

  devolverSessoes();
  console.log(falhas === 0 ? "\n🎉 Banco passou." : `\n🚨 ${falhas} falha(s).`);
  process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { devolverSessoes(); console.error("💥", e); process.exit(1); });

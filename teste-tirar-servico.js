// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\teste-tirar-servico.js
// Tirar / trocar / ficar só com alguns serviços depois do orçamento (08/12/2026, PM, caso Eduarda).
// Rodar:  node teste-tirar-servico.js   (conferir o CODIGO DE SAIDA)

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


const { lerAlteracaoDeServicos } = require("./utils/alterarServicos.js");
const ANO = new Date().getFullYear() + 1;
const DUVIDA = "Eu gostaria de tirar a Foto lembrança e ficar somente com a plataforma 360 e o Som completo com DJ poderia fazer um orçamento com essas duas somente...";
async function preparar(step, enviados = [3, 5, 7]) {
  zerar();
  await cliente("oi");
  const s = sess();
  const links = {}; enviados.forEach(id => links[id] = "https://exemplo/velho.pdf");
  Object.assign(s, { step, primeiraRodadaFinalizada: true });
  s.orcamento = { servicosEnviados: [...enviados], servicosPrevios: [...enviados], linksOrcamento: links, situacao: "definitivo", capturado: true, nome: "Eduarda", perfil: "pessoal",
    celebracaoId: 2, celebracao: "Casamento", convidados: 80, dias: 1, data: `05/05/${ANO}`, horaInicio: "18:00", horaFim: "23:00", duracao: "5 horas", horas: 5,
    bairro: "Jardim América", cidade: "Rio De Janeiro", local: "Jardim América, Rio De Janeiro" };
  registro.length = 0; chamadasGerar.length = 0;
}
const slugs = () => chamadasGerar.map(c => [...c.slugs].sort().join("+")).join(" | ");
const CERTO = "plataforma-360+som-dj";

(async () => {
  console.log("\n— ENTENDIMENTO (recebeu 3 Plataforma, 5 Lembrança, 7 Som) —");
  const ler = (t, at = [3, 5, 7], op) => { const r = lerAlteracaoDeServicos(t, at, bot.PALAVRAS_SERVICO, bot.EXIBICAO_PARA_ID, op); return r ? (r.perguntar ? "perguntar" : [...r.lista].sort((a, b) => a - b).join(",")) : "null"; };
  for (const [t, esperado, at, op] of [
    [DUVIDA, "3,7"], ["quero retirar a 5", "3,7"], ["tirar 5 e 7", "3"], ["tira a lembrança", "3,7"], ["sem a foto lembrança", "3,7"], ["Quanto fica sem o DJ?", "3,5"],
    ["não quero mais a foto lembrança", "3,7"], ["a lembrança pode tirar", "3,7"], ["quero só a plataforma", "3"], ["quero plataforma 360 e dj somente", "3,7"],
    ["trocar a lembrança pela cabine", "1,3,7"], ["queria a cabine no lugar da lembrança", "1,3,7"], ["adicionar o totem retrô", "3,5,7,13"], ["tirar o som", "3,5"],
    ["quero tirar um serviço", "perguntar"], ["retirar", "perguntar"],
    ["quero tirar um orçamento", "null"], ["quero tirar uma dúvida sobre a plataforma 360", "null"], ["a plataforma funciona sem o DJ?", "null"], ["dá para tirar fotos na plataforma?", "null"],
    ["quero contratar só a plataforma", "null"], ["só 4 horas de plataforma", "null"], ["tirar a cobertura", "null"], ["posso trocar a data?", "null"], ["vou trocar uma ideia com meu noivo", "null"],
    ["Dá para colocar a cabine do lado de fora?", "null"], ["meu salão é sem som, tem problema?", "null"], ["quero tirar um dos serviços", "perguntar"], ["quero trocar", "perguntar"], ["Vocês tem a cabine?", "null"], ["0", "null"], ["0,1", "null", [3, 5, 7], { numeros: true }],
    ["obrigada, só isso", "null"], ["não quero tirar nada", "null"], ["quero tirar a plataforma a lembrança e o som", "null"], ["a foto lembrança vem com moldura?", "null"],
    ["quero só a 0", "1", [3, 5, 7], { numeros: true }], ["tirar o totem retrô", "1", [1, 13]],
  ]) checar(`"${t.slice(0, 60)}" = ${esperado}`, ler(t, at, op) === esperado, ler(t, at, op));

  console.log("\n— CASO REAL 1: lista do 'outro orçamento' —");
  await preparar("orcamento_pos");
  const menu = await cliente("4");
  checar("a lista ensina a tirar um serviço", /De qual outro serviço/.test(menu) && /Escreva \*tirar\*/.test(menu), menu);
  const r0 = await cliente("quero tirar um orçamento");
  checar("'quero tirar um orçamento' não remove nada e explica o que fazer", chamadasGerar.length === 0 && /acrescentar/.test(r0) && /\*tirar\*/.test(r0), r0);
  const r1 = await cliente("quero retirar a 5");
  checar("orçamento novo só com Plataforma e Som", slugs() === CERTO, slugs());
  checar("avisa o que tirou e que substitui a anterior", /Tirei: \*Foto Lembrança\*/.test(r1) && /substitui a anterior/.test(r1), r1);
  checar("volta ao menu final e guarda só os dois", sess().step === "orcamento_pos" && [...sess().orcamento.servicosEnviados].sort().join() === "3,7", sess().step + JSON.stringify(sess().orcamento.servicosEnviados));

  console.log("\n— CASO REAL 2: 'Tenho uma dúvida' —");
  await preparar("orcamento_pos");
  await cliente("2");
  const r2 = await cliente(DUVIDA);
  checar("o bot refaz sozinho, sem chamar a equipe", slugs() === CERTO && !/Já passei para a nossa equipe/.test(r2), slugs() + r2);
  await preparar("orcamento_duvida");
  const r3 = await cliente("Vocês chegam que horas para montar?");
  checar("dúvida de verdade continua indo para a equipe", /Já passei para a nossa equipe/.test(r3) && !chamadasGerar.length, r3);

  console.log("\n— Outros caminhos —");
  await preparar("orcamento_pos");
  await cliente(DUVIDA);
  checar("escrito direto no menu final", slugs() === CERTO, slugs());
  await preparar("finalizado");
  await cliente("queria sem a foto lembrança");
  checar("depois de encerrar", slugs() === CERTO, slugs());
  await preparar("orcamento_pos");
  const r4 = await cliente("quero tirar um serviço");
  checar("não disse qual: pergunta, com os serviços dele", sess().step === "orcamento_tirar_servico" && /5\*? - .*Lembrança/.test(r4) && !/Cabine/.test(r4), r4);
  await cliente("5");
  checar("responde 5 e sai sem a Lembrança", slugs() === CERTO, slugs());
  await preparar("orcamento_tirar_servico");
  await cliente("a foto lembrança");
  checar("responde pelo nome também", slugs() === CERTO, slugs());
  await preparar("orcamento_tirar_servico");
  await cliente("voltar");
  checar("'voltar' não muda nada", sess().step === "orcamento_pos" && !chamadasGerar.length, sess().step);
  await preparar("orcamento_pos", [1, 13, 3]);
  await cliente("tirar o totem retrô");
  checar("Totem Retrô tirado não volta como sugestão (casamento com Cabine)", slugs() === "foto-cabine+plataforma-360", slugs());
  await preparar("orcamento_escolher_servico");
  await cliente("0");
  checar("acrescentar pelo número continua juntando", /foto-cabine/.test(slugs()) && /foto-lembranca/.test(slugs()), slugs());

  devolverSessoes();
  console.log(`\n${falhas === 0 ? "✅ TUDO CERTO" : "❌ " + falhas + " FALHA(S)"}`);
  process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { devolverSessoes(); console.error(e); process.exit(1); });

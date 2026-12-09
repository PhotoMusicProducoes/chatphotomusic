// teste-orcamentos-para-contratar.js - caso VILMA (08/12/2026): "quero fechar" listou 3 orcamentos IGUAIS
// Regra do Mario: o cliente so ve o que RECEBEU (gerado e nao enviado fica de fora) e versoes iguais aparecem uma vez so.
// O plugin e o WhatsApp sao simulados. Rodar:  node teste-orcamentos-para-contratar.js   (conferir o CODIGO DE SAIDA)

const fs = require("fs");
const path = require("path");
const ARQ_SESSOES = path.join(__dirname, "sessions.json");
const ARQ_RR = path.join(__dirname, "followupRespostaRapida.json");
const guardar = (a) => (fs.existsSync(a) ? fs.readFileSync(a, "utf8") : null);
const sessoesAntes = guardar(ARQ_SESSOES), rrAntes = guardar(ARQ_RR);
function devolver(a, c) { if (c === null) { try { fs.unlinkSync(a); } catch (e) {} } else fs.writeFileSync(a, c, "utf8"); }

const enviados = [];
const utils = require("./utils/index.js");
const numerado = (t, o) => t + "\n\n" + (o || []).map(x => `*${x.id}* - ${x.label}`).join("\n");
utils.sendText       = async (c, t) => { enviados.push([String(c), String(t)]); return true; };
utils.sendTyping     = async () => {};
utils.sendButtonList = async (c, t, o) => { enviados.push([String(c), "BOTOES: " + numerado(t, o)]); return true; };
utils.sendOptionList = async (c, t, o) => { enviados.push([String(c), "LISTA: " + numerado(t, o)]); return true; };
utils.sendFileByUrl  = async () => true;
require("./utils/intervaloEnvio.js").esperaEntreEnvios = () => 0;
require("./services/avaliacaoEmpresa.js").enviarAvaliacaoEmpresa = async () => {};

const axios = require("axios");
let plugin = { ativo: true, orcamentos: [] };
axios.post = async () => ({ data: { v2: true, status: "negociando", id: 1, nome: "Cliente", ja_pausado: false } });
axios.get  = async (url) => ({ data: /orcamentos-do-cliente/.test(url) ? plugin : {} });

const { orcamentosParaContratar, resumoOrcamento, rotuloBotao } = require("./utils/queroContratar.js");
const bot = require("./index.js");
const { sessions } = require("./utils/sessions");

let falhas = 0, seq = 0;
function checar(nome, ok, detalhe = "") {
  console.log(`${ok ? "✅" : "❌"} ${nome}${ok ? "" : "  → " + String(detalhe).slice(0, 500)}`);
  if (!ok) falhas++;
}
async function cliente(chat, texto) {
  enviados.length = 0;
  await bot.handleIncomingMessage({ phone: chat, messageId: "vl-" + (++seq), text: { message: texto }, fromMe: false });
  await new Promise(r => setTimeout(r, 30));
}
const paraCliente = (chat) => enviados.filter(e => e[0].replace(/\D/g, "").endsWith(chat.slice(-8))).map(e => e[1]).join("\n");

const pagamentos = { pix_avista: "PIX à vista", cartao: "Cartão de crédito (até 10x)" };
const base = { criado: "03/12/2026", data_evento: "12/12/2026", celebracao: "Aniversário Infantil", empresa: "", total: 1497, pagamentos, pacote_definido: false, pacotes: [], duracoes: [], horas_proposta: 4, evento: 0 };
const fotoLembranca = Object.assign({}, base, { id: 852, enviado: "sim", itens: [{ slug: "foto-lembranca", servico: "Foto Lembrança", pacote: "Tradicional 60 Fotos", horas: 4, valor: 1397 }], opcoes: [] });
// proposta com ESCOLHA de equipamento (Cabine ou Totem Retrô): os servicos vem em `opcoes`, nao em `itens`
const escolha = (id, enviado) => Object.assign({}, base, { id, enviado, itens: [{ slug: "plataforma-360", servico: "Plataforma 360", pacote: "", horas: 4, valor: 800 }],
  opcoes: [{ slug: "foto-cabine", servico: "Foto Cabine", pacote: "Premium", horas: 4, valor: 697 }, { slug: "totem-retro", servico: "Totem Retrô", pacote: "Premium", horas: 4, valor: 697 }] });

(async () => {
  console.log("\n— Regras da lista (funções) —");
  const l1 = orcamentosParaContratar([escolha(855, "sim"), escolha(854, "sim"), escolha(853, "nao"), fotoLembranca], null);   // na ordem do plugin (mais novo primeiro)
  checar("gerado e NÃO enviado (853) fica de fora", !l1.some(o => o.id === 853), l1.map(o => o.id));
  checar("versões IGUAIS (854 e 855) aparecem uma vez só, a mais nova", l1.filter(o => o.total === 1497 && (o.opcoes || []).length).length === 1 && l1.some(o => o.id === 855) && !l1.some(o => o.id === 854), l1.map(o => o.id));
  checar("o orçamento diferente (852, Foto Lembrança) continua na lista", l1.some(o => o.id === 852), l1.map(o => o.id));
  checar("lista final: 855 e 852, mais novo primeiro", l1.map(o => o.id).join() === "855,852", l1.map(o => o.id));
  checar("cliente CITA o nº de um orçamento não enviado: ele entra (veio do PDF que recebeu por outro meio)", orcamentosParaContratar([escolha(853, "nao")], 853).length === 1);
  checar("plugin antigo, sem o campo `enviado`: lista tudo que for diferente (como antes)", orcamentosParaContratar([Object.assign({}, fotoLembranca, { enviado: undefined }), escolha(860, undefined)], null).length === 2);
  checar("'sem_registro' (anterior ao registro de envio) NÃO é escondido", orcamentosParaContratar([escolha(700, "sem_registro")], null).length === 1);
  checar("o resumo mostra o equipamento à escolha (não só o total)", /Equipamento à escolha: Foto Cabine \(R\$ 697,00\) ou Totem Retrô/.test(resumoOrcamento(escolha(854, "sim"))) && /Plataforma 360/.test(resumoOrcamento(escolha(854, "sim"))), resumoOrcamento(escolha(854, "sim")));
  checar("o botão identifica o orçamento (antes saía 'Nº 854 · ' vazio)", /Plataforma/.test(rotuloBotao(escolha(854, "sim"))), rotuloBotao(escolha(854, "sim")));

  console.log("\n— Conversa: 'vamos fechar' com 4 orçamentos gerados (2 iguais, 1 não enviado) —");
  plugin = { ativo: true, orcamentos: [escolha(855, "sim"), escolha(854, "sim"), escolha(853, "nao"), fotoLembranca] };
  const A = "5521900008520";
  Object.keys(sessions).forEach(k => delete sessions[k]);
  sessions[A] = { step: "finalizado", menuInicialEnviado: true, orcamento: { nome: "Vilma", servicosEnviados: [] }, servicosEnviados: [] };
  await cliente(A, "eu vou querer, vamos fechar");
  const r = paraCliente(A);
  checar("mostra a lista de escolha com 2 opções (855 e 852)", /Encontrei mais de um orçamento/.test(r) && /nº 855/.test(r) && /nº 852/.test(r), r);
  checar("NÃO mostra o 854 (igual ao 855) nem o 853 (não enviado)", !/nº 854/.test(r) && !/nº 853/.test(r), r);
  checar("o 855 mostra Plataforma 360 e o equipamento à escolha", /Plataforma 360/.test(r) && /Equipamento à escolha/.test(r), r);

  console.log("\n— Só um orçamento recebido, mesmo havendo mais gerados: vai direto para a contratação —");
  plugin = { ativo: true, orcamentos: [escolha(861, "nao"), escolha(860, "sim"), escolha(859, "nao")] };
  const B = "5521900008530";
  sessions[B] = { step: "finalizado", menuInicialEnviado: true, orcamento: { nome: "Vilma", servicosEnviados: [] }, servicosEnviados: [] };
  await cliente(B, "quero contratar");
  const r2 = paraCliente(B);
  checar("NÃO pergunta 'qual orçamento' (só o 860 foi recebido)", !/Encontrei mais de um orçamento/.test(r2) && r2 !== "", r2);

  devolver(ARQ_SESSOES, sessoesAntes); devolver(ARQ_RR, rrAntes);
  console.log(falhas === 0 ? "\n🎉 Banco passou." : `\n🚨 ${falhas} falha(s).`);
  process.exit(falhas === 0 ? 0 : 1);
})().catch(e => { devolver(ARQ_SESSOES, sessoesAntes); devolver(ARQ_RR, rrAntes); console.error("💥", e); process.exit(1); });

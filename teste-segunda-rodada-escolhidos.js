// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\teste-segunda-rodada-escolhidos.js
// 29/11/2026 (RJN): caso Manu. Recebeu o orcamento AUTOMATICO (catalogo inteiro), pediu de novo escolhendo
// so "0,7" (Foto Cabine + Som) e recebeu TODOS. Na 2a rodada so entra o que o CLIENTE escolheu.
// PhotoMusic Pro simulado: nada sai. Rodar: node teste-segunda-rodada-escolhidos.js (codigo de saida 0 = ok)

const utils = require("./utils/index.js");
const pedidos = [];
utils.gerarOrcamento = async (_s, _c, slugs) => { pedidos.push(slugs.slice()); return { url: "https://x/orcamento.pdf", id: 999, total: 1000 }; };
utils.sendText = async () => true;
utils.sendTyping = async () => {};
utils.sendFileByUrl = async () => true;
utils.enviarPdfComLink = async () => true;
const { enviarOrcamentoGerado, marcarOrigemServicos } = require("./services/orcamentoGerado.js");

let falhas = 0, ok = 0;
function checar(n, c, d = "") { if (c) { ok++; console.log("✅ " + n); } else { falhas++; console.log("❌ " + n + "  " + d); } }

(async () => {
  const chat = "5521900000001@c.us";
  // 1) orcamento automatico (preliminar) com o catalogo
  const session = { orcamento: { celebracaoId: 1, servicosEnviados: [1, 13, 2, 3, 4, 5, 7] } };
  await enviarOrcamentoGerado(chat, session, [1, 13, 2, 3, 4, 5, 7], { situacao: "preliminar" });
  checar("automatico: servicos marcados como automaticos", session.orcamento.servicosAutomaticos.length === 7, JSON.stringify(session.orcamento.servicosAutomaticos));

  // 2) cliente escolhe 0,7 (Foto Cabine = 1, Som = 7) na 2a rodada
  pedidos.length = 0;
  await enviarOrcamentoGerado(chat, session, [1, 7], { segundaRodada: true, situacao: "definitivo" });
  checar("2a rodada depois do automatico: SO Foto Cabine e Som", JSON.stringify(pedidos[0]) === JSON.stringify(["foto-cabine", "som-dj"]), JSON.stringify(pedidos[0]));
  checar("o que ela escolheu deixa de ser automatico", !session.orcamento.servicosAutomaticos.includes(1) && !session.orcamento.servicosAutomaticos.includes(7));

  // 3) depois ela pede tambem a Plataforma: junta com o que ELA escolheu (cabine + som), nao com o catalogo
  pedidos.length = 0;
  await enviarOrcamentoGerado(chat, session, [3], { segundaRodada: true, situacao: "definitivo" });
  checar("3a rodada: Cabine + Som (escolhidos) + Plataforma", JSON.stringify([...pedidos[0]].sort()) === JSON.stringify(["foto-cabine", "plataforma-360", "som-dj"]), JSON.stringify(pedidos[0]));

  // 4) fluxo normal sem automatico: 2a rodada continua juntando tudo o que ele pediu antes (regra de sempre)
  pedidos.length = 0;
  const s2 = { orcamento: { celebracaoId: 1, servicosEnviados: [13] } };
  await enviarOrcamentoGerado(chat, s2, [3], { segundaRodada: true, situacao: "definitivo" });
  checar("sem automatico: junta o pedido antes (Totem Retro) com o novo", JSON.stringify([...pedidos[0]].sort()) === JSON.stringify(["plataforma-360", "totem-retro"]), JSON.stringify(pedidos[0]));

  checar("marcarOrigemServicos pura", JSON.stringify(marcarOrigemServicos({ servicosAutomaticos: [1, 2] }, [2, 3], false)) === JSON.stringify([1]));

  console.log(`\n${ok} OK, ${falhas} falha(s)`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.log("❌ erro: " + e.stack); process.exit(1); });

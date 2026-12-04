// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\teste-link-equipe-evento.js
// 04/12/2026 (Mario): no INICIO do servico, a equipe do evento recebe o link dos convidados (o de cada um),
// junto com o aviso que ja ia ao contratante. Rodar: node teste-link-equipe-evento.js (conferir o CODIGO DE SAIDA)

const enviados = [];
const utils = require("./utils/index.js");
utils.sendText = async (t, m) => { enviados.push([String(t), String(m)]); return true; };
require("./utils/conexaoZapi.js").pausarSeDesconectado = () => false;
const axios = require("axios");
const posts = [];
let eventos = [];
axios.get = async () => ({ data: eventos });
axios.post = async (url, body) => { posts.push([url, body]); return { data: {} }; };
const ev = require("./services/eventos.js");
ev.marcaDoTelefone = async () => "";
const orig = setTimeout;
global.setTimeout = (fn) => orig(fn, 0);

const { executarAvisosGaleria } = require("./jobs/avisosGaleria.js");
let falhas = 0;
function checar(n, ok, d = "") { console.log(`${ok ? "✅" : "❌"} ${n}${ok ? "" : "  → " + String(d).slice(0, 400)}`); if (!ok) falhas++; }
const para = (tel) => enviados.filter(e => e[0] === tel).map(e => e[1]);

(async () => {
  eventos = [{ id: 9, nome: "Festa da Ana", titulo: "Festa da Ana - 04/12/2026", preposicao: "à", tipo_celebracao: "", token_evento: "TOK123",
    contratante: "Ana Paula", telefone: "5521911110000", aviso_inicio: true, aviso_fim: false, fim_em: null,
    equipe: [{ nome: "Alana Souza", telefone: "5521977774454" }, { nome: "Fabiano", telefone: "5521966662962" }] }];
  await executarAvisosGaleria();
  checar("contratante recebe as 2 mensagens de sempre", para("5521911110000").length === 2, para("5521911110000").length);
  const a = para("5521977774454");
  checar("Alana recebe a abertura com o nome dela", a.length === 2 && /Olá, \*Alana\*! O serviço \*Festa da Ana\* começou/.test(a[0]), a.join(" | "));
  checar("e a mensagem dos convidados com o link DELA (token do evento + telefone dela)", /TOK123/.test(a[1]) && /tel=5521977774454/.test(a[1]), a[1]);
  checar("Fabiano tambem recebe", para("5521966662962").length === 2);
  checar("o aviso de inicio e marcado uma vez", posts.filter(p => /marcar/.test(p[0])).length === 1, JSON.stringify(posts.map(p => p[0])));

  enviados.length = 0;
  eventos = [{ id: 10, nome: "X", titulo: "X", token_evento: "T2", contratante: "", telefone: "5521911110001", aviso_inicio: true, aviso_fim: false, equipe: [] }];
  await executarAvisosGaleria();
  checar("evento sem equipe: so o contratante (como antes)", enviados.length === 2 && enviados.every(e => e[0] === "5521911110001"));

  console.log(falhas ? `\n❌ ${falhas} falha(s)` : "\n✅ TUDO CERTO");
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

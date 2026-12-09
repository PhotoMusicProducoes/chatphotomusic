// teste-link-envolvidos-evento.js
// 09/12/2026 (Mario): o LINK DOS CONVIDADOS vai a todas as pessoas envolvidas no evento (nunca ao contato do salao); o LINK DO CONTRATANTE
// (baixa tudo) so a quem assinou o contrato e a quem fez o contato. O plugin decide a lista; o bot entrega. Rodar: node teste-link-envolvidos-evento.js

const enviados = [];
const utils = require("./utils/index.js");
let falharPara = "";   // simula numero invalido (o job guarda a funcao de envio ao carregar, entao a falha tem que estar aqui)
utils.sendText = async (t, m) => { if (falharPara && String(t) === falharPara) throw new Error("número inválido"); enviados.push([String(t), String(m)]); return true; };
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

const { executarAvisosGaleria, mensagemDeEncerramento } = require("./jobs/avisosGaleria.js");
let falhas = 0;
function checar(n, ok, d = "") { console.log(`${ok ? "✅" : "❌"} ${n}${ok ? "" : "  → " + String(d).slice(0, 400)}`); if (!ok) falhas++; }
const para = (tel) => enviados.filter(e => e[0] === tel).map(e => e[1]);

(async () => {
  console.log("\n— INÍCIO: o link dos convidados vai a todos os envolvidos (a lista vem do plugin, sem o salão) —");
  eventos = [{ id: 890, nome: "Evento Corporativo", titulo: "Evento Corporativo - 07/12/2026", preposicao: "ao", tipo_celebracao: "", token_evento: "TOK890",
    contratante: "Rafaela", telefone: "5521988881111", aviso_inicio: true, aviso_fim: false, fim_em: null,
    equipe: [
      { nome: "Carla Dias", telefone: "5521955554444", papel: "representante" },
      { nome: "Paloma", telefone: "5521971334928", papel: "convidado_extra" },
      { nome: "Sra. Marta", telefone: "5521977772222", papel: "cerimonialista" },
      { nome: "Abilio Alves", telefone: "5521966663333", papel: "equipe" },
    ] }];
  await executarAvisosGaleria();
  checar("o telefone principal recebe as 2 mensagens de sempre", para("5521988881111").length === 2, para("5521988881111").length);
  const pal = para("5521971334928");
  checar("Paloma recebe a abertura de 'evento começou' (não de 'serviço', que é da equipe)", pal.length === 2 && /Olá, \*Paloma\*! O evento \*Evento Corporativo\* começou/.test(pal[0]) && !/serviço/.test(pal[0]), pal.join(" | "));
  checar("e a mensagem dos convidados com o link DELA", /TOK890/.test(pal[1]) && /tel=5521971334928/.test(pal[1]), pal[1]);
  checar("a cerimonialista cadastrada também recebe", para("5521977772222").length === 2);
  checar("o representante que assina também recebe o link dos convidados", para("5521955554444").length === 2);
  const ab = para("5521966663333");
  checar("a equipe continua com a abertura '👷 serviço começou'", /O serviço \*Evento Corporativo\* começou/.test(ab[0]), ab[0]);
  checar("o contato do salão NÃO está na lista, então não recebe nada", !enviados.some(e => e[0] === "5521944445555"));
  checar("NINGUÉM recebeu o link do contratante no início", !enviados.some(e => /todas as fotos e vídeos/.test(e[1])));

  console.log("\n— FIM: o link do contratante vai a quem fez o contato e a quem assina —");
  enviados.length = 0; posts.length = 0;
  eventos = [{ id: 890, nome: "Evento Corporativo", titulo: "Evento Corporativo - 07/12/2026", preposicao: "ao", tipo_celebracao: "", token_evento: "TOK890",
    contratante: "Rafaela", telefone: "5521988881111", link_contratante: "https://photomusic.com.br/galeria/ABC/aceite/?tipo=contratante",
    aviso_inicio: false, aviso_fim: true, fim_fm: null, fim_em: Math.floor(Date.now() / 1000) - 600, equipe: [],
    contratantes_extra: [{ nome: "Carla Dias", telefone: "5521955554444" }, { nome: "Rui Souza", telefone: "5521933336666" }] }];
  await executarAvisosGaleria();
  const principal = para("5521988881111"), carla = para("5521955554444"), rui = para("5521933336666");
  checar("quem fez o contato recebe o link do contratante (como sempre)", principal.length === 1 && /aceite\/\?tipo=contratante/.test(principal[0]) && /Olá, \*Rafaela\*/.test(principal[0]), principal.join(" | "));
  checar("o representante que assina recebe o link, com o nome dele", carla.length === 1 && /Olá, \*Carla\*/.test(carla[0]) && /aceite\/\?tipo=contratante/.test(carla[0]), carla.join(" | "));
  checar("o 2º representante também", rui.length === 1 && /Olá, \*Rui\*/.test(rui[0]), rui.join(" | "));
  checar("o aviso de fim é marcado UMA vez (não uma por pessoa)", posts.filter(p => /marcar/.test(p[0])).length === 1, JSON.stringify(posts.map(p => p[0])));

  console.log("\n— FIM: quem fez o contato É quem assinou: UMA mensagem só —");
  enviados.length = 0; posts.length = 0;
  eventos[0].contratantes_extra = [];   // o plugin não repete a mesma pessoa
  await executarAvisosGaleria();
  checar("uma mensagem só, para o telefone principal", enviados.length === 1 && enviados[0][0] === "5521988881111", JSON.stringify(enviados.map(e => e[0])));

  console.log("\n— FIM: plugin antigo (sem a lista) segue como antes —");
  enviados.length = 0; delete eventos[0].contratantes_extra;
  await executarAvisosGaleria();
  checar("só o telefone principal, sem erro", enviados.length === 1 && enviados[0][0] === "5521988881111", JSON.stringify(enviados.map(e => e[0])));

  console.log("\n— Falha com um representante não segura o aviso (já marcado) nem os outros —");
  enviados.length = 0; posts.length = 0;
  eventos[0].contratantes_extra = [{ nome: "Carla", telefone: "5521955554444" }, { nome: "Rui", telefone: "5521933336666" }];
  falharPara = "5521955554444";
  await executarAvisosGaleria();
  falharPara = "";
  checar("a Carla falhou, mas o 2º representante ainda recebe e o aviso foi marcado", para("5521955554444").length === 0 && para("5521933336666").length === 1 && posts.filter(p => /marcar/.test(p[0])).length === 1, JSON.stringify(enviados.map(e => e[0])));

  console.log(falhas ? `\n❌ ${falhas} falha(s)` : "\n✅ TUDO CERTO");
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

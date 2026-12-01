// utils/briefingLivre.js - o que o cliente JA DISSE num texto longo (briefing), sem IA (13/11/2026, NAZ)
//
// Caso real (Raquel, Petrobras, 06 e 12/11): "Meu nome e Raquel Coelho e estou entrando em contato em nome da Gerencia
// Executiva da Petrobras ... evento corporativo, dia 17/12, das 17h30 as 20h, aproximadamente 300 pessoas" - o bot
// respondeu "so me diga o nome" tres vezes, ignorou o resto e mandou um orcamento generico (Outros, 200, 5h).
// Funcao PURA: so le o texto. Quem decide o que usar (e confirma com o cliente) e o index.js.
// Nao inventa: campo que nao esta claro no texto sai vazio.

const { acharDataNoTexto, candidatosLocal } = require("./dadosLivres.js");

const NOME = "[A-ZÀ-Ú][A-Za-zÀ-ÿ'’-]+";

function limpar(t) { return String(t || "").replace(/\s+/g, " ").trim(); }

function acharNome(texto) {
  const re = new RegExp("(?:meu nome (?:é|e)|me chamo|chamo-me|sou (?:a|o)|aqui (?:é|e) (?:a|o)|aqui (?:é|e)|meu nome:)\\s+(" + NOME + "(?:\\s+" + NOME + "){0,2})", "i");
  const m = limpar(texto).match(re);
  if (!m) return "";
  // corta no 1o conectivo/minuscula que sobrou dentro da captura (ex.: "Raquel Coelho e")
  const palavras = m[1].split(" ").filter(p => /^[A-ZÀ-Ú]/.test(p));
  return palavras.join(" ");
}

function acharEmpresa(texto) {
  const t = limpar(texto);
  let m = t.match(/em nome (?:d[aoe]s?|do|da)\s+([^.,;!?]{3,70})/i);
  if (!m) m = t.match(/\b(?:sou|somos|aqui (?:é|e)|falo)\s+(?:a|o)?\s*[A-ZÀ-Ú][A-Za-zÀ-ÿ]+(?:\s+[A-ZÀ-Ú][A-Za-zÀ-ÿ]+)?\s*,?\s*d[aoe]s?\s+([A-ZÀ-Ú][^.,;!?]{2,60})/);
  if (!m) m = t.match(/\bd[aoe]s?\s+((?:Ag[eê]ncia|Empresa|Associa[cç][aã]o|Escola|Col[eé]gio|Col[eê]gio|Faculdade|Universidade|Hospital|Banco|Instituto|Funda[cç][aã]o)\s+[A-ZÀ-Ú][^.,;!?]{1,50})/);
  return m ? limpar(m[1]).replace(/\s+(?:e|para|que|com)\b.*$/i, "") : "";
}

/* 📋 BRIEFING EM FORMULARIO (01/12/2026, caso Agencia Fuego): a agencia mandou o pedido em linhas "Rotulo: valor"
   ("Nome da empresa: ...", "Local: BARRA DA TIJUCA", "Publico estimado: 120 PAX", "das 12H ÁS 17H") e o bot so
   entendeu os convidados. Aqui cada linha com rotulo vira campo; o texto corrido continua sendo lido como antes. */
function semAcentoMin(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
function acharCampos(texto) {
  const campos = {};
  for (const linha of String(texto || "").split(/\r?\n/)) {
    const l = linha.replace(/^[^A-Za-zÀ-ÿ]+/u, "").trim();   // tira emoji/marcador do comeco
    const m = l.match(/^([A-Za-zÀ-ÿ ()\/.]{2,45}?)\s*:\s*(.+)$/u);
    if (!m) continue;
    const rot = semAcentoMin(m[1]).replace(/[()\/.]/g, " ").replace(/\s+/g, " ").trim();
    const val = m[2].trim();
    let chave = "";
    if (/empresa|agencia|cliente|razao social/.test(rot)) chave = "empresa";
    else if (/^(seu )?nome|contato|responsavel|solicitante/.test(rot)) chave = "nome";
    else if (/^data/.test(rot)) chave = "data";
    else if (/horario|hora/.test(rot)) chave = "horario";
    else if (/^local|endereco|bairro|onde|cidade/.test(rot)) chave = "local";
    else if (/publico|convidados|pessoas|participantes|quantidade|pax/.test(rot)) chave = "convidados";
    else if (/servico/.test(rot)) chave = "servicos";
    else if (/objetivo|observa|montagem|detalhe|tema/.test(rot)) chave = "obs";
    if (chave && !(chave in campos)) campos[chave] = { rotulo: m[1].trim(), valor: val };
    else if (chave === "obs") campos["obs2"] = { rotulo: m[1].trim(), valor: val };
  }
  return campos;
}

function maiusculasParaNome(s) {
  const t = String(s || "").trim();
  if (!t || /[a-zà-ÿ]/.test(t)) return t;   // ja tem minuscula: respeita a grafia do cliente
  return t.toLowerCase().replace(/(^|[\s\-\/(])([a-zà-ÿ])/g, (x, a, b) => a + b.toUpperCase()).replace(/\b(Da|De|Do|Das|Dos|E)\b/g, w => w.toLowerCase());
}

function pad(n) { return String(n).padStart(2, "0"); }

function acharHorario(texto) {
  const t = limpar(texto).toLowerCase();
  const m = t.match(/(\d{1,2})\s*(?:h|:)\s*(\d{2})?\s*(?:[àáa]s|a|at[ée]|-|–)\s*(\d{1,2})\s*(?:h|:)?\s*(\d{2})?/);
  if (m && +m[1] <= 24 && +m[3] <= 24) return { inicio: `${pad(m[1])}:${pad(m[2] || "00")}`, fim: `${pad(+m[3] % 24)}:${pad(m[4] || "00")}` };
  return null;
}

/** Todas as datas escritas no texto, na ordem ("04/12 e 17/12", "dia 4 de dezembro e 17 de dezembro"). */
function acharTodasAsDatas(texto) {
  const t = semAcentoLocal(texto);
  const achados = [];
  const re = new RegExp("\\b(?:dia\\s*)?(\\d{1,2})\\s*(?:de\\s+)?(" + MESES_LOCAL + ")(?:\\s+de\\s+(\\d{4}))?\\b|\\b(\\d{1,2})[\\/.\\-](\\d{1,2})(?:[\\/.\\-](\\d{2}|\\d{4}))?\\b", "g");
  let m;
  while ((m = re.exec(t)) !== null) {
    achados.push(m[2] ? `${m[1]} de ${m[2]}${m[3] ? " de " + m[3] : ""}` : `${m[4]}/${m[5]}${m[6] ? "/" + m[6] : ""}`);
  }
  return achados;
}
const MESES_LOCAL = "janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro";
function semAcentoLocal(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

function acharConvidados(texto) {
  const t = limpar(texto).toLowerCase().replace(/(\d)\.(\d{3})\b/g, "$1$2");
  const achados = [];
  const re = /(\d{2,5})\s*(?:pessoas|convidados|participantes|alunos|funcion[aá]rios|colaboradores|pax)\b/g;
  let m;
  while ((m = re.exec(t)) !== null) { const n = +m[1]; if (n >= 10 && n <= 5000 && !achados.includes(n)) achados.push(n); }
  return achados;
}

/** @returns {{nome, empresa, corporativo, convidados:number[], dataTxt, horario, horas, local:string[]}} */
function extrairBriefing(texto) {
  const t = limpar(texto);
  const campos = acharCampos(texto);
  const empresa = campos.empresa ? maiusculasParaNome(campos.empresa.valor).slice(0, 80) : acharEmpresa(t);
  const corporativo = !!empresa || /corporativ|institucional|confraterniza|conven[cç][aã]o|congresso|semana de|treinamento|empresa/i.test(t);
  const horario = (campos.horario && acharHorario(campos.horario.valor)) || acharHorario(t);
  const horas = !horario ? ((t.match(/(\d{1,2})\s*horas?\b/i) || [])[1] ? +(t.match(/(\d{1,2})\s*horas?\b/i)[1]) : 0) : 0;
  const datas = [];
  const d1 = acharDataNoTexto(t);
  if (d1) datas.push(d1);
  const tl = t.toLowerCase();
  const celebracaoId = corporativo ? 8 : /casamento|noiv/.test(tl) ? 2 : /15 anos|quinze anos|debutante/.test(tl) ? 1 : /bodas/.test(tl) ? 6 : /formatura/.test(tl) ? 7 : /infantil|crian[cç]a/.test(tl) ? 3 : 0;
  let convidados = acharConvidados(t);
  if (!convidados.length && campos.convidados) {
    const n = +((campos.convidados.valor.replace(/(\d)\.(\d{3})\b/g, "$1$2").match(/\d{2,5}/) || [])[0] || 0);
    if (n >= 10 && n <= 5000) convidados = [n];
  }
  let local = candidatosLocal(t);
  if (campos.local) {   // o que veio no rotulo "Local:" vai na frente (e inteiro, se for curto)
    const v = campos.local.valor.replace(/[.!]+$/, "").trim();
    local = [...new Set([...(v.split(/\s+/).length <= 5 && !/\d/.test(v) ? [v] : []), ...candidatosLocal(v), ...local])].slice(0, 6);
  }
  // o que o operador precisa ler e o formulario do orcamento nao tem campo (montagem, objetivo...)
  const obs = [];
  if (campos.horario && /montagem|antes|chegada|desmontagem/i.test(campos.horario.valor)) obs.push(campos.horario.rotulo + ": " + campos.horario.valor);
  for (const k of ["obs", "obs2"]) if (campos[k]) obs.push(campos[k].rotulo + ": " + campos[k].valor);
  const nomeCampo = campos.nome ? maiusculasParaNome(campos.nome.valor).split(/\s+/).slice(0, 4).join(" ") : "";
  return {
    celebracaoId,
    formulario: Object.keys(campos).length,
    observacoes: obs.map(maiusculasObs),
    nome: acharNome(t) || (/^[A-Za-zÀ-ÿ' ]{2,60}$/.test(nomeCampo) ? nomeCampo : ""),
    empresa,
    corporativo,
    convidados,
    dataTxt: d1 || "",
    datas: acharTodasAsDatas(t),
    horario,
    horas: horas >= 1 && horas <= 24 ? horas : 0,
    local,
  };
}

/** Observacao em CAIXA ALTA fica legivel no resumo do operador. */
function maiusculasObs(s) { return /[a-zà-ÿ]/.test(s.split(":").slice(1).join(":")) ? s : s.split(":")[0] + ":" + s.split(":").slice(1).join(":").toLowerCase(); }

module.exports = { extrairBriefing };

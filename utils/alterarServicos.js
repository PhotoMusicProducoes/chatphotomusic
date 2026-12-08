// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\utils\alterarServicos.js
// Cliente que JÁ recebeu o orçamento e quer TIRAR, TROCAR ou FICAR SÓ COM alguns serviços (08/12/2026, PM, caso Eduarda).
//
// Ela recebeu Plataforma 360 + Foto Lembrança + Som com DJ e escreveu "quero retirar a 5": o bot leu só o número 5
// e mandou o MESMO orçamento. Depois, em "Tenho uma dúvida", pediu "tirar a Foto lembrança e ficar somente com a
// plataforma 360 e o Som completo com DJ" e foi para a equipe.
//
// Sem IA: cada serviço citado pertence ao verbo que vem antes dele. Na dúvida devolve null e tudo segue como antes
// (a equipe responde). Nunca mexe em horas, data nem convidados.

const MARCAS = [
  { tipo: "tirar", re: /\b(retir(ar|a|e|o|ando|asse)|tir(ar|a|e|o|ando|asse)|remov(er|e|a|o|endo)|exclu(ir|i|a|indo)|troc(ar|a|o|ando|asse)|substitu(ir|i|a|indo)|no lugar d[aeo]s?|em vez d[aeo]s?|ao inves d[aeo]s?|sem|nao (vou )?(quero|querer|preciso|precisar)( mais)?)\b/g },
  { tipo: "so", re: /\b(somente|apenas|so|ficar com|ficaria com|fico com|deixar com)\b/g },
  { tipo: "por", re: /\b(adicion(ar|a|e)|acrescent(ar|a|e)|inclu(ir|a)|coloc(ar|a|o|ando)|bot(ar|a|o))\b/g },
];
const MARCA_TROCA = /\b(por|pel[ao])\b/g;   // "trocar a lembrança PELA cabine"

// apelidos que só valem para serviço que ele já recebeu
const APELIDOS = [
  { id: 3, re: /\bplataforma\b/ },
  { id: 7, re: /\bsom\b/ },
  { id: 5, re: /\blembranc(inha|as)\b/ },
  { id: 8, re: /\bluz(es)?\b/ },
];

// outra mudança junto, contratação, ou pergunta sobre como o serviço funciona: não é só troca de serviço
const FORA = /\b\d+\s*(h|hs|hrs?|horas?|pessoas|convidados|dias?|reais)\b|\d\s*[:\/]\s*\d|\b(outra data|mudar a data|contrat\w*|fech(ar|o|ei|amos)|assinar|funciona\w*|precisa (de|ter)|inclus[oa]s?|incluid[oa]s?|vem com|ja vem|resto|restante|nao quero (so|somente|apenas)|nao quero (tirar|retirar|remover|trocar))\b/;

const normalizar = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();

/**
 * atuais: ids já orçados · palavras: PALAVRAS_SERVICO · idPorNumero: número do menu -> id
 * opcoes.numeros: na lista de serviços, o número também vale para "só" e "acrescentar".
 * Devolve { lista, tirou, entrou } | { perguntar: true } (quer tirar, mas não disse qual) | null.
 */
function lerAlteracaoDeServicos(texto, atuais, palavras, idPorNumero, opcoes = {}) {
  let t = normalizar(texto);
  if (!t || t.length > 400 || !/[a-z]/.test(t) || !Array.isArray(atuais) || !atuais.length) return null;
  // "tirar um orçamento", "tirar uma dúvida", "tirar fotos": aqui "tirar" não é remover
  t = t.replace(/\btir(ar|a|o|ando) (so |somente |apenas )?(um |uma |umas |o |a |as |outro |novo |minha |algumas )*(orcamentos?|duvidas?|fotos?(?! ?lembranca))\b/g, (m) => " ".repeat(m.length));
  if (FORA.test(t)) return null;

  const marcas = [];
  for (const { tipo, re } of MARCAS) for (const m of t.matchAll(re)) marcas.push({ tipo, pos: m.index, fim: m.index + m[0].length, troca: /^(troc|substitu)/.test(m[0]), lugar: /^(no lugar|em vez|ao inves)/.test(m[0]) });
  if (!marcas.length) return null;
  const troca = marcas.find(m => m.troca);
  if (troca) for (const m of t.matchAll(MARCA_TROCA)) if (m.index > troca.pos) marcas.push({ tipo: "por", pos: m.index, fim: m.index + m[0].length });
  marcas.sort((a, b) => a.pos - b.pos);
  const temLugar = marcas.some(m => m.lugar);
  // quer tirar, mas não disse qual ("quero tirar um serviço"). "Trocar a data" ou "trocar uma ideia" não entram
  const temTirar = /\b(tirar|retirar|remover|excluir|trocar)( (um|uns|algum|alguns|o|os|1)? ?(d[oe]s )?(servicos?|item|itens|deles))?( d[oe]s?t?e? ?(meu )?orcamento)?[ .!?]*$/.test(t);
  const marcaDe = (pos) => marcas.filter(m => m.fim <= pos).pop() || null;

  // serviços citados, com a posição (o trecho achado é consumido: "totem retrô" não vira também "totem")
  const citados = [];
  let resto = t;
  const procurar = (lista, filtro) => {
    for (const { id, re } of lista) {
      if (!filtro(id)) continue;
      let m;
      while ((m = re.exec(resto))) {
        citados.push({ id, pos: m.index });
        resto = resto.slice(0, m.index) + " ".repeat(m[0].length) + resto.slice(m.index + m[0].length);
      }
    }
  };
  procurar(palavras, () => true);
  procurar(APELIDOS, (id) => atuais.includes(id) && !citados.some(c => c.id === id));
  // número do menu: "quero retirar a 5"
  for (const m of resto.matchAll(/(?<![\d.,])\d(?![\d%])(?! ?(servic|foto|caixa|pacote|opc))/g)) {
    const id = idPorNumero[m[0]], marca = marcaDe(m.index);
    if (id === undefined || !marca) continue;
    if (marca.tipo === "tirar" ? atuais.includes(id) : opcoes.numeros) citados.push({ id, pos: m.index });
  }

  const tirar = new Set(), so = new Set(), por = new Set(), soltos = new Set();
  for (const c of citados) {
    const marca = marcaDe(c.pos);
    if (marca && /^sem\b/.test(t.slice(marca.pos)) && /^(som|luz)\b/.test(t.slice(c.pos)) && !/^som (completo|e? ?dj)/.test(t.slice(c.pos))) return null;   // "o salão é sem som"
    (marca ? { tirar, so, por }[marca.tipo] : soltos).add(c.id);
  }
  // o verbo veio depois: "a lembrança pode tirar", "plataforma e DJ somente", "a cabine no lugar da lembrança"
  if (soltos.size) {
    const ultima = marcas[marcas.length - 1];
    if (temLugar) soltos.forEach(id => por.add(id));
    else if (!tirar.size && !so.size && !por.size) soltos.forEach(id => (ultima.tipo === "so" ? so : ultima.tipo === "tirar" ? tirar : por).add(id));
    else if ([...soltos].some(id => !atuais.includes(id))) return null;
  }

  if ([...so, ...por].some(id => tirar.has(id))) return null;                 // contraditório
  if (!tirar.size && !so.size && !por.size) return temTirar && !citados.length ? { perguntar: true } : null;
  if (so.size && !tirar.size && !por.size && !/\b(quero|queria|gostaria|prefiro|ficar|ficaria|fico|deixar|fazer|faz|refazer|manda\w*|envia\w*|orcamento|valor|preco|quanto)\b/.test(t)) return null;
  if (por.size && !tirar.size && !so.size && /\?/.test(t)) return null;       // "dá para colocar a cabine lá fora?"
  if ([...tirar].some(id => !atuais.includes(id))) return null;               // pediu para tirar o que não recebeu

  const lista = (so.size ? [...so] : atuais.filter(id => !tirar.has(id)));
  por.forEach(id => { if (!lista.includes(id)) lista.push(id); });
  const tirou = atuais.filter(id => !lista.includes(id));
  const entrou = lista.filter(id => !atuais.includes(id));
  if (!lista.length || (!tirou.length && !entrou.length)) return null;
  return { lista, tirou, entrou };
}

module.exports = { lerAlteracaoDeServicos };

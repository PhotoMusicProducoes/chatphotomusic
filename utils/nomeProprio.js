// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\utils\nomeProprio.js
// PRIMEIRO NOME, COM NOME COMPOSTO (30/11/2026, Mario)
//
// "Ana Paula" nao e chamada de "Ana", nem "Maria Thereza" de "Maria". O primeiro nome vira composto
// quando ELE costuma formar par (Ana, Maria, Joao, Jose...) E o segundo e um nome proprio comum
// (Paula, Thereza, Pedro...). "Mario Nazeanze" segue "Mario"; "Ana Silva" segue "Ana".
// 🚨 MESMA LISTA do PhotoMusic Pro (PhotoMusic_Helpers::primeiro_nome): mudou la, muda aqui.
// O teste-nome-composto.js compara os dois.

const PREFIXOS = ["ana", "anna", "maria", "joao", "jose", "luiz", "luis", "pedro", "carlos", "paulo", "antonio", "francisco",
  "marco", "marcos", "jean", "joana", "rosa", "vitor", "victor", "luana", "lara", "julia", "sara", "sarah", "bruna", "camila", "gabriel", "miguel", "davi"];
const SEGUNDOS = ["paula", "clara", "luiza", "luisa", "beatriz", "carolina", "eduarda", "julia", "cecilia", "fernanda", "gabriela", "helena",
  "laura", "lucia", "tereza", "teresa", "thereza", "theresa", "vitoria", "victoria", "alice", "cristina", "rita", "livia", "flavia", "claudia",
  "sophia", "sofia", "valentina", "isabel", "isabela", "isabella", "elisa", "eloisa", "luana", "amelia", "angelica", "augusta", "aparecida",
  "regina", "rosa", "silvia", "manuela", "carla", "heloisa", "marina", "catarina", "joana", "francisca", "antonia", "madalena", "luci", "lucy",
  "vitoria", "giovanna", "gabrielly", "yasmin", "emanuelle", "cecilia", "debora", "eduarda", "leticia", "alicia", "luisa", "emilia", "flor",
  "pedro", "paulo", "vitor", "victor", "gabriel", "lucas", "miguel", "guilherme", "henrique", "carlos", "eduardo", "fernando", "felipe",
  "filipe", "roberto", "augusto", "antonio", "ricardo", "marcos", "marcelo", "rafael", "vinicius", "otavio", "claudio", "sergio", "luiz",
  "luis", "jose", "francisco", "arthur", "artur", "davi", "emanuel", "manuel", "mateus", "matheus", "gustavo", "alexandre", "andre",
  "bernardo", "daniel", "diego", "enzo", "fabio", "gilberto", "joaquim", "jorge", "leonardo", "marco", "mauricio", "nicolas", "renato",
  "rodrigo", "rogerio", "samuel", "thiago", "tiago", "vicente", "cesar", "cristiano", "alberto", "lucio", "bento", "caio", "inacio",
  "rubens", "mario", "otto", "benicio", "theo", "heitor", "lorenzo", "antony", "kaique", "raimundo", "severino", "sebastiao", "geraldo"];
const TERCEIROS = ["graca", "gracas", "penha", "conceicao", "gloria", "luz", "fatima", "lourdes", "paz", "dores", "piedade", "socorro",
  "assuncao", "aparecida", "guia", "salete", "neves", "anunciacao"];

function semAcento(s) {
  return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** "Ana Paula Souza" -> "Ana Paula"; "Mario Nazeanze" -> "Mario". Mantem a grafia digitada. */
function primeiroNomeComposto(nome) {
  const p = String(nome || "").trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "";
  if (p.length >= 2 && PREFIXOS.includes(semAcento(p[0]))) {
    const n1 = semAcento(p[1]);
    if (SEGUNDOS.includes(n1)) return p[0] + " " + p[1];
    if (p.length >= 3 && ["da", "das", "de", "do", "dos"].includes(n1) && TERCEIROS.includes(semAcento(p[2]))) return p.slice(0, 3).join(" ");
  }
  return p[0];
}

module.exports = { primeiroNomeComposto, PREFIXOS, SEGUNDOS, TERCEIROS };

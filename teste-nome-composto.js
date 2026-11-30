// D:\PhotoMusic Produções\Blog\ChatBot\ChatPhotoMusic\teste-nome-composto.js
// 30/11/2026 (RJN): primeiro nome com nome composto ("Ana Paula", "Maria Thereza"), igual no ChatBot e no PhotoMusic Pro.
// Rodar: node teste-nome-composto.js  (codigo de saida 0 = tudo ok)
const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { primeiroNomeComposto: f } = require("./utils/nomeProprio.js");
const { primeiroNome } = require("./utils/clienteRetorno.js");

let falhas = 0, ok = 0;
function checar(n, c, d = "") { if (c) { ok++; console.log("✅ " + n); } else { falhas++; console.log("❌ " + n + "  " + d); } }

const casos = {
  "Ana Paula Souza": "Ana Paula",
  "Maria Thereza Oliveira": "Maria Thereza",
  "João Pedro Santos": "João Pedro",
  "jose carlos da silva": "jose carlos",
  "Luiz Fernando": "Luiz Fernando",
  "Maria das Graças Lima": "Maria das Graças",
  "Maria da Penha": "Maria da Penha",
  "Mario Nazeanze": "Mario",
  "Ana Silva": "Ana",
  "Maria de Souza": "Maria",
  "Carlos Diego dos Santos Muniz": "Carlos Diego",
  "Adriana": "Adriana",
  "  Natasha   Lima ": "Natasha",
  "": "",
};
for (const [nome, esperado] of Object.entries(casos)) {
  checar(`ChatBot: "${nome}" -> "${esperado}"`, f(nome) === esperado, f(nome));
}
checar('saudacao de quem volta: "ANA PAULA SOUZA" -> "Ana Paula"', primeiroNome("ANA PAULA SOUZA") === "Ana Paula", primeiroNome("ANA PAULA SOUZA"));

// o PhotoMusic Pro tem que dar o MESMO resultado
const php = path.join(os.tmpdir(), "pm_nome_composto_" + process.pid + ".php");
fs.writeFileSync(php, "<?php define('ABSPATH','x/'); function add_action(){} function add_filter(){}\n" +
  "require " + JSON.stringify(path.resolve(__dirname, "../../Site/photomusic-pro/includes/core/class-photomusic-helpers.php")) + ";\n" +
  "$c = json_decode(file_get_contents('php://stdin'), true); $o = [];\n" +
  "foreach ($c as $n) $o[] = PhotoMusic_Helpers::primeiro_nome($n);\n" +
  "echo '<<<' . json_encode($o, JSON_UNESCAPED_UNICODE) . '>>>';\n");
let saidaPhp = "";
try { saidaPhp = execFileSync("php", [php], { input: JSON.stringify(Object.keys(casos)), encoding: "utf8" }); }
catch (e) { saidaPhp = String(e.stdout || ""); }
fs.unlinkSync(php);
const m = saidaPhp.match(/<<<(.*)>>>/s);
const resPhp = m ? JSON.parse(m[1]) : null;
checar("PhotoMusic Pro respondeu", Array.isArray(resPhp), saidaPhp.slice(0, 200));
if (resPhp) Object.keys(casos).forEach((n, i) => checar(`PhotoMusic Pro igual ao ChatBot: "${n}"`, resPhp[i] === f(n), `${resPhp[i]} x ${f(n)}`));

// as listas tem que ser as mesmas nos dois
const fonte = fs.readFileSync(path.resolve(__dirname, "../../Site/photomusic-pro/includes/core/class-photomusic-helpers.php"), "utf8");
const lista = (nome) => { const mm = fonte.match(new RegExp("const " + nome + " = \\[([\\s\\S]*?)\\];")); return mm ? mm[1].match(/'([^']+)'/g).map(x => x.slice(1, -1)) : []; };
const N = require("./utils/nomeProprio.js");
checar("mesma lista de primeiros nomes", JSON.stringify(lista("NOME_PREFIXOS")) === JSON.stringify(N.PREFIXOS));
checar("mesma lista de segundos nomes", JSON.stringify(lista("NOME_SEGUNDOS")) === JSON.stringify(N.SEGUNDOS));
checar("mesma lista de terceiros (das Gracas...)", JSON.stringify(lista("NOME_TERCEIROS")) === JSON.stringify(N.TERCEIROS));

console.log(`\n${ok} OK, ${falhas} falha(s)`);
process.exit(falhas ? 1 : 0);

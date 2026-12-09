// teste-vocabulario-vilma.js - o que a cliente VILMA escreveu (03 a 08/12/2026) e o Rapha precisa entender
// 1) "nao tenho interesse no DJ e Som" NAO e pedido de DJ (negacao); 2) o servico descrito sem o nome (tirinha, 10x15, adereco,
// album, camera lenta); 3) "dia 12" sem mes na pergunta de disponibilidade; 4) "eu vou querer" = quer fechar.
// Rodar:  node teste-vocabulario-vilma.js   (conferir o CODIGO DE SAIDA)

const fs = require("fs");
const ARQ = require("path").join(__dirname, "sessions.json");
const antes = fs.existsSync(ARQ) ? fs.readFileSync(ARQ, "utf8") : null;
const { detectarServicosNoTexto } = require("./index.js");
const { acharDiaSemMes, acharDataNoTexto } = require("./utils/dadosLivres.js");
const { clienteQuerFechar } = require("./utils/queroContratar.js");

const CABINE = 1, TOTEM = 2, P360 = 3, LEMBRANCA = 5, SOM_DJ = 7, RETRO = 13;
let falhas = 0;
function checar(nome, ok, detalhe = "") { console.log(`${ok ? "✅" : "❌"} ${nome}${ok ? "" : "  → " + detalhe}`); if (!ok) falhas++; }
function detecta(texto, esperado, nome) {
  const r = detectarServicosNoTexto(texto);
  checar(nome || `"${texto.slice(0, 70)}"`, JSON.stringify(r.slice().sort()) === JSON.stringify(esperado.slice().sort()), JSON.stringify(r));
}

console.log("\n— Negação: o serviço RECUSADO não entra —");
detecta("Eu não tenho interesse no DJ e Som.. Eu vi que os pacotes envolvem sempre DJ.", [], "'não tenho interesse no DJ e Som' (a frase da Vilma): nada de DJ");
detecta("sem dj, só a cabine", [CABINE]);
detecta("quero a cabine e a 360 mas dispenso o som", [CABINE, P360]);
detecta("não quero DJ, só a plataforma 360", [P360]);
detecta("quero cabine e dj", [CABINE, SOM_DJ], "sem negação continua pedindo os dois");
detecta("nem dj nem som, só a cabine", [CABINE]);
detecta("não sei qual escolher, a cabine", [CABINE], "'não sei' + vírgula NÃO nega a cabine");
detecta("Gostaria de saber do valor da cabine ?", [CABINE]);

console.log("\n— O serviço DESCRITO, sem o nome —");
detecta("Eu quero aquele que faz o vídeo 360", [P360]);
detecta("e aquele que vem umas coisas pras crianças usarem, tira a foto, e cada criança leva uma cópia da sua foto, tirinha ou 10x15 e é foto ilimitada", [CABINE], "'tirinha ou 10x15 com adereços' é a Foto Cabine");
detecta("queria aquela com adereços pras crianças", [CABINE]);
detecta("E eu adorei aquela ideia que imprimi as fotos e produz um album na hora.. é isso?", [], "'álbum na hora' é o GuestBook (adicional), NÃO é serviço: nada de Foto Lembrança");
detecta("aquele que faz video em camera lenta", [P360]);
detecta("Pacote premium (que é com fotos ilimitadas, certo?)", [CABINE]);
detecta("o totem que revela a foto na hora", [TOTEM], "nome dito ganha da descrição: Totem, não Cabine");
detecta("aquele totem retrô que imprime na hora", [RETRO]);
detecta("oi, tudo bem? gostaria de um orçamento", [], "sem serviço nenhum: nada inventado");

console.log("\n— 'Dia 12' sem o mês (disponibilidade) —");
const hoje = new Date(2026, 11, 8);   // 08/12/2026
checar("'sábado dia 12' em 08/12 = 12/12", acharDiaSemMes("Tem disponibilidade pra sábado dia 12?", hoje) === "12/12", acharDiaSemMes("Tem disponibilidade pra sábado dia 12?", hoje));
checar("'dia 5' em 08/12 já passou = 5/1", acharDiaSemMes("tem vaga dia 5?", hoje) === "5/1", acharDiaSemMes("tem vaga dia 5?", hoje));
checar("'dia 12/12' completo NÃO usa o atalho (já tem mês)", acharDiaSemMes("disponibilidade dia 12/12", hoje) === null && acharDataNoTexto("disponibilidade dia 12/12") === "12/12");
checar("'dia 12 às 11h' e '5 horas' não viram data", acharDiaSemMes("dia 12h", hoje) === null && acharDiaSemMes("fica dia 5 horas", hoje) === null);
checar("'dia 3 de março' deixa a data por extenso", acharDiaSemMes("dia 3 de março", hoje) === null);

console.log("\n— 'Eu vou querer' = quer fechar —");
for (const f of ["eu vou querer", "Eu vou querer!!", "vou querer sim", "vamos querer", "Quero fechar", "vamos fechar"]) checar(`"${f}" fecha`, clienteQuerFechar(f));
for (const f of ["eu vou querer saber o valor", "não vou querer", "vou querer pensar"]) checar(`"${f}" NÃO fecha`, !clienteQuerFechar(f));

if (antes === null) { try { fs.unlinkSync(ARQ); } catch (e) {} } else fs.writeFileSync(ARQ, antes, "utf8");
console.log(falhas === 0 ? "\n🎉 Banco passou." : `\n🚨 ${falhas} falha(s).`);
process.exit(falhas === 0 ? 0 : 1);

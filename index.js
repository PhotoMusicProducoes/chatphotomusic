// index.js — Raiz do projeto Chatbot PhotoMusic (Z-API)
// VERSÃO CORRIGIDA — 22/02/2026

// ======================================================
// IMPORTAÇÕES E CONFIGURAÇÕES INICIAIS
// ======================================================
const { primeiroNomeComposto } = require("./utils/nomeProprio.js");   // 30/11: nome composto (Ana Paula)
const { fluxoEventos, apresentarEvento } = require("./services/eventos.js");
// ⛪ A bancada da paróquia foi APOSENTADA em 24/07/2026: o sistema virou app
// próprio da Rapha Lumen (`paroquia-pro`, gru). Os arquivos services/paroquia*.js
// e a rota /psj continuam aqui só como histórico e não são mais usados.
// 🔧 Bancada de teste NOVA (mesmo padrão): Oficina do Narciso, gatilho "#oficina".
const { handleOficina } = require("./services/oficinaNarciso.js");
const { INSTANCE_ID, TOKEN, API_URL, PM_API_BASE, PM_API_KEY } = require("./utils/config.js");
const registroCampanha = require("./utils/registroCampanha.js");   // 📊 16/11/2026: registro de resultados (fatia 2, desligado por padrao)
/* ❤️ Quem agradece (inclusive quem responde a uma comemoração nossa) não entra
   no funil de orçamento. Ver utils/carinho.js. */
const { ehAgradecimento, recebeuComemorativa, respostaAoCarinho, nomeDaComemorativa } = require("./utils/carinho.js");
/* As REGRAS DE VENDA do serviço (celebrações que a empresa atende, onde sai
   preço na hora) moram em `pm_servicos` e são editadas pelo Mario na tela
   Catálogo de Serviços. O bot lê na subida e renova sozinho a cada 10 min. */
const regrasServico = require("./utils/regrasServico.js");
regrasServico.iniciar();
const axios = require("axios");
const { avaliacoesTexto } = require("./utils/avaliacoes.js");

const {
  sendText,
  sendOptionList,
  sendButtonList,
  sendTyping,
  sendFileByUrl,
  enviarPdfComLink,
  estaPausadoEspecial,
  pausarEspecial,
  retomarEspecial,
  listarPausadosEspeciais,
  inicializarPausaEspecial,
  ativarModoSombra, desativarModoSombra, estaEmModoSombra,
  ativarModoSilencioso, desativarModoSilencioso
} = require("./utils/index.js");
const { estaPausado, pausarCliente, retomarCliente, obterPausados } = require("./utils/pauseControl.js");
// 🔐 25/11/2026 (privacidade 2C): "SAIR" e pedidos naturais revogam os PARABENS (nao o atendimento)
const { pedidoDeRevogacao, revogarParabens, RESPOSTA_REVOGACAO } = require("./utils/revogacaoParabens.js");

const { sessions } = require("./utils/sessions");
const { clientePedeValor, clienteNaoSabe, convidadosNaMensagem } = require("./utils/pedidoDeValor.js");
const { pedeAtendente, textoPedidoDeHumano, faltantesParaOrcamento } = require("./utils/pedidoDeHumano.js");   // 18/11/2026
const { PERGUNTA_LEMBRETE, BOTOES_LEMBRETE } = require("./jobs/followupTextosV3.js");
const { mensagemAcolhimento, anosDeCasamentoDaResposta, contouQueTemFilhos, PERGUNTA_ANOS_BODAS,
  lerInfoAniversario, generoDoTexto, idadesDoTexto, PERGUNTA_ANIVERSARIO_CRIANCA, PERGUNTA_ANIVERSARIO_ADULTO } = require("./utils/acolhimentoCelebracao.js");
const { marcaAtiva, limparMarca, qualRespostaRapida, clientePediuParar } = require("./utils/followupRespostaRapida.js");
const { clienteQuerFechar, soFechado, numeroDoOrcamento, resumoOrcamento, rotuloBotao, orcamentosParaContratar } = require("./utils/queroContratar.js");
const { ehEstrangeiroConhecido, lembrarEstrangeiro, numeroDeEntrada } = require("./utils/numeroEstrangeiro.js");
const { resetSession } = require("./utils/resetSession");
// 🤖 Camada de ENTENDIMENTO (Fase 1). Fica desligada até IA_ROTEADOR=1.
const {
  criarRoteador: criarRoteadorIA,
  iaLigada: iaLigadaRoteador,
} = require("./utils/roteadorIA.js");
const { criarExtrator: criarExtratorIA } = require("./utils/iaExtrair.js");
const { acharDataNoTexto, acharDiaSemMes, candidatosLocal } = require("./utils/dadosLivres.js");
// 13/11/2026 (NAZ): ja contratou -> suporte; tirinha -> 3 servicos; data so com numeros. Ver o arquivo.
const { jaContratou, mencionaTirinha, escolhaTirinha, dataSoNumeros, SERVICOS_TIRINHA, comRetroSugerido, MSG_RETRO_SUGERIDO, ehRespostaAutomatica,
        convidadosDaResposta, celebracaoDoTexto, celebracaoDaIdade, pronomeParente } = require("./utils/entendimentoLivre.js");
// 13/11/2026 (NAZ): o Rapha se apresenta (uma vez por atendimento). Fonte unica da identidade.
const { prefixoApresentacao } = require("./utils/identidadeRapha.js");
// 13/11/2026 (NAZ): cliente que volta com orcamento em aberto (caso Luciana). Ver o arquivo.
const { textoRetorno, opcaoRetorno, linhasOpcoesRetorno, linhaEvento,
        precisaPerguntarAssunto, itensAssunto, linhaItem, textoEscolherAssunto, escolhaItem } = require("./utils/clienteRetorno.js");
const { dadosEssenciaisCompletos, dispensarPerguntasExtras, PASSOS_PERGUNTAS_EXTRAS } = require("./utils/orcamentoCompleto.js");   // 09/12/2026
const { extrairBriefing } = require("./utils/briefingLivre.js");

const {
  enviarFotoCabine,
  enviarTotemFotografico,
  enviarTotemRetro,
  enviarPlataforma360,
  enviarFotoPaparazzi,
  enviarFotoLembranca,
  enviarFotografia,
  enviarSomDJ,
  enviarIluminacao,
  enviarAvaliacaoEmpresa,
  enviarOrcamentoGerado,
  usaOrcamentoGerado,
  enviarEucaristiaManual,
  paroquiasEucaristia,
  EUCARISTIA_PDF_URL,
  EUCARISTIA_FORM_URL,
  EUCARISTIA_PIX_URL,
  EUCARISTIA_CARTAO_URL,
  handleComandoTarefas,
  handleComandoOk,
} = require("./services/index.js");

const {
  capitalizarPalavras,
  normalizarHorario,
  normalizarIntervaloHorario,
  calcularDuracaoEvento
} = require("./services/fluxoOrcamento");

// Atalho da foto por código (QR da cabine Lumen Capture)
const { tratarCodigoFoto, temCodigoFoto } = require("./services/fotoCodigo");
// Mapa id -> slug do catálogo do WordPress, usado para ler o SKU do catálogo
// do WhatsApp. Fica num lugar só (services/orcamentoGerado.js).
const { SLUG_POR_SERVICO } = require("./services/orcamentoGerado.js");

// Ao reiniciar, resetar apenas flags de estado transitório que não fazem
// sentido após um restart (ex: enviandoOrcamentos travado em true).
Object.keys(sessions).forEach(chatId => {
  if (sessions[chatId]?.enviandoOrcamentos) {
    sessions[chatId].enviandoOrcamentos = false;
  }
});
console.log(`✅ Servidor iniciado. ${Object.keys(sessions).length} sessão(ões) restaurada(s) do disco.`);

// ======================================================
// CONTROLE DE MENSAGENS DUPLICADAS
// ======================================================
const mensagensProcessadas = new Set();

// ======================================================
// NORMALIZAÇÃO DE NÚMEROS
// ======================================================
// DDD assumido quando vem SÓ o número local (sem DDD). Só afeta 8/9 dígitos.
const DDD_PADRAO = "21";

// Formatos brasileiros aceitos pelo WhatsApp (FIXO vale para TODOS os estados):
//   Celular completo : 55 + DDD(2) + 9 + 8 dígitos = 13
//   FIXO completo    : 55 + DDD(2) +     8 dígitos = 12
//   Celular sem DDI  :      DDD(2) + 9 + 8 dígitos = 11  (3º dígito = '9')
//   FIXO sem DDI     :      DDD(2) +     8 dígitos = 10  (qualquer DDD)
//   Celular local    :               9 + 8 dígitos = 9
//   FIXO local       :                   8 dígitos = 8   (NÃO leva o 9)
// IMPORTANTE: manter esta função IDÊNTICA à de utils/pausaEspecialControl.js —
// a pausa do operador compara string exata, então qualquer divergência entre as
// duas faz o número pausado nunca bater com o que chega do WhatsApp.
/* ======================================================
   NÚMERO COPIADO DO CONTATO DO WHATSAPP (Mario, 07/09/2026)
   ======================================================
   🚨 Caso real: "Resetar +55 21 98578-9603" resetou o número "552198578". O
   WhatsApp NÃO usa o hífen comum quando formata um telefone: ele usa o hífen
   NÃO SEPARÁVEL (U+2011) e ainda embrulha o número em marcas invisíveis de
   direção de texto (U+202A, U+202C). Os parsers procuram o telefone com uma
   classe tipo [\d\s\-()], que não conhece esse hífen: o casamento parava no
   meio e o número saía cortado, sem ninguém perceber que estava cortado.

   Copiar o número do contato é o caminho natural do operador, então tem que
   funcionar. Aqui a pontuação "esquisita" vira a comum ANTES de qualquer
   parser olhar. */
const INVISIVEIS = /[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u00AD]/g;
const TRACOS     = /[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g;
const ESPACOS    = /[\u00A0\u2000-\u200A\u202F\u205F\u3000]/g;

/** Deixa o texto com pontuação comum, para os parsers de telefone enxergarem. */
function limparPontuacaoNumero(texto) {
  return String(texto == null ? "" : texto)
    .replace(INVISIVEIS, "")
    .replace(TRACOS, "-")
    .replace(ESPACOS, " ");
}

/* Telefone dito num comando do operador ("resetar +55 21 98578-9603").
   🚨 Estava DENTRO do handleIncomingMessage, o que impedia qualquer teste: o
   defeito de 07/09 (número cortado pelo hífen do WhatsApp) vivia justamente
   aqui e não dava para medir. Subiu para o topo, sem mudar o que faz. */
function extrairNumero(msgOriginal) {
  // Pontuação do WhatsApp vira pontuação comum antes de procurar o telefone
  // (ver limparPontuacaoNumero). Sem isso, "+55 21 98578-9603" copiado do
  // contato era cortado em "+55 21 98578".
  const msg = limparPontuacaoNumero(msgOriginal);

  // ✅ Detecta número internacional (começa com +) ANTES de remover não-dígitos.
  // Ex: "resetar +1 (561) 710-1530"  →  match = "+1 (561) 710-1530"
  // Ex: "pausar +49 30 1234-5678"    →  match = "+49 30 1234-5678"
  // Passa pelo normalizarNumero que já trata DDI corretamente.
  const matchIntl = msg.match(/\+\d[\d\s\-\(\)\.]{6,20}/);
  if (matchIntl) {
    return normalizarNumero(matchIntl[0]);
  }

  // Extrai apenas números da mensagem (comportamento original para BR)
  const apenasNumeros = msg.replace(/\D+/g, "");

  if (!apenasNumeros) return "";

  // Casos BR:
  // 1. "5521967082501" (13 dígitos com 55) → já está ok
  // 2. "5521967082501" (12 dígitos com 55) → já está ok
  // 3. "21967082501"   (11 dígitos com DDD)  → adicionar "55"
  // 4. "967082501"     (10 dígitos)           → adicionar "5521"
  // 5. "67082501"      (9 dígitos)            → adicionar "5521"
  // 6. "55 21 96708-2501" → remove espaços/hífens, fica "5521967082501"

  if (apenasNumeros.length === 13 && apenasNumeros.startsWith("55")) return apenasNumeros;
  if (apenasNumeros.length === 12 && apenasNumeros.startsWith("55")) return apenasNumeros;

  if (apenasNumeros.length === 11) {
    // Celular BR: DDD(2) + dígito 9 + número(8) → 3º dígito (índice 2) = '9'
    // Internacional sem '+': não adicionar 55 (já sem o '9')
    if (apenasNumeros[2] === '9') return "55" + apenasNumeros;
    return apenasNumeros; // internacional digitado sem '+'
  }

  /* 🚨 10 dígitos = DDD + FIXO de 8 dígitos, de QUALQUER estado (13/10/2026).
     Antes virava "5521" + 10 dígitos: "pausar 11 3672-6022" pausava o número
     55211136726022, que não existe, e o bot seguia respondendo. Mesma regra do
     normalizarNumero(). */
  if (apenasNumeros.length === 10) return "55" + apenasNumeros;
  if (apenasNumeros.length === 9)  return "5521" + apenasNumeros;
  // FIXO local, 8 dígitos sem DDD: o normalizarNumero já sabe (DDD padrão, sem o 9)
  if (apenasNumeros.length === 8)  return normalizarNumero(apenasNumeros);

  // Qualquer outro tamanho: adicionar "55" se não tiver
  if (!apenasNumeros.startsWith("55")) return "55" + apenasNumeros;

  return apenasNumeros;
}

function normalizarNumero(numero) {
  if (!numero) return null;

  numero = limparPontuacaoNumero(numero); // hífen e invisíveis do WhatsApp
  numero = numero.replace("@c.us", "");
  const _tinhaMais = /^\s*\+/.test(numero);
  numero = numero.replace(/\D+/g, ""); // remove +, espaços, hífen, parênteses etc.
  numero = numero.replace(/^0+/, "");
  if (!numero) return null;

  // 🌍 Número de OUTRO PAÍS não leva palpite de 55/DDD (09/10/2026, ver
  // utils/numeroEstrangeiro.js): o que chegou do WhatsApp completo, ou foi
  // digitado com "+" e código de país que não é 55, vale como está.
  if (ehEstrangeiroConhecido(numero)) return numero;
  if (_tinhaMais && !numero.startsWith("55")) return lembrarEstrangeiro(numero);

  // Já vem com DDI 55: 13 = celular, 12 = FIXO. Ambos válidos como estão.
  if (numero.startsWith("55") && (numero.length === 12 || numero.length === 13))
    return numero;

  if (numero.length === 13 && !numero.startsWith("55"))
    return "55" + numero;

  // 11 dígitos: celular brasileiro tem o 3º dígito (índice 2) = '9'
  // (DDD 2 dígitos + dígito 9 + 8 dígitos do número)
  // Se o 3º dígito NÃO for '9', provavelmente é número internacional sem prefixo +
  // Exemplo EUA: +1 (561) 710-1530 → 15617101530 → 3º dígito = '6' → não adiciona 55
  if (numero.length === 11) {
    if (numero[2] === '9') return "55" + numero; // celular BR confirmado
    return numero; // internacional — retorna como veio, sem adicionar 55
  }

  // 10 dígitos = DDD + FIXO de 8 dígitos, de QUALQUER estado (11 SP, 21 RJ, 31 MG...)
  if (numero.length === 10)
    return "55" + numero;

  // Só o número local, sem DDD → assume o DDD padrão.
  if (numero.length === 9 && numero.startsWith("9"))
    return "55" + DDD_PADRAO + numero;   // celular local

  // FIXO local: 8 dígitos. NÃO acrescentar o "9" (isso criava um celular
  // inexistente, ex.: 4851-8562 virava 5521948518562 e a pausa nunca batia).
  if (numero.length === 8) {
    console.log(`ℹ️ Número com 8 dígitos (fixo local) sem DDD — assumindo DDD ${DDD_PADRAO}: ${numero}. Prefira informar com DDD.`);
    return "55" + DDD_PADRAO + numero;
  }

  return numero;
}

/* ======================================================
   LOCAL DO ORÇAMENTO MANUAL — de quem é o bairro/cidade?
   ======================================================
   Função PURA de propósito: a decisão morava dentro do bloco gigante do
   comando manual e não dava para medir. Banco em
   `teste-local-orcamento-manual.js`.

   Três origens possíveis, nesta ordem:
     1. `#local` desta rodada  -> manda ele;
     2. `#local` de uma rodada ANTERIOR (`_localOrigem === "manual"`) -> apaga,
        senão o bairro de um cliente vaza para o orçamento do próximo (foi o
        caso de 22/07/2026);
     3. local que o PRÓPRIO CLIENTE informou no fluxo -> MANTÉM.

   🚨 O item 3 é o conserto de 01/09/2026: antes o código zerava sempre que não
   houvesse `#local`, então o operador mandava o orçamento manual e a proposta
   saía sem deslocamento mesmo com o cliente tendo dito "Botafogo, Rio de
   Janeiro" (caso 21 96868-4218). Sessão antiga sem `_localOrigem` cai aqui e é
   preservada, que é o comportamento certo para quem já está no meio do fluxo.
*/
function resolverLocalOrcamentoManual(orc, localManual) {
  if (localManual) {
    return {
      acao:   "manual",
      bairro: localManual.bairro || null,
      cidade: localManual.cidade || null
    };
  }
  if (orc && orc._localOrigem === "manual") {
    return { acao: "limpar", bairro: null, cidade: null };
  }
  if (orc && (orc.bairro || orc.cidade)) {
    return { acao: "cliente", bairro: orc.bairro || null, cidade: orc.cidade || null };
  }
  return { acao: "vazio", bairro: null, cidade: null };
}

// ======================================================
// ANTI-LOOP — evita ping-pong infinito com OUTRO chatbot
// Caso real (20/07/2026): o bot da PhotoMusic ficou trocando mensagens
// automáticas com o chatbot da Águas do Rio. Duas regras independentes:
//   1) a MESMA mensagem repetida N vezes  → é robô repetindo o menu;
//   2) volume alto num intervalo curto    → é robô mesmo variando o texto.
// Ao disparar: pausa o número (pausa de operador, reversível com "retomar")
// e avisa o operador UMA vez. Falso positivo é recuperável em 1 comando.
// ======================================================
// ⚠️ NÃO usar contagem de VOLUME aqui. A primeira versão pausava quem mandasse
// 10 msgs em 3 min e isso derrubou CLIENTE REAL: o fluxo de orçamento faz ~12
// perguntas seguidas, e um cliente atento responde tudo em poucos minutos —
// o bot emudecia no meio do atendimento (caso Francine, 20/07/2026).
// Só a repetição da MESMA mensagem identifica robô com segurança.
const LOOP_JANELA_MS  = 3 * 60 * 1000; // janela de observação: 3 minutos
const LOOP_MAX_IGUAIS = 5;             // mesma mensagem repetida seguidas
const antiLoop = new Map();            // chatId -> { inicio, total, ultima, iguais }

/* 🚨 RESPOSTA DE MENU NAO CONTA PARA O ANTI-LOOP (Mario, 01/09/2026).
   O fluxo do orcamento faz QUATRO perguntas de "1 - Sim / 2 - Nao" seguidas
   (detalhes, e-mail, nascimento, confirmacao) e o clique no botao chega como
   o proprio numero. Um cliente que responde "nao, nao, nao", clica em
   "Corrigir algo" (= "2") e escolhe o item 1 ou 2 fecha CINCO mensagens "2"
   iguais em menos de 1 minuto: o anti-loop pausava ele e o bot emudecia no
   ponto mais caro do funil, com todos os dados dados e nenhum orcamento
   entregue (caso 21 96868-4218, 01/09/2026). Robo em ping-pong nunca manda
   "2" sozinho, ele repete o MENU INTEIRO, entao ignorar resposta de menu nao
   enfraquece a protecao. */
function ehRespostaDeMenu(txt) {
  // So numeros e separadores: "2", "10", "3,4", "1;2" - sempre menu nosso.
  return /^[\d\s,;.]{1,12}$/.test(txt);
}

/* Qual comando de serviço o operador quis digitar? Devolve o nome oficial
   (ex.: "#fotocabine") ou null. Mesma régua do guia: exato primeiro e, depois,
   até 2 erros de digitação em nomes de 6+ letras. 🚨 Se DOIS comandos ficarem
   igualmente perto, devolve null de propósito: mandar o orçamento do serviço
   errado para um cliente é pior do que pedir para o operador repetir. */
function resolverComandoServico(nome) {
  const chave = chaveComando(nome);
  if (!chave) return null;

  for (const cmd of Object.keys(comandosServicos)) {
    if (chaveComando(cmd) === chave) return cmd;
  }

  /* Quanto erro cada nome aguenta depende do TAMANHO dele. "somdj" tem 5
     letras: com 2 erros de folga, quase tudo viraria "somdj". Com 1 erro,
     "#somdjj" é corrigido e nada mais chega perto. Nome curtinho (menos de 5)
     só bate exato. */
  const folgaPara = (n) => (n >= 8 ? 2 : n >= 5 ? 1 : 0);

  let melhor = null, melhorDist = 99, empatados = 0;
  for (const cmd of Object.keys(comandosServicos)) {
    const alvo = chaveComando(cmd);
    const folga = folgaPara(alvo.length);
    if (folga === 0) continue;
    const d = distanciaEdicao(chave, alvo);
    if (d > folga) continue;
    if (d < melhorDist) { melhor = cmd; melhorDist = d; empatados = 1; }
    else if (d === melhorDist) { empatados++; }
  }
  return empatados === 1 ? melhor : null;
}

function registrarMensagemAntiLoop(chatId, texto) {
  const agora = Date.now();
  const txt = String(texto || "").trim().toLowerCase();

  // Resposta de menu nao entra na contagem e tambem NAO quebra a sequencia
  // de um robo de verdade: simplesmente nao e observada.
  if (ehRespostaDeMenu(txt)) return { bloquear: false };

  let e = antiLoop.get(chatId);
  if (!e || agora - e.inicio > LOOP_JANELA_MS) {
    e = { inicio: agora, total: 0, ultima: null, iguais: 0 };
  }
  e.total++;
  if (txt && txt === e.ultima) e.iguais++;
  else { e.iguais = 1; e.ultima = txt; }
  antiLoop.set(chatId, e);

  if (txt && e.iguais >= LOOP_MAX_IGUAIS) {
    return { bloquear: true, motivo: `mesma mensagem ${e.iguais}x seguidas` };
  }
  return { bloquear: false };
}

// Limpa entradas velhas para o Map não crescer indefinidamente
setInterval(() => {
  const agora = Date.now();
  for (const [k, v] of antiLoop) {
    if (agora - v.inicio > LOOP_JANELA_MS) antiLoop.delete(k);
  }
}, 10 * 60 * 1000);

// ======================================================
// CAPTURA DE CLIENTE — COMEMORAÇÕES
// ======================================================

/**
 * Normaliza uma string de data de nascimento digitada pelo cliente
 * (formatos aceitos pelo bot: DD/MM/YYYY, DD/MM/YY, DD-MM-YYYY, DD.MM.YYYY, etc.)
 * e retorna { dia, mes, ano } com tipos numéricos prontos para o banco.
 *
 * Ano com 2 dígitos:
 *   - > ano atual (2 dígitos) → século XX  (ex: "90" → 1990)
 *   - ≤ ano atual (2 dígitos) → século XXI (ex: "05" → 2005)
 *
 * Retorna null se a data for inválida ou não puder ser parseada.
 */
function normalizarDataNascimento(str) {
  if (!str) return null;

  const texto = String(str).trim();
  const partes = texto.split(/[\/\-\.]/);
  if (partes.length < 2) return null;

  const dia = parseInt(partes[0], 10);
  const mes = parseInt(partes[1], 10);
  if (!dia || !mes || dia < 1 || dia > 31 || mes < 1 || mes > 12) return null;

  let ano = null;
  if (partes[2]) {
    const anoRaw = parseInt(partes[2], 10);
    if (!isNaN(anoRaw)) {
      if (partes[2].length <= 2) {
        // 2 dígitos → determina século pelo ano atual
        const anoAtual2d = new Date().getFullYear() % 100; // ex: 26
        ano = anoRaw > anoAtual2d ? 1900 + anoRaw : 2000 + anoRaw;
      } else {
        ano = anoRaw;
      }
      // Sanidade: ano de nascimento fora do intervalo razoável → descarta
      const anoCorrente = new Date().getFullYear();
      if (ano < 1900 || ano > anoCorrente) ano = null;
    }
  }

  return { dia, mes, ano };
}

/**
 * Registra o cliente (coletado no fluxo de orçamento) em pm_leads via REST
 * do PhotoMusic Pro, com TODOS os dados do orçamento (Fase 3 do funil):
 * celebração, data, convidados, horários, local, serviços, links dos PDFs,
 * deslocamento, onde encontrou e detalhes — usados no marketing e follow-up.
 * Se tiver data de nascimento válida, sincroniza com pm_comemoracao_contatos.
 * Fire-and-forget: não bloqueia o fluxo do bot.
 */
async function capturarClienteOrcamento(chatId, session) {
  try {
    const orc = session.orcamento;
    // Captura sempre que houver um orçamento em andamento (telefone é a chave)
    if (!orc || (!orc.nome && !orc.celebracaoId)) return;

    const tel = normalizarNumero(chatId);
    if (!tel) return;

    // Analisa a data de nascimento somente se foi informada
    let dia = null, mes = null, ano = null;
    if (orc.dataNascimento) {
      const data = normalizarDataNascimento(orc.dataNascimento);
      if (!data) {
        console.warn(`⚠️ capturarClienteOrcamento: data inválida "${orc.dataNascimento}"`);
      } else {
        dia = data.dia;
        mes = data.mes;
        ano = data.ano; // null se não foi possível determinar
      }
    }

    const servicosMapLead = {
      1: "Foto Cabine",
      2: "Totem Fotográfico",
      3: "Plataforma 360",
      4: "Foto Paparazzi Digital",
      5: "Foto Lembrança",
      6: "Cobertura Fotográfica",
      7: "Som Completo com DJ",
      8: "Iluminação para Pista de Dança",
      13: "Totem Retrô"
    };
    const servicosIds   = orc.servicosEnviados || [];
    const servicosNomes = servicosIds.map(id => servicosMapLead[id]).filter(Boolean);

    const payload = {
      telefone:       tel,
      // 🔐 prova individual: so vai quando a pessoa tocou em "Sim" E digitou a data
      consentiu_parabens:    !!(orc.consentiuParabensEm && orc.dataNascimento),
      consentiu_parabens_em: (orc.consentiuParabensEm && orc.dataNascimento) ? orc.consentiuParabensEm : "",
      pergunta_parabens:     (orc.consentiuParabensEm && orc.dataNascimento) ? (orc.perguntaParabens || "") : "",
      nome:           orc.nome       || "",
      // Corporativo: vai para a coluna `empresa` de pm_leads e de pm_orcamentos,
      // e é ela que nomeia o arquivo da proposta.
      empresa:        orc.empresa    || "",
      // 13/11/2026: perfil (social|empresa|agencia) para o follow-up v2 escrever para quem e
      perfilCliente:  orc.perfil     || "",
      email:          orc.email      || "",
      dia,
      mes,
      ano,
      dataEvento:     orc.data       || "",
      tipoCelebracao: orc.celebracao || "",
      convidados:     orc.convidados || null,
      horas:          orc.horas      || null,
      horaInicio:     orc.horaInicio || "",
      horaFim:        orc.horaFim    || "",
      dias:           orc.dias       || 1,
      bairro:         orc.bairro     || "",
      cidade:         orc.cidade     || "",
      salao:          orc.salao      || "",
      localEvento:    orc.local      || "",
      ondeEncontrou:  orc.ondeEncontrou || "",
      detalhes:       orc.detalhes   || "",
      deslocamentoValor:  orc.deslocamento ? Number(orc.deslocamento.valor) : null,
      deslocamentoGratis: orc.deslocamento ? !!orc.deslocamento.gratis : false,
      servicos:       servicosNomes,
      servicosIds:    servicosIds,
      linksOrcamento: orc.linksOrcamento || {},
    };

    const resp = await axios.post(
      `${PM_API_BASE}/lead-capturar`,
      payload,
      { headers: { "X-PM-Api-Key": PM_API_KEY }, timeout: 6000 }
    );

    const status = resp.data?.status;
    if (status === "salvo" || status === "atualizado") {
      const comemFlag = resp.data?.comem === "sincronizado" ? " 🎂" : "";
      console.log(`📋 Lead ${status} para ${tel} (id: ${resp.data.id})${comemFlag}`);
    }
  } catch (e) {
    console.warn(`⚠️ capturarClienteOrcamento: ${e.message}`);
  }
}

/**
 * Etapa 2 — Auto-pausa do fluxo após erros repetidos (depois do resumo).
 * O bot envia UMA mensagem de transição, pausa o fluxo (fica mudo daqui
 * em diante) e chama o operador. As mensagens do Sistema PhotoMusic Pro
 * (follow-up, comemorações, etc) continuam chegando normalmente.
 */
async function autoPausarFluxo(chatId, session, motivo) {
  session.stepAnterior = session.step; // guarda onde travou (p/ o operador retomar)
  session.step = "pausado_fluxo";
  await sendTyping(chatId);
  await sendText(
    chatId,
    "Vou chamar nossa equipe para te ajudar com isso 😊\n" +
    "Em instantes alguém fala com você por aqui."
  );
  try {
    await sendText(
      OPERADOR_TELEFONE_ID,
      `🙋 *Atendimento necessário*\n` +
      `${chatId}\n` +
      `O cliente não conseguiu seguir no fluxo (${motivo}).\n` +
      `O bot pausou — *assuma o atendimento* por aqui.`
    );
  } catch (e) { console.warn(`⚠️ aviso operador auto-pausa: ${e.message}`); }
}

// ======================================================
// CONFIRMAÇÃO FINAL DO ORÇAMENTO (revisão antes de gerar)
// Reduz erro de digitação: o cliente confere e corrige os
// campos que quiser (estilo "escolher serviços") antes do
// orçamento sair. Garante resumo correto p/ e-mail e PhotoMusic Pro.
// ======================================================
// Celebrações — fonte única (2026-07-15). Antes a lista estava escrita à mão
// em 2 lugares (fluxo normal e menu de correção), com rótulos diferentes.
const CELEBRACOES = [
  { id: 1, label: "Aniversário de 15 anos"    },
  { id: 2, label: "Casamento"                 },
  { id: 3, label: "Aniversário Infantil"      },
  { id: 4, label: "Aniversário Adolescente"   },
  { id: 5, label: "Aniversário Adulto"        },
  { id: 6, label: "Bodas"                     },
  { id: 7, label: "Formatura"                 },
  { id: 8, label: "Evento Corporativo"        },
  { id: 9, label: "Outros"                    }
];

// ✂️ 2026-07-15: de 12 para 10 campos, para caber numa LISTA clicável do
// WhatsApp (limite 10) e o cliente parar de digitar número aqui — era este o
// menu do bug dos 2 dígitos (10/11/12 liam dígito solto, ver o fix do
// extrairNumerosCampos).
// Saíram "Onde nos encontrou" (pergunta nossa, de marketing — o cliente não
// precisa corrigir) e "Data de nascimento" (é p/ mensagem de aniversário, não
// muda o orçamento). Nenhum dos dois afeta preço ou entrega.
const CAMPOS_CORRIGIVEIS = [
  { id: 1,  label: "Celebração",         tipo: "celebracao" },
  { id: 2,  label: "Convidados",         tipo: "numero"     },
  { id: 3,  label: "Data do evento",     tipo: "data"       },
  { id: 4,  label: "Horário de início",  tipo: "hora_ini"   },
  { id: 5,  label: "Horário de término", tipo: "hora_fim"   },
  { id: 6,  label: "Bairro",             tipo: "bairro"     },
  { id: 7,  label: "Cidade",             tipo: "cidade"     },
  { id: 8,  label: "Salão / Local",      tipo: "salao"      },
  { id: 9,  label: "Detalhes do evento", tipo: "detalhes"   },
  { id: 10, label: "E-mail",             tipo: "email"      },
];

/* ---- DOIS HORÁRIOS NO MESMO DIA (corporativo) - 14/11/2026, orçamento 705 ---- */
function minutosDoHorario(h) {
  const m = String(h || "").match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
/** O 2º horário começa DEPOIS que o 1º termina (no mesmo dia). 1º que passa da meia-noite: só não pode começar antes do fim dele. */
function segundoPeriodoDepoisDoPrimeiro(orc, inicio2) {
  const ini1 = minutosDoHorario(orc.horaInicio), fim1 = minutosDoHorario(orc.horaFim), ini2 = minutosDoHorario(inicio2);
  if (ini1 === null || fim1 === null || ini2 === null) return true;   // sem dado para conferir: não trava
  if (fim1 <= ini1) return ini2 > fim1 && ini2 < ini1;                 // 1º vira a noite (ex.: 22:00 às 02:00)
  return ini2 > fim1;
}
function ehUmHorarioSo(texto) {
  const t = String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  return /\b(um|1)\s+horario\s+so\b|\bso\s+(um|1)\s+horario\b|\bnao\s+tem\b|^nao\b|\bhorario\s+unico\b/.test(t);
}
function desfazerSegundoPeriodo(orc) {
  if (!orc) return;
  delete orc.periodos; delete orc.horaInicio2; delete orc.horaFim2;
}
function temDoisPeriodos(orc) {
  return !!(orc && Array.isArray(orc.periodos) && orc.periodos.length >= 2);
}
function textoDoisPeriodos(orc) {
  return orc.periodos.map((p, i) => `${i + 1}º ${p.inicio} às ${p.fim}`).join(" | ");
}

/* ---- PERÍODO DO SERVIÇO (Mario, 14/11/2026, caso Roberta / orçamento 705) ----
   Evento de 10h (10:00 às 20:00) em que a empresa queria o serviço só por 3 ou 4 horas: o orçamento saía
   com o evento inteiro. Agora, de 7 horas para cima, o bot pergunta "evento todo ou um período menor?" e,
   no menor, o horário do serviço (dentro do evento). O orçamento vai com o período do SERVIÇO; o do evento
   fica guardado e aparece no resumo do operador e na confirmação do cliente. */
const HORAS_PERGUNTAR_PERIODO_SERVICO = 7;
function minutosEntre(ini, fim) {
  const a = minutosDoHorario(ini), b = minutosDoHorario(fim);
  if (a === null || b === null) return 0;
  return b > a ? b - a : b + 24 * 60 - a;   // vira a madrugada
}
/** O serviço fica dentro do evento e é menor que ele. */
function servicoDentroDoEvento(orc, ini, fim) {
  const ev = minutosEntre(orc.horaInicio, orc.horaFim), s = minutosEntre(ini, fim);
  const desloc = minutosEntre(orc.horaInicio, ini) % (24 * 60);
  if (!s || ini === fim) return false;
  return s < ev && desloc + s <= ev;
}

async function seguirAposHorarioDoEvento(chatId, session) {
  const o = session.orcamento;
  if (!o.periodoServicoDecidido && minutosEntre(o.horaInicio, o.horaFim) >= HORAS_PERGUNTAR_PERIODO_SERVICO * 60) {
    session.step = "orcamento_periodo_servico";
    const perg = `O evento terá *${o.horas} horas* (das ${o.horaInicio} às ${o.horaFim}). Você quer o serviço durante o *evento todo* ou em *um período menor*?`;
    await sendTyping(chatId);
    await sendButtonList(chatId, perg, [{ id: "1", label: "O evento todo" }, { id: "2", label: "Um período menor" }]);
    session.ultimaPerguntaNaoRespondida = perg + "\n*1* - O evento todo\n*2* - Um período menor";
    return;
  }

  /* 🚨 DOIS HORARIOS NO MESMO DIA - SO CORPORATIVO (Mario, 13/10/2026).
     (bloco movido para cá em 14/11/2026, sem mudança; não pergunta quando o cliente já escolheu
     um período menor do serviço, que é o horário que ele quer)
     Caso real: a equipe atende de manha, para, e volta a noite. Sem esta
     pergunta o gerador cobrava as horas CORRIDAS entre o comeco da manha e
     o fim da noite - um evento de 4h30 de trabalho virava 14h de conta, e o
     cliente recebia um valor que nao tem como fechar.
     📌 So no corporativo porque festa social acontece num bloco so. */
  if (Number(o.celebracaoId) === 8 && !o.horarioEvento) {
    session.step = "orcamento_2_periodos";
    await sendTyping(chatId);
    await sendButtonList(chatId, "O evento tem *dois horários no mesmo dia* (ex: manhã e noite)?",
      [{ id: "1", label: "Sim" }, { id: "2", label: "Não" }]);
    return;
  }

  session.step = "orcamento_bairro";
  await perguntarBairroEvento(chatId, session);
}

function valorCampoResumo(orc, tipo) {
  switch (tipo) {
    // Mesmo helper dos resumos: em "Outros" mostra a descrição que ele digitou,
    // senão a tela de confirmação também dizia só "Outros".
    case "celebracao": return orc.celebracaoId ? textoCelebracao(orc) : (orc.celebracao || "(não informado)");
    case "numero":     return orc.convidados || "(não informado)";
    /* 🚨 EVENTO DE VARIOS DIAS MOSTRA TODAS AS DATAS (Mario, 14/10/2026).
       A tela de conferencia exibia so `orc.data`, a primeira - o cliente de 3
       dias confirmava vendo UMA data e so descobria o resto no PDF. O resumo
       do OPERADOR ja mostrava todas; quem ficou para tras foi justamente a
       tela que o CLIENTE usa para dizer "esta tudo certo". */
    case "data": {
      const dts = Array.isArray(orc.datasCorporativo) ? orc.datasCorporativo : [];
      if (dts.length > 1) return dts.join(", ");
      const dd = Array.isArray(orc.diasDetalhes) ? orc.diasDetalhes : [];
      if (dd.length > 1) return dd.map(d => d && d.data).filter(Boolean).join(", ");
      return orc.data || "(não informado)";
    }
    /* Com horario POR DIA nao existe um inicio unico: mostrar so o do 1o dia
       faria o cliente confirmar um horario que nao e o dele nos outros dias. */
    case "hora_ini": {
      const dd = Array.isArray(orc.diasDetalhes) ? orc.diasDetalhes : [];
      if (dd.length > 1 && dd.some(d => d && d.horaInicio)) {
        return dd.map((d, i) => `${i + 1}º ${d.data || ""} ${d.horaInicio || "?"} às ${d.horaFim || "?"}`)
                 .join(" | ");
      }
      if (temDoisPeriodos(orc)) return textoDoisPeriodos(orc);   // 14/11: os dois horários do mesmo dia
      if (orc.horarioEvento) return `${orc.horaInicio} (serviço; evento das ${orc.horarioEvento.inicio} às ${orc.horarioEvento.fim})`;
      return orc.horaInicio || "(não informado)";
    }
    case "hora_fim": {
      const dd = Array.isArray(orc.diasDetalhes) ? orc.diasDetalhes : [];
      if (dd.length > 1 && dd.some(d => d && d.horaInicio)) return "(por dia, acima)";
      if (temDoisPeriodos(orc)) return "(dois horários, acima)";
      return orc.horaFim || "(não informado)";
    }
    case "bairro":     return orc.bairro      || "(não informado)";
    case "cidade":     return orc.cidade      || "(não informado)";
    case "salao":      return orc.salao       || "(não informado)";
    case "onde":       return orc.ondeEncontrou || "(não informado)";
    case "detalhes":   return orc.detalhes    || "(nenhum)";
    case "email":      return orc.email       || "(não informado)";
    case "nascimento": return orc.dataNascimento || "(não informado)";
    default: return "(não informado)";
  }
}

/* ======================================================
   🚪 DESISTÊNCIA NO MEIO DO ORÇAMENTO (Mario, 22/10/2026)
   ======================================================
   Caso real: o cliente Carlos (corporativo, 90 convidados) respondeu "Ipanema"
   e o bot perguntou a CIDADE. Ele escreveu "não quero mais atendimento" e o bot
   aceitou isso como a cidade ("Não Quero Mais Atendimento") e seguiu perguntando
   o salão. Às 17:30 o lembrete de abandono ainda mandou "paramos no meio do
   caminho". Ele bloqueou o número.

   Agora, em qualquer pergunta do orçamento, uma frase de desistência encerra o
   fluxo UMA vez, com educação, e desliga os lembretes automáticos dessa pessoa.
   Se ela voltar a escrever, recebe o menu de boas-vindas como num primeiro
   contato.

   🚨 Duas réguas, de propósito: nas perguntas OPCIONAIS (e-mail, nascimento,
   detalhes, onde nos encontrou) "não quero" quer dizer "pular esta pergunta",
   então só as frases FORTES valem ali. */
const PASSOS_OPCIONAIS_ORCAMENTO = new Set([
  "orcamento_onde_encontrou", "orcamento_detalhes", "orcamento_detalhes_texto",
  "coletar_email_opcional", "coletar_email_valor",
  "coletar_nascimento_opcional", "coletar_nascimento_valor"
]);

// Passos do orçamento que NÃO são coleta (já recebeu o orçamento): ali "não
// quero mais" significa "chega de orçamentos" e já tem tratamento próprio.
const PASSOS_POS_ORCAMENTO = new Set([
  "orcamento_pos", "orcamento_mais_servicos", "orcamento_escolher_detalhe", "orcamento_duvida", "orcamento_tirar_servico"
]);

function passoDeColetaDoOrcamento(session) {
  const step = session && session.step;
  if (!step) return false;
  if (/^coletar_/.test(step)) return true;
  if (!/^orcamento_/.test(step)) return false;
  if (PASSOS_POS_ORCAMENTO.has(step)) return false;
  // "escolher serviço" também é reaproveitado no "deseja mais serviços?"
  if (step === "orcamento_escolher_servico") {
    const enviados = session.orcamento && session.orcamento.servicosEnviados;
    return !(Array.isArray(enviados) && enviados.length > 0);
  }
  return true;
}

const DESISTENCIA_FORTE = [
  /\b(desisti|desisto|desistir|desistencia)\b/,
  /\bcancel(ar|a|e|o)\b/,
  /\bnao (quero|preciso|tenho|vou querer) (mais )?(atendimento|orcamento|continuar|conversar|interesse|saber)\b/,
  /\bnao tenho (mais )?interesse\b/,
  /^(pare|parar|chega|stop|sair)$/,
  /\bme (tira|tire|remove|remova|exclui|exclua|esquece|esqueca)\b/,
  /\bnao me (chame|chama|mande|manda|envie|envia|incomode)\b/
];

const DESISTENCIA_FRACA = [
  /\bnao (quero|preciso|vou querer) mais\b/,
  /\bnao quero continuar\b/,
  /\b(deixa|deixe) (pra|para) la\b/,
  /\besquece\b/
];

function ehDesistencia(texto, step) {
  const t = String(texto || "").toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  // Mensagem longa quase nunca é desistência: é briefing ou detalhe do evento.
  if (!t || t.length > 60) return false;
  if (DESISTENCIA_FORTE.some(r => r.test(t))) return true;
  if (PASSOS_OPCIONAIS_ORCAMENTO.has(step)) return false;
  return DESISTENCIA_FRACA.some(r => r.test(t));
}

/* 🚫 "NÃO" AO MENU OU AO LEMBRETE (Mario, 26/10/2026). A Elza respondeu "Não" ao
   "Vamos montar o seu orçamento?" e o bot não entendeu: no menu isso cai em
   "Opção inválida", e os lembretes de 24h e 72h continuariam saindo. Um "não"
   seco a quem já viu o menu é recusa: agradece, para os lembretes e fica
   quieto. Só vale com o menu JÁ enviado (o "não" a uma pergunta do orçamento
   tem tratamento próprio, ver ehDesistencia). */
const RECUSAS_SECAS = new Set([
  "nao", "nao obrigado", "nao obrigada", "nao, obrigado", "agora nao", "no momento nao",
  "nao quero", "nao preciso", "nao precisa", "nao no momento", "talvez depois",
  "depois eu vejo", "nao por enquanto", "por enquanto nao", "sem interesse",
  "nao tenho interesse", "nao obrigado!", "nao, obrigada"
]);

function ehRecusaAoMenu(texto) {
  const t = String(texto || "").toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  if (!t) return false;
  return RECUSAS_SECAS.has(t) || ehDesistencia(texto, "aguardando_opcao");
}

async function tratarRecusaAoMenu(chatId, session) {
  console.log(`🚫 ${chatId} recusou no menu ("${session.step}"): lembretes desligados.`);
  session.optOutLembretes = true;
  session.desistiuEm = session.step;
  session.desistiuTs = Date.now();
  session.ultimaPerguntaNaoRespondida = "";
  await sendTyping(chatId);
  await sendText(chatId,
    "Tudo bem! Obrigado pela atenção. 😊\n\n" +
    "Não vou mais te incomodar por aqui. Quando precisar, é só me chamar. ❤️"
  );
}

async function tratarDesistenciaOrcamento(chatId, session) {
  const nome = primeiroNomeComposto((session.orcamento && session.orcamento.nome) || "");
  console.log(`🚪 ${chatId} desistiu do orçamento em "${session.step}".`);

  session.desistiuEm = session.step;
  session.desistiuTs = Date.now();
  // Lembrete e envio automático olham esta marca (jobs/lembreteOrcamento.js).
  session.optOutLembretes = true;
  // Volta ao menu SEM marcar que ele foi enviado: se a pessoa voltar a
  // escrever, recebe as boas-vindas como num primeiro contato.
  session.step = "aguardando_opcao";
  session.menuInicialEnviado = false;
  session.ultimaPerguntaNaoRespondida = "";

  await sendTyping(chatId);
  await sendText(chatId,
    `Tudo bem${nome ? ", *" + nome + "*" : ""}! Peço desculpa se o atendimento ficou cansativo. 🙏\n\n` +
    `Não vou mais te incomodar por aqui. Se mudar de ideia, é só mandar um *oi* ` +
    `que eu retomo com todo carinho. ❤️`
  );
}

/* ======================================================
   🙏 SERVIÇOS PRIMEIRO, EVENTO DEPOIS (Mario, 22/10/2026)
   ======================================================
   O cliente escolhe os serviços logo depois do nome, ainda animado, e só então
   responde as perguntas do evento. Quem desiste no meio das perguntas já deixou
   dito o que queria (e o lembrete de 1h entrega SÓ esses serviços). A escolha
   fica em `orcamento.servicosPrevios` e a tela de conferência final usa ela
   no lugar de mostrar o menu de novo. */
function listaNomesServicos(ids) {
  return ids
    .filter(id => SERVICOS_NOMES[id])
    .sort((a, b) => (numeroExibicao(a) ?? 99) - (numeroExibicao(b) ?? 99))
    .map(id => `• *${SERVICOS_NOMES[id]}*`)
    .join("\n");
}

/* 🖼️ 12/11/2026 (Mario): o menu de servicos leva uma IMAGEM com a miniatura de cada servico e o mesmo numero do menu
   (0 a 9). Fica no proprio bot (/midia). So na 1a vez de cada orcamento (nao repete se a pergunta for refeita).
   Qualquer falha = so o texto, como antes. Desligar: MENU_SERVICOS_IMAGEM=0 (secret do Fly). */
const URL_MENU_SERVICOS_IMG = "https://chatphotomusic.fly.dev/midia/menu-servicos.jpg";
async function perguntarServicosPrevia(chatId, session) {
  session.orcamento = session.orcamento || {};
  if (process.env.MENU_SERVICOS_IMAGEM !== "0" && !session.orcamento.menuServicosImagemEnviada) {
    session.orcamento.menuServicosImagemEnviada = true;
    try { await sendTyping(chatId); await sendFileByUrl(chatId, URL_MENU_SERVICOS_IMG); } catch (e) { console.warn(`⚠️ imagem do menu de serviços: ${e.message}`); }
  }
  await enviarPerguntaESalvar(chatId, session, textoMenuServicosPrevia());
}

function textoMenuServicosPrevia() {
  return "Para começar, me conta: *quais serviços você tem interesse?* " +
    "(para mais de um, digite os números juntos ou separados por vírgula, ex: *035* ou *0,3,5*)\n\n" +
    linhasMenuServicos(TODOS_SERVICOS) + "\n" +
    "*9* - *TODOS os serviços*";
}

/* Bênção por celebração. Social leva a bênção; corporativo e "Outros" ficam
   neutros, porque não sabemos quem é a pessoa e a mensagem não pode soar
   estranha para uma empresa. Nunca "sua festa" (muita gente é convidada). */
function msgAbencoarEvento(celebracaoId) {
  const id = Number(celebracaoId);
  if (id === 8) return "Que seja um evento de sucesso, com toda a preparação correndo muito bem! 🙌";
  if (id === 9) return "Que toda a preparação corra muito bem! 🙌";
  return "Deus abençoe toda a preparação deste momento tão especial! ❤️";
}

async function abrirColetaDoEvento(chatId, session) {
  await sendTyping(chatId);
  /* 14/11/2026 (Mario + ChatGPT): acolhimento PRÓPRIO de cada celebração (Bodas com os anos, casal x
     família, corporativo profissional) no lugar da frase única. Ver utils/acolhimentoCelebracao.js. */
  const o = session.orcamento || {};
  await sendText(chatId, mensagemAcolhimento(o.celebracaoId, {
    anosCasamento: o.anosCasamento, idade: o.idadeCelebrada, perfil: o.perfil, genero: o.anivGenero, quem: o.anivQuem, idadesTexto: o.idadesTexto,
    temFilhos: !!(session.dadosLivres && session.dadosLivres.temFilhos),
  }));
  await sendTyping(chatId);
  await sendText(chatId,
    "Agora preciso das informações do seu evento para montar o seu orçamento. " +
    "São perguntas rápidas! 😊"
  );
}

function textoMenuServicos() {
  // A lista sai do EXIBICAO_PARA_ID, então menu e parser nunca discordam.
  return "Agora escolha os serviços que deseja orçamento (para mais de um, digite os números juntos ou separados por vírgula, ex: *035* ou *0,3,5*):\n\n" +
    linhasMenuServicos(TODOS_SERVICOS) + "\n" +
    "*9* - *TODOS os serviços*";
}

async function mostrarConfirmacaoOrcamento(chatId, session) {
  const orc = session.orcamento || {};
  let txt = "📋 *Confira os dados do seu evento:*\n\n";
  // 12/11/2026: o nome deixou de ter confirmacao propria; aparece aqui e corrige-se escrevendo "nome".
  if (orc.nome) txt += `• Nome: *${orc.nome}*\n`;
  /* 🚨 OS DADOS SAEM SEM NÚMERO (Mario, 06/09/2026).
     A mensagem terminava com "1 - Sim, quero o orçamento / 2 - Corrigir algo",
     e a lista de cima começava com "1 - Celebração". DUAS numerações brigando
     dentro da MESMA mensagem: quem via a celebração errada digitava 1, o bot
     lia "está tudo certo" e mandava a proposta com o dado errado, sem volta e
     sem aviso. Era o defeito mais caro do fluxo, porque o cliente recebia um
     PDF com preço errado achando que era o orçamento dele.
     Agora o número existe em UM lugar só: a tela seguinte, a de correção, que
     lista os campos numerados sem nada competindo. */
  for (const c of CAMPOS_CORRIGIVEIS) {
    const v = valorCampoResumo(orc, c.tipo);
    // Não envolve em negrito quando é e-mail/link — o WhatsApp linka e o
    // *asterisco* fica solto. Demais campos vão em negrito normalmente.
    const vFmt = String(v).includes("@") ? v : `*${v}*`;
    txt += `• ${c.label}: ${vFmt}\n`;

    /* Empresa logo abaixo da Celebração, SEM número próprio: a lista tem teto
       de 10 itens (limite do WhatsApp). Ela aparece para o cliente conferir o
       nome que vai no arquivo da proposta; para corrigir, ele escolhe a
       Celebração e o bot repergunta. (Mario, 19/08/2026.) */
    if (c.tipo === "celebracao" && orc.empresa) {
      txt += `  Empresa: *${orc.empresa}*\n`;
    }
  }
  // Botões (2026-07-15): é a RETA FINAL — o cliente já deu todos os dados e
  // ainda não recebeu nada. Foi aqui que o caso de 28/06 abandonou, e é a
  // fuga mais cara do funil. O sendButtonList põe o "1 - / 2 -" no corpo,
  // então quem não vê o botão digita como sempre.
  session.step = "orcamento_confirmar";
  await sendTyping(chatId);
  await sendButtonList(
    chatId,
    txt + "\nEstá tudo certo?",
    [
      { id: "1", label: "Sim, quero o orçamento" },
      { id: "2", label: "Corrigir algo" }
    ]
  );
  session.ultimaPerguntaNaoRespondida = txt + "\nEstá tudo certo?\n*1* - Sim, quero o orçamento\n*2* - Corrigir algo";
}

// Recalcula os valores derivados após uma correção (duração e deslocamento)
async function finalizarCorrecoesOrcamento(session) {
  const orc = session.orcamento;
  orc.alteradoDepoisDoOrcamento = true;   // 09/12/2026: mudou algo, o orçamento precisa sair de novo
  if (orc.horaInicio && orc.horaFim) {
    orc.duracao = calcularDuracaoEvento(orc.horaInicio, orc.horaFim);
    orc.horas   = Number.parseInt(orc.duracao, 10) || orc.horas || 4;
  }
  await consultarDeslocamento(session);
  orc.local = [orc.salao, orc.bairro, orc.cidade].filter(Boolean).join(", ");
}

// Pergunta o próximo campo da fila de correção; se acabou, recalcula e reconfirma
async function pedirProximaCorrecao(chatId, session) {
  const fila = session.correcaoFila || [];
  if (fila.length === 0) {
    await finalizarCorrecoesOrcamento(session);
    await mostrarConfirmacaoOrcamento(chatId, session);
    return;
  }
  const campo = fila[0];
  const perguntas = {
    celebracao: "Qual a celebração? (*Digite o número*)\n" +
                CELEBRACOES.map(c => `*${c.id}* ${c.label}`).join(" · "),
    nome:       "Qual o seu *nome*?",
    numero:     "Quantos convidados? (*somente número*)",
    data:       "Qual a *data* do evento? (*Ex: 20/06/2026*)",
    hora_ini:   "Qual o *horário de início*? (*Ex: 18:00 ou 18h*)",
    hora_fim:   "Qual o *horário de término*? (*Ex: 23:00 ou 23h*)",
    bairro:     "Qual o *bairro* do evento?",
    cidade:     "Qual a *cidade* do evento?",
    salao:      "Qual o nome do *salão/local*? (ou responda *pular*)",
    empresa:    "Qual o *nome da empresa*? (ou responda *pular*)",
    onde:       "Onde nos encontrou?",
    detalhes:   "Quais os *detalhes adicionais* do evento? (ou responda *pular*)",
    email:      "Qual o seu *e-mail*? (ou responda *pular*)",
    nascimento: "Qual a sua *data de nascimento*? (*Ex: 01/02/1985* ou *pular*)",
  };
  /* 🚨 O PASSO SÓ ANDA DEPOIS QUE A PERGUNTA SAI (06/09/2026).
     Antes, `session.step` virava "orcamento_corrigir_valor" ANTES do envio. Se
     a pergunta não saísse (Z-API fora do ar, por exemplo), o cliente ficava
     esperando uma pergunta que nunca chegou e, pior, a próxima coisa que ele
     digitasse seria lida como o VALOR do campo. Foi neste ponto exato que a
     cliente de 01/09 ficou sem resposta depois de digitar "2".
     Não entregou: o passo fica onde estava, o operador já foi avisado pelo
     sendText, e se o cliente insistir ele recebe a lista de campos de novo,
     que é uma saída ruim mas visível. */
  await sendTyping(chatId);
  const textoPergunta = perguntas[campo.tipo] || "Informe o novo valor:";
  const entregue = await sendText(chatId, textoPergunta);

  if (entregue === false) {
    console.error(`🚨 [Correção] Pergunta de "${campo.label}" NÃO chegou em ${chatId}. Passo não avançou.`);
    return;
  }

  session.correcaoAtual = campo;
  session.step = "orcamento_corrigir_valor";
  /* 🚨 CASO LEANDRA (08/11/2026): sem guardar a pergunta, o lembrete de 30 min
     reenviava a TELA DE CONFIRMACAO velha ("1 - Sim, quero o orcamento")
     enquanto o bot esperava o NUMERO DA CELEBRACAO. Ela digitou 1 e a festa
     virou "Aniversario de 15 anos" (1 = 15 anos). A pergunta pendente agora e
     sempre a que o bot realmente esta esperando. */
  session.ultimaPerguntaNaoRespondida = textoPergunta;
}

/**
 * Consulta o valor de deslocamento (tabela pm_deslocamento) via REST do
 * PhotoMusic Pro. O endpoint corrige o bairro digitado errado (fuzzy) e
 * retorna o valor cadastrado para bairro/cidade.
 * Em caso de erro ou bairro não cadastrado, orc.deslocamento fica null e
 * o resumo usa a mensagem genérica de deslocamento.
 */
async function consultarDeslocamento(session) {
  try {
    const orc = session.orcamento;
    // Aceita só a CIDADE (caso do "#local Nova Iguaçu"): o endpoint resolve
    // por cidade mesmo com bairro vazio. Antes exigia bairro e desistia.
    if (!orc?.bairro && !orc?.cidade) return;

    const resp = await axios.get(`${PM_API_BASE}/deslocamento-consultar`, {
      params:  { bairro: orc.bairro || "", cidade: orc.cidade || "" },
      headers: { "X-PM-Api-Key": PM_API_KEY },
      timeout: 6000
    });

    // "encontrado" = valor da tabela manual (pm_deslocamento).
    // "estimado"   = cidade SEM valor cadastrado; o WP calcula por distância
    //                (Google Distance Matrix). Antes o bot descartava esse
    //                status e caía no texto genérico "não está incluso" — ou
    //                seja, a integração com o Maps existia e não era usada.
    const st = resp.data?.status;
    if (st === "encontrado" || st === "estimado") {
      // Bairro corrigido pelo fuzzy → adota o nome oficial cadastrado
      if (resp.data.corrigido && resp.data.bairro) {
        console.log(`🚗 Bairro corrigido: "${orc.bairro}" → "${resp.data.bairro}"`);
        orc.bairro = resp.data.bairro;
      }
      orc.deslocamento = {
        valor:    Number(resp.data.valor),
        gratis:   resp.data.gratis === true,
        bairro:   resp.data.bairro,
        cidade:   resp.data.cidade,
        estimado: st === "estimado",
        km:       resp.data.km != null ? Number(resp.data.km) : null
      };
      const comoFoi = orc.deslocamento.estimado
        ? `ESTIMADO por distância (${orc.deslocamento.km} km)`
        : "tabela";
      console.log(`🚗 Deslocamento: ${orc.deslocamento.gratis ? "GRÁTIS (promoção)" : "R$ " + orc.deslocamento.valor} [${comoFoi}] (${orc.deslocamento.bairro || "-"}/${orc.deslocamento.cidade || "-"})`);
    } else {
      orc.deslocamento = null;
    }
  } catch (e) {
    console.warn(`⚠️ consultarDeslocamento: ${e.message}`);
  }
}

/**
 * Descobre a cidade a partir SÓ do bairro, na mesma tabela do deslocamento.
 * Devolve { bairro, cidade } (nome oficial) ou null quando não há certeza.
 * Só aceita bairro MAPEADO (status "encontrado" com cidade): o "estimado" é o
 * Google chutando por distância e não prova em que cidade o bairro fica.
 */
const BAIRROS_AMBIGUOS = new Set([
  "centro", "jardim", "vila", "parque", "praia", "cidade nova", "bairro", "zona sul", "zona norte"
]);

async function inferirCidadePorBairro(bairro) {
  try {
    if (!bairro) return null;
    const resp = await axios.get(`${PM_API_BASE}/deslocamento-consultar`, {
      params:  { bairro, cidade: "" },
      headers: { "X-PM-Api-Key": PM_API_KEY },
      timeout: 6000
    });
    const d = resp.data || {};
    if (d.status === "encontrado" && d.cidade && d.bairro) {
      /* 🚨 SÓ CORRESPONDÊNCIA EXATA (medido no ar em 22/10/2026). A busca do
         WordPress é aproximada: "Icaraí" (Niterói, não cadastrado) voltou como
         "Acari, Rio de Janeiro", e "Centro" como "Cachoeiras de Macacu".
         Perguntar "Acari fica em Rio de Janeiro?" para quem digitou Icaraí é
         pior do que perguntar a cidade. Se o nome oficial não for IGUAL ao que
         o cliente digitou, o bot cai na pergunta aberta de sempre. */
      const norm = s => String(s || "").toLowerCase()
        .normalize("NFD").replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
      const digitado = norm(bairro);
      if (digitado !== norm(d.bairro)) return null;
      // Nomes que existem em muitas cidades: nunca dá para deduzir.
      if (BAIRROS_AMBIGUOS.has(digitado)) return null;

      /* O plugin diz em quantas cidades o bairro existe (campo
         `cidades_do_bairro`, 22/10/2026). Mais de uma: não dá para deduzir,
         pergunta a cidade. Exatamente uma: `unico`, segue sem perguntar.
         Campo ausente (plugin antigo no servidor): `unico` fica false e o bot
         cai na confirmação de 1 toque, que é segura. */
      if (Array.isArray(d.cidades_do_bairro)) {
        if (d.cidades_do_bairro.length > 1) return null;
        return {
          bairro: String(d.bairro), cidade: String(d.cidade),
          unico: d.cidades_do_bairro.length === 1 && norm(d.cidades_do_bairro[0]) === norm(d.cidade)
        };
      }
      return { bairro: String(d.bairro), cidade: String(d.cidade), unico: false };
    }

    /* 12/11/2026 (Mario): bairro FORA da tabela. O plugin pergunta ao Google em que cidade do RJ ele fica
       (`sugestao_cidade`). So vira SUGESTAO: o bot confirma com 1 toque ("O bairro X fica em Y, certo?"),
       nunca assume. O nome devolvido tem que ser igual ao digitado, e nomes que existem em muitas cidades
       (Centro etc.) continuam perguntando a cidade. */
    const sug = d.status === "nao_encontrado" ? d.sugestao_cidade : null;
    if (sug && sug.bairro && sug.cidade) {
      const normS = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
      if (normS(sug.bairro) === normS(bairro) && !BAIRROS_AMBIGUOS.has(normS(bairro))) {
        return { bairro: String(sug.bairro), cidade: String(sug.cidade), unico: false, sugerido: true };
      }
    }
  } catch (e) {
    console.warn(`⚠️ inferirCidadePorBairro: ${e.message}`);
  }
  return null;
}

// ======================================================
// CONTROLE DE PAUSA  (estado persistido em utils/pauseControl.js)
// ======================================================

// ======================================================
// CONFIGURAÇÃO DO OPERADOR
// ======================================================
const OPERADOR_TELEFONE_ID = "5521964428172@c.us";

// ======================================================
// CLIENTE RESPONDEU → pausa o follow-up automático no funil (PhotoMusic Pro)
// Regra do operador: qualquer resposta do cliente PAUSA o follow-up (o card
// fica "⏸️ bot pausado" e o operador reativa com 1 clique). Se a mensagem
// sinalizar intenção de contratar, o lead vai para "Negociando" e o operador
// é avisado.
// ======================================================
function clienteQuerContratar(texto) {
  let t = String(texto || "").toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // tira acentos DE VERDADE
  if (!t) return false;
  // negação explícita → não é intenção ("não quero contratar", "ainda não vou fechar")
  if (/\bnao\b[^.!?]*\b(contrat|fechar)/.test(t)) return false;
  return /\bcontrat(ar|o)\b/.test(t)
      || /\b(quero|desejo|gostaria|vamos|podemos|pode|vou)\b[^.!?]*\bfechar\b/.test(t)
      || /\bfechar\b[^.!?]*\bcontrat/.test(t);
}

async function avisarLeadRespondeu(telefone, texto, extra = {}) {
  const querContratar = !!extra.forcarContratar || clienteQuerContratar(texto);
  try {
    const resp = await axios.post(
      `${PM_API_BASE}/lead-cliente-respondeu`,
      {
        telefone,
        contratar: querContratar,
        mensagem: String(texto || "").slice(0, 120),
        // v2 (13/11/2026): plugin antigo ignora estes campos
        parar: !!extra.parar,
        resposta_rapida: extra.respostaRapida || "",
      },
      { headers: { "X-PM-Api-Key": PM_API_KEY }, timeout: 6000 }
    );
    const data = resp.data || {};
    /* v2: resposta comum que ACABOU de pausar o lead avisa o operador uma vez.
       Se a sessao ja esta em pausado_followup, o guard dela e quem avisa. */
    if (data.v2 && data.status === "pausado" && !data.ja_pausado && !extra.semAvisoOperador) {
      const s = sessions[normalizarNumero(telefone)];
      if (!s || s.step !== "pausado_followup") {
        try {
          await sendText(OPERADOR_TELEFONE_ID,
            `📩 *Cliente respondeu ao follow-up*\n\n${data.nome ? "*" + data.nome + "*" : telefone}\n📱 ${telefone}\n_"${String(texto || "").slice(0, 120)}"_\n\n` +
            `O follow-up automático foi *pausado*. Assuma a conversa por aqui. 🙌`);
        } catch (e) { console.warn(`⚠️ aviso operador (resposta ao follow-up): ${e.message}`); }
      }
    }
    if (data.status === "negociando") {
      console.log(`🤝 Lead #${data.id} (${data.nome || "?"}) → Negociando: cliente deseja contratar.`);
    } else if (data.status === "pausado") {
      console.log(`⏸️ Lead #${data.id} (${data.nome || "?"}): follow-up pausado (cliente respondeu).`);
    }
    // Avisa o operador quando o cliente sinaliza que quer fechar.
    if (querContratar && !extra.semAvisoOperador && (data.status === "negociando" || data.status === "pausado")) {
      const nome = data.nome ? `*${data.nome}*` : `o cliente ${telefone}`;
      await sendText(
        OPERADOR_TELEFONE_ID,
        `🟢 *Cliente quer CONTRATAR!*\n\n${nome} respondeu sinalizando que deseja fechar contrato.\n📱 ${telefone}\n\nO lead foi movido para *Negociando* e o follow-up automático foi pausado. Assuma a conversa. 🙌`
      );
    }
    return data;
  } catch (e) {
    console.warn(`⚠️ avisarLeadRespondeu falhou (${telefone}): ${e.message}`);
    return null;
  }
}

/* ======================================================
   FOLLOW-UP V2 - interceptor (13/11/2026 · RJN)
   - "1/2/3" so vale com a marca de follow-up v2 enviado (7 dias);
   - "parar" so vale se o PhotoMusic Pro estiver na v2 E achar o lead:
     plugin antigo ou cliente sem lead = segue o fluxo de sempre.
   Devolve true quando tratou (o handler para aqui).
   ====================================================== */
function ehSoCumprimento(texto) {
  return /^(oi+|ola|ole|opa|eai|e ai|hey|bom dia|boa tarde|boa noite|tudo bem)([\s!.,?]+(tudo bem|td bem|como vai))?[\s!.,?]*$/
    .test(normalizarParaBusca(texto || "").trim());
}

/** 🔁 03/12/2026: quem voltou depois do "Sair" disse o que quer. Entendeu -> atende; não entendeu -> chama a equipe. */
async function atenderRetorno(chatId, session, texto) {
  const o = session.orcamento || {};
  const jaOrcou = Array.isArray(o.servicosEnviados) && o.servicosEnviados.length > 0;
  const n = normalizarParaBusca(texto || "");
  if (jaOrcou) {
    const acao = acaoMenuPosPorTexto(texto);   // contratar, dúvida, detalhes, menos horas, outro orçamento, é só
    if (acao || /\bmenu\b|\bopco(es)?\b|\borcamento\b/.test(n)) {
      session.step = "orcamento_pos";
      if (acao) { await processarOrcamentoPos(chatId, session, texto); return; }
      await perguntarPosOrcamento(chatId, session);
      return;
    }
  } else if (/\borcamento|\bvalor|\bpreco|\bquanto|\bcontinuar|\bcotac/.test(n)) {
    session.step = session.stepAnterior && !["pausado_followup", "retorno_como_ajudar"].includes(session.stepAnterior) ? session.stepAnterior : "";
    if (session.step && session.ultimaPerguntaNaoRespondida) {
      await sendTyping(chatId);
      await sendText(chatId, "Claro! Vamos continuar de onde paramos. 😊");
      await sendText(chatId, session.ultimaPerguntaNaoRespondida);
      return;
    }
    await mostrarMenuInicial(chatId);
    return;
  }
  // não entendeu: avisa o cliente e passa para a equipe
  session.step = jaOrcou ? "orcamento_pos" : (session.stepAnterior || "");
  const nome = session.nome || o.nome || "";
  try {
    await sendText(OPERADOR_TELEFONE_ID,
      "🔁 *Cliente voltou a escrever depois do \"Sair\"*\n" + (nome ? `*${nome}*\n` : "") + `📱 ${chatId}\n\n_"${String(texto || "").slice(0, 400)}"_\n\n` +
      "O bot não entendeu o pedido e parou neste número: *responda por aqui*. (\"continuar\" volta ao fluxo.)");
  } catch (e) { console.warn(`⚠️ aviso operador (retorno depois do Sair): ${e.message}`); }
  await sendTyping(chatId);
  await sendText(chatId, "Entendi! 😊 Vou chamar alguém da nossa equipe para te atender por aqui, só um instante.");
  sessaoAguardandoOperador(chatId, true);
}

function sessaoAguardandoOperador(chatId, avisado) {
  if (!sessions[chatId]) {
    sessions[chatId] = {
      step: "pausado_followup", menuInicialEnviado: true, orcamento: { servicosEnviados: [] },
      servicosEnviados: [], ultimaInteracao: Date.now(), lembreteOrcamentoEnviado: true,
    };
  } else if (sessions[chatId].step !== "pausado_followup") {
    sessions[chatId].stepAnterior = sessions[chatId].step;   // p/ o operador retomar com "continuar"
    sessions[chatId].step = "pausado_followup";
  }
  sessions[chatId].avisouOperadorFollowup = !!avisado;
  return sessions[chatId];
}

/* 🙋 PEDIU UMA PESSOA (Mario, 18/11/2026): "falar com atendente/humano/alguém" em qualquer ponto nunca e opcao invalida.
   Avisa a equipe (com o que o cliente ja informou), responde que alguem vai falar e, se ele ainda nao recebeu
   orcamento, pede de uma vez SO o que falta (nome, celebracao, convidados, data, horario). O bot para neste numero
   ate o operador responder ("continuar" retoma). Nao cria lembrete nem orcamento automatico depois. */
async function tratarPedidoDeHumano(chatId, session, texto) {
  const o = session.orcamento || {};
  const jaOrcou = Array.isArray(o.servicosEnviados) && o.servicosEnviados.length > 0;
  const passoAntes = session.step;
  const linhas = [];
  const nome = session.nome || o.nome;
  if (nome) linhas.push(`Nome: ${nome}`);
  if (o.celebracao) linhas.push(`Celebração: ${o.celebracao}`);
  if (o.convidados) linhas.push(`Convidados: ${o.convidados}`);
  if (o.data) linhas.push(`Data: ${o.data}`);
  if (o.horaInicio) linhas.push(`Horário: ${o.horaInicio}${o.horaFim ? " às " + o.horaFim : ""}`);
  console.log(`🙋 ${chatId} pediu atendente em "${passoAntes}": operador avisado, bot pausado.`);
  try {
    await sendText(OPERADOR_TELEFONE_ID,
      `🙋 *Cliente pediu para falar com uma pessoa*\n📱 ${chatId}\n_"${String(texto || "").slice(0, 200)}"_\n` +
      (linhas.length ? `\nJá informou:\n${linhas.join("\n")}\n` : "\nAinda não informou nada do evento.\n") +
      (jaOrcou ? "\nJá recebeu orçamento." : "") +
      "\nO bot parou neste número: *responda por aqui*. (\"continuar\" retoma o fluxo.)");
  } catch (e) { console.warn(`⚠️ aviso operador (pediu atendente): ${e.message}`); }
  /* 📨 14/12/2026 (caso ELIANA): ela respondeu TODAS as perguntas do evento e, na do e-mail, pediu "da pra falar com
     alguem?". O bot só avisou a equipe e parou; na conversa ela só confirmou e queria o orçamento. Com o evento
     completo (só faltavam os opcionais), avisa a equipe E já envia o orçamento; depois pausa para a equipe. */
  if (!jaOrcou && eventoCompletoParaOrcar(session)) {
    console.log(`🙋📨 ${chatId} pediu atendente com o evento completo em "${passoAntes}": orçamento enviado e bot pausado.`);
    await sendTyping(chatId);
    await sendText(chatId, textoPedidoDeHumano(session, false));
    try { await enviarOrcamentoComDadosInformados(chatId, session, "", { abertura: "Enquanto isso, já te envio o seu orçamento! 📸 Com os dados que você me passou:", fecho: "" }); }
    catch (e) { console.warn(`⚠️ orçamento no pedido de atendente: ${e.message}`); }
    try { await capturarClienteOrcamento(chatId, session); } catch (e) { /* lead: nao bloqueia */ }
    session.esperaEmailDepoisDoAtendente = true;   // se mandar o e-mail agora, vai também por e-mail
    session.lembreteOrcamentoEnviado = true;
    sessaoAguardandoOperador(chatId, true);
    return;
  }
  await sendTyping(chatId);
  await sendText(chatId, textoPedidoDeHumano(session, !jaOrcou));
  session.lembreteOrcamentoEnviado = true;   // sem orçamento automático/lembrete por cima do atendimento manual
  sessaoAguardandoOperador(chatId, true);
}

/** 📨 14/12/2026 (caso ELIANA): o e-mail que chega com o bot PAUSADO, logo depois do orçamento (ela tinha dito "Sim" ao
 *  e-mail antes de pedir atendente), é guardado e o orçamento vai também por e-mail (o PhotoMusic Pro manda o resumo
 *  quando recebe o lead com e-mail). Só um e-mail válido, sozinho na mensagem. */
async function guardarEmailDepoisDoAtendente(chatId, session, texto) {
  if (!session || !session.esperaEmailDepoisDoAtendente) return false;
  const limpo = String(texto || "").trim().replace(/[*_~`'"<>()\[\]\s]/g, "");
  if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(limpo)) return false;
  const o = session.orcamento = session.orcamento || { servicosEnviados: [] };
  o.email = limpo.toLowerCase();
  session.esperaEmailDepoisDoAtendente = false;
  try { await capturarClienteOrcamento(chatId, session); } catch (e) { console.warn(`⚠️ e-mail depois do atendente: ${e.message}`); }
  console.log(`✉️ ${chatId} mandou o e-mail com o bot pausado: guardado e orçamento enviado por e-mail.`);
  await sendTyping(chatId);
  await sendText(chatId, "Anotei o seu e-mail! ✉️ Também enviei o seu orçamento para lá. 😊");
  return true;
}

/* 🔔 V3 (14/11/2026): resposta à pergunta "Posso te enviar um lembrete perto da data do evento?" (feita UMA vez,
   depois do "3 - Agora não"). Sim = só um lembrete perto da data; não ou silêncio = nenhuma mensagem da proposta. */
async function tratarRespostaLembreteV3(chatId, texto) {
  const s = sessions[chatId];
  if (!s || !s._v3PerguntouLembrete || Date.now() - s._v3PerguntouLembrete > 3 * 86400000) return false;
  const n = normalizarParaBusca(String(texto || ""));
  const sim = n === "1" || /^(sim|pode|claro|quero|ok)\b/.test(n);
  const nao = n === "2" || /^(nao|n)\b/.test(n);
  if (!sim && !nao) return false;
  delete s._v3PerguntouLembrete;
  try {
    await axios.post(`${PM_API_BASE}/lead-lembrete-resposta`, { telefone: chatId, quer: sim },
      { headers: { "X-PM-Api-Key": PM_API_KEY }, timeout: 6000 });
  } catch (e) { console.warn(`⚠️ lead-lembrete-resposta (${chatId}): ${e.message}`); }
  await sendText(chatId, sim
    ? "Combinado! 😊 Te mando um lembrete perto da data. Se precisar antes, é só me chamar por aqui."
    : "Tudo bem! Não vou mais enviar mensagens sobre esta proposta. Se precisar, é só me chamar por aqui. ❤️");
  return true;
}

async function tratarFollowupV2(chatId, texto) {
  if (await tratarRespostaLembreteV3(chatId, texto)) return true;   // V3
  const marca = marcaAtiva(chatId);
  const rr = marca ? qualRespostaRapida(texto) : "";
  const parar = !rr && clientePediuParar(texto);
  if (!rr && !parar) return false;

  if (rr === "contratar") {   // 13/11: com a conversão ligada, o "1" do follow-up segue o caminho do contrato
    limparMarca(chatId);
    if (await tratarQueroContratar(chatId, texto, { forcar: true })) return true;
  }
  const data = await avisarLeadRespondeu(chatId, texto, { respostaRapida: rr, parar, semAvisoOperador: true });
  if (!data || !data.v2 || data.status === "sem_lead") return false;   // fluxo de sempre

  const primeiro = primeiroNomeComposto((marca && marca.nome) || data.nome || "");
  const corp = marca && (marca.perfil === "empresa" || marca.perfil === "agencia");
  const quem = data.nome ? `*${data.nome}*` : chatId;

  if (parar) {
    const s = sessaoAguardandoOperador(chatId, false);
    s.optOutLembretes = true;
    s.saiuPeloSair = Date.now();   // 03/12: se ELE voltar a escrever, o bot volta a atender (ver o guard do pausado_followup)
    limparMarca(chatId);
    if (!data.ja_bloqueado) {
      await sendText(chatId, `Tudo bem${primeiro ? ", *" + primeiro + "*" : ""}! Não vamos mais enviar mensagens por aqui. ` +
        "Se um dia precisar, é só nos chamar. Obrigado pela atenção. ❤️");
      try {
        await sendText(OPERADOR_TELEFONE_ID, `🚫 *Pediu para não receber mais mensagens*\n\n${quem}\n📱 ${chatId}\n_"${String(texto).slice(0, 120)}"_\n\n` +
          "Contato BLOQUEADO no follow-up (não conta como perda comercial).");
      } catch (e) { console.warn(`⚠️ aviso operador (parar): ${e.message}`); }
    }
    console.log(`🚫 ${chatId} pediu para parar: contato bloqueado (lead #${data.id}).`);
    return true;
  }

  limparMarca(chatId);
  sessaoAguardandoOperador(chatId, true);
  const respostas = {
    contratar: corp
      ? `Perfeito${primeiro ? ", *" + primeiro + "*" : ""}! Já avisei a nossa equipe, que fala com você por aqui para formalizar a contratação. 🙌`
      : `Que alegria${primeiro ? ", *" + primeiro + "*" : ""}! ❤️ Já avisei a nossa equipe, que fala com você por aqui para fechar tudo. 🙌`,
    duvida: "Claro! Pode mandar a sua dúvida por aqui, que a nossa equipe já te responde. 😊",
    agora_nao: "Tudo bem, obrigado por responder! 😊 Vou parar os lembretes por aqui. Quando quiser retomar, é só me chamar. ❤️",
  };
  const avisos = {
    contratar: "🟢 *Cliente quer CONTRATAR!* (resposta rápida 1)\n\nO lead foi movido para *Negociando* e o follow-up foi pausado. Assuma a conversa. 🙌",
    duvida: "❓ *Cliente tem uma DÚVIDA* (resposta rápida 2)\n\nO follow-up foi pausado. Responda por aqui.",
    agora_nao: "⏸️ *Cliente respondeu \"Agora não\"* (resposta rápida 3)\n\nO follow-up foi pausado. Não é perda: decida no funil se marca como perdido ou retoma depois.",
  };
  if (rr === "agora_nao" && data.pode_lembrete) {   // V3: pergunta UMA vez se pode lembrar perto da data
    const s = sessions[chatId] || sessaoAguardandoOperador(chatId, true);
    s._v3PerguntouLembrete = Date.now();
    await sendButtonList(chatId, PERGUNTA_LEMBRETE, BOTOES_LEMBRETE);
  } else {
    await sendText(chatId, respostas[rr]);
  }
  try {
    await sendText(OPERADOR_TELEFONE_ID, `${avisos[rr]}\n\n${quem}\n📱 ${chatId}`);
  } catch (e) { console.warn(`⚠️ aviso operador (resposta rápida): ${e.message}`); }
  console.log(`🔘 ${chatId} resposta rápida "${rr}" (lead #${data.id}).`);
  return true;
}

/* ======================================================
   QUERO CONTRATAR (13/11/2026 · RJN) - conversão orçamento -> contrato
   Reconhece o pedido em qualquer estado da conversa (botão do PDF, botão
   do follow-up, frase escrita), acha o orçamento do cliente, confirma o
   pacote e avisa o operador com o link "Criar evento a partir do orçamento".
   Não gera contrato: o evento nasce em rascunho para o operador conferir.
   Só funciona com o PhotoMusic Pro na chave pm_conversao_v1_ativo; sem ela,
   o fluxo de sempre continua (devolve false).
   ====================================================== */
const PM_ADMIN_BASE = String(PM_API_BASE || "").replace(/\/wp-json\/.*$/, "");

async function buscarOrcamentosDoCliente(telefone, numero) {
  try {
    const resp = await axios.get(`${PM_API_BASE}/orcamentos-do-cliente`, {
      params: { telefone, numero: numero || "" },
      headers: { "X-PM-Api-Key": PM_API_KEY }, timeout: 8000,
    });
    return resp.data || null;
  } catch (e) {
    console.warn(`⚠️ orcamentos-do-cliente (${telefone}): ${e.message}`);
    return null;
  }
}

/* ---- a conversa de contratação: equipamento -> pacote -> duração -> pagamento -> confirmação ----
   Pedido do Mario (13/11): é o que ele precisa para criar o evento e mandar o formulário.
   As opções são as MESMAS do PDF (vêm do PhotoMusic Pro). Nenhum preço novo é mostrado:
   o valor exato só aparece quando a escolha é a da própria proposta; senão, "conforme o PDF".

   🧩 VÁRIOS SERVIÇOS (Mario, 13/11/2026, teste no ar): pedir orçamento de 2, 3 ou 4 serviços NÃO
   quer dizer contratar todos. Regras dele:
   - FOTO IMPRESSA (Foto Cabine, Totem Retrô, Totem Fotográfico, Foto Lembrança): contrata UMA só.
   - Os outros (Plataforma 360, Som e DJ...): todos, alguns ou um, junto ou não com a foto.
   - PACOTE é de cada serviço (Premium/Tirinha/Gold é da foto; o Som tem os pacotes dele).
   - Casamento e 15 anos: perguntar o GUESTBOOK (as festas que mais contratam).
   Com o PhotoMusic Pro antigo (sem o slug dos serviços), segue o caminho de antes. */
const FOTO_IMPRESSA = ["foto-cabine", "totem-retro", "totem", "foto-lembranca"];

// Nome INTEIRO (sem o "Pacote" da frente): "2 Caixas Ativas" está dentro de "2 Caixas Ativas + 2 Subgrave"
// e NÃO é o mesmo pacote (achado no teste de 13/11/2026).
function igualSemPacote(a, b) {
  // "Pacote Premium B" (mais de 200 convidados) = "Premium", como no PDF
  const n = s => normalizarParaBusca(String(s || "")).replace(/\s+/g, " ").trim().replace(/^pacote\s+/, "").replace(/\sb$/, "").trim();
  return !!a && !!b && n(a) === n(b);
}

// O PhotoMusic Pro novo manda o slug de cada serviço e os pacotes de cada um.
function temServicosDetalhados(o) {
  return Array.isArray(o.itens) && o.itens.length > 0 && o.itens.every(i => i.slug) && !!o.pacotes_servico;
}
function servicosDoOrc(o) {
  const a = (o.itens || []).map(i => ({ slug: i.slug, servico: i.servico, pacote: i.pacote, valor: Number(i.valor) }));
  for (const x of (o.opcoes || [])) if (!a.some(y => y.slug === x.slug)) a.push({ slug: x.slug, servico: x.servico, pacote: x.pacote, valor: Number(x.valor) });
  return a;
}
const nomeServico = (o, slug) => (servicosDoOrc(o).find(s => s.slug === slug) || {}).servico || slug;

// A escolha do cliente é exatamente a da proposta? (mesmos serviços, mesmos pacotes, mesma duração)
function mesmaComposicao(c) {
  const o = c.orc;
  if (!temServicosDetalhados(o)) return true;
  const escolhidos = c.servicos || [];
  const fixos = (o.itens || []).map(i => i.slug);
  if (!fixos.every(sl => escolhidos.includes(sl))) return false;
  const daOpcao = escolhidos.filter(sl => !fixos.includes(sl));
  if ((o.opcoes || []).length ? daOpcao.length !== 1 : daOpcao.length !== 0) return false;
  for (const sl of escolhidos) {
    const p = (c.pacotes || {})[sl];
    const item = servicosDoOrc(o).find(s => s.slug === sl);
    if (p && item && !igualSemPacote(item.pacote, p)) return false;
  }
  return true;
}

function escolhaEhDaProposta(c) {
  const o = c.orc;
  if (!mesmaComposicao(c)) return false;
  if (c.opcao && Array.isArray(o.opcoes) && o.opcoes.length) {
    const menor = Math.min(...o.opcoes.map(x => Number(x.valor)));
    const esc = o.opcoes.find(x => x.slug === c.opcao);
    if (!esc || Number(esc.valor) !== menor) return false;
  }
  if (c.pacote && !(o.itens || []).concat(o.opcoes || []).some(i => igualSemPacote(i.pacote, c.pacote))) return false;
  if (c.horas && o.horas_proposta && Number(c.horas) !== Number(o.horas_proposta)) return false;
  return true;
}

/* 💰 TOTAL DA ESCOLHA (ChatGPT, 13/11/2026: "alternativa com valor diferente = informar o total correto antes da
   confirmação"). Com alternativas (Cabine / Totem / Retrô / Lembrança), o total gravado no orçamento é o do cenário
   MAIS BARATO (o motor soma só a menor); o da escolhida = total + (valor dela - o menor). Serviços, pacote ou duração
   diferentes da proposta: null (esse valor só sai certo pelo motor; a equipe confirma). Nada é recalculado. */
function totalDaEscolha(c) {
  const o = c.orc;
  if (!mesmaComposicao(c)) return null;
  if (c.pacote && !(o.itens || []).concat(o.opcoes || []).some(i => igualSemPacote(i.pacote, c.pacote))) return null;
  if (c.horas && o.horas_proposta && Number(c.horas) !== Number(o.horas_proposta)) return null;
  const total = Number(o.total || 0);
  if (!(total > 0)) return null;
  if (c.opcao && Array.isArray(o.opcoes) && o.opcoes.length) {
    const esc = o.opcoes.find(x => x.slug === c.opcao);
    if (!esc) return null;
    const menor = Math.min(...o.opcoes.map(x => Number(x.valor)));
    return Math.round((total + Number(esc.valor) - menor) * 100) / 100;
  }
  return total;
}

/* 13/11/2026 (decisão do ChatGPT): orçamento ANTIGO (feito antes de a conversão entrar no ar) também
   inicia a contratação, mas o valor dele NÃO é confirmado pelo bot: o cliente vê o valor da proposta
   com a data dela e o aviso de que a equipe confere preços e condições; o operador é alertado.
   Nenhum valor é atualizado. Orçamento novo segue com o valor da proposta. */
const INICIO_CONVERSAO = new Date(2026, 10, 14);   // 14/11/2026
function orcamentoAntigo(o) {
  const m = String((o && o.criado) || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return true;   // sem data: trata como antigo (confere)
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) < INICIO_CONVERSAO;
}

function resumoEscolhas(c) {
  const o = c.orc;
  const pg = (o.pagamentos || {})[c.pagto];
  const esc = (o.opcoes || []).find(x => x.slug === c.opcao);
  let linhas;
  if (temServicosDetalhados(o) && Array.isArray(c.servicos)) {
    linhas = c.servicos.map(sl => `• ${nomeServico(o, sl)}${(c.pacotes || {})[sl] ? " · Pacote *" + c.pacotes[sl] + "*" : ""}`);
  } else {
    linhas = (o.itens || []).map(i => `• ${i.servico}`);
    if (esc) linhas.unshift(`• ${esc.servico}`);
  }
  const tot = totalDaEscolha(c);
  return `*Orçamento nº ${o.id}*${o.celebracao ? " · " + o.celebracao : ""}${o.data_evento ? " · " + o.data_evento : ""}\n` +
    linhas.join("\n") +
    (c.pacote ? `\n📦 Pacote: *${c.pacote}*` : "") +
    (c.guestbook ? "\n📖 GuestBook: *sim* (a equipe confirma o valor)" : "") +
    (c.horas ? `\n⏱️ Duração: *${c.horas}h*` : "") +
    (pg ? `\n💳 Pagamento: *${pg}*` : "") +
    (tot !== null
      ? `\n💰 Total${esc ? " com " + esc.servico : " da proposta"}: *${brlContratar(tot)}*` +
        (orcamentoAntigo(o) ? `\n_Valor da proposta de ${o.criado || "antes"}: a equipe confere os valores e as condições com você antes de confirmar._` : "")
      : "\n💰 Valor conforme o seu orçamento (a equipe confirma com você)");
}
function brlContratar(v) { return "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

// envia até 3 opções como botão, mais que isso como lista (o corpo sempre leva os números)
async function perguntarOpcoes(chatId, pergunta, rotulos) {
  // 13/11/2026 (teste do Mario): o corte em 24 letras saía no texto numerado ("Cartão de crédito (até 1").
  // O texto vai INTEIRO; rótulo comprido fica a cargo do WhatsApp só no botão.
  const opcoes = rotulos.map((l, i) => ({ id: String(i + 1), label: String(l) }));
  if (opcoes.length <= 3) await sendButtonList(chatId, pergunta, opcoes);
  else await sendOptionList(chatId, pergunta, opcoes);
}

function lerEscolha(texto, rotulos) {
  const t = String(texto || "").trim();
  const n = Number(t.replace(/\D+/g, ""));
  if (/^\d{1,2}$/.test(t) && n >= 1 && n <= rotulos.length) return n - 1;
  const alvo = normalizarParaBusca(t);
  const i = rotulos.findIndex(r => { const x = normalizarParaBusca(String(r)); return x && (alvo === x || alvo.includes(x)); });
  return i;
}

// Vários números numa resposta ("1 e 3", "1,2", "todos"). Devolve índices válidos (sem repetir).
function lerVarias(texto, rotulos, idxTodos) {
  const t = normalizarParaBusca(String(texto || ""));
  if (/\b(todos|todas|tudo|os dois|as duas|os tres|ambos)\b/.test(t)) return rotulos.map((_, i) => i).filter(i => i !== idxTodos);
  const nums = (t.match(/\d+/g) || []).map(Number).filter(n => n >= 1 && n <= rotulos.length).map(n => n - 1);
  if (nums.includes(idxTodos)) return rotulos.map((_, i) => i).filter(i => i !== idxTodos);
  const porNome = rotulos.map((r, i) => (i !== idxTodos && normalizarParaBusca(String(r)) && t.includes(normalizarParaBusca(String(r)))) ? i : -1).filter(i => i >= 0);
  return [...new Set(nums.concat(porNome))].filter(i => i !== idxTodos);
}

const ehSim = t => /^(1|sim|s|quero|pode|isso|claro|com certeza|ok)\b/.test(normalizarParaBusca(String(t || "")).trim());
const ehNao = t => /^(2|nao|n|nao quero|sem|dispenso)\b/.test(normalizarParaBusca(String(t || "")).trim());

// Perguntas dos serviços (caminho novo): foto impressa -> outros serviços -> pacote de cada um -> GuestBook
async function perguntarServicosContratar(chatId) {
  const s = sessions[chatId]; const c = s._contratar; const o = c.orc;
  const todos = servicosDoOrc(o);
  const fotos = todos.filter(x => FOTO_IMPRESSA.includes(x.slug));
  const outros = todos.filter(x => !FOTO_IMPRESSA.includes(x.slug));

  if (!c.fotoDecidida) {
    if (fotos.length >= 2) {
      s.step = "contratar_foto";
      c._rotFoto = fotos.map(x => x.servico).concat(outros.length ? ["Nenhuma, só os outros serviços"] : []);
      return perguntarOpcoes(chatId,
        `Que ótimo! ❤️ No seu orçamento nº ${o.id} há *${fotos.length} opções de foto impressa*, e se contrata *uma* delas. Qual você quer?\n\n` +
        fotos.map((x, i) => `*${i + 1}* ${x.servico}${x.pacote && x.pacote !== x.servico ? " - " + x.pacote : ""}: ${brlContratar(x.valor)}`).join("\n"),
        c._rotFoto);
    }
    c.fotoDecidida = true;
    c._fotoUnica = fotos.length === 1;
  }

  if (!Array.isArray(c.servicos)) {
    // candidatos: os outros serviços (e a foto, quando o orçamento só tem uma e ela não foi escolhida acima)
    const cand = (c._fotoUnica ? fotos : []).concat(outros);   // a foto impressa primeiro, como no orçamento
    const ja = c.foto ? [c.foto] : [];
    if (cand.length === 0) { c.servicos = ja; }
    else if (cand.length === 1 && ja.length === 0) { c.servicos = [cand[0].slug]; }
    else if (cand.length === 1) {
      s.step = "contratar_mais";
      c._cand = cand.map(x => x.slug);
      return sendButtonList(chatId, `Quer contratar também *${cand[0].servico}*?`, [{ id: "1", label: "Sim, quero" }, { id: "2", label: "Não, só a foto" }]);
    } else {
      s.step = "contratar_servicos";
      c._cand = cand.map(x => x.slug);
      c._rotServ = cand.map(x => x.servico).concat(["Todos"]);
      return perguntarOpcoes(chatId,
        (ja.length ? `Perfeito, *${nomeServico(o, c.foto)}*! ` : "Que ótimo! ❤️ ") +
        "Quais " + (ja.length ? "outros " : "") + "serviços você quer contratar? Pode escolher mais de um: responda os números (ex.: *1 e 2*).",
        c._rotServ);
    }
  }

  // pacote de cada serviço escolhido que tem mais de um pacote
  c.pacotes = c.pacotes || {};
  const semPacote = c.servicos.find(sl => ((o.pacotes_servico || {})[sl] || []).length > 1 && !c.pacotes[sl]);
  if (semPacote) {
    s.step = "contratar_pacote_srv";
    c._pacAtual = semPacote;
    return perguntarOpcoes(chatId,
      `Qual *pacote* de *${nomeServico(o, semPacote)}* você quer? (os valores de cada um estão no seu orçamento)`,
      o.pacotes_servico[semPacote]);
  }
  return null;   // serviços resolvidos
}

// qual é a próxima pergunta (ou a confirmação)
async function perguntarProximoContratar(chatId) {
  const s = sessions[chatId]; const c = s._contratar; const o = c.orc;
  if (!o.pacote_definido && !(o.opcoes || []).length) return concluirQueroContratar(chatId, o, false);
  if (temServicosDetalhados(o)) {
    const r = await perguntarServicosContratar(chatId);
    if (r !== null) return r;
  } else {
    if ((o.opcoes || []).length && !c.opcao) {
      s.step = "contratar_opcao";
      return perguntarOpcoes(chatId, `Que ótimo! ❤️ No seu orçamento nº ${o.id} você tem opções de equipamento de foto. Qual você quer?\n\n` +
        o.opcoes.map((x, i) => `*${i + 1}* ${x.servico}${x.pacote && x.pacote !== x.servico ? " - " + x.pacote : ""}: ${brlContratar(x.valor)}`).join("\n"),
        o.opcoes.map(x => x.servico));
    }
    if ((o.pacotes || []).length && !c.pacote) {
      s.step = "contratar_pacote";
      return perguntarOpcoes(chatId, "Qual *pacote* você escolheu? (os valores de cada um estão na página de Pacotes do seu orçamento)", o.pacotes);
    }
  }
  if ((o.duracoes || []).length && !c.horas) {
    s.step = "contratar_duracao";
    return perguntarOpcoes(chatId, "E qual *duração* do serviço?", o.duracoes.map(h => `${h} horas`));
  }
  // GuestBook: casamento e 15 anos, com foto impressa escolhida
  const temFoto = Array.isArray(c.servicos) ? c.servicos.some(sl => FOTO_IMPRESSA.includes(sl)) : !!c.opcao;
  if (o.guestbook_sugerir && temFoto && c.guestbook === undefined) {
    s.step = "contratar_guestbook";
    return sendButtonList(chatId,
      `Deseja incluir o *GuestBook*? 📖 Os convidados colam a foto impressa num álbum e deixam um recado: é um dos itens mais pedidos em ${o.celebracao || "festas como a sua"}. (O valor está no seu orçamento.)`,
      [{ id: "1", label: "Sim, quero" }, { id: "2", label: "Não, obrigado" }]);
  }
  const pgs = Object.keys(o.pagamentos || {});
  if (pgs.length && !c.pagto) {
    s.step = "contratar_pagamento";
    // rótulos curtos (cabem no botão); o detalhe do PIX parcelado vai na pergunta
    const CURTO = { pix_avista: "PIX à vista", pix_parcelado: "PIX parcelado", cartao: "Cartão em até 10x" };
    return perguntarOpcoes(chatId,
      "Como você prefere pagar?" + (pgs.includes("pix_parcelado") ? "\n_(PIX parcelado: até a data do evento)_" : ""),
      pgs.map(k => CURTO[k] || o.pagamentos[k]));
  }
  s.step = "contratar_confirmar";
  return sendButtonList(chatId, `Perfeito! Confere se está tudo certo:\n\n${resumoEscolhas(c)}`,
    [{ id: "1", label: "Sim, está certo" }, { id: "2", label: "Quero mudar algo" }]);
}

async function iniciarConversaContratar(chatId, orc) {
  const s = sessions[chatId] || sessaoAguardandoOperador(chatId, true);
  if (!/^contratar_/.test(s.step || "")) s.stepAntesContratar = s.step;
  s._contratar = { orc, opcao: "", pacote: "", horas: 0, pagto: "" };
  s._contratarOpcoes = null;
  s.ultimaPerguntaNaoRespondida = null;
  await perguntarProximoContratar(chatId);
  return true;
}

// Fecha o pedido: lead em Negociando, cliente com a próxima etapa, operador com o link já com as escolhas.
async function concluirQueroContratar(chatId, orc, mudar, textoCliente) {
  const s = sessaoAguardandoOperador(chatId, true);
  const c = s._contratar || { orc };
  s._contratar = null; s._contratarOpcoes = null; s.ultimaPerguntaNaoRespondida = null;
  avisarLeadRespondeu(chatId, `quero contratar o orçamento nº ${orc ? orc.id : "?"}`, { semAvisoOperador: true, forcarContratar: true });
  const primeiro = primeiroNomeComposto(((s.orcamento || {}).nome) || "");
  const corp = orc && !!orc.empresa;
  const pacotesQ = Object.keys(c.pacotes || {}).map(sl => `${sl}:${c.pacotes[sl]}`).join("|");
  const q = orc ? [["opcao", c.opcao], ["pacote", c.pacote], ["servicos", Array.isArray(c.servicos) ? c.servicos.join(",") : ""],
    ["pacotes", pacotesQ], ["guestbook", c.guestbook ? "1" : ""], ["horas", c.horas || ""], ["pagto", c.pagto]]
    .filter(([, v]) => v).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join("") : "";
  const link = orc ? `${PM_ADMIN_BASE}/wp-admin/admin-post.php?action=pm_evento_do_orcamento&orc=${orc.id}${q}` : "";
  const escolhas = orc && (c.opcao || c.pacote || c.horas || c.pagto || Array.isArray(c.servicos)) ? resumoEscolhas(c) : (orc ? resumoOrcamento(orc) : "");
  /* 14/11/2026 (aprovado pelo ChatGPT/Mario): com a confirmação, o PhotoMusic Pro tenta CRIAR o evento sozinho.
     Ele só cria se o orçamento é novo, a escolha é a da proposta e o pagamento está pronto (PIX, ou cartão
     com link do valor em 10x); senão devolve o motivo e segue o caminho do link para o operador conferir. */
  let auto = null;
  if (!mudar && orc) {
    try {
      const resp = await axios.post(`${PM_API_BASE}/contratacao-automatica`,
        Object.assign({ telefone: chatId, orc: orc.id }, Object.fromEntries(new URLSearchParams(q.replace(/^&/, "")))),
        { headers: { "X-PM-Api-Key": PM_API_KEY }, timeout: 20000 });
      auto = resp.data || null;
    } catch (e) { console.warn(`⚠️ contratacao-automatica (${chatId}): ${e.message}`); }
  }
  if (mudar) {
    await sendText(chatId, "Claro! Me conta o que você quer mudar, que a nossa equipe ajusta com você por aqui. 😊");
  } else if (auto && auto.criado && auto.precadastro) {
    await sendText(chatId, (corp ? `Perfeito${primeiro ? ", *" + primeiro + "*" : ""}! ` : `Que alegria${primeiro ? ", *" + primeiro + "*" : ""}! ❤️ `) +
      "Já preparei o seu cadastro e te enviei o link do formulário do contrato, já preenchido com os dados do orçamento: " +
      "é só completar o que falta. 🙌\n\n_A data fica reservada assim que o contrato for assinado._");   // 14/11: nunca prometer reserva antes
  } else {
    await sendText(chatId, (corp ? `Perfeito${primeiro ? ", *" + primeiro + "*" : ""}! ` : `Que alegria${primeiro ? ", *" + primeiro + "*" : ""}! ❤️ `) +
      "Já avisei a nossa equipe. O próximo passo é o cadastro para o contrato: vamos te enviar o formulário por aqui, " +
      "já preenchido com os dados do orçamento, e você completa só o que falta. 🙌\n\n_A data fica reservada assim que o contrato for assinado._");
  }
  if (auto && (auto.criado || auto.ja_existe)) {
    try {
      await sendText(OPERADOR_TELEFONE_ID,
        (auto.criado ? "✅ *Evento criado AUTOMATICAMENTE!*" : "ℹ️ *Cliente confirmou de novo uma contratação que já tem evento*") +
        `\n\n${primeiro ? "*" + primeiro + "*\n" : ""}📱 ${chatId}\n` + (escolhas ? `\n${escolhas}\n` : "") +
        (auto.criado ? (auto.precadastro ? "\n📨 Pré-cadastro enviado ao cliente." : "\n⚠️ O pré-cadastro NÃO saiu: envie pelo botão do evento.") +
                       "\n_Não é reserva confirmada nem contrato assinado: confira o evento._" : "\nNada foi duplicado.") +
        (auto.link ? `\n\n📅 Conferir o evento:\n${auto.link}` : "") +
        "\n\nO lead foi para *Negociando* e o follow-up está pausado.");
    } catch (e) { console.warn(`⚠️ aviso operador (contratar automático): ${e.message}`); }
    console.log(`🤝 ${chatId} contratação do orçamento nº ${orc.id}: ${auto.criado ? "evento criado automaticamente" : "já tinha evento"}.`);
    return true;
  }
  try {
    await sendText(OPERADOR_TELEFONE_ID,
      `🟢 *Cliente quer CONTRATAR!*${mudar ? " (pediu ajuste)" : ""}\n\n${primeiro ? "*" + primeiro + "*\n" : ""}📱 ${chatId}\n` +
      (escolhas ? `\n${escolhas}\n` : "") +
      (mudar && textoCliente ? `\nPediu: "${String(textoCliente).slice(0, 100)}"\n` : "") +
      (orc && orcamentoAntigo(orc) ? `\n⚠️ *ORÇAMENTO ANTIGO* (de ${orc.criado || "data desconhecida"}): confira preços e condições antes de confirmar com o cliente.\n` : "") +
      (orc && !mesmaComposicao(c) ? "\n⚠️ O cliente escolheu *serviços ou pacotes diferentes da proposta*: confira os valores e o desconto de combo ao criar o evento.\n" : "") +
      (orc && c.guestbook ? "\n📖 Quer o *GuestBook*: inclua no evento.\n" : "") +
      (orc && mesmaComposicao(c) && !escolhaEhDaProposta(c)
        ? "\n⚠️ Escolha diferente da proposta: ajuste o valor pelo PDF ao criar o evento." +
          (totalDaEscolha(c) !== null ? ` O cliente viu o total de *${brlContratar(totalDaEscolha(c))}*.` : " O cliente NÃO viu valor: confirme com ele.") + "\n"
        : "") +
      (auto && auto.motivo && !/desligada/.test(auto.motivo) ? `\n🔎 Não criei o evento sozinho: ${auto.motivo}\n` : "") +
      (link ? `\n📅 Criar o evento já preenchido:\n${link}` : "\nNão achei orçamento deste telefone no sistema.") +
      "\n\nO lead foi para *Negociando* e o follow-up está pausado.");
  } catch (e) { console.warn(`⚠️ aviso operador (contratar): ${e.message}`); }
  console.log(`🤝 ${chatId} quer contratar${orc ? " o orçamento nº " + orc.id : ""}${mudar ? " (com ajuste)" : ""}.`);
  return true;
}

// Rótulos da pergunta que estava no ar em cada passo da conversa de contratar (para reconhecer a resposta pelo NOME)
function rotulosDaPerguntaContratar(s, passo) {
  const c = s._contratar || {}; const o = c.orc || {};
  switch (passo) {
    case "contratar_foto":      return Array.isArray(c._rotFoto) ? c._rotFoto : [];
    case "contratar_servicos":  return (Array.isArray(c._rotServ) ? c._rotServ : []).slice(0, -1);   // sem "Todos": vários nomes ficam com o fluxo normal
    case "contratar_pacote_srv": return (o.pacotes_servico || {})[c._pacAtual] || [];
    case "contratar_opcao":     return (o.opcoes || []).map(x => x.servico);
    case "contratar_pacote":    return o.pacotes || [];
    default:                    return [];
  }
}

async function tratarQueroContratar(chatId, texto, opc = {}) {
  const s = sessions[chatId];
  const t = String(texto || "").trim();

  /* 18/11/2026 (Mario, orçamento 726 da Karla): o follow-up caiu NO MEIO da conversa de contratar e encerrou o fluxo
     (passo vira "pausado_followup"). A cliente então digitou o NOME do serviço da pergunta ("Foto Cabine") e o bot
     não retomou: ficou calado/repetiu a pergunta. Se a resposta bate com uma opção da pergunta que estava no ar,
     volta para ela e segue. Só por NOME: número solto continua sendo do follow-up (os botões dele são 1/2/3). */
  if (s && s.step === "pausado_followup" && /^contratar_/.test(s.stepAnterior || "") && s._contratar && s._contratar.orc
      && t && !/^\d{1,2}$/.test(t) && !clientePediuParar(t)) {
    const rot = rotulosDaPerguntaContratar(s, s.stepAnterior);
    if (rot.length && lerEscolha(t, rot) >= 0) {
      console.log(`↩️ ${chatId} respondeu a pergunta de contratar depois do follow-up ("${t}"): retomando em ${s.stepAnterior}.`);
      s.step = s.stepAnterior;
      s.avisouOperadorFollowup = false;
    }
  }

  // respostas às perguntas da conversa de contratação
  if (s && /^contratar_/.test(s.step || "")) {
    if (s.step === "contratar_escolher" && Array.isArray(s._contratarOpcoes)) {
      const orc = s._contratarOpcoes[lerEscolha(t, s._contratarOpcoes.map(o => "nº " + o.id))];
      return orc ? iniciarConversaContratar(chatId, orc) : concluirQueroContratar(chatId, null, true, t);
    }
    const c = s._contratar;
    if (!c) return false;
    const o = c.orc;
    const naoEntendi = async () => {   // repete a pergunta uma vez, depois a equipe assume
      c.erros = (c.erros || 0) + 1;
      if (c.erros >= 2) return concluirQueroContratar(chatId, o, true, t);
      await sendText(chatId, "Não entendi 😅 Responda com o número da opção, por favor.");
      await perguntarProximoContratar(chatId);
      return true;
    };
    if (s.step === "contratar_confirmar") {
      const n = normalizarParaBusca(t);
      /* 14/11/2026 (ChatGPT, teste do Mario no 688): "quero contratar" DE NOVO na confirmação não reinicia
         nem vira "quero mudar algo". Pergunta Confirmar x Alterar, guardando o que já foi escolhido. */
      if (c._confirmarOuAlterar) {
        c._confirmarOuAlterar = false;
        if (t === "1" || /^(sim|confirm)/.test(n)) return concluirQueroContratar(chatId, o, false);
        if (t === "2" || /^(alter|mudar|trocar|corrigir)/.test(n)) {
          // refaz as escolhas do MESMO orçamento, do começo
          s._contratar = { orc: o, opcao: "", pacote: "", horas: 0, pagto: "" };
          await sendText(chatId, "Sem problemas! Vamos refazer a sua escolha. 😊");
          await perguntarProximoContratar(chatId);
          return true;
        }
      }
      if (clienteQuerFechar(t) || soFechado(t)) {
        c._confirmarOuAlterar = true;
        await sendButtonList(chatId, `Sua escolha já está pronta:\n\n${resumoEscolhas(c)}\n\nO que você prefere?`,
          [{ id: "1", label: "Confirmar minha escolha" }, { id: "2", label: "Alterar minha escolha" }]);
        return true;
      }
      if (t === "1" || /^sim\b|^esta certo|^isso\b|^confirm/.test(n)) return concluirQueroContratar(chatId, o, false);
      return concluirQueroContratar(chatId, o, true, t === "2" ? "" : t);
    }
    if (s.step === "contratar_foto") {
      const i = lerEscolha(t, c._rotFoto || []);
      if (i < 0) return naoEntendi();
      const fotos = servicosDoOrc(o).filter(x => FOTO_IMPRESSA.includes(x.slug));
      c.foto = i < fotos.length ? fotos[i].slug : "";
      c.opcao = c.foto && (o.opcoes || []).some(x => x.slug === c.foto) ? c.foto : "";
      c.fotoDecidida = true;
    } else if (s.step === "contratar_mais") {
      if (ehSim(t)) c.servicos = [c.foto].concat(c._cand).filter(Boolean);
      else if (ehNao(t)) c.servicos = [c.foto].filter(Boolean);
      else return naoEntendi();
    } else if (s.step === "contratar_servicos") {
      const idx = lerVarias(t, c._rotServ || [], (c._rotServ || []).length - 1);
      if (!idx.length) return naoEntendi();
      c.servicos = [c.foto].filter(Boolean).concat(idx.map(i => c._cand[i]));
    } else if (s.step === "contratar_pacote_srv") {
      const lista = (o.pacotes_servico || {})[c._pacAtual] || [];
      const i = lerEscolha(t, lista);
      if (i < 0) return naoEntendi();
      c.pacotes = c.pacotes || {};
      c.pacotes[c._pacAtual] = lista[i];
    } else if (s.step === "contratar_guestbook") {
      if (ehSim(t)) c.guestbook = true;
      else if (ehNao(t)) c.guestbook = false;
      else return naoEntendi();
    } else {
      const mapa = {
        contratar_opcao:     [(o.opcoes || []).map(x => x.servico), i => { c.opcao = o.opcoes[i].slug; }],
        contratar_pacote:    [o.pacotes || [], i => { c.pacote = o.pacotes[i]; }],
        contratar_duracao:   [(o.duracoes || []).map(h => `${h} horas`), i => { c.horas = o.duracoes[i]; }],
        contratar_pagamento: [Object.values(o.pagamentos || {}), i => { c.pagto = Object.keys(o.pagamentos)[i]; }],
      };
      const [rotulos, gravar] = mapa[s.step] || [null, null];
      if (!rotulos) return false;
      // pagamento: aceita também os rótulos curtos do botão
      const CURTO = { pix_avista: "PIX à vista", pix_parcelado: "PIX parcelado", cartao: "Cartão em até 10x" };
      let i = lerEscolha(t, rotulos);
      if (i < 0 && s.step === "contratar_pagamento") i = lerEscolha(t, Object.keys(o.pagamentos || {}).map(k => CURTO[k] || o.pagamentos[k]));
      if (i < 0) return naoEntendi();
      gravar(i);
    }
    c.erros = 0;
    await perguntarProximoContratar(chatId);
    return true;
  }

  // "Fechado!" sozinho = "combinado": só conta fora das perguntas do orçamento (lá pode ser só um "ok")
  const fechadoSolto = soFechado(t) && !(s && passoDeColetaDoOrcamento(s));
  if (!opc.forcar && !clienteQuerFechar(t) && !fechadoSolto) return false;

  const numero = numeroDoOrcamento(t);
  const r = await buscarOrcamentosDoCliente(chatId, numero);
  if (!r || r.ativo !== true) return false;   // PhotoMusic Pro sem a chave: fluxo de sempre

  const todos = Array.isArray(r.orcamentos) ? r.orcamentos : [];
  /* 14/11/2026 (teste do Mario, orçamento 712): orçamento que JÁ VIROU EVENTO não é oferecido de novo para contratar.
     O site marca `evento` em cada orçamento (site antigo sem a marca = todos abertos, como antes). */
  /* 09/12/2026 (caso Vilma): a lista tem só o que o cliente RECEBEU e sem versões iguais. */
  const lista = orcamentosParaContratar(todos.filter(o => !o.evento), numero);
  const jaContratados = todos.filter(o => o.evento);
  const citadoContratado = numero ? jaContratados.find(o => o.id === numero) : null;
  if (citadoContratado || (!lista.length && jaContratados.length)) {
    const nums = (citadoContratado ? [citadoContratado] : jaContratados).map(o => "nº " + o.id);
    await sendText(chatId, `Que bom! ❤️ ${nums.length > 1 ? "Os seus orçamentos " + nums.join(" e ") + " já estão" : "O seu orçamento " + nums[0] + " já está"} ` +
      "com a nossa equipe para a contratação. ✅ O próximo passo é o formulário do contrato que te enviamos por aqui. " +
      "Se quiser contratar outro orçamento, é só me dizer o número. 😊");
    try {
      const c = citadoContratado || jaContratados[0];
      await sendText(OPERADOR_TELEFONE_ID, `🔁 *Cliente pediu de novo para contratar*\n📱 ${chatId}\nOrçamento ${nums.join(", ")}: já tem evento (nada foi duplicado).` +
        (c.evento_link ? `\n\n📅 Conferir o evento:\n${c.evento_link}` : ""));
    } catch (e) { console.warn(`⚠️ aviso operador (contratar de novo): ${e.message}`); }
    return true;
  }
  let orc = numero ? lista.find(o => o.id === numero) : null;
  if (!orc && lista.length === 1) orc = lista[0];

  if (!orc && lista.length > 1) {
    const sess = sessions[chatId] || sessaoAguardandoOperador(chatId, true);
    if (!/^contratar_/.test(sess.step || "")) sess.stepAntesContratar = sess.step;
    sess.step = "contratar_escolher";
    sess._contratarOpcoes = lista.slice(0, 3);
    await sendButtonList(chatId,
      "Que ótimo! ❤️ Encontrei mais de um orçamento seu. Qual você quer contratar?\n\n" +
      sess._contratarOpcoes.map((o, i) => `*${i + 1}*) ${resumoOrcamento(o)}`).join("\n\n"),
      sess._contratarOpcoes.map((o, i) => ({ id: String(i + 1), label: rotuloBotao(o) })));
    return true;
  }
  if (orc) return iniciarConversaContratar(chatId, orc);

  // Nenhum orçamento neste telefone (ou o nº citado é de outro telefone): a equipe assume.
  sessaoAguardandoOperador(chatId, true);
  avisarLeadRespondeu(chatId, t, { semAvisoOperador: true, forcarContratar: true });
  await sendText(chatId, "Que ótimo! ❤️ Já avisei a nossa equipe, que fala com você por aqui para seguir com a contratação. 🙌");
  try {
    await sendText(OPERADOR_TELEFONE_ID, `🟢 *Cliente quer CONTRATAR!*\n\n📱 ${chatId}\n\n` +
      (r.numero_de_outro_telefone ? `Citou o orçamento nº ${numero}, que foi feito em OUTRO telefone. Confira antes de criar o evento.`
                                  : "Não achei orçamento deste telefone no sistema.") +
      "\n\nO lead foi para *Negociando* e o follow-up está pausado.");
  } catch (e) { console.warn(`⚠️ aviso operador (contratar): ${e.message}`); }
  return true;
}

// Operadores autorizados a enviar comandos (além da própria linha do bot,
// reconhecida por fromMe). Funciona no privado e em grupos.
// Para adicionar/remover, edite este mapa (número → nome).
const OPERADORES = {
  // Linha do operador (a mesma de OPERADOR_TELEFONE_ID, salva como "Foto Cabine").
  // Estava SÓ como destino das confirmações e não era aceita para ENVIAR comando —
  // por isso comandos mandados dela eram ignorados, sem resposta nenhuma.
  "21964428172": "Operador PhotoMusic",
  "21967082501": "Mario Nazeanze",
  "21982192443": "Adriana Mendonça",
  "21976020039": "Adriana Mendonça",
};
const OPERADORES_AUTORIZADOS = Object.keys(OPERADORES).map(normalizarNumero);

function ehNumeroAutorizado(numero) {
  const n = normalizarNumero(numero);
  return !!n && OPERADORES_AUTORIZADOS.includes(n);
}

// Nome amigável de quem enviou o comando (para o resumo do operador)
function nomeOperador(numero) {
  const n = normalizarNumero(numero);
  if (!n) return "operador";
  for (const [k, v] of Object.entries(OPERADORES)) {
    if (normalizarNumero(k) === n) return v;
  }
  if (n === normalizarNumero(OPERADOR_TELEFONE_ID)) return "PhotoMusic (linha)";
  return n;
}

const comandosServicos = {
  "#fotocabine": 1,
  "#totemfotografico": 2,
  // 🚧 EM TESTE — Totem Retrô. Id 13 é o mesmo do PhotoMusic Pro de propósito,
  // para o link do orçamento casar com o serviço lá. Ainda fora do menu.
  "#totemretro": 13,
  "#plataforma360": 3,
  "#fotopaparazzi": 4,
  "#fotolembranca": 5,
  "#fotografia": 6,
  "#somdj": 7,
  "#iluminacao": 8
};

/**
 * Texto da celebração para os resumos.
 *
 * 🚨 "Outros" (9) é o único caso em que o bot PEDE uma descrição ("descreva o
 * que você vai celebrar") e guarda em `orcamento.celebracao`. Os resumos
 * imprimiam só `celebracoes[id]`, ou seja a palavra "Outros", e a descrição que
 * o cliente digitou não aparecia em lugar nenhum. (Mario, 18/08/2026.)
 *
 * Nas outras 8 celebrações `orcamento.celebracao` é o próprio rótulo da tabela,
 * então não há o que acrescentar.
 */
function textoCelebracao(orc) {
  const o     = orc || {};
  const id    = o.celebracaoId;
  const rotulo = celebracoes[id];
  const descr = String(o.celebracao || "").trim();

  if (!rotulo) return descr || "Não especificada";
  if (id !== 9 || descr === "" || descr.toLowerCase() === rotulo.toLowerCase()) return rotulo;

  return `${rotulo}: ${descr}`;
}

const celebracoes = {
  1: "Aniversário de 15 anos",
  2: "Casamento",
  3: "Aniversário Infantil",
  4: "Aniversário Adolescente",
  5: "Aniversário Adulto",
  6: "Bodas",
  7: "Formatura",
  8: "Evento Corporativo",
  9: "Outros"
};

// Mensagem de boas-vindas dividida em 3 bolhas para maior impacto
const mensagemBoasVindas1 =
  "*Olá! Seja bem-vindo(a) à PhotoMusic Produções!* 🎉🎊😍\n" +
  "*É um prazer falar com você!*";

// Abertura em 3 tempos (2026-07-15, pedido do Mario): primeiro QUEM somos,
// depois o COMPROMISSO, e só então a prova social. A nota do Google deixa de
// ser um anúncio solto e vira a CONSEQUÊNCIA do jeito de atender ("por isso").
// O número de avaliações vem do campo da Empresa no WordPress (utils/avaliacoes.js).
const mensagemBoasVindas2a =
  "*Somos uma família que atende famílias* ❤️";

const mensagemBoasVindas2b =
  "*Temos um compromisso com o atendimento aos nossos clientes e a cada convidado do seu evento.*";

const mensagemBoasVindas2 = () =>
  "⭐⭐⭐⭐⭐\n" +
  "*Por isso somos a empresa de experiências fotográficas mais bem avaliada do Brasil, com mais de " + avaliacoesTexto() + " avaliações 5 estrelas e 15 anos transformando eventos em memórias inesquecíveis.*";

const mensagemBoasVindas3 =
  "*Como posso te ajudar hoje?*\n\n" +
  "Por favor, escolha a opção que melhor descreve o motivo do seu contato: *(Digite somente número)*\n" +
  "*1* - Solicitar um orçamento\n" +
  "*2* - Fotografia 1ª Eucaristia\n" +
  "*3* - Estou em processo de contratação\n" +
  "*4* - Tenho um serviço contratado e preciso de suporte\n" +
  "*5* - Outros assuntos\n" +
  "*6* - Não sou cliente, mas preciso falar com você\n" +
  "*7* - Estou em um evento e desejo baixar minha foto";

/* ======================================================
   AVISO DE OPÇÃO INVÁLIDA NO MENU INICIAL (Mario, 04/09/2026)
   ======================================================
   🚨 Antes, mensagem sem número REENVIAVA o menu de boas-vindas inteiro. Como
   o bot responde uma mensagem por vez, o cliente que mandava duas seguidas
   ("oi boa noite" + "qual valor") recebia o MESMO menu duas vezes, uma para
   cada mensagem. Repetir a mesma coisa não avisa nada a ninguém, e ainda
   empurra o número na direção do anti-loop do menu (MENU_MAX_REPETICOES).

   O certo é o mesmo tratamento das outras respostas inválidas do fluxo: dizer
   que não entendeu e dizer o que digitar. A lista sai do LABELS_MENU, a mesma
   fonte do menu de verdade, então as duas nunca discordam.
*/
/* ======================================================
   RETOMADA DEPOIS DO "SIM, QUERO" (Mario, 05/09/2026)
   ======================================================
   🚨 Quem recebeu os orçamentos SEM nunca ter interagido não tem "de onde
   parar": o passo guardado é o menu de entrada (`aguardando_opcao`, que nem
   está no PERGUNTA_POR_PASSO do job) e a pergunta guardada é vazia. O bot
   dizia "vamos continuar de onde paramos" e ficava MUDO, e ainda devolvia o
   cliente para o menu de entrada logo depois de ele dizer que queria o
   orçamento personalizado. Caso real relatado pelo Mario.

   Para quem parou no meio de verdade, a ordem de preferência da pergunta é a
   mesma do job: a pergunta guardada na hora do envio e, se faltar, a última
   pergunta não respondida da sessão. Sem nenhuma das duas, recomeça pelo
   nome: os dados já ditos continuam em `session.orcamento`, e perguntar de
   novo é sempre melhor do que o bot emudecer.

   Passos que NÃO são retomada (todos levam ao começo do questionário): menu de
   entrada, o próprio convite, e os finais de atendimento.
*/
const PASSOS_SEM_RETOMADA = [
  "aguardando_opcao", "confirmar_opcao_menu", "lembrete_retomar",
  "finalizado", "aguardando_retorno", "pausado_fluxo", "pausado_followup"
];
const PERGUNTA_NOME = "Qual o seu nome?";

/* A abertura DIZ POR QUE estamos perguntando (pedido do Mario, 05/09/2026):
   o cliente acabou de receber um orçamento pronto, então precisa entender que
   as perguntas existem para o valor sair sob medida para o evento DELE, e não
   porque o bot quer enrolar. Tom carinhoso, coração sempre vermelho. */
const ABERTURA_DO_ZERO =
  "Que bom! ❤️\n\n" +
  "Para eu preparar um orçamento *feito para o seu evento*, preciso de algumas " +
  "informações. São perguntas rapidinhas, prometo! 😊";

const ABERTURA_CONTINUAR =
  "Que bom! ❤️\n\n" +
  "Vamos continuar de onde paramos. Faltam só algumas informações para eu " +
  "preparar o seu orçamento *personalizado*. 😊";

function resolverRetomada(session) {
  const s = session || {};
  const passo = s.lembreteRetomarStep;

  if (!passo || PASSOS_SEM_RETOMADA.includes(passo)) {
    return { passo: "orcamento_nome", pergunta: PERGUNTA_NOME, doZero: true,
             abertura: ABERTURA_DO_ZERO };
  }

  const pergunta =
    (s.lembreteRetomarPergunta && String(s.lembreteRetomarPergunta).trim()) ||
    (s.ultimaPerguntaNaoRespondida && String(s.ultimaPerguntaNaoRespondida).trim()) ||
    "";

  if (!pergunta) {
    return { passo: "orcamento_nome", pergunta: PERGUNTA_NOME, doZero: true,
             abertura: ABERTURA_DO_ZERO };
  }

  return { passo, pergunta, doZero: false, abertura: ABERTURA_CONTINUAR };
}

/**
 * Responde ao carinho e NÃO empurra funil. Uma vez a cada 6h, para o caso de
 * a pessoa mandar três corações seguidos.
 */
async function responderCarinho(chatId, session, motivo) {
  const agora = Date.now();
  if (session.carinhoRespondidoEm && (agora - session.carinhoRespondidoEm) < 6 * 3600 * 1000) {
    console.log(`❤️ [carinho] ${chatId}: ${motivo} - já agradeci há pouco, fico quieto.`);
    return;
  }
  session.carinhoRespondidoEm = agora;
  console.log(`❤️ [carinho] ${chatId}: ${motivo} - agradeço sem abrir o menu.`);
  await sendTyping(chatId);
  await sendText(chatId, respostaAoCarinho(nomeDaComemorativa(chatId)));
}

function avisoOpcaoInvalidaMenu() {
  return "⚠ Opção inválida! Por favor, escolha uma opção válida (*Digite somente o número*):\n\n" +
    Object.keys(LABELS_MENU).map(k => `*${k}* - ${LABELS_MENU[k]}`).join("\n");
}

// Rótulos curtos de cada opção do menu — usados na tela de confirmação
// (evita o erro de digitar a opção errada e já entrar no fluxo errado).
const LABELS_MENU = {
  "1": "Solicitar um orçamento",
  "2": "Fotografia 1ª Eucaristia",
  "3": "Estou em processo de contratação",
  "4": "Tenho um serviço contratado e preciso de suporte",
  "5": "Outros assuntos",
  "6": "Não sou cliente, mas preciso falar com você",
  "7": "Baixar minha foto do evento"
};

  // FOTOGRAFIA 1ª EUCARISTIA — dados em services/eucaristia.js

// ======================================================
// FUNÇÕES AUXILIARES
// ======================================================
/* ======================================================
   💬 RAPHA, CONVERSAO (12/11/2026)
   ====================================================== */
/** Depois do nome: apresentacao curta e os servicos. Se o servico ja e conhecido
 *  (citado na 1a mensagem, catalogo ou site), NAO pergunta de novo: vai direto
 *  confirmar (com trocar/adicionar/remover). */
async function seguirParaServicos(chatId, session) {
  await sendTyping(chatId);
  await sendText(chatId, `*${session.orcamento.nome}*, somos uma família que atende famílias ❤️`);
  await sendTyping(chatId);
  await sendText(chatId, "Temos o compromisso de atender aos nossos clientes e a cada convidado do seu evento, com muito amor, carinho e atenção.");
  await sendTyping(chatId);
  await sendText(chatId, "A *PhotoMusic Produções* está há 15 anos transformando eventos em memórias inesquecíveis.");
  const ja = session.orcamento && session.orcamento.servicosPrevios;
  if (Array.isArray(ja) && ja.length > 0) {
    /* 13/11/2026 (Mario): servico dito pelo NOME, com clareza, nao precisa confirmar. A confirmacao fica so para o que veio
       por NUMERO do menu ou por interpretacao da IA. */
    if (session.orcamento.servicosPorNome) { await seguirParaCelebracao(chatId, session); return; }
    await mostrarConfirmacaoServicos(chatId, session);
    return;
  }
  session.step = "orcamento_servicos_previa";
  await perguntarServicosPrevia(chatId, session);
}

/* ======================================================
   💬 RAPHA, ATENDIMENTO POR PERFIL + CLIENTE QUE VOLTA (12/11/2026, NAZ)
   ======================================================
   Perfil: festa/evento pessoal (social), empresa ou agencia. Empresa e agencia
   nao veem o menu de celebracoes (e sempre Evento Corporativo) e informam o nome
   da empresa/agencia. Quem volta confirma ou corrige nome+perfil+empresa em UMA
   pergunta, sem recomecar. Preco, data e disponibilidade seguem no PhotoMusic Pro. */
const NOMES_PERFIL = { social: "Festa ou evento pessoal", empresa: "Empresa", agencia: "Agência de eventos" };

function perfilDaResposta(texto) {
  const t = normalizarParaBusca(String(texto || "")).trim();
  if (/^1$/.test(t) || /(festa|pessoal|particular|casamento|aniversario|familia|formatura|social)/.test(t)) return "social";
  if (/^2$/.test(t) || /(empresa|corporativ|cnpj|institucional)/.test(t)) return "empresa";
  if (/^3$/.test(t) || /(agencia|produtora|cerimonial|assessoria)/.test(t)) return "agencia";
  return null;
}

/** Guarda o que vale para o PROXIMO pedido do mesmo cliente (nunca data, hora ou local). */
function lembrarCliente(session) {
  const o = session && session.orcamento;
  if (!o || !o.nome || !o.perfil) return;
  session.clienteConhecido = {
    nome: o.nome,
    perfil: o.perfil,
    empresa: o.empresa || "",
    ondeEncontrou: o.ondeEncontrou || (session.clienteConhecido && session.clienteConhecido.ondeEncontrou) || "",
    atualizadoEm: Date.now(),
  };
}

async function perguntarPerfil(chatId, session) {
  session.step = "orcamento_perfil";
  const txt = `Obrigado, *${session.orcamento.nome}*! ❤️ Para eu te atender do jeito certo: o orçamento é para quem?`;
  await sendTyping(chatId);
  await sendButtonList(chatId, txt, [
    { id: "1", label: "Festa / evento" },
    { id: "2", label: "Empresa" },
    { id: "3", label: "Agência de eventos" },
  ]);
  session.ultimaPerguntaNaoRespondida = txt + "\n*1* - Festa ou evento pessoal\n*2* - Empresa\n*3* - Agência de eventos";
}

/** Depois do nome: se o perfil ja e conhecido (IA ou cadastro anterior), pula a pergunta. */
async function seguirDepoisDoNome(chatId, session) {
  if (session.orcamento.perfil) { await seguirParaServicos(chatId, session); return; }
  await perguntarPerfil(chatId, session);
}

/** Depois dos servicos: social ve o menu de celebracoes; empresa/agencia vao direto para o corporativo. */
/* Celebração já sabida (dita em texto livre ou pela idade): anota, abençoa e segue para os convidados. */
async function anotarCelebracao(chatId, session, op, idade, anosCasamento) {
  session.orcamento.celebracao = celebracoes[op];
  session.orcamento.celebracaoId = op;
  const dlA = session.dadosLivres || {};
  if (dlA.anivGenero && !session.orcamento.anivGenero) session.orcamento.anivGenero = dlA.anivGenero;
  if (dlA.anivQuem && !session.orcamento.anivQuem) session.orcamento.anivQuem = dlA.anivQuem;
  if (dlA.idadesTexto && !session.orcamento.idadesTexto) { session.orcamento.idadesTexto = dlA.idadesTexto; idade = null; }
  if (op === 6 && anosCasamento) session.orcamento.anosCasamento = anosCasamento;
  else if (idade) session.orcamento.idadeCelebrada = idade;
  await sendTyping(chatId);
  await sendText(chatId, `Anotei: *${celebracoes[op]}*${op === 6 && anosCasamento ? " (" + anosCasamento + " anos de casamento)" : idade ? " (" + idade + " anos)" : ""}! 🎉`);
  if (await perguntarAnosBodas(chatId, session)) return;
  if (await perguntarInfoAniversario(chatId, session)) return;
  await abrirColetaDoEvento(chatId, session);
  await perguntarConvidados(chatId, session, "Quantos convidados?");
}

/* 🎂 ANIVERSÁRIOS (14/11/2026, Mario + ChatGPT): uma pergunta OPCIONAL para o acolhimento ficar pessoal.
   Infantil/Adolescente: menino ou menina + idade. Adulto: só "seu ou de outra pessoa" (NUNCA a idade).
   Não pergunta se o cliente já pediu o preço, se já contou (idade, filho/filha, "meu aniversário") ou se já perguntou.
   true = perguntou. */
async function perguntarInfoAniversario(chatId, session) {
  const o = session.orcamento || {};
  const id = Number(o.celebracaoId);
  if (![3, 4, 5].includes(id) || o.anivPerguntado || o.preliminarEnviadoEm) return false;
  if (id !== 5 && (o.idadeCelebrada || o.idadesTexto)) return false;   // a idade já veio (com ou sem menino/menina): não insiste
  if (id === 5 && o.anivQuem) return false;
  o.anivPerguntado = true;
  session.step = "orcamento_aniv_info";
  if (id === 5) {
    await sendTyping(chatId);
    await sendButtonList(chatId, PERGUNTA_ANIVERSARIO_ADULTO, [{ id: "1", label: "É o meu" }, { id: "2", label: "De outra pessoa" }]);
    session.ultimaPerguntaNaoRespondida = PERGUNTA_ANIVERSARIO_ADULTO + "\n*1* - É o meu\n*2* - De outra pessoa";
    return true;
  }
  await enviarPerguntaESalvar(chatId, session, PERGUNTA_ANIVERSARIO_CRIANCA);
  return true;
}

/* 💍 Bodas sem os anos: pergunta UMA vez (opcional - resposta sem número segue normal). Não pergunta se o
   cliente já pediu o preço (nada de pergunta a mais antes do valor). true = perguntou. */
async function perguntarAnosBodas(chatId, session) {
  const o = session.orcamento || {};
  if (Number(o.celebracaoId) !== 6 || o.anosCasamento || o.anosBodasPerguntado || o.preliminarEnviadoEm) return false;
  o.anosBodasPerguntado = true;
  session.step = "orcamento_bodas_anos";
  await enviarPerguntaESalvar(chatId, session, PERGUNTA_ANOS_BODAS);
  return true;
}

async function seguirParaCelebracao(chatId, session) {
  const perfil = session.orcamento.perfil || "social";
  const dlC = session.dadosLivres || {};
  if (perfil === "social" && dlC.celebracaoId && dlC.celebracaoId !== 8 && !dlC.celebracaoUsada) {
    // 🎉 13/11/2026: ela já disse o que vai celebrar - anota e segue, sem a lista de celebrações
    dlC.celebracaoUsada = true;
    await anotarCelebracao(chatId, session, Number(dlC.celebracaoId), dlC.celebracaoIdade, dlC.celebracaoAnosCasamento);
    return;
  }
  if (perfil === "social" && dlC.celebracaoPerguntarIdade && !dlC.idadePerguntada) {
    // 🎂 Mario, 13/11/2026: "aniversário da minha filha" sem idade -> pergunta a idade (classifica sozinho)
    dlC.idadePerguntada = true;
    session.step = "orcamento_celebracao_idade";
    await enviarPerguntaESalvar(chatId, session, `Que alegria! 🎉 Quantos anos ${pronomeParente(dlC.celebracaoPerguntarIdade)} vai completar? (*Digite só o número*)`);
    return;
  }
  if (perfil === "social") {
    session.step = "orcamento_celebracao";
    await sendTyping(chatId);
    await sendOptionList(
      chatId,
      "Perfeito! Agora me conta: o que vai celebrar?",
      CELEBRACOES.map(c => ({ id: String(c.id), title: c.label })),
      { title: "Celebrações", buttonLabel: "Ver opções" }
    );
    return;
  }
  session.orcamento.celebracao = celebracoes[8];
  session.orcamento.celebracaoId = 8;
  await abrirColetaDoEvento(chatId, session);
  if (session.orcamento.reusoConfirmado && session.orcamento.empresa) {
    session.step = "orcamento_convidados";
    await enviarPerguntaESalvar(chatId, session, "Quantos convidados? (*Digite somente número*)");
    return;
  }
  session.step = "orcamento_empresa";
  await enviarPerguntaESalvar(chatId, session, perfil === "agencia"
    ? "Qual o *nome da agência*? (se já souber, pode dizer também a empresa do seu cliente; para não informar, digite *pular*)"
    : "Qual o *nome da empresa*? (se preferir não informar, digite *pular*)");
}

/* 🎯 ORÇAMENTO COMPLETO = PARTE PARA A CONTRATAÇÃO (09/12/2026, caso Rafael, Casamento 19/12).
   O Rafael recebeu o orçamento com TODOS os dados do evento, voltou no dia seguinte e o bot repetiu detalhes, e-mail e
   aniversário; a pergunta dele ("vocês têm a data 19/12?") virou "detalhes do evento"; "não quero corrigir mais nada" deu
   "digite os números"; e o orçamento foi reenviado. Regra: dados essenciais completos + orçamento já entregue = as
   perguntas extras NÃO voltam e o foco é fechar. */
async function seguirParaContratar(chatId, session, abertura) {
  const orc = session.orcamento = session.orcamento || {};
  orc.situacao = "definitivo";
  orc.perguntasExtrasDispensadas = true;
  session.lembreteRetomarStep = null;
  session.correcaoFila = null;
  session.correcaoAtual = null;
  const nome = orc.nome ? primeiroNomeComposto(orc.nome) : "";
  await sendTyping(chatId);
  await sendText(chatId, abertura || `Perfeito${nome ? ", *" + nome + "*" : ""}! ❤️ Os dados do seu evento já estão no orçamento que te enviei, então não precisa responder mais nada.`);
  await sendTyping(chatId);
  await sendText(chatId, "Para garantir a sua data, é só me dizer o *serviço*, o *pacote* e a *forma de pagamento* que eu envio o link do formulário para gerar o contrato. 😊");
  await perguntarPosOrcamento(chatId, session, "Se preferir, é só escolher uma opção:");
}

/** "não quero corrigir mais nada", "tudo certo", "já passei todos os detalhes", "não" -> não há mais o que informar. */
function querSeguirSemCorrigir(texto) {
  const t = normalizarParaBusca(String(texto || ""));
  if (!t || t.length > 80) return false;
  return /^(nao|n|nada|nenhum|nenhuma|tudo certo|ta certo|esta certo|ta tudo certo|esta tudo certo|so isso|e so isso|sem mais)\b/.test(t)
      || /\b(nao|nada)\b.*\b(corrigir|mudar|alterar|ajustar|acrescentar|adicionar)\b/.test(t)
      || /\bja\s+(passei|informei|mandei|falei|enviei|disse)\b/.test(t);
}

/** Pergunta de disponibilidade em qualquer passo: usa a data do texto ou a do orçamento; sem agenda, a equipe confirma. */
async function responderDisponibilidadeDoOrcamento(chatId, session, texto) {
  const orc = session.orcamento || {};
  const ids = (Array.isArray(orc.servicosPrevios) && orc.servicosPrevios.length ? orc.servicosPrevios : (orc.servicosEnviados || []));
  const nomes = ids.map(id => SERVICOS_NOMES[id]).filter(Boolean).join(" e ");
  let ok = await responderDisponibilidade(chatId, session, texto, { semConvite: true });
  if (!ok && orc.data) ok = await responderDisponibilidade(chatId, session, `tem disponibilidade dia ${orc.data} ${nomes}`, { semConvite: true });
  if (!ok) {
    await sendTyping(chatId);
    await sendText(chatId, "Vou pedir para a nossa equipe confirmar a disponibilidade da sua data e te responder por aqui. 🙏");
    try { await sendText(OPERADOR_TELEFONE_ID, `📅 *Confirmar disponibilidade* - ${chatId}\nData: *${orc.data ? valorCampoResumo(orc, "data") : "(não informada)"}*\nServiços: ${nomes || "(não informados)"}\n\n"${String(texto || "").slice(0, 300)}"\n\nO cliente perguntou e a agenda não respondeu sozinha.`); }
    catch (e) { console.warn(`⚠️ aviso de disponibilidade ao operador: ${e.message}`); }
  }
  return true;
}

async function perguntarDetalhes(chatId, session) {
  session.step = "orcamento_detalhes";
  await sendTyping(chatId);
  await sendButtonList(
    chatId,
    "Deseja informar mais detalhes do seu evento?",
    [{ id: "1", label: "Sim" }, { id: "2", label: "Não" }]
  );
  session.ultimaPerguntaNaoRespondida = "Deseja informar mais detalhes do seu evento?\n*1* - Sim\n*2* - Não";
}

/** Cliente que volta: o NOME guardado fica e a pergunta já é o perfil (13/11/2026, teste do Mario).
    Antes era "Posso usar esses dados? 1 Sim / 2 Corrigir" e o "Corrigir" pedia o nome de novo
    mesmo quando a pessoa só queria trocar o tipo. Data, horário e local de eventos antigos NUNCA
    são reaproveitados aqui (só nome, perfil e empresa). */
const OPCOES_REUSO = [
  { id: "1", label: "Festa ou evento pessoal" },
  { id: "2", label: "Empresa" },
  { id: "3", label: "Agência de eventos" },
  { id: "4", label: "Corrigir meu nome" },
];
async function oferecerReuso(chatId, session) {
  const c = session.clienteConhecido;
  session.step = "orcamento_reuso";
  const primeiro = primeiroNomeComposto(c.nome || "");
  const ultimo = c.perfil
    ? `\n• Último atendimento: ${(c.perfil === "social" || !c.empresa) ? NOMES_PERFIL[c.perfil] : `${NOMES_PERFIL[c.perfil]} (${c.empresa})`}`
    : "";
  const txt = `Que bom ter você de volta, *${primeiro || c.nome}*! ❤️\n\nEncontrei seus dados cadastrados:\n• Nome: ${c.nome}${ultimo}\n\nO novo orçamento será para quem?`;
  await sendTyping(chatId);
  await sendOptionList(chatId, txt, OPCOES_REUSO);
  session.ultimaPerguntaNaoRespondida = txt + "\n" + OPCOES_REUSO.map(o => `*${o.id}* - ${o.label}`).join("\n");
}

/* 🤖 IA: extrair da mensagem livre (desligada por padrao: IA_EXTRACAO=1). So ENTENDE;
   qualquer falha devolve null e o fluxo tradicional segue. */
let _extratorIA = null;
async function extrairDaMensagemLivre(texto) {
  try {
    if (!_extratorIA) _extratorIA = criarExtratorIA({ servicos: SERVICOS_NOMES });
    return await _extratorIA.extrair(texto);
  } catch (e) {
    console.warn(`⚠️ IA extração: ${e.message}`);
    return null;
  }
}

/* 📌 DATA E LOCAL DITOS EM TEXTO LIVRE (13/11/2026, caso do teste do Mario 02h19): "tem vaga para o dia 27 de novembro? ... Ilha do governador".
   O bot guarda o que o cliente ja disse (data validada pelo parsearDataFlex; bairro conferido na tabela do plugin/Google) e,
   quando chega a pergunta, so CONFIRMA com 1 toque em vez de perguntar de novo. Nunca assume: o cliente confirma ou corrige. */
async function guardarDadosLivres(session, texto) {
  try {
    if (!session || !["aguardando_opcao", "confirmar_opcao_menu"].includes(session.step)) return;
    const t = String(texto || "").trim();
    if (t.length < 12 || /^[\d\s]+$/.test(t)) return;
    const dl = session.dadosLivres = session.dadosLivres || {};
    if (!dl.data) {
      const cand = acharDataNoTexto(t);
      const f = cand ? parsearDataFlex(cand) : null;
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
      if (f && f.date >= hoje) dl.data = f.str;
    }
    if (!dl.bairro) {
      const achados = await Promise.all(candidatosLocal(t).slice(0, 3).map(c => inferirCidadePorBairro(c)));
      const p = achados.find(Boolean);
      if (p) { dl.bairro = p.bairro; dl.cidade = p.cidade; dl.bairroDoTexto = !p.sugerido; }   // 30/11: so o da TABELA entra sozinho no preliminar
    }
    if (dl.data || dl.bairro) console.log(`📌 [dados livres] ${JSON.stringify({ data: dl.data, bairro: dl.bairro, cidade: dl.cidade })}`);
  } catch (e) { console.warn(`⚠️ dados livres: ${e.message}`); }
}

/* 👥 CONVIDADOS DITOS ANTES DA PERGUNTA (13/11/2026, caso Sheila): "Evento aproximadamente 59 pessoas" chegou na
   confirmacao do servico e o bot ignorou; depois perguntou os convidados de novo. Agora guarda (so com a palavra
   pessoas/convidados junto, para nunca confundir com resposta de opcao) e, na pergunta, so CONFIRMA com 1 toque. */
function guardarConvidadosLivres(session, texto) {
  try {
    if (!session || session.step === "orcamento_convidados" || session.step === "orcamento_convidados_confirmar") return null;
    if (session.orcamento && session.orcamento.convidados) return null;
    const t = normalizarParaBusca(String(texto || ""));
    if (!/\b\d{1,4}\s*(?:pessoas|convidados|convidado|pax|criancas|crianca|adultos|adulto)\b/.test(t)) return null;
    // so os trechos "N pessoas/criancas/adultos" (data, hora e idade da frase nao entram); varios = soma
    const partes = t.match(/\b\d{1,4}\s*(?:pessoas|convidados|convidado|pax|criancas|crianca|adultos|adulto)\b/g) || [];
    const n = partes.length > 1 ? convidadosDaResposta(partes.join(" e ")) : convidadosNaMensagem(texto) || convidadosDaResposta(partes[0] || "");
    if (!n) return null;
    const dl = session.dadosLivres = session.dadosLivres || {};
    if (dl.convidados === n) return null;
    dl.convidados = n;
    dl.convidadosUsado = false;
    console.log(`📌 [dados livres] convidados ${n}`);
    return n;
  } catch (e) { console.warn(`⚠️ convidados livres: ${e.message}`); return null; }
}

/* 🎉 CELEBRAÇÃO DITA EM TEXTO LIVRE (13/11/2026, caso real 18h36: "Aniversário da minha filha de 11 anos").
   Guarda e, na hora da pergunta, não pergunta: anota e segue (corrige no resumo final, como os outros dados). */
function guardarCelebracaoLivre(session, texto) {
  try {
    // 💍 casal que CONTOU que tem filhos: o acolhimento do casamento fala da família (nunca perguntado)
    if (session && contouQueTemFilhos(texto)) (session.dadosLivres = session.dadosLivres || {}).temFilhos = true;
    if (!session || ["orcamento_celebracao", "orcamento_celebracao_outros", "orcamento_bodas_anos", "orcamento_aniv_info", "orcamento_aniv_confirma"].includes(session.step)) return;
    if (session.orcamento && session.orcamento.celebracaoId) return;
    const c = celebracaoDoTexto(texto);
    if (!c) return;
    const dl = session.dadosLivres = session.dadosLivres || {};
    // 🎂 14/11/2026: "aniversário da minha filha", "meu aniversário" - aproveitados no acolhimento, nunca perguntados de novo
    const semAc = String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const gen = generoDoTexto(semAc);
    if (gen && !dl.anivGenero) dl.anivGenero = gen;
    if (/\bmeu (proprio )?aniversario\b/.test(semAc)) dl.anivQuem = "proprio";
    const varias = idadesDoTexto(semAc, true);
    if (varias) { dl.idadesTexto = varias; if (c.idade) c.idade = null; }   // nunca a mesma idade para os dois
    if (c.perguntarIdade) {   // "aniversário da minha filha" sem idade: pergunta a idade na hora da celebração
      if (!dl.celebracaoId) dl.celebracaoPerguntarIdade = c.perguntarIdade;
      return;
    }
    dl.celebracaoId = c.id;
    dl.celebracaoIdade = c.idade || null;
    dl.celebracaoAnosCasamento = c.anosCasamento || null;
    console.log(`📌 [dados livres] celebração ${c.id}${c.idade ? " (" + c.idade + " anos)" : ""}`);
  } catch (e) { console.warn(`⚠️ celebração livre: ${e.message}`); }
}

async function perguntarConvidados(chatId, session, textoPadrao) {
  const dl = session.dadosLivres;
  if (dl && dl.convidados && !dl.convidadosUsado) {
    dl.convidadosUsado = true;   // confirma UMA vez; se o cliente recusar, a pergunta normal segue
    session.step = "orcamento_convidados_confirmar";
    const perg = `Você comentou que são cerca de *${dl.convidados} convidados*. Está certo?`;
    await sendTyping(chatId);
    await sendButtonList(chatId, perg, [{ id: "1", label: "Sim, isso" }, { id: "2", label: "Outro número" }]);
    session.ultimaPerguntaNaoRespondida = perg + "\n*1* - Sim, isso\n*2* - Outro número";
    return;
  }
  session.step = "orcamento_convidados";
  await enviarPerguntaESalvar(chatId, session, textoPadrao);
}

/* Depois dos convidados: corporativo (8) e Outros (9) perguntam os DIAS antes da data. */
async function seguirAposConvidados(chatId, session) {
  const clbConv = session.orcamento.celebracaoId;
  if (clbConv === 8 || clbConv === 9) {
    session.step = "orcamento_dias";
    await enviarPerguntaESalvar(chatId, session, "Quantos dias de evento? *(Digite somente o número)*");
    return;
  }
  session.step = "orcamento_data";
  await perguntarDataEvento(chatId, session, "Qual a data do evento? (Ex: *01/02/2026* ou *9 de setembro*)");
}

/* 🎞️ TIRINHA = 3 SERVICOS (13/11/2026, caso Sheila "qual o preco da foto tirinha?"). Quando o cliente fala em
   tirinha e NAO disse qual dos tres, o bot mostra Foto Cabine, Totem Fotografico e Totem Retro e ele escolhe
   1, 2 ou os 3. Outro servico citado na mesma frase (ex.: 360) vai junto. Devolve true se assumiu a conversa. */
function textoEscolhaTirinha() {
  return "A *foto tirinha* sai em 3 serviços nossos 📸\n\n" + linhasEscolhaTirinha() +
    "\n\nQual você quer orçar? Para mais de um, digite os números juntos ou separados por vírgula (ex.: *13* ou *1,3*).";
}
/* 1, 2 e 3 = os servicos; 4 = todos (Mario, 13/11/2026). */
function linhasEscolhaTirinha() {
  return SERVICOS_TIRINHA.map((id, i) => `*${i + 1}* - ${SERVICOS_NOMES[id]}`).join("\n") + "\n*4* - *TODOS*";
}

async function tratarTirinha(chatId, session, texto, idsDetectados) {
  if (!mencionaTirinha(texto)) return false;
  const ids = Array.isArray(idsDetectados) ? idsDetectados : [];
  if (ids.some(id => SERVICOS_TIRINHA.includes(id))) return false;   // ja disse qual (ex.: "tirinha do totem retro")
  session.tirinhaExtras = ids.filter(id => SERVICOS_NOMES[id]);
  session.menuInicialEnviado = true;
  session.step = "escolher_tirinha";
  console.log(`🎞️ ${chatId} pediu tirinha: mostrando Cabine, Totem e Retro${session.tirinhaExtras.length ? " (+ " + session.tirinhaExtras.join(",") + ")" : ""}`);
  const prefT = prefixoApresentacao(session);   // 🤖 apresentação curta na 1a mensagem
  await enviarPerguntaESalvar(chatId, session, (prefT ? `${saudacaoPorHora()}! 😊 ${prefT}` : "") + textoEscolhaTirinha());
  return true;
}

/* ======================================================
   🔁 CLIENTE QUE VOLTA COM ORCAMENTO EM ABERTO (13/11/2026, NAZ, caso Luciana / orc. 415)
   ======================================================
   Recebeu o orcamento em 13/10, ficou sem follow-up e voltou pelo site um mes depois: o bot mandou o menu de
   cliente novo. Agora a PRIMEIRA mensagem consulta o PhotoMusic Pro (/cliente-retorno, so leitura, SEM valores).
   Com orcamento de evento futuro: oferece ver o orcamento, atualizar, ver a disponibilidade (agenda), contratar
   ou falar com a equipe. Bloqueado, ja contratou, sem orcamento ou falha na consulta = fluxo de sempre. */
async function buscarClienteRetorno(chatId) {
  try {
    const r = await axios.get(`${PM_API_BASE}/cliente-retorno`, {
      params: { telefone: chatId }, headers: { "X-PM-Api-Key": PM_API_KEY }, timeout: 5000,
    });
    return r && r.data ? r.data : null;
  } catch (e) {
    console.warn(`⚠️ cliente-retorno: ${e.message}`);
    return null;
  }
}

async function tentarRetomarCliente(chatId, session) {
  const d = await buscarClienteRetorno(chatId);
  if (!d || d.ativo !== true || d.bloqueado) return false;
  const orcs = Array.isArray(d.orcamentos) ? d.orcamentos.filter(o => o && o.id) : [];
  const eventos = Array.isArray(d.eventos) ? d.eventos.filter(e => e && e.id) : [];
  // plugin antigo (sem a lista de eventos): quem ja contratou segue no fluxo de sempre
  if (d.contratou && !eventos.length) return false;
  if (!orcs.length && !eventos.length) return false;
  session.retorno = { orcamentos: orcs, eventos, idx: null, itens: null };
  session.retornoInvalidas = 0;
  session.menuInicialEnviado = true;
  console.log(`🔁 ${chatId} voltou: ${eventos.length} evento(s) contratado(s), ${orcs.length} orçamento(s) em aberto (${orcs.map(o => o.id).join(", ")})`);
  /* 13/11/2026 (Mario): evento contratado, empresa/agência ou mais de um assunto = PERGUNTA o assunto (a agência
     volta para outro evento; o pedido anterior pode ter desistido). Social com um orçamento só vai direto nele. */
  if (precisaPerguntarAssunto(orcs, eventos)) {
    const itens = itensAssunto(orcs, eventos);
    session.retorno.itens = itens;
    session.retorno.ehEmpresa = orcs.some(o => o.corporativo || (o.perfil && o.perfil !== "social")) || eventos.some(e => e.corporativo);
    const nome = (orcs[0] && orcs[0].nome) || (eventos[0] && eventos[0].nome) || "";
    session.step = "retorno_escolher_assunto";
    const prefR = prefixoApresentacao(session);   // 🤖 apresentação curta logo depois do "Olá, Nome!"
    const txtR = textoEscolherAssunto(itens, nome, session.retorno.ehEmpresa);
    await enviarPerguntaESalvar(chatId, session, prefR ? txtR.replace("\n\n", "\n\n" + prefR) : txtR);
    return true;
  }
  await apresentarRetorno(chatId, session, 0);
  return true;
}

/* Novo orçamento de quem já é conhecido: aproveita SÓ nome, tipo e empresa (com 1 toque para confirmar).
   Data, local, convidados e serviço do pedido antigo NÃO entram: é outro evento. */
async function iniciarNovoOrcamentoRetorno(chatId, session, chatIdNormalizado) {
  const r = session.retorno || {};
  const base = (r.orcamentos || [])[0];
  const ev = (r.eventos || [])[0];
  const nome = (base && base.nome) || (ev && ev.nome) || "";
  const perfil = base ? (base.perfil || (base.corporativo ? "empresa" : "social")) : (ev && ev.corporativo ? "empresa" : "social");
  session.retorno = null;
  session.dadosLivres = {};
  if (nome) {
    session.clienteConhecido = {
      nome: capitalizarPalavras(nome), perfil, empresa: (base && base.empresa) || "",
      ondeEncontrou: (session.clienteConhecido && session.clienteConhecido.ondeEncontrou) || "", atualizadoEm: Date.now(),
    };
  }
  await executarOpcaoMenu(chatId, session, "1", chatIdNormalizado);   // começa limpo; com o nome, só confirma nome e tipo
}

async function apresentarRetorno(chatId, session, i) {
  session.retorno.idx = i;
  session.step = "retorno_opcao";
  const txtRet = textoRetorno(session.retorno.orcamentos[i], { semSaudacao: !!session.retorno.itens });
  const prefRet = session.retorno.itens ? "" : prefixoApresentacao(session);   // 🤖 uma vez, depois do "Olá, Nome!"
  await enviarPerguntaESalvar(chatId, session, prefRet ? txtRet.replace("\n\n", "\n\n" + prefRet) : txtRet);
}

async function avisarOperadorRetorno(chatId, o, motivo, texto) {
  try {
    await sendText(OPERADOR_TELEFONE_ID,
      `🔁 *Cliente voltou* - ${chatId}\n` +
      `${motivo}\n\n` +
      `Orçamento nº *${o.id}*${o.criado ? " (" + o.criado + ")" : ""}: ${linhaEvento(o)}` +
      (o.nome ? `\nNome: ${o.nome}` : "") +
      (texto ? `\n\n"${String(texto).slice(0, 200)}"` : "") +
      "\n\nO bot parou neste número: assuma o atendimento por aqui.");
  } catch (e) { console.warn(`⚠️ aviso de retorno ao operador: ${e.message}`); }
}

async function executarOpcaoRetorno(chatId, session, op, chatIdNormalizado, texto) {
  const o = session.retorno.orcamentos[session.retorno.idx || 0];

  if (op === "1") {   // ver o orcamento anterior (o PDF dele, como foi enviado)
    if (o.pdf) {
      await sendTyping(chatId);
      await sendText(chatId, `Aqui está o seu orçamento nº *${o.id}*${o.criado ? ", de " + o.criado : ""}: 📄\n${o.pdf}\n\n` +
        "_Os valores são os da data do orçamento. Para ver o valor de hoje, responda *2*._");
      await sendTyping(chatId);
      await sendText(chatId, "Posso te ajudar em mais alguma coisa?\n\n" + linhasOpcoesRetorno());
      return;
    }
    await sendText(chatId, "Não encontrei o arquivo desse orçamento, então vou montar ele atualizado para você. 😊");
    op = "2";
  }

  if (op === "2") {   // atualizar: questionario com os dados do orcamento anterior so para CONFIRMAR, preco do motor de hoje
    const ids = [];
    for (const nome of (o.servicos || [])) {
      for (const id of detectarServicosNoTexto(nome)) if (SERVICOS_NOMES[id] && !ids.includes(id)) ids.push(id);
    }
    session.retorno = null;
    const dl = session.dadosLivres = Object.assign({}, session.dadosLivres || {});
    const f = o.data_evento ? parsearDataFlex(o.data_evento) : null;
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    if (f && f.date >= hoje) { dl.data = f.str; dl.dataUsada = false; }
    if (o.bairro && o.cidade) { dl.bairro = o.bairro; dl.cidade = o.cidade; dl.bairroUsado = false; dl.bairroDoTexto = false; }   // do evento ANTERIOR: so confirma, nunca entra sozinho
    if (Number(o.convidados) >= 10) { dl.convidados = Number(o.convidados); dl.convidadosUsado = false; }
    session.orcamento = { servicosEnviados: [], servicosPrevios: ids.length ? ids : null, servicosPorNome: ids.length > 0 };
    session.servicosEnviados = [];
    session.lembreteOrcamentoEnviado = false;
    session.optOutLembretes = false;
    await sendTyping(chatId);
    await sendText(chatId, "Ótimo! Vou atualizar o seu orçamento com os valores de hoje. Os dados do evento eu já tenho, você só confirma. 😊");
    if (o.nome) {
      session.clienteConhecido = {
        nome: capitalizarPalavras(o.nome), perfil: o.corporativo ? "empresa" : "social", empresa: o.empresa || "",
        ondeEncontrou: (session.clienteConhecido && session.clienteConhecido.ondeEncontrou) || "", atualizadoEm: Date.now(),
      };
      await oferecerReuso(chatId, session);
      return;
    }
    session.step = "orcamento_nome";
    await enviarPerguntaESalvar(chatId, session, PERGUNTA_NOME);
    return;
  }

  if (op === "3") {   // disponibilidade: SO pela agenda (/data-livre); sem resposta da agenda, a equipe confirma
    session.retorno = null;
    session.step = "aguardando_opcao";
    session.menuInicialEnviado = true;
    if (o.data_evento && await responderDisponibilidade(chatId, session, `tem vaga dia ${o.data_evento} ${(o.servicos || []).join(" e ")}`)) return;
    await sendTyping(chatId);
    await sendText(chatId, "Vou pedir para a nossa equipe confirmar a disponibilidade da sua data e te responder por aqui. 🙏");
    await avisarOperadorRetorno(chatId, o, "Pediu a *DISPONIBILIDADE* da data (a agenda não respondeu sozinha).", texto);
    pausarCliente(chatIdNormalizado);
    return;
  }

  if (op === "4") {   // quer contratar
    /* 🧩 13/11/2026: com a conversão orçamento->contrato LIGADA no PhotoMusic Pro, o bot conduz a escolha
       (equipamento, pacote, duração, pagamento) do orçamento nº o.id. Desligada: a equipe assume, como antes. */
    if (await tratarQueroContratar(chatId, `quero contratar o orçamento nº ${o.id}`, { forcar: true })) {
      session.retorno = null;
      return;
    }
    avisarLeadRespondeu(chatId, `quero contratar o orçamento ${o.id}`).catch(() => {});
    await sendTyping(chatId);
    await sendText(chatId, `Que alegria! ❤️ Vou chamar a nossa equipe para finalizar a contratação do seu orçamento nº *${o.id}*. Em instantes alguém te responde por aqui.`);
    await avisarOperadorRetorno(chatId, o, "*QUER CONTRATAR* o orçamento.", texto);
    pausarCliente(chatIdNormalizado);
    return;
  }

  if (op === "5") {   // falar com a equipe
    await sendTyping(chatId);
    await sendText(chatId, "Claro! Vou chamar alguém da nossa equipe para falar com você. Em instantes te respondemos por aqui. 😊");
    await avisarOperadorRetorno(chatId, o, "Pediu para *FALAR COM A EQUIPE*.", texto);
    pausarCliente(chatIdNormalizado);
    return;
  }

  if (op === "7") {   // 27/11/2026 (Mario): novo orcamento, aproveita so nome e tipo (outro evento)
    await iniciarNovoOrcamentoRetorno(chatId, session, chatIdNormalizado);
    return;
  }

  if (op === "8") {   // 27/11/2026 (Mario): baixar a foto do evento (mesmo fluxo da opcao 7 do menu principal)
    session.retorno = null;
    await executarOpcaoMenu(chatId, session, "7", chatIdNormalizado);
    return;
  }

  // "6" - outro evento ou outro assunto: segue o fluxo normal (menu de boas-vindas)
  session.retorno = null;
  await mostrarMenuInicial(chatId);
}

async function perguntarDataEvento(chatId, session, textoPadrao) {
  const dl = session.dadosLivres;
  if (dl && dl.data && !dl.dataUsada) {
    dl.dataUsada = true;   // confirma UMA vez; se o cliente recusar, a pergunta normal segue
    session.step = "orcamento_data_confirmar";
    const perg = `Você comentou que o evento é no dia *${dl.data}*. Está certo?`;
    await sendTyping(chatId);
    await sendButtonList(chatId, perg, [{ id: "1", label: "Sim, é essa" }, { id: "2", label: "Outra data" }]);
    session.ultimaPerguntaNaoRespondida = perg + "\n*1* - Sim, é essa\n*2* - Outra data";
    return;
  }
  session.step = "orcamento_data";
  await enviarPerguntaESalvar(chatId, session, textoPadrao);
}

async function perguntarBairroEvento(chatId, session) {
  const dl = session.dadosLivres;
  if (dl && dl.bairro && dl.cidade && !dl.bairroUsado) {
    dl.bairroUsado = true;
    session.step = "orcamento_bairro_confirmar";
    const perg = `O evento é em *${dl.bairro}* (${dl.cidade}), certo?`;
    await sendTyping(chatId);
    await sendButtonList(chatId, perg, [{ id: "1", label: "Sim, é aí" }, { id: "2", label: "Outro bairro" }]);
    session.ultimaPerguntaNaoRespondida = perg + "\n*1* - Sim, é aí\n*2* - Outro bairro";
    return;
  }
  session.step = "orcamento_bairro";
  await enviarPerguntaESalvar(chatId, session, "Qual o *bairro* do evento?");
}

/* 📅 "TEM VAGA NO DIA X?" (13/11/2026, teste do Mario 02h19): o bot consulta a agenda do PhotoMusic Pro
   (rota publica /data-livre: livre / ultima disponibilidade / lotada; o texto NUNCA revela a agenda) e responde,
   em vez de "Opcao invalida". So no menu inicial, so com palavra de disponibilidade E uma data valida e futura.
   Qualquer falha na consulta = fluxo de sempre (o bot nunca fica mudo nem inventa disponibilidade). */
const SLUG_DISPONIBILIDADE = { 1: "foto-cabine", 2: "totem", 3: "plataforma-360", 4: "foto-paparazzi", 5: "foto-lembranca", 6: "fotografia", 7: "som-dj", 13: "totem-retro" };

function ehPerguntaDeDisponibilidade(texto) {
  const t = normalizarParaBusca(String(texto || ""));
  return /\b(vaga|vagas|disponibilidade|disponivel|disponiveis|livre|livres|agenda|sobrou|ocupad[oa]|atendem?|conseguem?|da pra|tem como|tem data)\b/.test(t);
}

async function responderDisponibilidade(chatId, session, texto, opcoes = {}) {
  try {
    if (!ehPerguntaDeDisponibilidade(texto)) return false;
    const cand = acharDataNoTexto(texto) || acharDiaSemMes(texto);   // 09/12/2026: "sábado dia 12" (sem mês)
    const f = cand ? parsearDataFlex(cand) : null;
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    if (!f || f.date < hoje) return false;
    const ids = (typeof detectarServicosNoTexto === "function" ? detectarServicosNoTexto(texto) : []).filter(id => SLUG_DISPONIBILIDADE[id]).slice(0, 3);
    const consultas = ids.length ? ids : [null];
    const respostas = await Promise.all(consultas.map(async id => {
      const r = await axios.get(`${PM_API_BASE}/data-livre`, { params: { data: f.str, servico: id ? SLUG_DISPONIBILIDADE[id] : "" }, timeout: 6000 });
      return { id, d: r.data || {} };
    }));
    if (respostas.some(r => !["livre", "ultima", "lotada"].includes(r.d.estado))) return false;
    let corpo;
    if (respostas.length === 1) {
      corpo = `*${respostas[0].d.titulo}*\n\n${respostas[0].d.texto}`;
    } else {
      corpo = respostas.map(r => `• *${SERVICOS_NOMES[r.id]}*: ${r.d.titulo}`).join("\n") + "\n\nA data só fica reservada de verdade com o contrato assinado.";
    }
    await sendTyping(chatId);
    await sendText(chatId, `📅 *${f.str}*\n\n${corpo}`);
    /* 13/11/2026 (ChatGPT): o sistema NAO garante disponibilidade (conta eventos ativos por DATA, sem horarios, sem pre-reservas
       nem deslocamento de equipe). Nunca promete reserva: avisa que a EQUIPE confirma e encaminha para confirmacao humana. */
    await sendTyping(chatId);
    await sendText(chatId, "Essa é uma verificação inicial: nossa equipe confirma a disponibilidade final com você por aqui. 🙏");
    try {
      const resumo = respostas.map(r => `${r.id ? SERVICOS_NOMES[r.id] : "geral"}: ${r.d.estado}`).join(" | ");
      const contestada = respostas.some(r => r.d.precisa_confirmar);
      await sendText(OPERADOR_TELEFONE_ID, `📅 *Consulta de disponibilidade* - ${chatId}
Data: *${f.str}*
Sistema: ${resumo}

"${String(texto).slice(0, 300)}"

` +
        (contestada ? "⚠️ *Há evento com CONTRATO AINDA NÃO ASSINADO nessa data*: a data segue disponível até a assinatura, e este cliente é o argumento para o primeiro decidir. Avise os dois.\n\n" : "") +
        "Confirme a disponibilidade com o cliente (o sistema não considera horários nem pré-reservas).");
    } catch (e) { console.warn(`⚠️ aviso de disponibilidade ao operador: ${e.message}`); }
    if (opcoes.semConvite) return true;   // 07/12/2026: o orçamento já vai na sequência
    await sendTyping(chatId);
    await sendText(chatId, "Quer que eu monte o seu orçamento? É só digitar *1* (Solicitar um orçamento). 😊");
    return true;
  } catch (e) {
    console.warn(`⚠️ disponibilidade: ${e.message}`);
    return false;
  }
}

/* 🧾 BRIEFING LIVRE (13/11/2026, caso Raquel/Petrobras 06 e 12/11): quando o cliente escreve um texto longo com nome, servico,
   data, horario, convidados e local, o bot USA o que veio (sem IA) e pergunta SO o que falta; completo = resumo com 1 toque.
   Antes: "so me diga o nome" 3x, o resto ignorado e um orcamento generico (Outros, 200, 5h) no abandono.
   Se a pessoa para de responder, o orcamento automatico ja sai com o que ela disse (os campos ficam em session.orcamento). */
async function aplicarBriefingLivre(chatId, session, texto) {
  const b = extrairBriefing(texto);
  const original = session.orcamento = session.orcamento || { servicosEnviados: [] };
  const orc = JSON.parse(JSON.stringify(original));   // rascunho: so vira resposta se o texto trouxe algo util
  const r = { nome: false, servicos: false, convidados: false, data: false, horario: false, multiEvento: b.convidados.length > 1 };
  const extras = [];   // eventos 2, 3... do mesmo texto (13/11/2026): cada um vira uma proposta, em sequencia
  if (b.nome && !orc.nome) { orc.nome = capitalizarPalavras(b.nome); r.nome = true; }
  if (b.empresa && (!orc.empresa || (b.formulario >= 3 && b.empresa.length > orc.empresa.length))) orc.empresa = b.empresa;   // 01/12: formulario traz o nome completo (agencia + cliente)
  if (b.observacoes && b.observacoes.length && !orc.detalhes) orc.detalhes = b.observacoes.join(" | ").slice(0, 500);   // montagem antes das 7h, objetivo...
  if (b.corporativo) {
    orc.perfil = orc.perfil || (/ag[eê]ncia|produtora|cerimonial/i.test(b.empresa || texto) ? "agencia" : "empresa");
    orc.celebracaoId = 8; orc.celebracao = celebracoes[8];
  } else if (b.celebracaoId && !orc.celebracaoId) {
    orc.perfil = orc.perfil || "social"; orc.celebracaoId = b.celebracaoId; orc.celebracao = celebracoes[b.celebracaoId];
  }
  const ids = detectarServicosNoTexto(texto).filter(id => SERVICOS_NOMES[id]);
  if (ids.length && !(Array.isArray(orc.servicosPrevios) && orc.servicosPrevios.length)) { orc.servicosPrevios = ids; orc.servicosPorNome = true; r.servicos = true; }
  if (b.convidados.length >= 1 && !orc.convidados) { orc.convidados = b.convidados[0]; r.convidados = true; for (const n of b.convidados.slice(1)) extras.push({ convidados: n }); }
  const hoje0 = new Date(); hoje0.setHours(0, 0, 0, 0);
  const datasOk = (b.datas || []).map(d => parsearDataFlex(d)).filter(f => f && f.date >= hoje0);
  if (!orc.data && datasOk.length && (extras.length === 0 || datasOk.length > 1)) { orc.data = datasOk[0].str; r.data = true; }   // 1 data para 2 eventos e ambigua: nao assume
  extras.forEach((e, i) => { if (datasOk.length > 1 && datasOk[i + 1]) e.data = datasOk[i + 1].str; });
  if (b.horario && !orc.horaInicio) {
    orc.horaInicio = b.horario.inicio; orc.horaFim = b.horario.fim;
    orc.duracao = calcularDuracaoEvento(b.horario.inicio, b.horario.fim);
    orc.horas = Number.parseInt(orc.duracao, 10) || 2; r.horario = true;
  } else if (b.horas && !orc.horas) { orc.horas = b.horas; r.horario = true; }
  r.util = [r.servicos, r.convidados, r.data, r.horario].filter(Boolean).length;
  /* 📍 14/12/2026 (caso ALINE): "Vai ser na minha casa no Itanhangá" (só o LOCAL, no lugar do nome) era descartado porque
     o local só era guardado junto com outro dado. O preliminar saiu "deslocamento não incluído: me diga o local".
     Agora o bairro conferido na tabela é guardado sozinho também (sem mexer no resto do rascunho). */
  if (r.util === 0 && !r.nome && (b.local || []).length) {
    const dl0 = session.dadosLivres = session.dadosLivres || {};
    if (!dl0.bairro) {
      const ach0 = (await Promise.all((b.local || []).slice(0, 6).map(c => inferirCidadePorBairro(c)))).filter(Boolean);
      if (ach0[0]) { dl0.bairro = ach0[0].bairro; dl0.cidade = ach0[0].cidade; dl0.bairroDoTexto = !ach0[0].sugerido; r.local = true; }
    }
  }
  if (r.util >= 1 || r.nome) {
    Object.assign(original, orc);   // confirma o rascunho
    const dl = session.dadosLivres = session.dadosLivres || {};
    const achados = (await Promise.all((b.local || []).slice(0, 6).map(c => inferirCidadePorBairro(c)))).filter(Boolean);
    const lugares = achados.filter((p, i) => achados.findIndex(q => q.bairro === p.bairro) === i);   // sem repetir
    if (!dl.bairro && lugares[0]) { dl.bairro = lugares[0].bairro; dl.cidade = lugares[0].cidade; dl.bairroDoTexto = !lugares[0].sugerido; }
    if (extras.length) {
      extras.forEach((e, i) => { if (lugares.length === extras.length + 1 && lugares[i + 1]) { e.bairro = lugares[i + 1].bairro; e.cidade = lugares[i + 1].cidade; } });
      session.eventosPendentes = extras;
      session.eventoBase = JSON.parse(JSON.stringify({ nome: original.nome, empresa: original.empresa, perfil: original.perfil, celebracaoId: original.celebracaoId, celebracao: original.celebracao,
        servicosPrevios: original.servicosPrevios, servicosPorNome: original.servicosPorNome, _servicosConfirmados: original._servicosConfirmados,
        horaInicio: original.horaInicio, horaFim: original.horaFim, duracao: original.duracao, horas: original.horas }));
    }
  }
  return r;
}

const PASSOS_QUE_ACEITAM_BRIEFING = new Set([
  "orcamento_perfil", "orcamento_empresa", "orcamento_celebracao", "orcamento_celebracao_outros", "orcamento_convidados", "orcamento_convidados_confirmar",
  "orcamento_data", "orcamento_data_confirmar", "orcamento_hora_inicio", "orcamento_hora_fim", "orcamento_dias",
  "orcamento_bairro", "orcamento_bairro_confirmar", "orcamento_cidade", "orcamento_salao", "orcamento_completar",
]);

/** Briefing com 3 ou mais dados do evento chegando num passo do orcamento depois do nome: usa tudo e pergunta so o que falta. */
async function aplicarBriefingNoMeioDoOrcamento(chatId, session, texto) {
  try {
    const t = String(texto || "").trim();
    if (!session || !session.orcamento || !session.orcamento.nome || !PASSOS_QUE_ACEITAM_BRIEFING.has(session.step)) return false;
    if (!pareceBriefing(t)) return false;
    const b = extrairBriefing(t);
    const dados = [b.convidados.length > 0, (b.datas || []).length > 0, !!b.horario || b.horas > 0, b.formulario >= 1 && (b.local || []).length > 0, !!b.empresa,
                   detectarServicosNoTexto(t).length > 0].filter(Boolean).length;
    if (dados < 3) return false;
    const orc = session.orcamento;
    orc.textoLivre = (orc.textoLivre ? orc.textoLivre + "\n\n" : "") + t;
    // o que o passo atual estava perguntando sai do caminho: o briefing preenche e completarBriefing pergunta o que faltar
    if (session.step === "orcamento_empresa" && !b.empresa) orc.empresa = orc.empresa || "";
    if (session.dadosLivres && b.convidados.length) session.dadosLivres.convidadosUsado = true;
    const rb = await aplicarBriefingLivre(chatId, session, t);
    console.log(`📋 [briefing no meio do orcamento] passo ${session.step}: ${rb.util} dado(s) do evento aproveitados`);
    await sendTyping(chatId);
    await sendText(chatId, "Recebi as informações do seu evento, obrigado! 😊");
    await completarBriefing(chatId, session);
    return true;
  } catch (e) { console.warn(`⚠️ briefing no meio do orcamento: ${e.message}`); return false; }
}

function dadoQueFalta(session) {
  const orc = session.orcamento || {};
  if (!orc.nome) return "nome";
  if (Array.isArray(orc.servicosPrevios) && orc.servicosPrevios.length && !orc._servicosConfirmados && !orc.servicosPorNome) return "servicos_confirmar";
  if (!orc.celebracaoId) return "celebracao";
  if (!orc.convidados) return "convidados";
  if (!orc.data) return "data";
  if (!orc.horaInicio && !orc.horas) return "horario";
  if (!orc.bairro || !orc.cidade) return "local";
  return null;
}

/* 📝 PEDIDO COMPLETO JÁ NA PRIMEIRA MENSAGEM (13/11/2026, caso Gabriela 14h10):
   "Queria saber o valor da plataforma 360° para uma festa em Laranjeiras dia 15/12 às 17:30h. Meu nome é Gabriela."
   O bot mandou o MENU, ela respondeu 1, parou na confirmação e o texto dela se perdeu. Agora, texto de PEDIDO
   (serviço citado ou pedido de valor) com detalhes pula o menu: usa o que veio (o mesmo do briefing livre) e
   pergunta só o que falta. Quem já contratou, ou texto sem nada útil, segue o caminho de sempre. */
async function iniciarOrcamentoPorBriefing(chatId, session, texto) {
  try {
    const t = String(texto || "").trim();
    if (!session || !pareceBriefing(t) || jaContratou(t)) return false;
    if (!detectarServicosNoTexto(t).length && !clientePedeValor(t)) return false;   // tem que ser pedido de orçamento
    const antes = { step: session.step, menu: session.menuInicialEnviado, orc: session.orcamento };
    session.orcamento = { servicosEnviados: [] };
    session.step = "orcamento_nome";
    const rb = await aplicarBriefingLivre(chatId, session, t);
    if (!(rb.util >= 2 || rb.nome)) {   // não trouxe o suficiente: volta como estava
      session.step = antes.step; session.menuInicialEnviado = antes.menu; session.orcamento = antes.orc;
      return false;
    }
    session.orcamento.textoLivre = t;
    // só o INÍCIO ("às 17:30h", "a partir das 19h"): guarda para lembrar na pergunta do horário (sem inventar duração)
    if (!session.orcamento.horaInicio) {
      const mi = t.toLowerCase().match(/(?:^|\s)(?:[àa]s|a partir das|come[cç]a [àa]s)\s*(\d{1,2})\s*(?:h|:)\s*(\d{2})?/);
      if (mi && +mi[1] <= 23) session.orcamento.inicioInformado = `${String(mi[1]).padStart(2, "0")}:${mi[2] || "00"}`;
    }
    session.menuInicialEnviado = true;
    session.opcaoMenuPendente = null;
    session.servicosEnviados = [];
    session.lembreteOrcamentoEnviado = false;
    session.optOutLembretes = false;
    console.log(`📝 ${chatId}: pedido completo na mensagem, orçamento direto (sem menu).`);
    /* 💬 PEDIU O VALOR (ChatGPT, 13/11/2026): o preliminar de 4h e 5h sai NA HORA, com o que ela disse (nome,
       serviço, data, horário, bairro); convidados e duração ficam como estimativa. O "Sim, quero" do convite
       volta para completar SÓ o que falta (ver lembrete_retomar + orcamento_completar). */
    const pref = prefixoApresentacao(session);   // 🤖 apresentação curta, uma vez, sem etapa nova
    if (clientePedeValor(t) && !rb.multiEvento) {
      session.step = "orcamento_completar";
      if (pref) { await sendTyping(chatId); await sendText(chatId, `${saudacaoPorHora()}! 😊 ${pref.trim()}`); }
      await enviarValorImediato(chatId, session, t);
      return true;
    }
    await sendTyping(chatId);
    await sendText(chatId, `${saudacaoPorHora()}! 😊 ${pref}Recebi o seu pedido, obrigado! Já anotei o que você me contou. ❤️`);
    if (rb.multiEvento && (session.eventosPendentes || []).length) {
      await sendTyping(chatId);
      await sendText(chatId, `Recebi as informações dos *dois eventos*! Vou montar uma proposta de cada, começando pelo de *${session.orcamento.convidados} convidados*.`);
    }
    if (rb.util >= 2) await completarBriefing(chatId, session);
    else await seguirDepoisDoNome(chatId, session);
    return true;
  } catch (e) {
    console.warn(`⚠️ orçamento pelo briefing: ${e.message}`);
    return false;
  }
}

async function completarBriefing(chatId, session) {
  const falta = dadoQueFalta(session);
  const orc = session.orcamento;
  if (!falta) {
    await consultarDeslocamento(session);
    orc.local = [orc.salao, orc.bairro, orc.cidade].filter(Boolean).join(", ");
    await sendTyping(chatId);
    await sendText(chatId, "Já tenho tudo o que preciso! 😊" + (Array.isArray(orc.servicosPrevios) && orc.servicosPrevios.length ? ` Serviço: *${orc.servicosPrevios.map(i => SERVICOS_NOMES[i]).filter(Boolean).join(", ")}*.` : "") + " Confira os dados:");
    await mostrarConfirmacaoOrcamento(chatId, session);
    return;
  }
  session.step = "orcamento_completar";
  orc._faltante = falta;
  const dl = session.dadosLivres || {};
  if (falta === "servicos_confirmar") {
    const perg = `Entendi que você quer *${orc.servicosPrevios.map(i => SERVICOS_NOMES[i]).filter(Boolean).join(", ")}*. Está certo?`;
    await sendTyping(chatId);
    await sendButtonList(chatId, perg, [{ id: "1", label: "Sim, é isso" }, { id: "2", label: "Outro serviço" }]);
    session.ultimaPerguntaNaoRespondida = perg + "\n*1* - Sim, é isso\n*2* - Outro serviço";
    return;
  }
  if (falta === "celebracao") {
    await sendTyping(chatId);
    await sendOptionList(chatId, "Só me conta: o que vai celebrar?", CELEBRACOES.map(c => ({ id: String(c.id), title: c.label })), { title: "Celebrações", buttonLabel: "Ver opções" });
    session.ultimaPerguntaNaoRespondida = "O que você vai celebrar? (digite o número da lista)";
    return;
  }
  if (falta === "local" && dl.bairro && dl.cidade && !dl.bairroUsado) {
    dl.bairroUsado = true; orc._faltante = "local_confirmar";
    const perg = `O evento é em *${dl.bairro}* (${dl.cidade}), certo?`;
    await sendTyping(chatId);
    await sendButtonList(chatId, perg, [{ id: "1", label: "Sim, é aí" }, { id: "2", label: "Outro local" }]);
    session.ultimaPerguntaNaoRespondida = perg + "\n*1* - Sim, é aí\n*2* - Outro local";
    return;
  }
  const PERG = {
    nome: "Só me diga o *seu nome* (só o nome mesmo), que eu sigo com o orçamento.",
    convidados: "Quantos convidados? (*Digite somente número*)",
    data: "Qual a data do evento? (Ex: *01/06/2026* ou *9 de setembro*)",
    // 13/11/2026 (caso Gabriela): só o início foi dito ("às 17:30h"); a duração NÃO é inventada, só lembrada
    horario: orc.inicioInformado
      ? `Você comentou que começa às *${orc.inicioInformado}*. Até que horas vai? (Ex: *${orc.inicioInformado.replace(":", "h")} às 22h*)`
      : "Qual o horário do evento? (Ex: *17h30 às 20h*)",
    local: "Qual o *bairro e a cidade* do evento? (Ex: *Flamengo, Rio de Janeiro*)",
  };
  await enviarPerguntaESalvar(chatId, session, PERG[falta] || PERG.local);
}

function linhasOpcoesConfServicos(qtd) {
  return "*1* - Sim, é isso\n*2* - Trocar serviço\n*3* - Adicionar outro serviço" + (qtd > 1 ? "\n*4* - Remover um serviço" : "");
}

/** "1".."4", o titulo do botao ou a palavra (trocar/adicionar/remover). null = nao entendeu. */
function respostaConfirmacaoServicos(texto, qtd) {
  const t = normalizarParaBusca(String(texto || "")).trim();
  const d = t.replace(/\D+/g, "");
  if (/^[1-4]$/.test(d) && t.length <= 3) return (d === "4" && qtd < 2) ? null : d;
  if (/^(sim|isso|e isso|sim e isso|ok|certo|confirmo|confirmar)\b/.test(t)) return "1";
  if (/(trocar|mudar|outro no lugar|errei|errado)/.test(t)) return "2";
  if (/(adicionar|acrescentar|incluir|mais um|tambem quero)/.test(t)) return "3";
  if (/(remover|tirar|retirar|excluir)/.test(t) && qtd >= 2) return "4";
  return null;
}

async function mostrarConfirmacaoServicos(chatId, session) {
  const lista = session.orcamento.servicosPrevios || [];
  session.step = "orcamento_servicos_confirmar";
  const txt = `Você escolheu:\n\n${listaNomesServicos(lista)}\n\nÉ isso mesmo?`;
  const itens = [
    { id: "1", title: "Sim, é isso" },
    { id: "2", title: "Trocar serviço" },
    { id: "3", title: "Adicionar outro serviço" },
  ];
  if (lista.length > 1) itens.push({ id: "4", title: "Remover um serviço" });
  await sendTyping(chatId);
  await sendOptionList(chatId, txt, itens, { title: "Serviços", buttonLabel: "Ver opções" });
  session.ultimaPerguntaNaoRespondida = txt + "\n" + linhasOpcoesConfServicos(lista.length);
}

/** O que falta para o orcamento deixar de ser preliminar (texto ao cliente). */
/** Bairro que o cliente DISSE em texto livre (já conferido na tabela) vira o local do orçamento, com o deslocamento. */
async function usarBairroDito(session) {
  try {
    const orc = session && session.orcamento;
    const dl = session && session.dadosLivres;
    if (!orc || !dl || !dl.bairro || !dl.cidade) return false;
    // so o bairro ESCRITO agora e achado na TABELA; palpite do Google e bairro do evento anterior seguem so na confirmacao
    if (dl.bairroDoTexto !== true) return false;
    if (String(orc.bairro || "").trim() || String(orc.cidade || "").trim()) return false;   // o que já está no orçamento vale
    orc.bairro = dl.bairro;
    orc.cidade = dl.cidade;
    orc._localOrigem = "cliente";
    dl.bairroUsado = true;   // não pergunta "o evento é em X, certo?" depois
    await consultarDeslocamento(session);
    orc.local = [orc.salao, orc.bairro, orc.cidade].filter(Boolean).join(", ");
    console.log(`📍 bairro dito pelo cliente entrou no orçamento: ${orc.local}`);
    return true;
  } catch (e) { console.warn(`⚠️ bairro dito: ${e.message}`); return false; }
}

function notaPreliminar(orc, curto) {
  const ref = [];
  if (!orc.convidados) ref.push("*até 200 convidados*");
  if (!orc.horas && !orc.duracao && !orc.horaInicio) ref.push("*5 horas* de serviço");
  const semLocal = !String(orc.bairro || "").trim() && !String(orc.cidade || "").trim();
  let n = "📌 *Orçamento preliminar.*";
  if (ref.length && !curto) n += " Como ainda não tenho esses dados, usei como referência " + ref.join(" e ") + " (estimativa).";
  if (semLocal) n += "\n🚗 O *deslocamento não está incluído*: ele é calculado quando você me disser o local do evento.";
  return n;
}

/* ======================================================
   VALOR NA HORA (13/11/2026 · RJN, caso real 01h31 - Aniversário Adolescente)
   "Só quero saber o valor" em qualquer pergunta do orçamento, e "não sei" nas
   perguntas de dado do evento (convidados, data, horário, local), entregam o
   MESMO preliminar do abandono (aprovado): só o serviço escolhido, ou o enxuto,
   em 4h e 5h, até 200 convidados como estimativa, deslocamento a confirmar.
   Tudo que o cliente já disse fica (celebração, nome, serviço) e a próxima
   resposta continua o questionário de onde parou ("lembrete_retomar").
   Nada muda no motor de preço nem nos PDFs.
   ====================================================== */
const PASSOS_DADO_DO_EVENTO = new Set([
  "orcamento_convidados", "orcamento_convidados_confirmar", "orcamento_dias", "orcamento_data", "orcamento_hora_inicio", "orcamento_hora_fim",
  "orcamento_datas_multiplas", "orcamento_dia_data", "orcamento_dia_hora_inicio", "orcamento_dia_hora_fim",
  "orcamento_bairro", "orcamento_cidade",
]);
// Texto livre onde "valor" é assunto do cliente, não pedido de preço.
// (o NOME fica de fora de propósito: "Quanto custa?" não é nome, e era gravado como se fosse)
const PASSOS_TEXTO_LIVRE = new Set(["orcamento_detalhes_texto", "orcamento_empresa", "orcamento_celebracao_outros", "orcamento_salao"]);

function querValorAgora(session, texto) {
  const step = session && session.step;
  if (!step || PASSOS_TEXTO_LIVRE.has(step)) return false;
  if (clientePedeValor(texto)) return true;
  return PASSOS_DADO_DO_EVENTO.has(step) && clienteNaoSabe(texto);
}

/* ======================================================
   PEDIU O VALOR COM O EVENTO COMPLETO (07/12/2026 · PM, caso Rafael / orçamento 871)
   Já tinha dado tudo (casamento, 80 convidados, data, 18h às 22h, Camboinhas) e, em "Onde nos encontrou?",
   escreveu "só gostaria de saber o valor e se tem disponibilidade". O bot respondeu com a estimativa de
   "4 e 5 horas" e pediu convidados, data e local de novo. Agora mostra os dados DELE e segue direto para a
   proposta definitiva (o mesmo envio do "Sim, quero o orçamento"), sem as perguntas opcionais.
   ====================================================== */
const PASSOS_EVENTO_COMPLETO = new Set([
  "orcamento_onde_encontrou", "orcamento_detalhes", "orcamento_confirmar",
  "coletar_email_opcional", "coletar_email_valor", "coletar_nascimento_opcional", "coletar_nascimento_valor",
]);

/** Dados do evento que o cliente ainda não informou (nomes para a mensagem). */
function dadosQueFaltamDoEvento(orc) {
  const falta = [];
  if (!orc.convidados) falta.push("a quantidade de convidados");
  if (!orc.data && !(orc.datasCorporativo || []).length && !(orc.diasDetalhes || []).length) falta.push("a data");
  if (!orc.horaInicio || !orc.horaFim) falta.push("o horário");
  if (!String(orc.bairro || "").trim() && !String(orc.cidade || "").trim()) falta.push("o local");
  return falta;
}

function eventoCompletoParaOrcar(session) {
  const orc = (session && session.orcamento) || {};
  return PASSOS_EVENTO_COMPLETO.has(session && session.step)
    && Array.isArray(orc.servicosPrevios) && orc.servicosPrevios.length > 0
    && !!orc.celebracaoId && dadosQueFaltamDoEvento(orc).length === 0;
}

async function enviarOrcamentoComDadosInformados(chatId, session, texto, opcoes = {}) {
  const orc = session.orcamento;
  const previos = [...orc.servicosPrevios];
  const umHorario = !temDoisPeriodos(orc) && !((orc.diasDetalhes || []).length > 1);
  const horario = umHorario ? `${orc.horaInicio} às ${orc.horaFim}` : valorCampoResumo(orc, "hora_ini");
  const local = [orc.salao, orc.bairro, orc.cidade].filter(Boolean).join(", ");
  console.log(`💬 ${chatId} pediu o valor em "${session.step}" com o evento completo: proposta definitiva direto.`);
  session.correcaoFila = null;
  session.correcaoAtual = null;
  session.tentativasInvalidasEscolher = 0;

  await sendTyping(chatId);
  await sendText(chatId,
    (opcoes.abertura || "Claro! 😊 Já tenho os dados do seu evento:") + "\n\n" +
    `🎉 *${textoCelebracao(orc)}*\n` +
    `📅 *${valorCampoResumo(orc, "data")}*\n` +
    `🕒 *${horario}*\n` +
    `👥 *${orc.convidados} convidados*\n` +
    `📍 *${local}*` +
    (opcoes.fecho === "" ? "" : "\n\n" + (opcoes.fecho || "Vou te enviar o seu orçamento agora! ❤️")));

  // "...e se tem disponibilidade para a data": responde pela agenda, com a data que ele já informou
  if (ehPerguntaDeDisponibilidade(texto)) {
    const nomes = previos.map(id => SERVICOS_NOMES[id]).filter(Boolean).join(" e ");
    const respondeu = orc.data && await responderDisponibilidade(chatId, session, `tem disponibilidade dia ${orc.data} ${nomes}`, { semConvite: true });
    if (!respondeu) {
      await sendText(chatId, "Vou pedir para a nossa equipe confirmar a disponibilidade da sua data e te responder por aqui. 🙏");
      try { await sendText(OPERADOR_TELEFONE_ID, `📅 *Confirmar disponibilidade* - ${chatId}\nData: *${valorCampoResumo(orc, "data")}*\nServiços: ${nomes}\n\nO cliente perguntou e a agenda não respondeu sozinha.`); }
      catch (e) { console.warn(`⚠️ aviso de disponibilidade ao operador: ${e.message}`); }
    }
  }

  const todos = TODOS_SERVICOS.every(s => previos.includes(s) || (s === 8 && previos.includes(7)));
  await enviarMultiplosOrcamentos(chatId, previos, { todos });
  session.primeiraRodadaFinalizada = true;
}

async function enviarValorImediato(chatId, session, texto) {
  if (eventoCompletoParaOrcar(session)) return enviarOrcamentoComDadosInformados(chatId, session, texto);
  const orc = session.orcamento = session.orcamento || { servicosEnviados: [] };
  // Várias intenções numa mensagem só ("150 pessoas, quanto fica?"): o dado que veio junto fica guardado.
  if (session.step === "orcamento_convidados" && !orc.convidados) {
    const conv = convidadosNaMensagem(texto);
    if (conv) orc.convidados = conv;
  }
  const { PERGUNTA_POR_PASSO } = require("./jobs/lembreteOrcamento.js");
  session.lembreteRetomarPergunta = PERGUNTA_POR_PASSO[session.step] || session.ultimaPerguntaNaoRespondida || "";
  const previos = Array.isArray(orc.servicosPrevios) && orc.servicosPrevios.length ? [...orc.servicosPrevios] : null;
  const ref = [];
  if (!orc.convidados) ref.push("até 200 convidados");
  console.log(`💬 ${chatId} pediu o valor / não sabe o dado em "${session.step}": preliminar na hora${previos ? " (serviço escolhido)" : " (enxuto)"}.`);
  // 07/12/2026: só pede o que o cliente AINDA não informou, e usa o horário dele quando já existe
  // (o preliminar enxuto, de quem não escolheu serviço, é sempre em 4 e 5 horas)
  const falta = dadosQueFaltamDoEvento(orc);
  const faltaTxt = falta.length > 1 ? falta.slice(0, -1).join(", ") + " e " + falta[falta.length - 1] : (falta[0] || "");
  const comHorario = previos && orc.horaInicio && orc.horaFim && !temDoisPeriodos(orc) && !((orc.diasDetalhes || []).length > 1);
  const textoAbertura =
    (falta.length ? "Claro! 😊 Você não precisa ter todos os detalhes definidos para conhecer nossos valores.\n\n" : "Claro! 😊\n\n") +
    (comHorario
      ? `Vou te apresentar os valores para o seu horário, das *${orc.horaInicio} às ${orc.horaFim}*. 📸\n\n`
      : "Vou te apresentar uma estimativa inicial com opções de *4 e 5 horas*. 📸\n\n") +
    (falta.length ? `Depois, quando souber ${faltaTxt}, ajustamos o orçamento para o seu evento.\n\n` : "") +
    "Vou te mostrar as opções disponíveis! ❤️" +
    (ref.length ? `\n\n_Estimativa: ${ref.join(", ")}._` : "");
  await enviarOrcamentosAutomaticos(chatId, session, previos, { textoAbertura, enxuto: !previos });
}

/* Selecao do preliminar enxuto: Foto Cabine (1), Totem Retro (13), Plataforma 360 (3) e Som e DJ (7, so nas combinacoes). */
const SERVICOS_ENXUTO = [1, 13, 3, 7];

function registrarServicoEnviado(session, servico) {
  if (!session.orcamento.servicosEnviados.includes(servico)) {
    session.orcamento.servicosEnviados.push(servico);
  }
}

function servicoJaEnviado(session, servico) {
  return session.orcamento.servicosEnviados.includes(servico);
}

function extrairServicosDaMensagem(texto) {
  const limpo = String(texto || "").toLowerCase();

  // "todos" / "tudo" escrito por extenso vale o mesmo que o 9. Tem cliente que
  // responde com a palavra em vez do número, e ele ficava sem nada.
  if (/\b(todos|todas|tudo)\b/.test(limpo)) return [...TODOS_SERVICOS];

  const digitos = String(texto).replace(/\D+/g, "").split("");
  const escolhidos = [...new Set(digitos)].map(n => parseInt(n, 10));

  // 9 = TODOS os serviços (pedido comum: "quero orçamento de tudo").
  // Sem essa opção o cliente precisava digitar 0,1,2,3,4,5,6,7,8.
  if (escolhidos.includes(9)) return [...TODOS_SERVICOS];

  /* Traduz o número do MENU para o id interno. O 0 é serviço de verdade agora
     (Foto Cabine), então "10" precisa continuar valendo 1 e 0, que é o que o
     split de dígitos já faz. */
  const lista = [];
  for (const exib of escolhidos) {
    const id = EXIBICAO_PARA_ID[exib];
    if (id !== undefined && !lista.includes(id)) lista.push(id);
  }
  return lista;
}

// Extrai números de itens (1..max). Aceita colado ("256" → 2,5,6, como em
// serviços) e também com separador ("10,11" → 10,11, para itens de 2 dígitos).
function extrairNumerosCampos(texto, max) {
  const t = (texto || "").trim();
  let nums;
  if (/[,;.\s]/.test(t)) {
    // Com separador: cada token é um número inteiro (suporta 10, 11, 12...)
    nums = t.split(/[,;.\s]+/).map(s => parseInt(s.replace(/\D+/g, ""), 10));
  } else {
    const limpo = t.replace(/\D+/g, "");
    const comoNumero = parseInt(limpo, 10);
    if (Number.isInteger(comoNumero) && comoNumero >= 1 && comoNumero <= max) {
      // Token único que CABE na faixa → trata como UM número (ex.: "11" = item 11,
      // não [1,1]). Corrige o menu de correção, que vai até 12.
      nums = [comoNumero];
    } else {
      // Não cabe como número único (ex.: "124" num menu 1-8) → quebra em dígitos.
      nums = limpo.split("").map(s => parseInt(s, 10));
    }
  }
  return [...new Set(nums)].filter(n => Number.isInteger(n) && n >= 1 && n <= max);
}

// Mapa de meses por extenso (chaves SEM acento; comparação também sem acento)
const MESES_PT = {
  janeiro: 1, jan: 1,
  fevereiro: 2, fev: 2,
  marco: 3, mar: 3,
  abril: 4, abr: 4,
  maio: 5, mai: 5,
  junho: 6, jun: 6,
  julho: 7, jul: 7,
  agosto: 8, ago: 8,
  setembro: 9, set: 9, sete: 9,
  outubro: 10, out: 10,
  novembro: 11, nov: 11,
  dezembro: 12, dez: 12,
};

// ======================================================
// PARSE DE DATA FLEXÍVEL
// Aceita DD/MM (assume ano corrente), DD/MM/AA(AA) e por extenso
// ("9 de setembro", "09 setembro", "9 de setembro de 2026", "9 set").
// Retorna { dia, mes, ano, str, date } ou null se inválida.
// ======================================================
// Depois de fechar o horário de um dia (seja respondendo início e fim
// separados, seja respondendo o intervalo de uma vez), decide se pergunta o
// próximo dia ou encerra a coleta de datas.
async function avancarAposHoraFimDoDia(chatId, session) {
  const totalDias = session.orcamento.dias || 1;

  if (session.orcamento.diaAtual < totalDias) {
    session.orcamento.diaAtual++;
    session.step = "orcamento_dia_data";
    await sendTyping(chatId);
    await sendText(
      chatId,
      `📅 *Dia ${session.orcamento.diaAtual} de ${totalDias}*\n` +
      `Qual a data? *(Ex: 01/06/2026)*`
    );
    return;
  }

  // Todos os dias coletados → usar 1º dia como referência de horário
  const primeiroDia = session.orcamento.diasDetalhes[0];
  session.orcamento.data       = primeiroDia.data;
  session.orcamento.horaInicio = primeiroDia.horaInicio;
  session.orcamento.horaFim    = primeiroDia.horaFim;
  session.orcamento.duracao    = calcularDuracaoEvento(primeiroDia.horaInicio, primeiroDia.horaFim);
  session.orcamento.horas      = Number.parseInt(session.orcamento.duracao, 10) || 4;

  session.step = "orcamento_bairro";
  await perguntarBairroEvento(chatId, session);
}

function parsearDataFlex(texto) {
  // 13/11/2026 (Sheila): "15112026" e "15 11 2026" na ordem dia-mes-ano viram 15/11/2026; quem valida e o resto da funcao.
  const t = dataSoNumeros(texto) || (texto || "").trim();
  const m = t.match(/^(0?[1-9]|[12][0-9]|3[01])[\/.\-](0?[1-9]|1[0-2])(?:[\/.\-](\d{2}|\d{4}))?$/);

  if (!m) {
    // Tenta formato por extenso: "9 de setembro", "09 setembro de 2026", "9 set"
    const semAcento = t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const mn = semAcento.match(/^(\d{1,2})\s*(?:de\s+)?([a-z]+)(?:\s+(?:de\s+)?(\d{2}|\d{4}))?$/);
    if (!mn) return null;

    const diaN   = parseInt(mn[1], 10);
    const mesNum = MESES_PT[mn[2]];
    if (!mesNum || diaN < 1 || diaN > 31) return null;

    const dia = String(diaN).padStart(2, "0");
    const mes = String(mesNum).padStart(2, "0");
    let ano   = mn[3] || "";
    if (ano.length === 2) {
      ano = "20" + ano;
    } else if (!ano) {
      // Sem ano: usa o ano corrente; se a data já passou, assume o próximo ano
      ano = String(new Date().getFullYear());
      const tentativa = new Date(`${ano}-${mes}-${dia}`);
      const hoje0 = new Date(); hoje0.setHours(0, 0, 0, 0);
      if (!isNaN(tentativa.getTime()) && tentativa < hoje0) {
        ano = String(parseInt(ano, 10) + 1);
      }
    }

    const dateExt = new Date(`${ano}-${mes}-${dia}`);
    // Rejeita datas que o JS "rola" (ex.: 31 de fevereiro vira março)
    if (isNaN(dateExt.getTime()) ||
        dateExt.getUTCMonth() + 1 !== mesNum ||
        dateExt.getUTCDate() !== diaN) return null;

    return { dia, mes, ano, str: `${dia}/${mes}/${ano}`, date: dateExt };
  }

  const dia = m[1].padStart(2, "0");
  const mes = m[2].padStart(2, "0");
  let ano   = m[3] || "";
  if (!ano) ano = String(new Date().getFullYear()); // sem ano → ano corrente
  else if (ano.length === 2) ano = "20" + ano;

  const date = new Date(`${ano}-${mes}-${dia}`);
  if (isNaN(date.getTime())) return null;

  return { dia, mes, ano, str: `${dia}/${mes}/${ano}`, date };
}

// Expande um INTERVALO de datas ("30/08 a 06/09/2026") em todas as datas dia a
// dia. A data da DIREITA é sempre a mais completa; a da ESQUERDA herda o que
// faltar dela (só dia "01" herda mês+ano; "30/8" herda o ano). Devolve array de
// "DD/MM/AAAA" ou null se não for um intervalo válido.
function expandirIntervaloDatas(esq, dir) {
  const fim = parsearDataFlex(dir);
  if (!fim) return null;

  let ini = parsearDataFlex(esq);
  if (!ini) {
    const soDia = esq.trim().match(/^(\d{1,2})$/);
    const diaMes = esq.trim().match(/^(\d{1,2})[\/.\-](\d{1,2})$/);
    if (soDia) {
      ini = parsearDataFlex(`${soDia[1]}/${fim.mes}/${fim.ano}`);       // herda mês+ano
    } else if (diaMes) {
      ini = parsearDataFlex(`${diaMes[1]}/${diaMes[2]}/${fim.ano}`);     // herda ano
    }
  }
  if (!ini) return null;

  // Datas locais (evita deslocamento de fuso ao iterar).
  const dIni = new Date(+ini.ano, +ini.mes - 1, +ini.dia);
  const dFim = new Date(+fim.ano, +fim.mes - 1, +fim.dia);
  if (dIni > dFim) return null;                       // intervalo invertido
  if ((dFim - dIni) / 86400000 > 366) return null;    // guarda contra intervalo absurdo

  const out = [];
  const cur = new Date(dIni.getTime());
  while (cur <= dFim) {
    out.push(
      String(cur.getDate()).padStart(2, "0") + "/" +
      String(cur.getMonth() + 1).padStart(2, "0") + "/" +
      String(cur.getFullYear())
    );
    cur.setDate(cur.getDate() + 1);
  }
  return out;
}

// Lê as datas de um evento de vários dias. Aceita, misturado:
//   • intervalo:  "01/08/2026 a 08/08/2026", "30/8 a 6/9/26", "01 a 08/08/2026"
//   • datas soltas separadas por vírgula: "01/08/2026, 03/08/2026"
//   • mistura: "01 a 03/08/2026, 07/08/2026"
// Ordena, remove repetidas e descarta datas no passado.
function extrairDatasCorporativas(texto) {
  // Separa por VÍRGULA/; (NÃO por espaço — intervalos têm espaço e o "a").
  const segmentos = String(texto || "")
    .split(/[,;\n]+/)
    .map(s => s.trim())
    .filter(Boolean);

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const set = new Set();
  const itens = [];

  const addData = (str) => {
    const d = parsearDataFlex(str);
    if (!d) return;
    const dLoc = new Date(+d.ano, +d.mes - 1, +d.dia);
    if (dLoc < hoje) return;                 // não aceita passado
    if (set.has(d.str)) return;              // não duplica
    set.add(d.str);
    itens.push({ str: d.str, t: dLoc.getTime() });
  };

  for (const seg of segmentos) {
    // Intervalo? separador " a ", " à ", " até ", " ao " ou " - " (com espaços).
    const partes = seg.split(/\s+(?:a|à|ate|até|ao|-|—)\s+/i);
    if (partes.length === 2) {
      const intervalo = expandirIntervaloDatas(partes[0], partes[1]);
      if (intervalo) { intervalo.forEach(addData); continue; }
    }
    addData(seg); // data única
  }

  itens.sort((a, b) => a.t - b.t);
  return itens.map(x => x.str);
}

// ======================================================
// VALIDAÇÃO DE DATA DE NASCIMENTO
// ======================================================
function validarDataNascimento(texto) {
  const texto_limpo = texto.trim();
  const regex = /^(0[1-9]|[12][0-9]|3[01])[\/.\-](0[1-9]|1[0-2])[\/.\-](\d{2}|\d{4})$/;
  
  if (!regex.test(texto_limpo)) return null;

  const sep = texto_limpo.includes("/") ? "/" : texto_limpo.includes(".") ? "." : "-";
  const [dia, mes, ano] = texto_limpo.split(sep);
  const anoCompleto = ano.length === 2 ? `20${ano}` : ano;

  const data = new Date(`${anoCompleto}-${mes}-${dia}`);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  // Data de nascimento deve ser no passado
  if (data >= hoje) return null;

  // Não permitir menores de 13 anos
  const idade = hoje.getFullYear() - data.getFullYear();
  if (idade < 13) return null;

  return `${dia}/${mes}/${anoCompleto}`;
}

// ======================================================
// VALIDAÇÃO DE EMAIL
// ======================================================
function validarEmail(texto) {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(texto.trim()) ? texto.trim() : null;
}

// ======================================================
// HELPER — INTERPRETAR SIM / NÃO (texto ou número)
// Aceita: "1", "sim", "s", "yes" → "1"
//         "2", "não", "nao", "n", "no" → "2"
// Retorna null se não reconhecer
// ======================================================
function interpretarSimNao(texto) {
  const t = String(texto || "").trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (["1", "sim", "s", "yes", "y"].includes(t)) return "1";
  if (["2", "nao", "n", "no", "nope", "nah"].includes(t)) return "2";
  return null;
}

// ======================================================
// FUNÇÃO — MOSTRAR MENU INICIAL
// ======================================================
// ======================================================
// ANTI-LOOP (2) — boas-vindas repetindo
// Regra do Mario: se a mensagem de BOAS-VINDAS for enviada 10x para o mesmo
// número, é outro chatbot respondendo sozinho (o nosso reabre o menu, o dele
// responde, e não para). Cliente de verdade nunca faz o menu abrir 10 vezes.
// O fluxo normal NÃO é afetado — só o reenvio do menu conta aqui.
// ======================================================
const MENU_MAX_REPETICOES = 10;
const MENU_JANELA_MS      = 15 * 60 * 1000; // 15 minutos
const menuContador        = new Map();      // chatId -> { inicio, n }

function contarMenuInicial(chatId) {
  const agora = Date.now();
  let e = menuContador.get(chatId);
  if (!e || agora - e.inicio > MENU_JANELA_MS) e = { inicio: agora, n: 0 };
  e.n++;
  menuContador.set(chatId, e);
  return e.n;
}

/* 📸 CONVIDADO DE EVENTO (Mario, 07/10/2026 - Smart Fit Pavuna).
   Quem chega pelo CODIGO da foto e convidado, nao lead. O Charles recebeu o
   link, digitou o proprio nome e o bot devolveu o MENU e, meia hora depois, o
   remarketing de orcamento ("nao terminou o seu orcamento"). Regra: convidado
   so entra no funil se PEDIR (digitar "orcamento" ou "menu" e escolher a
   opcao). Fora isso, recebe uma resposta curta sobre as fotos.
   O marcador vale 3 dias: depois disso, a mesma pessoa voltando e tratada
   como contato novo. Nao mexe em quem esta no MEIO de um orcamento. */
const CONVIDADO_EVENTO_VALIDADE = 3 * 24 * 60 * 60 * 1000;
const CONVIDADO_EVENTO_RESPOSTA_INTERVALO = 10 * 60 * 1000;
// texto ja normalizado (sem acento, minusculo): so isto tira o convidado do modo evento
const CONVIDADO_PEDIU_FUNIL = /\b(orcamento|orcamentos|menu)\b/;

function marcarConvidadoEvento(chatId) {
  const agora = Date.now();
  if (!sessions[chatId]) {
    sessions[chatId] = {
      step: "aguardando_opcao",
      menuInicialEnviado: false,
      enviouAvaliacao: false,
      enviouApresentacao: false,
      primeiraRodadaFinalizada: false,
      segundaRodadaFinalizada: false,
      orcamento: { servicosEnviados: [] },
      servicosEnviados: [],
      enviandoAvaliacao: false,
      processandoServico: false,
      enviandoOrcamentos: false,
      ultimaInteracao: agora,
      lembreteOrcamentoEnviado: false,
      ultimaPerguntaNaoRespondida: null
    };
  }
  const s = sessions[chatId];
  // so marca quem esta parado no menu: lead no meio do questionario segue o fluxo dele
  if (s.step !== "aguardando_opcao") return;
  s.convidadoEvento = agora;
  s.menuInicialEnviado = false;   // o menu nao foi pedido: o lembrete de "nao escolheu a opcao" nao se aplica
}

/* 📸 FOTO PELO MENU 7 (18/11/2026, ideia da Adriana; regras do ChatGPT):
   o convidado recebeu o link pelo item 7 e depois manda mensagem/emoji SEM intencao clara.
   Antes: menu de boas-vindas de novo e, sem resposta, o orcamento generico. Agora o Rapha
   pergunta se ele quer as fotos DAQUELA festa de novo: Sim = a MESMA mensagem com o mesmo
   link; Nao = menu inicial. Pedido claro (opcao do menu, servico, orcamento, contratar, ja
   contratou...) segue o fluxo normal. Links de QR do operador e da galeria NAO mudam (eles
   marcam `convidadoEvento`, outro caminho). Sem lembrete de orcamento neste passo. */
const FOTO_MENU7_VALIDADE = 3 * 24 * 60 * 60 * 1000;
const ROTULOS_FOTO_MENU7 = { "1": "Sim, quero minhas fotos", "2": "Não, ver o menu" };
function fotoMenu7Valida(s) {
  return !!(s && s.fotoMenu7 && s.fotoMenu7.mensagem && (Date.now() - (s.fotoMenu7.em || 0)) < FOTO_MENU7_VALIDADE);
}
/* 📸 TOQUE NA LISTA DE EVENTOS JA ENTREGUE (18/11/2026, teste do Mario): a lista continua na tela e o
   convidado toca de novo no evento. O toque chega com o id "1" (posicao na lista), igual a opcao 1 do
   menu, e o bot mandava boas-vindas + "Solicitar um orcamento". O que separa e o TITULO do item tocado
   (o nome do evento); sem titulo, vale o id se ele for um dos eventos da lista entregue. */
function eventoTocadoNaLista(message, s) {
  const clique = message && message.listResponseMessage;
  if (!clique || !fotoMenu7Valida(s)) return null;
  const lista = s.fotoMenu7.eventos || [];
  const titulo = normalizarParaBusca(String(clique.title || "")).trim();
  if (titulo) return lista.find((e) => e.nome && titulo === normalizarParaBusca(e.nome).trim()) || null;
  const id = String(clique.selectedRowId || "").trim();
  return lista.find((e) => e.numero === id) || null;
}
async function reenviarFotoDoEvento(chatId, s, ev) {
  const mesmo = ev.numero === s.fotoMenu7.numero;
  const mensagemFoto = mesmo ? s.fotoMenu7.mensagem : await apresentarEvento(ev.numero, chatId);
  await sendTyping(chatId);
  await sendText(chatId, mensagemFoto);
  if (!mesmo) Object.assign(s.fotoMenu7, { numero: ev.numero, nome: ev.nome, mensagem: mensagemFoto, em: Date.now() });
  s.step = "aguardando_opcao";
  s.menuInicialEnviado = false;   // como na 1a entrega: sem lembrete de orcamento
}

function respostaFotoMenu7(texto) {
  const porBotao = opcaoPorTitulo(texto, ROTULOS_FOTO_MENU7);
  if (porBotao) return porBotao;
  const t = normalizarParaBusca(String(texto || "")).replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  // "sim" so quando a resposta INTEIRA e um sim: "quero um orcamento" comeca com "quero" e e OUTRO assunto
  if (/^sim\b/.test(t) || /^(1|s|claro|isso|pode|pode ser|ok|yes|quero|quero sim|por favor)( por favor| obrigad[oa])?$/.test(t)) return "1";
  if (/^2$|^(nao|n|no)\b/.test(t)) return "2";
  if (/^\s*$/.test(t) && /👍|✅|🙏/.test(String(texto || ""))) return "1";
  return null;
}

function ehConvidadoEvento(s) {
  return !!(s && s.convidadoEvento && (Date.now() - s.convidadoEvento) < CONVIDADO_EVENTO_VALIDADE);
}

async function mostrarMenuInicial(chatId) {
  const vezes = contarMenuInicial(chatId);
  if (vezes >= MENU_MAX_REPETICOES) {
    pausarCliente(chatId);
    console.log(`🛑 ANTI-LOOP: menu inicial repetiu ${vezes}x para ${chatId} — número pausado`);
    try {
      await sendText(
        OPERADOR_TELEFONE_ID,
        `🛑 *Anti-loop acionado*\n\n` +
        `O menu de boas-vindas foi enviado *${vezes}x* para *${chatId}* e eu pausei o número.\n\n` +
        `Isso costuma ser outro chatbot respondendo sozinho. ` +
        `Se for cliente de verdade, libere com:\n*retomar ${chatId}*`
      );
    } catch (e) {
      console.error(`⚠️ Falha ao avisar operador do anti-loop do menu: ${e.message}`);
    }
    return; // não reenvia o menu
  }

  await sendTyping(chatId);
  // ABERTURA EM 1 MENSAGEM SÓ (2026-08-04, pedido do Mario): antes eram 4 bolhas
  // antes do menu, o que cansava o cliente. Agora é uma abertura curta com a
  // prova social (Google) já dentro do próprio menu. O texto é PROPOSITALMENTE
  // enxuto: se passar de ~600 caracteres o WhatsApp corta com "Ler mais" e
  // esconde justamente as opções do menu.
  /* 🤖 13/11/2026 (Mario/ChatGPT): o Rapha se apresenta na 1a vez, como assistente virtual; menu repetido na mesma
     conversa volta ao cabeçalho de sempre. Texto da apresentação: utils/identidadeRapha.js (fonte única). */
  const sMenu = sessions[chatId] || (sessions[chatId] = {});
  const abertura = sMenu.raphaApresentado
    ? "*Olá! Seja bem-vindo(a) à PhotoMusic Produções!*\n\n"
    : prefixoApresentacao(sMenu, false);
  await sendOptionList(
    chatId,
    abertura +
      "*Somos a empresa de experiências fotográficas mais bem avaliada do Brasil*, com mais de " + avaliacoesTexto() + " avaliações 5 ⭐ no Google.\n\n" +
      "*Como posso te ajudar hoje?*",
    Object.keys(LABELS_MENU).map(k => ({ id: k, title: LABELS_MENU[k] })),
    { title: "Como posso ajudar?", buttonLabel: "Ver opções" }
  );

  // ✅ Não zera a sessão inteira; só garante os campos necessários
  if (!sessions[chatId]) sessions[chatId] = {};

  sessions[chatId] = {
    ...sessions[chatId],
    step: "aguardando_opcao",
    menuInicialEnviado: true,       // ✅ NOVO
    ultimaInteracao: Date.now(),

    // garante defaults importantes sem apagar o resto
    enviouAvaliacao: sessions[chatId].enviouAvaliacao ?? false,
    enviouApresentacao: sessions[chatId].enviouApresentacao ?? false,
    primeiraRodadaFinalizada: sessions[chatId].primeiraRodadaFinalizada ?? false,
    segundaRodadaFinalizada: sessions[chatId].segundaRodadaFinalizada ?? false,
    orcamento: sessions[chatId].orcamento ?? { servicosEnviados: [] },
    servicosEnviados: sessions[chatId].servicosEnviados ?? [],
    enviandoAvaliacao: sessions[chatId].enviandoAvaliacao ?? false,
    processandoServico: sessions[chatId].processandoServico ?? false,
    enviandoOrcamentos: sessions[chatId].enviandoOrcamentos ?? false,
    lembreteOrcamentoEnviado: sessions[chatId].lembreteOrcamentoEnviado ?? false
  };
}

// ======================================================
// ROTEAMENTO DA OPÇÃO DO MENU (chamado após a confirmação)
// ======================================================
async function executarOpcaoMenu(chatId, session, opcaoMenu, chatIdNormalizado) {
  switch (opcaoMenu) {
    case "1": {
      /* 13/11/2026: cliente que volta (nome e tipo guardados) vai DIRETO à pergunta do tipo, sem o
         eco "Você deseja..." e sem o aviso de parcelamento antes de saber o que ele quer (o
         parcelamento volta no resumo, com o preço na mão). Cliente novo segue igual. */
      const _volta = !!(session.clienteConhecido && session.clienteConhecido.nome && session.clienteConhecido.perfil);
      if (!_volta) {
        await sendTyping(chatId);
        await sendText(chatId, "Você deseja *Solicitar um Orçamento*😍.");
      }
      session.step = "orcamento_nome";
      session.orcamento = { servicosEnviados: [] };
      session.servicosEnviados = [];
      session.lembreteOrcamentoEnviado = false;
      // Quem pediu orçamento de novo voltou por vontade própria: lembretes liberados.
      session.optOutLembretes = false;

      /* 💳 O CARTÃO 10x LOGO NA ABERTURA (Mario, 24/08/2026): o cliente
         responde ~10 perguntas antes de ver qualquer preço, e saber que dá
         para parcelar em 10x sem juros já no começo tira a objeção de valor
         antes dela aparecer. A mesma informação volta depois do resumo,
         quando ele já tem o número na mão. */
      if (_volta) {
        await oferecerReuso(chatId, session);
        return;
      }
      await sendTyping(chatId);
      await sendText(chatId, MSG_CARTAO_PARCELAS);

      await sendTyping(chatId);
      await sendText(chatId, "Perfeito! Vamos começar seu orçamento.\nQual o seu nome?");
      return;
    }

    case "2":
      await sendTyping(chatId);
      await sendText(
        chatId,
        "Parabéns pelo(a) catequisando(a) está se preparando para receber Jesus Cristo na Santíssima Eucaristia. 😍\n\n" +
        "Perfeito! Vamos começar.\nQual o nome do Responsável?"
      );
      session.step = "eucaristia_nome";
      session.eucaristia = {};
      return;

    case "3":
      await sendTyping(chatId);
      await sendText(chatId, "Você está em processo de contratação.\nComo posso ajudar?");
      pausarCliente(chatIdNormalizado);
      return;

    case "4":
      await sendTyping(chatId);
      await sendText(chatId, "Você já tem um serviço contratado.\nComo posso te ajudar?");
      pausarCliente(chatIdNormalizado);
      return;

    case "5":
      await sendTyping(chatId);
      await sendText(chatId, "Claro! Me diga qual é o assunto.");
      pausarCliente(chatIdNormalizado);
      return;

    case "6":
      await sendTyping(chatId);
      await sendText(chatId, "Sem problemas! Como posso te ajudar?");
      pausarCliente(chatIdNormalizado);
      return;

    case "7":
      await sendTyping(chatId);
      await fluxoEventos(chatId, session);
      return;
  }
}

// ======================================================
// CONTROLE DE AVALIAÇÃO E APRESENTAÇÃO
// ======================================================
async function enviarAvaliacaoSeNecessario(chatId, session) {
  if (session.enviouAvaliacao) return;

  await enviarAvaliacaoEmpresa(chatId, sessions);
  session.enviouAvaliacao = true;
}

async function enviarApresentacao(chatId) {
  const session = sessions[chatId];
  if (!session) return;

  if (session.enviandoApresentacao) {
    console.log(`⚠️ Já está enviando apresentação para ${chatId}`);
    return;
  }

  session.enviandoApresentacao = true;
  try {
    await sendTyping(chatId);
    await sendText(chatId, "📹 Aqui está nossa apresentação...");
  } finally {
    session.enviandoApresentacao = false;
  }
}

// ======================================================
// FUNÇÃO UNIFICADA PARA ENVIAR QUALQUER ORÇAMENTO
// ======================================================
async function enviarOrcamentoUnificado(
  chatId,
  servico,
  celebracaoId,
  convidados,
  horas,
  dias,
  modoManual = false
) {
  if (!sessions[chatId]) {
    sessions[chatId] = {
      servicosEnviados: [],
      orcamento: {},
    };
  }

  const session = sessions[chatId];

  if (horas !== undefined && horas !== null) {
    const horasNum = typeof horas === "number" ? horas : Number.parseInt(String(horas), 10);
    if (!Number.isNaN(horasNum)) session.orcamento.horas = horasNum;
  }

  if (!modoManual) {
    await enviarAvaliacaoSeNecessario(chatId, session);
  }

  // ⚠️ IMPORTANTE: Avaliação é enviada AUTOMATICAMENTE na primeira vez
  // Nunca permitir envio manual para evitar duplicatas
  // (Removido: if (modoManual && session.enviarAvaliacaoManual === true))

  while (session.enviandoAvaliacao) {
    await new Promise(resolve => setTimeout(resolve, 300));
  }

  if (session.processandoServico) {
    console.log(`⏳ Aguardando serviço anterior terminar para ${chatId}`);
    return;
  }

  session.processandoServico = true;

  try {
    switch (servico) {
      case 1:
        await enviarFotoCabine(chatId, celebracaoId, convidados, sessions, false);
        break;
      case 2:
        await enviarTotemFotografico(chatId, celebracaoId, convidados, sessions, false);
        break;
      case 3:
        await enviarPlataforma360(chatId, celebracaoId, convidados, sessions, false);
        break;
      case 4:
        await enviarFotoPaparazzi(chatId, celebracaoId, convidados, sessions, false);
        break;
      case 5:
        await enviarFotoLembranca(chatId, celebracaoId, convidados, sessions, false);
        break;
      case 6:
        await enviarFotografia(chatId, celebracaoId, convidados, sessions, false);
        break;
      case 7:
        await enviarSomDJ(chatId, celebracaoId, convidados, sessions, false);
        break;
      case 8:
        await enviarIluminacao(chatId, celebracaoId, convidados, sessions, false);
        break;
      // 🚧 Totem Retrô em teste, entra pelo 0 escondido e pelo #totemretro
      case 13:
        await enviarTotemRetro(chatId, celebracaoId, convidados, sessions, false);
        break;
      default:
        await sendText(chatId, "*⚠ Serviço inválido.*");
    }

  } finally {
    session.processandoServico = false;
  }

}

// ======================================================
// ENVIO DE ORÇAMENTO MANUAL (UNIFICADO E CORRIGIDO)
// ======================================================
// 📖 COMO USAR:
// 
// 1️⃣  UM ORÇAMENTO:
//     #iluminacao 0,2,120,6,1
//
// 2️⃣  MÚLTIPLOS ORÇAMENTOS (vírgula + espaço + #):
//     #fotocabine 0,2,120,6,1, #somdj 0,2,120,6,1, #iluminacao 0,2,120,6,1
//
// 3️⃣  COM CLIENTE ESPECÍFICO:
//     #fotocabine 0,2,120,6,1 -> 5521999999999
//
// 4️⃣  MÚLTIPLOS + CLIENTE:
//     #fotocabine 0,2,120,6,1, #somdj 0,2,120,6,1 -> 5521999999999
//
// 5️⃣  COM A APRESENTAÇÃO COMPLETA (fotos/vídeos):  +completo
//     #fotocabine 0,2,120,6,1 +completo -> 5521999999999
//
//     Desde 2026-07-15 o comando manda SÓ O PREÇO por padrão, igual ao fluxo
//     automático: o cliente recebe o orçamento e escolhe no menu se quer ver
//     os detalhes. Use "+completo" quando o cliente NUNCA viu o serviço e
//     você quer empurrar as fotos junto (lead frio que pediu por telefone).
//     A flag vale para o LOTE inteiro e pode ir em qualquer posição, igual
//     ao "->". Com ela, o menu não oferece "mais detalhes" do que já foi
//     mostrado.
//
// ======================================================


// ======================================================
// ENVIO DE MÚLTIPLOS ORÇAMENTOS — VERSÃO ATUALIZADA
// ======================================================

/** Evento multi-dia em que TODOS os dias têm o mesmo horário (o motor de
 *  orçamento só sabe orçar assim). `datasCorporativo` = mesmos horários por
 *  construção; `diasDetalhes` = cada dia com o seu, então confere um a um. */
function diasComMesmoHorario(orc) {
  if (!orc || !orc.horaInicio || !orc.horaFim) return false;
  if (orc.datasCorporativo?.length) return true;
  const dias = orc.diasDetalhes || [];
  if (!dias.length) return false;
  return dias.every(d => d && d.horaInicio === dias[0].horaInicio && d.horaFim === dias[0].horaFim);
}

/** Orçamento multi-dia que NÃO saiu sozinho (horários diferentes por dia, ou a
 *  geração falhou): sem este aviso o cliente ficava esperando e ninguém sabia. */
async function avisarOperadorOrcamentoManual(chatId, session, listaServicos) {
  try {
    const orc = session.orcamento || {};
    const dias = (orc.diasDetalhes?.length)
      ? orc.diasDetalhes.map((d, i) => `Dia ${i + 1}: ${d.data} ${d.horaInicio} às ${d.horaFim}`).join("\n")
      : `Datas: ${(orc.datasCorporativo || []).join(", ")}`;
    await sendText(
      OPERADOR_TELEFONE_ID,
      `📋 *Orçamento MULTI-DIA para montar à mão*\n` +
      `Cliente: ${String(chatId).replace(/\D+/g, "")} (${orc.nome || "sem nome"})\n` +
      `Serviços: ${(listaServicos || []).join(", ")}\n${dias}\n` +
      `O cliente foi avisado que a equipe envia em até 24h úteis.`
    );
  } catch (e) {
    console.error("⚠️ Não consegui avisar o operador do multi-dia:", e.message);
  }
}

async function enviarMultiplosOrcamentos(chatId, listaServicos, opcoes = {}) {
  const session = sessions[chatId];
  if (!session) return true;

  const orc = session.orcamento || {};

  /* 12/11/2026: depois de um PRELIMINAR, esta e a proposta DEFINITIVA. Ela
     substitui a preliminar: comeca do zero o registro do que foi enviado, para o
     PDF novo ter so os servicos escolhidos (sem juntar os do preliminar). */
  if (orc.situacao === "preliminar") {
    orc.servicosEnviados = [];
    orc.linksOrcamento = {};
    orc.situacao = "definitivo";
    await sendTyping(chatId);
    await sendText(chatId, "Pronto! ❤️ Segue a sua *proposta atualizada*, com os dados do seu evento. Ela substitui o orçamento preliminar.");
  } else if (!orc.situacao) {
    orc.situacao = "definitivo";
  }
  orc.enviadoSemDados = !dadosEssenciaisCompletos(orc);   // 14/12/2026: com os dados do evento = conta como entregue

  /* ✨ TOTEM RETRO JUNTO (Mario, 13/11/2026): pediu Totem Fotografico, ou Foto Cabine num casamento, recebe
     tambem o Totem Retro (servico novo, pouca gente conhece). Regra em utils/entendimentoLivre.js. */
  if (!opcoes.todos && !opcoes.semSugestao) {
    const comRetro = comRetroSugerido(listaServicos, orc.celebracaoId);
    if (comRetro.length > listaServicos.length) {
      console.log(`✨ ${chatId}: Totem Retrô incluído junto (${listaServicos.join(",")} -> ${comRetro.join(",")})`);
      listaServicos = comRetro;
      await sendTyping(chatId);
      await sendText(chatId, MSG_RETRO_SUGERIDO);
    }
  }

  // ==============================================================
  // EVENTO MULTI-DIA (corporativo=8 ou outros=9 com dias > 1)
  // Envia apresentação completa de cada serviço (sem PDF)
  // Depois envia o resumo unificado com nota de orçamento em preparo
  // ==============================================================
  const diasTotal = orc.dias || 1;
  const clbId     = orc.celebracaoId;

  if ((clbId === 8 || clbId === 9) && diasTotal > 1) {

    // Registra serviços como "enviados" para aparecerem no resumo
    listaServicos.forEach(id => {
      if (!orc.servicosEnviados) orc.servicosEnviados = [];
      if (!orc.servicosEnviados.includes(id)) orc.servicosEnviados.push(id);
    });

    // ✅ Envia avaliação da empresa UMA VEZ (igual ao fluxo normal de 1 dia)
    while (session.enviandoAvaliacao) {
      await new Promise(r => setTimeout(r, 300));
    }
    if (!session.enviouAvaliacao) {
      console.log(`📊 [Multi-dia] Enviando avaliação para ${chatId}`);
      await enviarAvaliacaoEmpresa(chatId, sessions);
      while (session.enviandoAvaliacao) {
        await new Promise(r => setTimeout(r, 300));
      }
      session.enviouAvaliacao = true;
    }

    // Deduplicação de moldura/comocontratar igual ao fluxo normal
    const servicosComMolduraM = [1, 2, 4, 5, 13];
    const ultimoComMolduraM   = [...listaServicos].reverse()
      .find(id => servicosComMolduraM.includes(id));

    // Envia apresentação de cada serviço (apenasFluxo=true → pula PDF)
    for (const [idx, servico] of listaServicos.entries()) {
      sessions[chatId]._envioMultiplo = {
        ehUltimo:           idx === listaServicos.length - 1,
        ehUltimoComMoldura: servico === ultimoComMolduraM,
        servicosNaLista:    listaServicos,
        apenasFluxo:        true   // ← sinaliza para pular PDF em todos os serviços
      };

      await enviarOrcamentoUnificado(
        chatId,
        servico,
        orc.celebracaoId,
        orc.convidados,
        orc.horas || 4,
        diasTotal,
        true
      );

      await new Promise(r => setTimeout(r, 600));
    }

    delete sessions[chatId]._envioMultiplo;

    /* 🧾 ORÇAMENTO AUTOMÁTICO TAMBÉM NO MULTI-DIA (Mario, 13/10/2026).
       O caso: cliente corporativo de 2 dias (08 e 09/12, mesmo horário 11h às
       18h) deu TODOS os dados e não recebeu orçamento nenhum: só a apresentação
       e "nossa equipe vai analisar", com o follow-up cobrando depois. O motor do
       PhotoMusic Pro já orça N dias do mesmo horário (dias x preço, com o
       desconto de vários dias), então quando todos os dias têm o MESMO horário o
       PDF sai na hora. Horários DIFERENTES por dia o motor não sabe orçar: aí
       segue o caminho manual de sempre, mas AGORA o operador é avisado. */
    orc.orcamentoAutomatico = false;
    if (diasComMesmoHorario(orc)) {
      const _jaTinha = Object.keys(orc.linksOrcamento || {}).length > 0;
      try {
        orc.orcamentoAutomatico = await enviarOrcamentoGerado(chatId, session, listaServicos, {
          segundaRodada: _jaTinha, situacao: "definitivo"
        });
      } catch (e) {
        console.error("⚠️ [Multi-dia] orçamento gerado não saiu:", e.message);
      }
    }
    if (!orc.orcamentoAutomatico) {
      await avisarOperadorOrcamentoManual(chatId, session, listaServicos);
    }

    // Resumo unificado (cronograma; só diz "orçamento em preparo" se o PDF não saiu)
    await enviarResumoCliente(chatId, session);

    await sendTyping(chatId);
    await sendText(chatId, "Deus abençoe você e sua equipe, grandiosamente!!! 🙏✨");

    session.step = "finalizado";

    if (!orc.capturado) {
      orc.capturado = true;
      capturarClienteOrcamento(chatId, session).catch(() => {});
    }
    return;
  }

  // ==============================================================
  // FLUXO NORMAL — 1 dia ou evento não corporativo/outros
  // ==============================================================

  // Serviços com molduradasfotos.mp3 (para deduplicação)
  const servicosComMoldura = [1, 2, 4, 5, 13];
  const ultimoComMoldura   = [...listaServicos].reverse()
    .find(id => servicosComMoldura.includes(id));

  // ✅ Aguardar avaliação ser enviada (máximo 1 vez)
  while (session.enviandoAvaliacao) {
    await new Promise(r => setTimeout(r, 300));
  }

  if (session.enviandoOrcamentos) {
    console.log(`⚠️ Já está enviando orçamentos para ${chatId}`);
    return true;
  }

  session.enviandoOrcamentos = true;

  try {
    /* 📄 ENVIO COMERCIAL (12/11/2026): PRIMEIRO o PDF e o link alternativo.
       Avaliacoes, depoimentos e videos ficam no "Quero mais detalhes" (sob pedido).
       A apresentacao por servico so roda para servico SEM preco automatico nesta
       celebracao: e ela que manda a mensagem de "orcamento especial". */
    const celebPdf = session.orcamento.celebracaoId;
    const geradosAgora = listaServicos.filter(id => usaOrcamentoGerado(id, celebPdf));
    const semPrecoAgora = listaServicos.filter(id => !geradosAgora.includes(id));
    geradosAgora.forEach(id => registrarServicoEnviado(session, id));

    const _jaTinhaOrcamento = Object.keys(session.orcamento?.linksOrcamento || {}).length > 0;
    if (geradosAgora.length) {
      await enviarOrcamentoGerado(chatId, session, listaServicos, {
        segundaRodada: _jaTinhaOrcamento, situacao: "definitivo"
      });
    }

    for (const [idx, servico] of semPrecoAgora.entries()) {
      while (session.processandoServico) {
        await new Promise(r => setTimeout(r, 300));
      }
      sessions[chatId]._envioMultiplo = {
        apenasOrcamento:   true,
        ehUltimo:          idx === semPrecoAgora.length - 1,
        ehUltimoComMoldura: servico === ultimoComMoldura,
        servicosNaLista:   listaServicos
      };
      const celebracaoId = session.orcamento.celebracaoId;
      const convidados   = session.orcamento.convidados;
      const horas        = Number.parseInt(session.orcamento.duracao, 10) || session.orcamento.horas || 4;
      const diasServ     = session.orcamento.dias || 1;
      await enviarOrcamentoUnificado(chatId, servico, celebracaoId, convidados, horas, diasServ, true);
      registrarServicoEnviado(session, servico);
      await new Promise(resolve => setTimeout(resolve, 600));
    }
    delete sessions[chatId]._envioMultiplo;

    /* GuestBook: vai UMA vez, depois do arquivo, quando ha cabine/totem. */
    if ([1, 2, 13].some(id => geradosAgora.includes(id))) {
      try {
        const { enviarGuestbook } = require("./services/guestbook.js");
        await enviarGuestbook(chatId, session.orcamento.celebracaoId, "Foto Cabine ou Totem");
      } catch (e) {
        console.error("⚠️ GuestBook:", e.message);
      }
    }

    // 📌 RESUMO FINAL DO EVENTO PARA O CLIENTE (UMA VEZ)
    await enviarResumoCliente(chatId, session);

    await sendTyping(chatId);
    await sendText(chatId, "Perfeito! Qualquer dúvida estou por aqui 😊");

    await sendTyping(chatId);
    await sendText(chatId, "Deus abençoe você e sua família, grandiosamente!!!");

    // Captura aniversário do cliente para sistema de comemorações (fire and forget)
    if (!session.orcamento?.capturado) {
      session.orcamento = session.orcamento || {};
      session.orcamento.capturado = true;
      capturarClienteOrcamento(chatId, session).catch(() => {});
    }

    // Menu dinâmico: detalhes (se houver o que detalhar), mais orçamento
    // (se houver o que orçar) e a saída. Define o step por dentro.
    await perguntarPosOrcamento(chatId, session);

    return;

  } finally {
    session.enviandoOrcamentos = false;
    // Garante limpeza das flags mesmo em caso de erro
    delete sessions[chatId]?._envioMultiplo;
  }
}

// ======================================================
// PERGUNTAR SE O CLIENTE QUER MAIS ORÇAMENTOS
// ======================================================
async function perguntarMaisOrcamentos(chatId) {
  await sendTyping(chatId);
  await sendText(
    chatId,
    "Deseja orçamento de mais algum serviço?\n\n" +
      "*1* - Sim, desejo mais orçamentos\n" +
      "*2* - Não, por enquanto é só"
  );
}

// ======================================================
// SERVIÇOS — nome por id
// ======================================================
const SERVICOS_NOMES = {
  1: "Foto Cabine",
  2: "Totem Fotográfico",
  3: "Plataforma 360º",
  4: "Foto Paparazzi Digital",
  5: "Foto Lembrança",
  6: "Cobertura Fotográfica",
  7: "Som Completo com DJ",
  8: "Iluminação para Pista de Dança",
  13: "Totem Retrô"
};

// O id 13 é o mesmo do PhotoMusic Pro de propósito, para o link do orçamento
// casar com o serviço de lá.
const SERVICO_TOTEM_RETRO = 13;

/* ======================================================
   SERVIÇO DITO POR EXTENSO (Mario, 01/09/2026)
   ======================================================
   Caso real: "Gostaria de saber do valor da cabine?". O bot só sabia ler o
   NÚMERO do menu, então respondeu com o mesmo menu de boas-vindas duas vezes,
   o cliente não voltou e uma hora depois levou os 9 orçamentos de uma vez. A
   palavra "cabine" estava lá na mensagem desde o primeiro minuto.

   🚨 A ORDEM DA LISTA IMPORTA: "totem retrô" tem a palavra "totem" dentro.
   O Retrô vem antes do Totem Fotográfico, senão todo Retrô vira Totem.

   O texto é comparado SEM acento e em minúsculas, por isso os padrões são
   escritos em ascii. As bordas `\b` são obrigatórias: sem elas "som" casa
   dentro de "somos" (a própria mensagem de boas-vindas diz "Somos a empresa").
*/
const { lerAlteracaoDeServicos } = require("./utils/alterarServicos.js");
const PALAVRAS_SERVICO = [
  { id: 13, re: /\b(totem\s*retro|retro)\b/ },
  { id: 1,  re: /\b(foto\s*cabine|cabine\s*de\s*foto|cabine|photo\s*booth|fotocabine)\b/ },
  { id: 2,  re: /\b(totem\s*fotografico|totem)\b/ },
  { id: 3,  re: /(plataforma\s*360|\b360\b|\bgiratoria\b)/ },
  { id: 4,  re: /\bpaparazz?i\b/ },
  { id: 5,  re: /\b(foto\s*lembranca|lembranca|ima\s*de\s*geladeira)\b/ },
  { id: 6,  re: /\b(cobertura\s*fotografica|fotografo|fotografa|fotografia)\b/ },
  { id: 7,  re: /\b(som\s*e?\s*dj|dj|sonorizacao|som\s*completo)\b/ },
  { id: 8,  re: /\b(iluminacao|luz\s*da\s*pista|pista\s*de\s*danca)\b/ },
];

/* ======================================================
   VEIO DA PÁGINA DE SERVIÇO DO SITE (Mario, 09/09/2026)
   ======================================================
   Os botões das páginas de serviço abrem o WhatsApp com a mensagem já
   escrita, e ela termina em "Vim pelo site". Quem clicou ali leu a página
   inteira e já quer o valor: mostrar o menu de boas-vindas seria mandar
   essa pessoa escolher de novo o que ela acabou de escolher.

   🚨 É a MARCA que separa, não o serviço citado. Quem chama direto no
   WhatsApp e diz "cabine" continua vendo o menu, porque pode querer
   galeria, suporte ou falar de um contrato. Sem a marca, nada muda. */
const VEIO_DO_SITE = /\bvim\s*pelo\s*site\b/;

/* Quem NÃO pode receber orçamento automático: o cliente que já contratou e
   está com problema. Ele cita o serviço do mesmo jeito ("a cabine do meu
   casamento não chegou") e receber uma tabela de preços no lugar de ajuda
   seria péssimo. Nesses casos o menu continua sendo a resposta certa
   (opções 3 e 4). */
const NAO_E_ORCAMENTO = /\b(contratei|contratado|contratada|contratamos|ja\s*fechei|suporte|problema|reclamacao|reclamar|nao\s*chegou|atras[ao]|cancelar|cancelamento|nota\s*fiscal|contrato)\b/;

/* ======================================================
   🤖 IA DE ENTENDIMENTO - FASE 1 (Mario, 11/09/2026)
   ======================================================
   A IA entra como ÚLTIMA tentativa, depois que o detector por palavra-chave
   já não achou nada. Ela não escreve nada para o cliente: devolve só o
   caminho (serviço ou opção do menu) e quem fala continua sendo o código de
   sempre. Detalhe e chave de desligar em utils/roteadorIA.js.

   🚨 O roteador é montado na PRIMEIRA chamada, não aqui: SERVICOS_NOMES e
   LABELS_MENU são `const` declarados neste mesmo arquivo, e montar no corpo
   do módulo dependeria da ordem das declarações. */
let _roteadorIA = null;
function roteadorIA() {
  if (!_roteadorIA) {
    _roteadorIA = criarRoteadorIA({ servicos: SERVICOS_NOMES, opcoesMenu: LABELS_MENU });
  }
  return _roteadorIA;
}

/**
 * Pergunta à IA para onde vai a mensagem e EXECUTA o caminho encontrado.
 * Devolve true quando cuidou da mensagem (o chamador deve dar `return`).
 *
 * 🚨 Quando a IA lê "opção do menu", ela não entra no fluxo direto: cai na
 * mesma tela de confirmação que o cliente já vê ao digitar um número. A IA
 * propõe, o cliente confirma, o código de sempre executa.
 */
async function tentarRoteadorIA(chatId, session, texto, opcoes = {}) {
  /* Quem já contratou e está com problema nunca pode receber tabela de preço.
     Aqui a IA ainda ajuda (mandando para suporte), mas só pelo menu. */
  const jaECliente = NAO_E_ORCAMENTO.test(normalizarParaBusca(texto));

  let r = null;
  try {
    r = await roteadorIA().interpretar(texto, { permitirServicos: !jaECliente });
  } catch (e) {
    console.warn(`⚠️ IA roteador: ${e.message}. Seguindo pelo fluxo de sempre.`);
    return false;
  }
  if (!r) return false;

  if (r.acao === "servicos") {
    if (opcoes.permitirServicos === false) return false;
    await iniciarOrcamentoComServicosDitos(chatId, session, r.servicos);
    return true;
  }

  if (r.acao === "menu") {
    if (opcoes.permitirMenu === false) return false;
    /* 🔁 14/12/2026 (caso ALINE): ela tocou "Sim, é isso" e a IA leu "opção 1" de novo: o bot pediu a MESMA
       confirmação outra vez. Quem respondeu "Sim, é isso" já confirmou: entra direto na opção. */
    if (opcaoPorTitulo(texto, ROTULOS_CONFIRMACAO) === "1") {
      const op = session.opcaoMenuPendente || r.opcaoMenu;
      session.opcaoMenuPendente = null;
      await executarOpcaoMenu(chatId, session, op, numeroDeEntrada(chatId) || normalizarNumero(chatId));
      return true;
    }
    await pedirConfirmacaoOpcao(chatId, session, r.opcaoMenu);
    return true;
  }

  return false;
}

/* Acima disto, o cliente confirma quantos dias tem o evento. Ver o caso ADERJ
   no passo `orcamento_dias`. Foto cabine de 5 dias já é feira/congresso. */
const DIAS_SEM_CONFIRMAR = 5;

/** Evento longo pede confirmação antes de virar N rodadas de data/horário. */
function precisaConfirmarDias(n) {
  /* 🚨 CONFIRMA A PARTIR DE 2 DIAS (Mario, 13/10/2026). Antes so acima de
     DIAS_SEM_CONFIRMAR. Mas e o NUMERO DE DIAS que define quantas datas o bot
     vai pedir: quem digita 3 sem querer leva um interrogatorio de 3 datas e
     DESISTE do orcamento - o Mario perdeu cliente assim. Perguntar uma vez
     custa uma mensagem; errar custa o lead inteiro. */
  return Number(n) > 1;
}

/**
 * O cliente colou o PEDIDO no lugar do nome?
 * Caso ADERJ (12/09/2026): o briefing inteiro virou o campo Nome.
 * Nome de gente é curto, numa linha só e com poucas palavras. Qualquer coisa
 * fora disso é texto livre, não nome.
 */
function pareceBriefing(texto) {
  const cru = String(texto || "").trim();
  return cru.length > 60 || cru.includes("\n") || cru.split(/\s+/).length > 6;
}

/** Grava a quantidade de dias e segue para data/horário. Sai de um lugar só
    porque dois caminhos chegam aqui: o normal e o que passou pela confirmação. */
async function aplicarDiasDoEvento(chatId, session, dias) {
  session.orcamento.dias = dias;

  if (dias === 1) {
    session.step = "orcamento_data";
    await perguntarDataEvento(chatId, session, "Qual a data do evento? (Ex: *01/06/2026* ou *9 de setembro*)");
    return;
  }

  session.step = "orcamento_horarios_iguais";
  await sendTyping(chatId);
  await sendButtonList(
    chatId,
    `Seu evento terá *${dias} dias*. 📅\n\n` +
    `Os horários de início e término serão os *mesmos em todos os dias*?`,
    [
      { id: "1", label: "Sim, são iguais" },
      { id: "2", label: "Variam por dia" }
    ]
  );
}

/* ======================================================
   🚨 O CLIENTE RESPONDE COM O TÍTULO, NÃO COM O NÚMERO
   ======================================================
   Caso real (cliente Helena, 15/09/2026): ela respondeu "Solicitar um
   orçamento" e depois "Quero outra opção", que são os TÍTULOS das opções. O
   bot só sabia ler dígito (`replace(/\D+/g, "")`), então as duas viraram
   string vazia: ela recebeu "Opção inválida" tendo dito exatamente o que
   queria, e acabou parando num fluxo que não era o dela.

   Acontece quando a lista clicável não devolve o `selectedRowId` esperado:
   WhatsApp Web, aparelho antigo, ou quando a pessoa responde CITANDO a
   mensagem e copiando o texto da opção. A `utils/sendOptionList.js` já avisa
   que botão é camada e a Z-API é instável; isto é a outra metade do seguro.

   Compara sem acento, sem maiúscula e sem pontuação, e aceita tanto o título
   inteiro quanto o título com o número na frente ("1 - Solicitar um...").
*/
/* Os dois botões da tela de confirmação. Ficam num lugar só porque o texto
   que a gente ENVIA tem que ser o mesmo que a gente sabe LER de volta: foi
   justamente o "Quero outra opção" digitado que o bot não reconheceu. */
const ROTULOS_CONFIRMACAO = {
  "1": "Sim, é isso",
  "2": "Quero outra opção",
};

function opcaoPorTitulo(texto, titulos) {
  const limpar = s => normalizarParaBusca(s)
    .replace(/[*_~`]/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const alvo = limpar(texto);
  if (!alvo) return null;

  for (const id of Object.keys(titulos)) {
    const titulo = limpar(titulos[id]);
    if (!titulo) continue;
    // "solicitar um orcamento"  ou  "1 solicitar um orcamento"
    if (alvo === titulo || alvo === `${limpar(id)} ${titulo}`) return id;
  }
  return null;
}

/** Tela de confirmação da opção do menu (evita entrar no fluxo errado). */
async function pedirConfirmacaoOpcao(chatId, session, opcao) {
  session.opcaoMenuPendente = opcao;
  session.step = "confirmar_opcao_menu";
  await sendTyping(chatId);
  await sendButtonList(
    chatId,
    `Só pra confirmar 😊 você escolheu:\n\n*${LABELS_MENU[opcao]}*\n\nEstá certo?`,
    Object.keys(ROTULOS_CONFIRMACAO).map(id => ({ id, label: ROTULOS_CONFIRMACAO[id] }))
  );
}

/* ======================================================
   COMANDO DO OPERADOR DIGITADO ERRADO (Mario, 02/09/2026)
   ======================================================
   O guia só respondia à igualdade EXATA de "#orcamentomanual". Bastou sair
   "#orcamentomanuel" para o bot ignorar o pedido e cuspir a parede de
   "não consegui identificar o cliente destino", que não tem nada a ver com
   o que foi pedido. Acento tem o mesmo efeito: "#orçamentomanual" também
   não batia.

   A comparação agora tira acento, tira o que não é letra e ainda aceita até
   DOIS erros de digitação (Levenshtein), que cobre letra trocada, faltando,
   sobrando ou invertida. É comando de OPERADOR, não de cliente: errar para
   o lado de responder é sempre melhor do que a parede. */
function distanciaEdicao(a, b) {
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let linha = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let anterior = linha[0];
    linha[0] = i;
    for (let j = 1; j <= n; j++) {
      const guardado = linha[j];
      linha[j] = Math.min(
        linha[j] + 1,          // remoção
        linha[j - 1] + 1,      // inserção
        anterior + (a[i - 1] === b[j - 1] ? 0 : 1) // troca
      );
      anterior = guardado;
    }
  }
  return linha[n];
}

/** "#Orçamento-Manual" -> "orcamentomanual" (só letras e números). */
function chaveComando(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/**
 * O comando digitado é um destes? Aceita apelido exato ou até 2 erros de
 * digitação (só para palavras de 6+ letras, senão "#som" viraria "#sim").
 */
function comandoBate(digitado, apelidos) {
  const k = chaveComando(digitado);
  if (!k) return false;
  for (const alvo of apelidos) {
    const a = chaveComando(alvo);
    if (k === a) return true;
    if (a.length >= 6 && distanciaEdicao(k, a) <= 2) return true;
  }
  return false;
}

/** Tira acento e baixa a caixa, para os padrões acima serem simples. */
function normalizarParaBusca(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Serviços citados por extenso numa mensagem livre.
 * Devolve [] quando não achou nada ou quando a mensagem é de quem JÁ é
 * cliente (aí quem responde é o menu, não a tabela de preços).
 */
function detectarServicosNoTexto(texto) {
  const t = normalizarParaBusca(texto);
  if (!t || NAO_E_ORCAMENTO.test(t)) return [];

  /* 🚨 O trecho que casou é CONSUMIDO (vira espaco). "totem retro" tem a
     palavra "totem" dentro: sem consumir, um pedido de Retro saia como Retro
     + Totem Fotografico e o cliente recebia dois orcamentos, um deles errado.
     Foi o banco de medicao que pegou. */
  let resto = t;
  const achados = [];
  const negados = new Set();
  for (const { id, re } of PALAVRAS_SERVICO) {
    const g = new RegExp(re.source, "g");
    let m, achou = false;
    while ((m = g.exec(resto)) !== null) {
      achou = true;
      if (servicoNegadoNoTrecho(resto.slice(Math.max(0, m.index - 60), m.index))) negados.add(id);
      if (m[0].length === 0) g.lastIndex++;
    }
    if (achou && !achados.includes(id)) {
      achados.push(id);
      resto = resto.replace(new RegExp(re.source, "g"), (x) => " ".repeat(x.length));   // mantém as posições para o "não quero" ao lado
    }
  }
  /* 09/12/2026 (caso Vilma): o cliente DESCREVE o serviço sem dizer o nome ("aquele que tira a foto, tirinha ou 10x15",
     "o álbum na hora", "o vídeo em câmera lenta"). Só entra quando nenhum nome foi dito ("o totem que revela a foto na hora"
     é Totem, não Cabine). */
  if (!achados.length) {
    for (const { id, re } of DESCRICOES_SERVICO) {
      const g = new RegExp(re.source, "g");
      let m, achou = false;
      while ((m = g.exec(resto)) !== null) {
        achou = true;
        if (servicoNegadoNoTrecho(resto.slice(Math.max(0, m.index - 60), m.index))) negados.add(id);
        if (m[0].length === 0) g.lastIndex++;
      }
      if (achou && !achados.includes(id)) { achados.push(id); resto = resto.replace(new RegExp(re.source, "g"), (x) => " ".repeat(x.length)); }
    }
  }
  return achados.filter(id => !negados.has(id));
}

/* 09/12/2026 (caso Vilma): "Eu não tenho interesse no DJ e Som" era lido como PEDIDO de DJ e o bot orçava o que ela recusou.
   O trecho antes do serviço (até a pontuação ou o "mas") diz que não quer? Então o serviço NÃO conta. */
function servicoNegadoNoTrecho(antes) {
  const clausula = String(antes || "").split(/[.,;!?\n]|\bmas\b|\bporem\b|\bso\b/).pop();
  return /\b(sem|dispenso|dispensa|dispensamos|dispensar|menos|exceto|nem|retire|tira|tirar|nao\s+(quero|queria|quer|queremos|tenho|temos|preciso|precisa|precisamos|vou|vamos|pretendo|pretendemos|desejo|necessito|gostaria|interessa|vai\s+precisar|vamos\s+precisar))\b/.test(clausula);
}
const DESCRICOES_SERVICO = [
  // "álbum" NÃO é serviço: é o GuestBook (adicional da foto impressa, tratado em contratar_guestbook). Corrigido pelo Mario em 09/12/2026.
  { id: 3, re: /\b(camera\s*lenta|slow\s*motion|video\s*(em\s*)?(camera\s*)?lenta|video\s*girat\w*)\b/ },
  // "tirinha" sozinha NÃO entra aqui: é ambígua (3 serviços) e tem passo próprio (escolher_tirinha)
  { id: 1, re: /\b(adere[cç]os?|10\s*x\s*15|fotos?\s*impressas?|revela\w*\s+(a\s+|as\s+)?fotos?|fotos?\s+na\s+hora|copia\s+da\s+(sua\s+)?foto|fotos?\s+ilimitadas?)\b/ },
];


/* ======================================================
   🔢 NÚMERO QUE O CLIENTE DIGITA  x  ID INTERNO DO SERVIÇO
   (renumeração aprovada pelo Mario em 17/08/2026)
   ======================================================
   O Totem Retrô saiu do "0 escondido" e entrou no menu de verdade. Como o menu
   do WhatsApp é de UM DÍGITO e o 9 é "TODOS", os 9 serviços só cabem usando o
   ZERO: 0 a 8 são os serviços e o 9 segue sendo todos.

   🚨 A NUMERAÇÃO INTERNA NÃO MUDOU. O Retrô continua id 13 (o mesmo do
   WordPress), a Cabine continua id 1. O que muda é só o número que aparece
   para o cliente, e a tradução mora AQUI, num lugar só. Nunca imprimir id
   interno num menu: "13 - Totem Retrô" seria lido pelo parser como 1 e 3
   (Cabine + Plataforma), que é um bug que já aconteceu no endpoint do WP. */
const EXIBICAO_PARA_ID = {
  0: 1,   // Foto Cabine (carro-chefe, abre a lista)
  1: 13,  // Totem Retrô
  2: 2,   // Totem Fotográfico
  3: 3,   // Plataforma 360º
  4: 4,   // Foto Paparazzi Digital
  5: 5,   // Foto Lembrança
  6: 6,   // Cobertura Fotográfica
  7: 7,   // Som Completo com DJ
  8: 8,   // Iluminação para Pista de Dança
};
const ID_PARA_EXIBICAO = Object.fromEntries(
  Object.entries(EXIBICAO_PARA_ID).map(([exib, id]) => [id, Number(exib)])
);

/** Número que o cliente vê para um serviço (ex.: id 13 -> "1"). */
function numeroExibicao(id) {
  const n = ID_PARA_EXIBICAO[Number(id)];
  return n === undefined ? null : n;
}

/** Ordem do MENU, não a dos ids: é ela que manda em toda lista mostrada. */
const TODOS_SERVICOS = Object.keys(EXIBICAO_PARA_ID)
  .map(Number).sort((a, b) => a - b)
  .map(exib => EXIBICAO_PARA_ID[exib]);

/** Linha "*0* - Foto Cabine" para os ids dados, na ordem do menu. */
function linhasMenuServicos(ids) {
  return ids
    .filter(id => numeroExibicao(id) !== null)
    .sort((a, b) => numeroExibicao(a) - numeroExibicao(b))
    .map(id => `*${numeroExibicao(id)}* - ${SERVICOS_NOMES[id]}`)
    .join("\n");
}

/* ======================================================
   🛒 PEDIDO DO CATÁLOGO DO WHATSAPP -> SERVIÇOS (2026-09-07)
   ======================================================
   O cliente marca os produtos no catálogo e envia. O `server.js` já traduziu
   isso em texto (utils/webhookPayload.js); aqui cada item vira um id de
   serviço, em três tentativas, da mais segura para a mais frouxa:

   1. SKU = SLUG do catálogo do WordPress ("foto-cabine", "totem-retro").
      É a via robusta: renomear o produto no catálogo não quebra nada.
   2. NOME do produto, pelo mesmo detector de quem escreve "quero a cabine".
   3. SKU = número do MENU do bot ("0" Cabine, "1" Retrô...), por último de
      propósito: o WhatsApp preenche SKU sozinho em alguns casos, e um "1"
      solto virando Totem Retrô calado seria pior do que não reconhecer.

   🚨 Nada aqui adivinha: item que não bate com nenhuma das três NÃO vira
   serviço. Quem trata isso é o chamador, avisando o operador. */
const ID_POR_SLUG_CATALOGO = Object.fromEntries(
  Object.entries(SLUG_POR_SERVICO).map(([id, slug]) => [slug, Number(id)])
);

/** Normaliza o SKU: sem acento, minúsculo, sem prefixo "pm-", espaço vira "-". */
function normalizarSku(sku) {
  return String(sku || "")
    .trim().toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/^pm[-_ ]+/, "")
    .replace(/[_\s]+/g, "-");
}

/** SKU que é o slug do serviço ("foto-cabine") -> id interno. */
function idPorSlugCatalogo(sku) {
  const s = normalizarSku(sku);
  return s && ID_POR_SLUG_CATALOGO[s] ? ID_POR_SLUG_CATALOGO[s] : null;
}

/** SKU que é o número do menu ("0" a "8") -> id interno. O 9 (TODOS) não vale
 *  aqui: no catálogo o cliente escolhe produto, não "tudo". */
function idPorNumeroMenu(sku) {
  const s = normalizarSku(sku);
  if (!/^[0-8]$/.test(s)) return null;
  return EXIBICAO_PARA_ID[Number(s)] ?? null;
}

/**
 * Ids dos serviços pedidos no catálogo, na ordem em que o cliente escolheu.
 * @param {{itens: Array<{nome: string, sku: string}>}} pedido
 * @returns {number[]} vazio quando nenhum item foi reconhecido.
 */
function servicosDoPedidoCatalogo(pedido) {
  const ids = [];
  const add = id => { if (id && !ids.includes(id)) ids.push(id); };

  for (const item of pedido?.itens || []) {
    const porSlug = idPorSlugCatalogo(item.sku);
    if (porSlug) { add(porSlug); continue; }

    const porNome = detectarServicosNoTexto(item.nome);
    if (porNome.length) { porNome.forEach(add); continue; }

    add(idPorNumeroMenu(item.sku));
  }
  return ids;
}

// ======================================================
// MENU PÓS-ORÇAMENTO (dinâmico) — ideia da Adriana, 2026-07-15
// ======================================================
// O cliente recebe o ORÇAMENTO logo depois da prova social; os detalhes
// (fotos/vídeos) só vão se ele PEDIR. Antes, ele levava ~80 mensagens antes
// de ver um preço.
//
// O menu se monta a partir de 2 conjuntos:
//   orçados    = session.orcamento.servicosEnviados
//   detalhados = session.orcamento.servicosDetalhados
// Regra:
//   existe orçado ainda NÃO detalhado → "mais detalhes"
//   existe serviço ainda NÃO orçado   → "mais orçamento"
//   sempre                            → "por enquanto é só"
//
// Os 3 menus que o Mario desenhou são este MESMO menu em estados diferentes:
// quando tudo já foi detalhado, a 1ª opção some sozinha e sobram 2. E cabe
// em 3 botões, que é o limite do WhatsApp.
function servicosParaDetalhar(session) {
  const orcados    = session.orcamento?.servicosEnviados   || [];
  const detalhados = session.orcamento?.servicosDetalhados || [];
  return orcados.filter(s => !detalhados.includes(s));
}

// Quantos serviços o bot detalha de uma vez sem perguntar (Mario, 17/08/2026).
// Cada serviço detalhado é uma dezena de mídias + o PDF do orçamento; quem
// pediu "9 - todos" e clicou em "mais detalhes" levava uma enxurrada com cara
// de spam. Acima deste teto o bot PERGUNTA de quais serviços ele quer.
const MAX_DETALHES_DE_UMA_VEZ = 4;

// Pausa entre um serviço e o seguinte no envio em lote (o "envio pausado" que
// o Mario pediu). Bem maior que os 600ms do orçamento, porque aqui vão fotos,
// vídeos, áudios e o PDF de cada serviço.
const PAUSA_ENTRE_DETALHES_MS = 3000;

// Menu de quais serviços detalhar. Usa os MESMOS números do menu de serviços
// (1 = Foto Cabine ... 8 = Iluminação, 9 = todos), para o cliente responder
// igual ao que já respondeu ao pedir o orçamento: "134" ou "1,3,4".
function textoMenuDetalhes(disponiveis) {
  /* 🚨 NÚMERO DE EXIBIÇÃO, NUNCA O ID INTERNO. Aqui era `*${s}*` com o id, e
     com o Totem Retrô no menu isso imprimiria "13 - Totem Retrô", que o parser
     leria como 1 e 3 (Cabine + Plataforma). Mesmo bug que já aconteceu no
     endpoint do WordPress. (Mario, 17/08/2026.) */
  return `Você pediu orçamento de *${disponiveis.length} serviços*. De quais deles você quer ver os *detalhes*?\n\n` +
    "Digite os números, colados ou separados por vírgula (ex: *0,3,4* ou *034*):\n\n" +
    linhasMenuServicos(disponiveis) +
    "\n*9* - *TODOS*";
}

// Traduz a resposta do menu de detalhes na lista de serviços. Reaproveita o
// parser do orçamento (dígitos colados, vírgula, 9 = todos) e depois filtra
// pelos que ele realmente orçou e ainda não viu.
function extrairServicosDetalhe(texto, disponiveis) {
  // "todos" / "tudo" escrito por extenso vale o mesmo que o 9: tem cliente que
  // responde com a palavra em vez do número.
  const limpo = String(texto || "").toLowerCase();
  if (/\b(todos|todas|tudo)\b/.test(limpo)) return [...disponiveis];

  const escolhidos = extrairServicosDaMensagem(texto);
  return disponiveis.filter(s => escolhidos.includes(s));
}

function servicosParaOrcar(session) {
  const orcados = session.orcamento?.servicosEnviados || [];
  return TODOS_SERVICOS.filter(s => !orcados.includes(s));
}

function registrarServicoDetalhado(session, servico) {
  session.orcamento = session.orcamento || {};
  session.orcamento.servicosDetalhados = session.orcamento.servicosDetalhados || [];
  if (!session.orcamento.servicosDetalhados.includes(servico)) {
    session.orcamento.servicosDetalhados.push(servico);
  }
}

/* 14/11/2026 (Mario + ChatGPT): MENU FINAL COMERCIAL. Antes eram 3 opções que mudavam conforme o
   estado (detalhes / mais orçamento / é só) e o cliente não tinha como dizer "quero contratar" nem
   "tenho uma dúvida" pelo número. Agora são 5 opções FIXAS, sempre no mesmo número:
     1 contratar (fluxo de contratação, sobre o orçamento enviado; com vários, pergunta qual)
     2 dúvida (o cliente escreve, vai para a equipe, nada do questionário é refeito)
     3 detalhes dos serviços (o envio de sempre)
     4 outro orçamento (os anteriores continuam guardados)
     5 por enquanto é só (encerra com educação; NÃO marca como perdido nem bloqueia contato)
   ⚠️ 5 opções passam do limite de 3 botões do WhatsApp: vai como texto numerado (que é o que
   o cliente responde de qualquer jeito). Menu antigo guardado em sessão ("1 detalhes", "2 mais
   orçamento", "3 é só") segue funcionando: a resposta é traduzida pela ação, não pela posição. */
const CABECALHO_MENU_POS = "Gostou da nossa proposta? 😊📸\nComo posso te ajudar agora?";

function montarMenuPosOrcamento(session) {
  return [
    { acao: "contratar", label: "✅ *Quero contratar*" },   // 14/11 (Mario): só a 1 com emoji, em negrito
    { acao: "duvida",    label: "Tenho uma dúvida" },
    { acao: "detalhes",  label: "Quero conhecer mais detalhes dos serviços" },
    // 02/12/2026 (Mario, caso Jonathas): evento de 7h ou mais orçado inteiro -> refazer com menos horas
    ...(podeOrcarMenosHoras(session) ? [{ acao: "menos_horas", label: "Quero este orçamento com *menos horas*" }] : []),
    { acao: "orcamento", label: "Quero outro orçamento" },
    { acao: "fim",       label: "Por enquanto é só, obrigado(a)" },
  ].map((o, i) => ({ ...o, id: String(i + 1) }));
}

/* ⏰ MESMO ORÇAMENTO COM MENOS HORAS (Mario, 02/12/2026, caso Jonathas): evento de 13h às 22h, o cliente
   escolheu "o evento todo", recebeu o orçamento de 9h+ e depois queria o MESMO orçamento só com 4 horas.
   Caiu em "outro orçamento" (outro serviço). Agora, quando o orçamento saiu com 7 horas ou mais, o menu
   final oferece refazer os MESMOS serviços com menos horas: pergunta quantas e manda a proposta nova.
   O serviço começa no início do evento; outro horário dentro do evento a equipe combina com o cliente. */
function podeOrcarMenosHoras(session) {
  const o = (session && session.orcamento) || {};
  return (o.servicosEnviados || []).length > 0 && (Number(o.dias) || 1) <= 1 && !temDoisPeriodos(o)
    && !!o.horaInicio && !!o.horaFim && Number(o.horas) >= HORAS_PERGUNTAR_PERIODO_SERVICO;
}
const HORAS_POR_EXTENSO = { uma: 1, um: 1, duas: 2, dois: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 };
/** "4", "4h", "4 horas", "apenas 4 horas", "quatro horas" -> 4. Nada de hora de relógio ("14:00") nem data. */
function lerHorasPedidas(texto) {
  const n = normalizarParaBusca(texto);
  if (/\d\s*:\s*\d|\d\s*\/\s*\d/.test(n)) return 0;
  const m = n.match(/(?<!\d)(\d{1,2})(?!\d)/);
  if (m) return Number(m[1]);
  const w = n.match(/\b(uma|um|duas|dois|tres|quatro|cinco|seis|sete|oito|nove|dez)\b/);
  return w ? HORAS_POR_EXTENSO[w[1]] : 0;
}
function somarMinutosHorario(h, minutos) {
  const t = (minutosDoHorario(h) + minutos) % (24 * 60);
  return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
}
async function perguntarMenosHoras(chatId, session) {
  const o = session.orcamento;
  session.step = "orcamento_menos_horas";
  await enviarPerguntaESalvar(chatId, session,
    `Claro! 😊 O orçamento que você recebeu é de *${o.horas} horas* (das ${o.horaInicio} às ${o.horaFim}).\n\n*Quantas horas de serviço* você quer? (ex: *4*)`);
}
async function aplicarMenosHoras(chatId, session, horas) {
  const o = session.orcamento;
  if (!horas || horas < 1) {
    await sendText(chatId, "*⚠ Responda só com o número de horas*, por exemplo *4*.");
    return;
  }
  if (horas >= Number(o.horas)) {
    await sendText(chatId, `O orçamento que você recebeu já é de *${o.horas} horas*. 😊 Para menos tempo, responda com um número menor, por exemplo *4*.`);
    return;
  }
  if (!o.horarioEvento) o.horarioEvento = { inicio: o.horaInicio, fim: o.horaFim };   // o horário do EVENTO fica guardado
  const ini = o.horarioEvento.inicio, fim = somarMinutosHorario(ini, horas * 60);
  o.horaInicio = ini; o.horaFim = fim;
  o.duracao = calcularDuracaoEvento(ini, fim);
  o.horas = horas;
  o.periodoServicoDecidido = true;
  const lista = [...(o.servicosEnviados || [])];
  o.servicosEnviados = []; o.linksOrcamento = {};   // proposta NOVA, só com o período pedido
  console.log(`⏰ ${chatId}: mesmo orçamento com ${horas}h (${lista.join(",")})`);
  await sendTyping(chatId);
  await sendText(chatId, `Perfeito! ⏰ Vou refazer o orçamento com *${horas} horas* de serviço (das *${ini}* às *${fim}*, dentro do evento das ${o.horarioEvento.inicio} às ${o.horarioEvento.fim}). Se preferir outro horário dentro do evento, é só me avisar. 😊`);
  await enviarMultiplosOrcamentos(chatId, lista);
}

/* ✂️ TIRAR, TROCAR OU FICAR SÓ COM ALGUNS SERVIÇOS (Mario, 08/12/2026, caso Eduarda). Ver utils/alterarServicos.js.
   Vale no menu final, na lista do "outro orçamento", na "dúvida" e depois de encerrar. Devolve true quando tratou. */
function servicosDoOrcamentoAtual(session) {
  const o = (session && session.orcamento) || {};
  const enviados = (o.servicosEnviados || []).map(Number).filter(id => SERVICOS_NOMES[id]);
  const automaticos = (o.servicosAutomaticos || []).map(Number);
  const escolhidos = enviados.filter(id => !automaticos.includes(id));   // o catálogo do envio automático não foi escolha dele
  return escolhidos.length ? escolhidos : enviados;
}

async function perguntarQualTirar(chatId, session) {
  session.step = "orcamento_tirar_servico";
  await enviarPerguntaESalvar(chatId, session,
    "Claro! 😊 *Qual serviço você quer tirar do orçamento?* (digite o número)\n\n" + linhasMenuServicos(servicosDoOrcamentoAtual(session)) +
    "\n\n_Para deixar como está, escreva *voltar*._");
}

async function refazerComServicos(chatId, session, alt) {
  if (alt.lista.length === 1 && alt.lista[0] === 8) {
    await sendTyping(chatId);
    await sendText(chatId, "⚠️ A *Iluminação de Pista de Dança* não pode ser contratada sozinha, só junto com outro serviço. 😊");
    await perguntarPosOrcamento(chatId, session, "Posso te ajudar em mais alguma coisa?");
    return;
  }
  const o = session.orcamento;
  const nomes = (ids) => ids.map(id => `*${SERVICOS_NOMES[id]}*`).join(", ").replace(/, ([^,]*)$/, " e $1");
  o.servicosEnviados = []; o.linksOrcamento = {};   // proposta NOVA: sem juntar com a anterior
  o.servicosPrevios = [...alt.lista];
  session._duvidaTipo = "";
  session.tentativasInvalidasPos = 0;
  session.tentativasInvalidasEscolher = 0;
  console.log(`✂️ ${chatId}: orçamento refeito com ${alt.lista.join(",")} (tirou ${alt.tirou.join(",") || "nada"})`);
  await sendTyping(chatId);
  await sendText(chatId, `Perfeito! 😊 Vou refazer o seu orçamento com ${nomes(alt.lista)}.` +
    (alt.tirou.length ? `\n\nTirei: ${nomes(alt.tirou)}.` : "") + "\n\n_Esta proposta substitui a anterior._");
  await enviarMultiplosOrcamentos(chatId, [...alt.lista], { semSugestao: true });
}

async function tratarAlteracaoDeServicos(chatId, session, texto, opcoes = {}) {
  const alt = lerAlteracaoDeServicos(texto, servicosDoOrcamentoAtual(session), PALAVRAS_SERVICO, EXIBICAO_PARA_ID, opcoes);
  if (!alt) return false;
  if (alt.perguntar) {
    if (servicosDoOrcamentoAtual(session).length < 2) return false;
    await perguntarQualTirar(chatId, session);
    return true;
  }
  await refazerComServicos(chatId, session, alt);
  return true;
}

function textoMenuPos(opcoes, cabecalho) {
  return `${cabecalho || CABECALHO_MENU_POS}\n\n` + opcoes.map(o => `*${o.id}* - ${o.label}`).join("\n");
}

async function enviarMenuPos(chatId, opcoes, cabecalho) {
  await sendTyping(chatId);
  if (opcoes.length <= 3) {   // menu antigo guardado em sessão: ainda cabe em botões
    await sendButtonList(chatId, cabecalho || "Posso te ajudar em mais alguma coisa?", opcoes.map(o => ({ id: o.id, label: o.label })));
    return;
  }
  await sendText(chatId, textoMenuPos(opcoes, cabecalho));
}

/* Resposta escrita em vez do número ("tenho uma dúvida", "quero ver os detalhes", "outro orçamento",
   "só isso, obrigada"). Devolve a AÇÃO; o número continua sendo o caminho principal. */
function acaoMenuPosPorTexto(texto) {
  const n = String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  if (!n || /^\d+$/.test(n)) return "";
  // 02/12: "o mesmo orçamento pra um período de apenas 4 horas", "com menos horas", "período menor"
  if (/menos horas|menos tempo|periodo menor|menor periodo/.test(n) || (/\bmesmo orcamento|\bperiodo\b|\bapenas\b|\bso\b/.test(n) && /\d{1,2}\s*(h\b|hs\b|hrs?\b|horas?\b)/.test(n))) return "menos_horas";
  if (/\bduvida|\bpergunta/.test(n)) return "duvida";
  if (/\b(outro|novo|mais)\s+orcamento|\borcar\s+outr/.test(n)) return "orcamento";
  if (/\bdetalhe|\bconhecer\b|\bfotos?\b|\bvideos?\b/.test(n)) return "detalhes";
  if (/\bcontrat|\bfechar\b/.test(n) && !/\bnao\b/.test(n)) return "contratar";
  if (/^(so isso|e so|era so|por enquanto|obrigad|valeu|nao,? obrigad|ta otimo|esta otimo|tudo certo)/.test(n) && !/[?]/.test(String(texto || ""))) return "fim";   // 03/12: "Obrigada! Mas...?" e pergunta
  /* 03/12/2026 (Mario): "Ok, obrigada! Vou passar para o setor financeiro da empresa e entro em contato!" foi
     tratado como DÚVIDA e a equipe foi chamada. Agradecimento / "vou ver e retorno", sem pergunta, é encerramento. */
  if (!/\?/.test(String(texto || "")) && RE_RETORNO_DEPOIS.test(n)) return "fim";
  if (!/\?/.test(String(texto || "")) && /\b(obrigad|valeu|agradec)/.test(n)) return "fim";
  return "";
}
const RE_RETORNO_DEPOIS = /\b(vou|vamos|irei|iremos) (estar )?(passar|passando|levar|mostrar|ver|analisar|avaliar|conversar|falar|pensar|decidir|consultar|verificar)|\bentr(o|amos|arei|aremos) em contato|\b(te|lhe|vos) (aviso|retorno|dou retorno)|\bdou (um )?retorno|\bfico no aguardo|\bdepois (eu )?(te )?(falo|retorno|aviso|chamo)/;

/** Texto com 2+ eventos (13/11/2026, caso Raquel): termina a proposta de um e comeca a do proximo, reaproveitando o que e comum. */
async function iniciarProximoEvento(chatId, session) {
  const prox = (session.eventosPendentes || []).shift();
  const base = session.eventoBase || {};
  const { bairro, cidade, ...dados } = prox;
  session.orcamento = Object.assign({ servicosEnviados: [] }, JSON.parse(JSON.stringify(base)), dados);
  session.servicosEnviados = [];
  session.dadosLivres = bairro && cidade ? { bairro, cidade } : {};
  await sendTyping(chatId);
  await sendText(chatId, `Pronto, a proposta do primeiro evento foi enviada! ❤️\n\nAgora vamos ao *próximo evento*, de *${prox.convidados} convidados*. 😊`);
  await completarBriefing(chatId, session);
}

async function perguntarPosOrcamento(chatId, session, cabecalho) {
  if (Array.isArray(session.eventosPendentes) && session.eventosPendentes.length) { await iniciarProximoEvento(chatId, session); return; }
  const opcoes = montarMenuPosOrcamento(session);

  // Guarda o menu montado: a resposta ("1".."5") é traduzida na ação por ele.
  session._menuPos = opcoes.map(o => ({ id: o.id, acao: o.acao, label: o.label }));
  session.step = "orcamento_pos";
  await enviarMenuPos(chatId, opcoes, cabecalho);
}

/* Opção 2 (e "outro orçamento" quando ele já orçou todos os serviços): o cliente escreve e a
   mensagem vai para a equipe. O questionário NÃO é refeito; o bot para neste número até o
   operador responder (ou mandar "continuar", que volta ao menu final). */
async function encaminharDuvidaPos(chatId, session, texto) {
  const tipo = session._duvidaTipo || "duvida";
  session._duvidaTipo = "";
  const nome = session.nome || session.orcamento?.nome || "";
  try {
    await sendText(OPERADOR_TELEFONE_ID,
      (tipo === "outro_evento" ? "📋 *Cliente quer OUTRO orçamento (outro evento)*\n" : "💬 *Cliente com DÚVIDA sobre o orçamento*\n") +
      (nome ? `*${nome}*\n` : "") + `📱 ${chatId}\n\n_"${String(texto || "").slice(0, 500)}"_\n\n` +
      "O bot parou neste número: *responda por aqui*. (\"continuar\" volta ao menu final.)");
  } catch (e) { console.warn(`⚠️ aviso operador (dúvida pós-orçamento): ${e.message}`); }
  await sendTyping(chatId);
  await sendText(chatId, tipo === "outro_evento"
    ? "Recebi! ❤️ Já passei para a nossa equipe, que prepara o novo orçamento e fala com você por aqui. 😊"
    : "Recebi a sua dúvida! ❤️ Já passei para a nossa equipe, que te responde por aqui em instantes. 😊");
  session.step = "orcamento_pos";   // o "continuar" do operador volta para o menu final
  sessaoAguardandoOperador(chatId, true);
}

// Processa a escolha do menu pós-orçamento ("1 - detalhes", "2 - mais orçamento",
// "3 - por enquanto é só"). Extraído para ser reutilizável: também é chamado quando
// o cliente JÁ escolheu encerrar (step "finalizado") mas depois clica/envia 1 ou 2,
// reativando o fluxo em vez de ficar mudo (pedido do Mario 26/07).
async function processarOrcamentoPos(chatId, session, corpoMensagem) {
  const opcoes  = session._menuPos || montarMenuPosOrcamento(session);
  let escolha = opcoes.find(o => o.id === String(corpoMensagem).trim());
  /* 09/12/2026 (caso Rafael): "vocês têm disponibilidade dia 19/12?" depois do orçamento: responde pela agenda e leva para contratar. */
  if (!escolha && ehPerguntaDeDisponibilidade(corpoMensagem)) {
    await responderDisponibilidadeDoOrcamento(chatId, session, corpoMensagem);
    await sendTyping(chatId);
    await sendText(chatId, "Para garantir a sua data, é só me dizer o *serviço*, o *pacote* e a *forma de pagamento* que eu envio o link do formulário para gerar o contrato. 😊");
    await enviarMenuPos(chatId, opcoes, "Se preferir, é só escolher uma opção:");
    return;
  }
  if (!escolha && await tratarAlteracaoDeServicos(chatId, session, corpoMensagem)) return;
  if (!escolha) {
    const acao = acaoMenuPosPorTexto(corpoMensagem);
    if (acao) escolha = opcoes.find(o => o.acao === acao) || montarMenuPosOrcamento(session).find(o => o.acao === acao);
  }

  if (!escolha && await reenviarOrcamentoPedido(chatId, session, corpoMensagem)) {
    session.tentativasInvalidasPos = 0;
    await enviarMenuPos(chatId, opcoes, "Posso te ajudar em mais alguma coisa?");
    return;
  }

  /* 🎯 03/12/2026 (Mario, cliente da Foto Cabine): "Vocês tem a plataforma 360º?" no menu final recebia
     "Não entendi" e o menu de novo. Serviço citado que ela ainda NÃO recebeu: "Temos sim!" e já manda o
     orçamento dele com os dados do evento. Pergunta escrita que o menu não entende: vai para a equipe
     (como a opção "Tenho uma dúvida"), em vez de prender o cliente no "Responda com o número". */
  if (!escolha) {
    const jaRecebeu = (session.orcamento && session.orcamento.servicosEnviados) || [];
    const novos = detectarServicosNoTexto(corpoMensagem).filter(id => !jaRecebeu.includes(id) && SERVICOS_NOMES[id]);
    if (novos.length) {
      session.tentativasInvalidasPos = 0;
      const nomes = novos.map(id => `*${SERVICOS_NOMES[id]}*`).join(" e ");
      console.log(`🎯 ${chatId} perguntou por serviço no menu final: orçamento de ${novos.join(",")}`);
      await sendTyping(chatId);
      await sendText(chatId, `Temos sim! 😊 Já te mando o orçamento de ${nomes} com os dados do seu evento.`);
      await enviarMultiplosOrcamentos(chatId, novos);
      return;
    }
    const livre = String(corpoMensagem || "").trim();
    if (/[a-zà-ÿ]/i.test(livre) && (/\?/.test(livre) || livre.split(/\s+/).length >= 3)) {
      session.tentativasInvalidasPos = 0;
      console.log(`💬 ${chatId}: pergunta livre no menu final, vai para a equipe`);
      await encaminharDuvidaPos(chatId, session, livre);
      return;
    }
  }

  if (!escolha) {
    session.tentativasInvalidasPos = (session.tentativasInvalidasPos || 0) + 1;
    if (session.tentativasInvalidasPos >= 3) {
      await autoPausarFluxo(chatId, session, "respostas inválidas no menu pós-orçamento");
      return;
    }
    await enviarMenuPos(chatId, opcoes, "Não entendi 😅 Responda com o número da opção:");
    return;
  }

  session.tentativasInvalidasPos = 0;

  if (escolha.acao === "fim") {
    /* Encerra com educação. NÃO marca como perdido, não pausa follow-up nem bloqueia contato:
       só para de perguntar. Se ele voltar com um número do menu, o fluxo reabre. */
    await sendTyping(chatId);
    await sendText(chatId, RE_RETORNO_DEPOIS.test(normalizarParaBusca(corpoMensagem || ""))
      ? "Combinado! ❤️ Fico no aguardo. Qualquer dúvida, é só me chamar por aqui. 😊"   // 03/12: "vou passar ao financeiro e retorno"
      : "Foi um prazer te atender! ❤️ Quando quiser, é só me chamar por aqui. 😊");
    session.step = "finalizado";
    return;
  }

  if (escolha.acao === "menos_horas") {
    if (!podeOrcarMenosHoras(session)) {   // texto escrito sem orçamento longo: segue como dúvida para a equipe
      session.step = "orcamento_duvida";
      await encaminharDuvidaPos(chatId, session, corpoMensagem);
      return;
    }
    const jaDisse = lerHorasPedidas(corpoMensagem);   // "o mesmo orçamento com apenas 4 horas": já vem o número
    if (!/^\d+$/.test(String(corpoMensagem).trim()) && jaDisse) { await aplicarMenosHoras(chatId, session, jaDisse); return; }
    await perguntarMenosHoras(chatId, session);
    return;
  }

  if (escolha.acao === "contratar") {
    // o mesmo fluxo do "quero contratar" escrito: acha o orçamento deste telefone (com vários, pergunta qual)
    if (await tratarQueroContratar(chatId, "quero contratar", { forcar: true })) return;
    // PhotoMusic Pro sem a conversão ligada (ou fora do ar): a equipe assume, como antes
    sessaoAguardandoOperador(chatId, true);
    avisarLeadRespondeu(chatId, "quero contratar", { semAvisoOperador: true, forcarContratar: true });
    await sendTyping(chatId);
    await sendText(chatId, "Que ótimo! ❤️ Já avisei a nossa equipe, que fala com você por aqui para seguir com a contratação. 🙌");
    try {
      await sendText(OPERADOR_TELEFONE_ID, `🟢 *Cliente quer CONTRATAR!*\n\n📱 ${chatId}\n\nEscolheu "Quero contratar" no menu final do orçamento. Assuma a conversa. 🙌`);
    } catch (e) { console.warn(`⚠️ aviso operador (contratar pelo menu): ${e.message}`); }
    return;
  }

  if (escolha.acao === "duvida") {
    session.step = "orcamento_duvida";
    session._duvidaTipo = "duvida";
    await sendTyping(chatId);
    await sendText(chatId, "Claro! 😊 Pode escrever a sua dúvida aqui, que eu passo para a nossa equipe te responder.");
    return;
  }

  if (escolha.acao === "detalhes") {
    /* 12/11/2026: avaliacoes e depoimentos sairam do envio do orcamento e vem aqui, sob pedido. */
    if (!session.enviouAvaliacao) {
      try { await enviarAvaliacaoEmpresa(chatId, sessions); session.enviouAvaliacao = true; }
      catch (e) { console.error("⚠️ avaliações (detalhes):", e.message); }
    }
    const paraDetalhar = servicosParaDetalhar(session);
    if (!paraDetalhar.length) {   // já viu os detalhes de tudo o que orçou
      await sendTyping(chatId);
      await sendText(chatId, "Você já recebeu os detalhes de todos os serviços do seu orçamento. 😊");
      await perguntarPosOrcamento(chatId, session, "Posso te ajudar em mais alguma coisa?");
      return;
    }

    /* Manda os detalhes de TODOS os serviços orçados (Mario, 06/08/2026).
       Antes, com vários, o bot perguntava "de qual serviço?" e o cliente que
       pediu 3 orçamentos recebia os detalhes de 1 só — ficava com a impressão
       de que os outros não tinham detalhe nenhum. Quem pede "mais detalhes"
       quer ver o que contratou, não escolher de novo.

       ⚠️ Com MUITOS serviços (o "9 - todos" é comum) isso virava uma enxurrada
       de mídia. Acima de MAX_DETALHES_DE_UMA_VEZ o bot pergunta quais, no
       mesmo formato do menu de serviços (Mario, 17/08/2026). */
    if (paraDetalhar.length > MAX_DETALHES_DE_UMA_VEZ) {
      session.step = "orcamento_escolher_detalhe";
      await enviarPerguntaESalvar(chatId, session, textoMenuDetalhes(paraDetalhar));
      return;
    }

    await enviarDetalhesEmLote(chatId, session, paraDetalhar);
    /* Resumo de novo depois dos detalhes (Mario, 19/08/2026): os detalhes sao
       dezenas de fotos e videos, e os dados do evento ficam soterrados no meio
       da conversa. Repetir aqui poe data, local, horario e os links de volta na
       ULTIMA tela, que e onde o operador olha. O "mais orcamento" ja fazia isso
       por dentro do enviarMultiplosOrcamentos; so o "mais detalhes" nao fazia. */
    await enviarResumoCliente(chatId, session);
    await perguntarPosOrcamento(chatId, session, "Posso te ajudar em mais alguma coisa?");
    return;
  }

  if (escolha.acao === "orcamento") {
    const restantes = servicosParaOrcar(session);
    if (!restantes.length) {   // já orçou todos os serviços: o novo orçamento é de OUTRO evento, a equipe prepara
      session.step = "orcamento_duvida";
      session._duvidaTipo = "outro_evento";
      await sendTyping(chatId);
      await sendText(chatId, "Você já recebeu orçamento de todos os nossos serviços. 😊\n\nSe o novo orçamento for para *outro evento*, me conta a *data*, o *local* e o *número de convidados*, que a nossa equipe prepara para você. Os orçamentos anteriores continuam guardados.");
      return;
    }
    session.step = "orcamento_escolher_servico";
    /* 🖼️ 02/12/2026 (Mario): no "Quero outro orçamento" a IMAGEM dos serviços volta antes da lista, para o
       cliente ver de novo o que é cada um. Os números da imagem são os mesmos da lista. Falha = só a lista. */
    if (process.env.MENU_SERVICOS_IMAGEM !== "0") {
      try { await sendTyping(chatId); await sendFileByUrl(chatId, URL_MENU_SERVICOS_IMG); } catch (e) { console.warn(`⚠️ imagem do menu de serviços (outro orçamento): ${e.message}`); }
    }
    await sendTyping(chatId);
    /* 🚨 id da lista = número de EXIBIÇÃO, nunca o id interno. Com o id
       interno, o Totem Retrô viraria "13" e o parser leria 1 e 3. */
    await sendOptionList(
      chatId,
      "De qual outro serviço você deseja orçamento?" +
        (servicosDoOrcamentoAtual(session).length > 1 ? "\n\n✂️ Quer *tirar* um serviço do que já recebeu? Escreva *tirar* e o nome dele." : ""),
      restantes
        .filter(s => numeroExibicao(s) !== null)
        .sort((a, b) => numeroExibicao(a) - numeroExibicao(b))
        .map(s => ({ id: String(numeroExibicao(s)), title: SERVICOS_NOMES[s] })),
      { title: "Serviços", buttonLabel: "Ver serviços" }
    );
    return;
  }
}

// ======================================================
// E-MAIL / NASCIMENTO — perguntar ANTES de pedir (2026-07-15, pedido do Mario)
// ======================================================
// Antes o bot pedia "seu e-mail... ou responda *pular*": obrigava a digitar a
// palavra "pular" para NÃO dar o e-mail, o que é mais trabalho do que dar.
// Agora pergunta Sim/Não no botão e só pede o dado se a pessoa quiser.
// (Os dois campos são opcionais e não mudam o orçamento.)
async function perguntarEmailOpcional(chatId, session) {
  session.step = "coletar_email_opcional";
  const p = "Deseja informar seu *e-mail* para receber o orçamento em *PDF* também, caso tenha dificuldade pelo WhatsApp?";
  await sendTyping(chatId);
  await sendButtonList(chatId, p, [
    { id: "1", label: "Sim" },
    { id: "2", label: "Não" }
  ]);
  session.ultimaPerguntaNaoRespondida = p + "\n*1* - Sim\n*2* - Não";
}

// 🎂 26/11/2026: texto aprovado pelo ChatGPT. A data so e pedida DEPOIS do "Sim".
// Mudar este texto (ou os botoes) gera versao nova sozinha no PhotoMusic Pro (SHA-256).
const PERGUNTA_PARABENS = "🎂 Podemos lembrar de você em uma data especial?\n\nVocê gostaria de receber uma mensagem de feliz aniversário da PhotoMusic Produções pelo WhatsApp?\n\nÉ totalmente opcional e você pode cancelar a qualquer momento respondendo SAIR.";
const BOTOES_PARABENS = [
  { id: "1", label: "Sim, quero receber! 🥰" },
  { id: "2", label: "Não, obrigado(a)" }
];
// O que a pessoa VIU por inteiro (texto + botoes): e isso que vai como prova.
const PERGUNTA_PARABENS_INTEGRAL = PERGUNTA_PARABENS + "\n\n[" + BOTOES_PARABENS.map(b => b.label).join("] [") + "]";

async function perguntarNascimentoOpcional(chatId, session) {
  session.step = "coletar_nascimento_opcional";
  // 🔐 25/11/2026: a pergunta e o consentimento dos parabens (opcional, com a
  // finalidade e Sim/Nao); diz tambem como cancelar (lei). O texto vai junto
  // com a prova do "Sim" para o PhotoMusic Pro (PERGUNTA_PARABENS).
  const p = PERGUNTA_PARABENS;
  await sendTyping(chatId);
  await sendButtonList(chatId, p, BOTOES_PARABENS);
  session.ultimaPerguntaNaoRespondida = p + "\n*1* - " + BOTOES_PARABENS[0].label + "\n*2* - " + BOTOES_PARABENS[1].label;
}

// Envia os detalhes de uma LISTA de serviços, um de cada vez e com respiro
// entre eles (Mario, 17/08/2026: "se for muito serviço envia pausadamente,
// para não parecer spam"). Avisa antes quando é mais de um, para o cliente
// entender que vem por partes e não achar que o bot travou no meio.
async function enviarDetalhesEmLote(chatId, session, lista) {
  /* 🚨 Com orçamento GERADO, um PDF só atende vários serviços, e o mesmo link
     fica gravado em linksOrcamento para cada id. Sem deduplicar por URL, quem
     pediu detalhes de 3 serviços recebia o MESMO arquivo 3 vezes.
     O Set é por LOTE: se ele voltar depois e pedir outro serviço, recebe de
     novo, o que é certo, porque aí é outra conversa. */
  session._pdfsEnviadosNoLote = new Set();

  if (lista.length > 1) {
    await sendTyping(chatId);
    await sendText(
      chatId,
      `Perfeito! Vou te mostrar os detalhes de *${lista.length} serviços*, ` +
      "um de cada vez, com o orçamento de cada um no fim 😊"
    );
  }

  for (const [idx, servico] of lista.entries()) {
    // Operador assumiu a conversa no meio do lote: para na hora, senão o
    // cliente segue recebendo mídia automática por cima da conversa humana.
    if (estaPausado(chatId) || session.pausado) return;

    await enviarDetalhesServico(chatId, session, servico);
    if (idx < lista.length - 1) {
      await new Promise(r => setTimeout(r, PAUSA_ENTRE_DETALHES_MS));
    }
  }
}

// Reenvia o PDF do orçamento do serviço logo depois dos detalhes dele
// (Mario, 17/08/2026). Antes o cliente lia os detalhes e tinha que ROLAR a
// conversa para trás para achar o preço; ele desistia de procurar e voltava a
// perguntar valor por mensagem. O link fica guardado em
// `orcamento.linksOrcamento[id]` pelo enviarPdfComLink do primeiro envio.
async function reenviarOrcamentoDoServico(chatId, session, servico) {
  const link = session.orcamento?.linksOrcamento?.[servico];
  // Multi-dia e corporativo não geram PDF na hora (o orçamento vai depois,
  // montado pela equipe): sem link, não há o que reenviar.
  if (!link) return;
  if (estaPausado(chatId) || session.pausado) return;

  // Mesmo PDF já reenviado neste lote (orçamento único de vários serviços).
  if (session._pdfsEnviadosNoLote?.has(link)) {
    console.log(`↩️ [detalhes] PDF já reenviado neste lote, pulando: ${link}`);
    return;
  }
  session._pdfsEnviadosNoLote?.add(link);

  const nome = SERVICOS_NOMES[servico] || "serviço";
  /* 16/11/2026 (Mario, orçamento 733): o PDF é UM só para vários serviços (Cabine, Retrô e Totem), mas a
     mensagem dizia "orçamento da Totem Retrô" e parecia que só aquele serviço tinha sido enviado. Quando o
     mesmo link cobre mais de um serviço, a mensagem lista todos. */
  const linksTodos = session.orcamento?.linksOrcamento || {};
  const nomesDoLink = Object.keys(linksTodos)
    .filter(id => linksTodos[id] === link)
    .map(id => SERVICOS_NOMES[id])
    .filter(Boolean);
  const rotuloOrcamento = nomesDoLink.length > 1
    ? `orçamento com ${nomesDoLink.slice(0, -1).join(", ")} e ${nomesDoLink[nomesDoLink.length - 1]}`
    : `orçamento da ${nome}`;
  try {
    await sendTyping(chatId);
    await sendText(
      chatId,
      `💰 E aqui está de novo o *${rotuloOrcamento}*, para você não precisar voltar na conversa 😊`
    );
    await enviarPdfComLink(
      chatId,
      link,
      `Orcamento-${nome.replace(/[^A-Za-z0-9]+/g, "-")}`,
      sendTyping,
      sendText,
      sendFileByUrl
    );
  } catch (e) {
    // Falha no reenvio não pode derrubar o lote de detalhes.
    console.error(`⚠️ Reenvio do orçamento (${nome}):`, e.message);
  }
}

/* 📄 PEDIU DE NOVO O ORÇAMENTO QUE JÁ RECEBEU (caso real 13/11/2026 01h58).
   O operador mandou Foto Cabine e depois Plataforma 360; a cliente não achou o
   da 360 e escreveu "Quero do 360". O menu pós-orçamento respondeu "Não entendi"
   (e na conversa encerrada a mensagem era ignorada calada). Agora: o nome de um
   serviço JÁ ORÇADO, ou "não achei / manda de novo", reenvia o PDF dele.
   Devolve true quando reenviou. */
const PEDE_REENVIO = /\b(nao (achei|encontrei|consegui (abrir|baixar|ver|achar)|abre|abriu|apareceu|chegou)|manda de novo|envia de novo|reenvia|de novo o|outra vez|cade o (orcamento|pdf|arquivo))\b/;
async function reenviarOrcamentoPedido(chatId, session, texto) {
  const links = (session && session.orcamento && session.orcamento.linksOrcamento) || {};
  const comLink = Object.keys(links).map(Number).filter(id => links[id]);
  if (!comLink.length) return false;
  const t = normalizarParaBusca(texto);
  let alvo = detectarServicosNoTexto(texto).filter(id => comLink.includes(id));
  if (!alvo.length && PEDE_REENVIO.test(t)) alvo = comLink;          // "não achei" sem dizer qual: todos
  if (!alvo.length) return false;
  session._pdfsEnviadosNoLote = new Set();                           // orçamento único de vários serviços sai uma vez
  for (const id of alvo) await reenviarOrcamentoDoServico(chatId, session, id);
  delete session._pdfsEnviadosNoLote;
  console.log(`📄 ${chatId} pediu de novo o orçamento: reenviado ${alvo.join(", ")}.`);
  return true;
}

// Envia SÓ os detalhes (fotos/vídeos) de um serviço — sem repetir o preço.
async function enviarDetalhesServico(chatId, session, servico) {
  sessions[chatId]._envioMultiplo = {
    apenasFluxo:        true,   // manda a apresentação, pula o PDF
    ehUltimo:           true,
    ehUltimoComMoldura: true,
    servicosNaLista:    [servico]
  };
  try {
    const celebracaoId = session.orcamento.celebracaoId;
    const convidados   = session.orcamento.convidados;
    const horas        = Number.parseInt(session.orcamento.duracao, 10) || session.orcamento.horas || 4;
    const diasServ     = session.orcamento.dias || 1;

    await enviarOrcamentoUnificado(chatId, servico, celebracaoId, convidados, horas, diasServ, true);
    registrarServicoDetalhado(session, servico);
  } finally {
    delete sessions[chatId]?._envioMultiplo;
  }

  // O PDF vai DEPOIS dos detalhes, fechando o serviço: é a última coisa que
  // ele vê antes do próximo, e é onde está o preço.
  await reenviarOrcamentoDoServico(chatId, session, servico);
}


// ======================================================
// HELPER — SALVAR ÚLTIMA PERGUNTA NÃO RESPONDIDA
// ======================================================
async function enviarPerguntaESalvar(chatId, session, pergunta) {
  await sendTyping(chatId);
  await sendText(chatId, pergunta);
  session.ultimaPerguntaNaoRespondida = pergunta; // 📌 Guardar pergunta
}



// ======================================================
// HANDLE INCOMING MESSAGE — VERSÃO FINAL CORRIGIDA + #cliente
// ======================================================
/* Tem letra ou número? Foto, figurinha e GIF chegam sem texto, e emoji
   sozinho não diz nada do evento: nenhum dos três libera o orçamento
   automático (Mario, 07/10/2026 - o amigo do meme). */
function temTextoDeVerdade(texto) {
  return /[\p{L}\p{N}]/u.test(String(texto || ""));
}

async function handleIncomingMessage(message) {
  console.log("🔔 Nova mensagem recebida (raw):", JSON.stringify(message, null, 2));

  // ✅ Extrair messageId para uso no deduplicador (ainda não adicionar ao set)
  const messageId = message.messageId || message.id;

  // 🚨 VERIFICAR DUPLICATA — apenas leitura aqui, sem adicionar ao set ainda
  // (Adicionar ao set só depois de validar chatId, para evitar que eventos
  //  sem "phone" da Z-API bloqueiem a mensagem real com o mesmo messageId)
  if (messageId && mensagensProcessadas.has(messageId)) {
    console.log(`⏭ Mensagem já processada: ${messageId}. Ignorando duplicata.`);
    return;
  }

  const corpoMensagem =
    message.text?.message ||
    message.body ||
    message.caption ||
    "";

  const corpoNormalizado = corpoMensagem.trim().toLowerCase();

  // ======================================================
  // FIXAR chatId (sempre o número REAL do cliente)
  // ======================================================
  let chatIdRaw = message.from || message.phone;

  if (!chatIdRaw) {
    console.log("⚠️ ERRO: mensagem recebida sem identificador de remetente.");
    return;
  }

  // 🚨 REGISTRAR NO DEDUPLICADOR — só após validar que tem chatId
  // Garante que eventos sem "phone" (status/ack da Z-API) não poluem o set
  if (messageId) {
    mensagensProcessadas.add(messageId);
    // Limpar mensagens antigas (manter últimas 1000)
    if (mensagensProcessadas.size > 1000) {
      const firstKey = mensagensProcessadas.values().next().value;
      mensagensProcessadas.delete(firstKey);
    }
  } else {
    console.log("⚠️ AVISO: Mensagem sem ID único, processando mesmo assim");
  }

  console.log("🔔 chatId detectado (raw):", chatIdRaw);

  // Normaliza o número
  // 🌍 Quem ESCREVE chega do WhatsApp já com o código do país: número de fora
  // vale como veio (normalizarNumero adulterava Argentina, México, Peru,
  // Chile e Alemanha com um "55" na frente - o bot respondia para ninguém).
  let chatIdNormalizado = numeroDeEntrada(chatIdRaw) || normalizarNumero(chatIdRaw);

  // 🔥 CORREÇÃO ESSENCIAL — DEFINIR chatId
  const chatId = chatIdNormalizado;

  console.log("🔔 chatId normalizado:", chatIdNormalizado);
  console.log(`📩 Mensagem recebida: ${corpoMensagem}`);

  // ======================================================
  // IDENTIFICAR OPERADOR, BOT E CLIENTE + SALVAR ÚLTIMO CLIENTE
  // ======================================================
  const isBot = message.fromApi === true;

  // A mensagem parece um COMANDO de operador? (começa com prefixo conhecido)
  const _corpoCmd = (corpoMensagem || "").trim().toLowerCase();
  const pareceComandoOperador =
    _corpoCmd.startsWith("#") ||
    /^(pausarespecial|retomarespecial|pausar|retomar|liberar|resetar|respondercliente|responder|listarpausas)\b/.test(_corpoCmd);

  // Operador:
  //  - a própria linha do bot (fromMe) — atendimento manual, sempre operador;
  //  - um número autorizado SÓ quando a mensagem é um comando. Mensagem
  //    normal de um número autorizado é tratada como CLIENTE (permite que
  //    Mário/Adriana testem o fluxo com o próprio número).
  // Em grupo, quem envia é o participantPhone; no privado, é o phone/from.
  const remetenteReal = message.participantPhone || message.phone || message.from;
  const isOperador = !isBot && (
    message.fromMe === true ||
    (ehNumeroAutorizado(remetenteReal) && pareceComandoOperador)
  );

  /* 🙋 V3 (14/11/2026): o OPERADOR escreveu ao cliente pelo próprio WhatsApp (fromMe, sem ser comando). O PhotoMusic Pro
     marca "operador respondeu" (a dúvida deixa de esperar) e, se o cliente ficar 3 dias sem escrever, a régua retoma.
     Com a V3 desligada o site só responde "desligado". Fire-and-forget. */
  if (!isBot && message.fromMe === true && !pareceComandoOperador && chatId && /^\d{10,13}$/.test(String(chatId))
      && String(chatId) !== normalizarNumero(OPERADOR_TELEFONE_ID) && message.isGroup !== true) {
    axios.post(`${PM_API_BASE}/lead-operador-respondeu`, { telefone: chatId },
      { headers: { "X-PM-Api-Key": PM_API_KEY }, timeout: 6000 }).catch(e => console.warn(`⚠️ lead-operador-respondeu: ${e.message}`));
    try { if (messageId) registroCampanha.avisar({ tipo: "resposta_humana", telefone: chatId, ref: String(messageId), cfg: { base: PM_API_BASE, chave: PM_API_KEY } }); } catch (e) { /* observacao */ }   // 📊 fatia 2 (desligado por padrao)
  }

  // ignora mensagens enviadas pelo próprio bot
  if (isBot) {
    /* 📄 ORÇAMENTO ENVIADO PELO GERADOR (13/11/2026, caso Gabriela): o PhotoMusic Pro manda pela mesma API e o
       bot não sabia. A régua de 30 min / 1h mandaria o preliminar POR CIMA da proposta do operador. Link de
       proposta que o próprio bot não mandou = proposta manual: a régua para (o follow-up assume). */
    try {
      const txtApi = String(corpoMensagem || "");
      const linkOrc = (txtApi.match(/https?:\/\/\S*\/orcamentos\/orcamento-\d+[^\s]*\.pdf/i) || [])[0];
      const sApi = sessions[chatId];
      if (linkOrc && sApi) {
        const doBot = Object.values((sApi.orcamento && sApi.orcamento.linksOrcamento) || {}).some(u => String(u) === linkOrc);
        if (!doBot && !sApi.enviandoOrcamentos) {
          sApi.orcamentoManualEm = Date.now();
          console.log(`📄 ${chatId}: proposta enviada pelo gerador (${linkOrc.split("/").pop()}) - régua de abandono parada.`);
        }
      }
    } catch (e) { console.warn(`⚠️ marca de orçamento manual: ${e.message}`); }
    console.log("⏭ Ignorando mensagem enviada pelo próprio bot.");
    return;
  }

  /* 🤖 RESPOSTA AUTOMÁTICA DO WHATSAPP DO CLIENTE (13/11/2026, caso Gabriela: "Recebi sua mensagem... assim que
     possível irei responder..."): não é resposta da pessoa. Ignora em silêncio (sem "responda 1 ou 2" e sem pausar
     o follow-up como se ela tivesse respondido). Ver utils/entendimentoLivre.js. */
  if (!isOperador && ehRespostaAutomatica(corpoMensagem)) {
    console.log(`🤖 ${chatId}: resposta automática do WhatsApp do cliente - ignorada.`);
    return;
  }

  /* 📊 REGISTRO DE RESULTADOS (16/11/2026, fatia 2): AVISO só de observação ao PhotoMusic Pro. NASCE DESLIGADO
     (CAMPANHA_REGISTRO_ATIVO). Sem await, dentro de try: nunca atrasa nem muda a resposta ao cliente. */
  try {
    if (!isOperador && messageId && chatId && /^\d{10,13}$/.test(String(chatId)) && message.isGroup !== true
        && String(chatId) !== normalizarNumero(OPERADOR_TELEFONE_ID) && registroCampanha.ligado()) {
      const botaoId = (message.buttonsResponseMessage && message.buttonsResponseMessage.buttonId) || (message.listResponseMessage && message.listResponseMessage.selectedRowId) || "";
      for (const tipo of registroCampanha.classificar({ querContratar: clienteQuerContratar(corpoMensagem), pediuParar: clientePediuParar(corpoMensagem), botaoId })) {
        registroCampanha.avisar({ tipo, telefone: chatId, ref: String(messageId), detalhe: tipo === "botao_acionado" ? "botao:" + String(botaoId).slice(0, 30).toLowerCase().replace(/[^a-z0-9_:\-]/g, "") : "", cfg: { base: PM_API_BASE, chave: PM_API_KEY } });
      }
    }
  } catch (e) { /* observacao nunca pode quebrar o atendimento */ }

  // ======================================================
  // ⛪ BANCADA DA PARÓQUIA — APOSENTADA em 24/07/2026
  // ======================================================
  // O Sistema de Gestão Paroquial saiu daqui: virou app próprio da Rapha Lumen
  // (`paroquia-pro`, região gru/São Paulo, código em D:\Rapha Lumen\ParoquiaPro)
  // e roda na Z-API do número da PRÓPRIA paróquia. Esta bancada rodava em iad
  // (EUA) e só aceitava dado fictício.
  // Mantido só o aviso para quem digitar "#psj" aqui por hábito (Mario/Maju).
  const _psjLow = (corpoMensagem || "").trim().toLowerCase();
  if (_psjLow === "#psj" || String(sessions[chatId]?.step || "").startsWith("psj_")) {
    delete sessions[chatId];
    await sendText(
      chatId,
      "⛪ A bancada de teste da paróquia foi *aposentada*.\n\n" +
      "O sistema agora roda no WhatsApp da *própria paróquia*. Use o *#psj* lá. 🙏"
    );
    return;
  }

  // ======================================================
  // 🔧 BANCADA DE TESTE — Oficina do Narciso (demo Rapha Lumen Pro)
  // ======================================================
  // Gatilho oculto "#oficina" (só o Mario usa, para mostrar a experiência ao
  // Narciso). Isolado em services/oficinaNarciso.js — não mexe no fluxo de
  // orçamento do evento. Migra para número/app próprio se ele aprovar (mesmo
  // caminho que a bancada da paróquia percorreu).
  const _ofcLow = (corpoMensagem || "").trim().toLowerCase();
  if (_ofcLow === "#oficina" || String(sessions[chatId]?.step || "").startsWith("ofc_")) {
    const tratou = await handleOficina(chatId, sessions, corpoMensagem);
    if (tratou) return;
  }

  // ======================================================
  // SALVAR ÚLTIMO CLIENTE (SOMENTE cliente real; ignora operador e ignora @lid)
  // ======================================================
  const operadorNum = normalizarNumero(OPERADOR_TELEFONE_ID);

  const rawFrom = String(message.from || "");
  const rawPhone = String(message.phone || "");

  const isGrupo = rawFrom.endsWith("@g.us") || message.isGroup === true;
  const isNewsletter = message.isNewsletter === true;
  const isStatusBroadcast = rawFrom.includes("status@broadcast");

  // qualquer coisa com @lid NÃO pode virar "último cliente"
  const pareceLid = rawFrom.includes("@lid") || rawPhone.includes("@lid");

  // ✅ Só salva quando o CLIENTE falou (fromMe=false) e não é bot, nem grupo, nem @lid
  if (!isBot && !isOperador && !isGrupo && !isNewsletter && !isStatusBroadcast && !pareceLid) {
    if (chatId && chatId !== operadorNum) {
      sessions["__ultimo_cliente__"] = chatId; // chatId já está normalizado (só números)
      console.log(`🧷 Último cliente atualizado (cliente falou): ${chatId}`);

      // O cliente respondeu → pausa o follow-up automático no funil do
      // PhotoMusic Pro (e move p/ Negociando + avisa operador se quer
      // contratar). Fire-and-forget para não atrasar o processamento.
      // v2: resposta rapida ao follow-up e pedido para parar sao tratados (e
      // avisados ao plugin) pelo interceptor antes da criacao de sessao.
      /* v2 (13/11/2026): quem esta RESPONDENDO AO PROPRIO BOT (menu pos-orcamento,
         perguntas do orcamento) nao pausa o follow-up. Na lista de 46 leads
         desativados, 24 foram pausados para sempre so por clicar "1/2/3" no menu
         que chega logo depois do orcamento ("3" = "por enquanto e so").
         Pausa quando o bot NAO esta conversando: sessao finalizada, pausada pelo
         follow-up ou inexistente. "Quero contratar" avisa sempre. */
      const _sFl = sessions[chatId];
      const _noFluxoDoBot = !!(_sFl && _sFl.step && !["finalizado", "pausado_followup", "pausado_fluxo"].includes(_sFl.step));
      const _passoContratar = !!(_sFl && /^contratar_/.test(_sFl.step || ""));
      if (!(marcaAtiva(chatId) && qualRespostaRapida(corpoMensagem)) && !clientePediuParar(corpoMensagem)
          && !clienteQuerFechar(corpoMensagem) && !_passoContratar   // 13/11: o interceptor do "quero contratar" avisa o plugin
          && (!_noFluxoDoBot || clienteQuerContratar(corpoMensagem))) {
        avisarLeadRespondeu(chatId, corpoMensagem);
      }
    }
  }


  // ======================================================
  // Extrai um NÚMERO com formatação livre (+55, espaços, hífen, parênteses,
  // ex.: "+55 21 97707-2974", "(21) 97707-2974", "21 977072974") do INÍCIO
  // de um texto, separando do "resto" que vem depois na mesma linha.
  // Usado por comandos como "responder NUMERO RESPOSTA", onde antes só o
  // 1º token (separado por espaço) era considerado número — quebrava
  // qualquer formato com espaço dentro do telefone. 2026-07-11.
  // ======================================================
  function extrairNumeroComResto(texto) {
    const t = limparPontuacaoNumero(texto).trim();
    // Telefone: começa e termina em dígito, com +, espaços, hífen, parênteses
    // ou pontos no meio (comprimento generoso p/ cobrir DDI+DDD+9 dígitos).
    // O "resto" é OBRIGATÓRIO no match (\s+([\s\S]+) sem "?"): isso força o
    // regex a fazer backtrack e achar o MAIOR telefone válido que ainda deixe
    // sobra pra resposta — sem isso, uma resposta de 1 dígito (ex: "2") era
    // engolida pro final do número (greedy), esvaziando a resposta.
    const m = t.match(/^(\+?\(?\d[\d\s\-\(\)\.]{4,18}\d)\s+([\s\S]+)$/);
    const _dig = (x) => String(x || "").replace(/\D/g, "").length;
    // Número no INÍCIO com 10+ dígitos: "responder 21 98539-2405 2", "responder +55 21 98539-2405 pular"
    if (m && _dig(m[1]) >= 10) return { numero: m[1].trim(), resto: m[2].trim() };
    // 🆕 11/11/2026: resposta ANTES do número ("responder 2 21 98539-2405"). O 1º pedaço
    // curto (ex.: "2") era tomado como número e dava "Número inválido: 2". Se o FIM do texto
    // for um telefone de 10+ dígitos, ele é o número e o que vem antes é a resposta.
    const f = t.match(/^([\s\S]+?)\s+(\+?\(?\d[\d\s\-\(\)\.]{8,20}\d)\s*$/);
    if (f && _dig(f[2]) >= 10) return { numero: f[2].trim(), resto: f[1].trim() };
    if (m) return { numero: m[1].trim(), resto: m[2].trim() };
    // Fallback: comportamento antigo (1º token = número) para não quebrar
    // casos fora do padrão esperado (ex.: só o número, sem resposta).
    const partes = t.split(/\s+/);
    return { numero: partes[0] || "", resto: partes.slice(1).join(" ").trim() };
  }

  // 🔹 AQUI: comandos do operador PRIMEIRO
  const ehComandoOperador =
    isOperador &&
    (
      corpoNormalizado.startsWith("pausarespecial") ||
      corpoNormalizado.startsWith("retomarespecial") ||
      corpoNormalizado.startsWith("pausar") ||
      corpoNormalizado.startsWith("retomar") ||
      corpoNormalizado.startsWith("liberar") ||
      corpoNormalizado.startsWith("resetar") ||
      corpoNormalizado.startsWith("iniciarsessao") ||
      corpoNormalizado.startsWith("respondercliente") ||
      corpoNormalizado.startsWith("responder") ||
      corpoNormalizado.startsWith("#")
    );

  // ======================================================
  // EXECUTAR COMANDOS DO OPERADOR
  // ======================================================
  if (ehComandoOperador) {

    // Para onde vai a CONFIRMAÇÃO do comando: no privado, o DM da linha do bot
    // (OPERADOR_TELEFONE_ID); em GRUPO, o próprio grupo, para o operador ver o
    // resultado onde digitou. O efeito no cliente (pausar/retomar/responder) é
    // o mesmo nos dois casos.
    const destinoOperador = isGrupo ? chatIdRaw : OPERADOR_TELEFONE_ID;

    let numero = extrairNumero(corpoMensagem);

    if (!numero && message.quotedMsg?.phone) {
      numero = extrairNumero(message.quotedMsg.phone);
    }

    // ======================================================
    // DETECTAR E ENVIAR YOUTUBE
    // ======================================================
    if (isOperador && (corpoMensagem.includes("youtube.com") || corpoMensagem.includes("youtu.be"))) {
      console.log(`📹 [YouTube] Operador enviando link: ${corpoMensagem}`);
      
      // Limpar o link
      const linkYoutube = corpoMensagem.trim();
      
      // Validar se é YouTube
      if (linkYoutube.includes("youtube.com") || linkYoutube.includes("youtu.be")) {
        // Enviar para cliente alvo (se definido)
        const clienteAlvo = sessions["__ultimo_cliente__"];
        if (clienteAlvo) {
          await sendText(clienteAlvo, linkYoutube);
          await sendText(chatId, `✅ Link do YouTube enviado para o cliente! (O WhatsApp gera preview automaticamente)`);
          console.log(`✅ Link enviado para ${clienteAlvo}`);
        } else {
          // Se não tem cliente definido, enviar para quem enviou (teste)
          await sendText(chatId, `Teste:\n${linkYoutube}\n\n(Faça #cliente NUMERO para definir cliente alvo)`);
        }
        return;
      }
    }

    // ======================================================
    // COMANDO #cliente — definir cliente manualmente
    // ======================================================
    if (corpoNormalizado.startsWith("#cliente")) {

      const numeroBruto = corpoMensagem
        .replace("#cliente", "")
        .replace(/[^\d]/g, "")
        .trim();

      if (!numeroBruto) {
        await sendText(
          destinoOperador,
          "⚠ Você precisa informar um número.\nExemplo:\n#cliente 5521993290588"
        );
        return;
      }

      const numeroNormalizado = normalizarNumero(numeroBruto);

      if (!numeroNormalizado || numeroNormalizado.length < 11) {
        await sendText(
          destinoOperador,
          "⚠ Número inválido. Informe no formato:\n#cliente 5521993290588"
        );
        return;
      }

      sessions["__cliente_manual__"] = numeroNormalizado;

      console.log("📌 [MANUAL] Cliente definido manualmente:", numeroNormalizado);

      await sendText(
        destinoOperador,
        `✅ Cliente definido manualmente como:\n*${numeroNormalizado}*\n\n` +
        "Agora você pode enviar o orçamento manual normalmente.\n" +
        "Exemplo:\n#fotocabine 0,8,120,6,1"
      );

      return;
    }

    /* ======================================================
       COMANDO #ia — BANCADA DE TESTE DA IA (Mario, 12/09/2026)
       ======================================================
       COMANDO: #ia <frase que um cliente mandaria>

       Mostra o que a IA ENTENDEU, e mais nada. Nenhum cliente é tocado,
       nenhuma sessão é criada, nenhuma mensagem sai para ninguém além do
       próprio operador.

       🚨 Isto existe porque não dava para testar de verdade: `resetar` já
       dispara o menu de boas-vindas e mexe na sessão real. Com o #ia dá para
       passar cem frases em dois minutos, do próprio número.

       Na Fase 2 é aqui que vai aparecer também o texto que o Rapha escreveria,
       para o Mario aprovar ANTES de qualquer coisa chegar em cliente. */
    if (corpoNormalizado.startsWith("#ia")) {
      const frase = corpoMensagem.trim().slice(3).trim();

      /* 🚨 A BANCADA RESPONDE A QUEM PERGUNTOU (Mario, 12/09/2026)
         Os outros comandos respondem sempre em `destinoOperador`, que é a
         LINHA DO BOT. O Mario testou do celular pessoal dele e a resposta foi
         para a outra linha: ele ficou achando que o comando não funcionava.
         Quando a mensagem vem da própria linha do bot (`fromMe`), o `chatId`
         é a conversa do CLIENTE, e aí a resposta tem que ir para o operador
         mesmo, senão o teste vaza para quem não devia ver. */
      const destinoBancada = message.fromMe === true ? destinoOperador : chatId;

      if (!frase) {
        await sendText(destinoBancada,
          "🤖 *Bancada da IA*\n\n" +
          "Use: *#ia* seguido da frase que um cliente mandaria.\n\n" +
          "Exemplo:\n*#ia vocês tem aquela máquina de tirar foto na hora?*");
        return;
      }

      if (!iaLigadaRoteador()) {
        await sendText(destinoBancada,
          "🤖 A IA está *desligada* agora (falta `IA_ROTEADOR=1` ou a chave da API).\n\n" +
          "Com ela desligada, o bot responde do jeito antigo.");
        return;
      }

      // O detector por palavra-chave vem primeiro no fluxo real: se ele acha,
      // a IA nem é chamada. O teste tem que mostrar isso, senão engana.
      const porPalavra = detectarServicosNoTexto(frase);
      if (porPalavra.length) {
        await sendText(destinoBancada,
          `🔎 *Sem IA:* o detector por palavra-chave já resolveu.\n\n` +
          `Serviços: *${porPalavra.map(id => SERVICOS_NOMES[id]).join(", ")}*\n\n` +
          `_Numa conversa real a IA nem seria chamada nesta frase._`);
        return;
      }

      const jaECliente = NAO_E_ORCAMENTO.test(normalizarParaBusca(frase));
      const inicio = Date.now();
      let r = null;
      try {
        r = await roteadorIA().interpretar(frase, { permitirServicos: !jaECliente });
      } catch (e) {
        await sendText(destinoBancada, `🤖 A IA falhou: ${e.message}\n\n_Numa conversa real o cliente veria o menu de sempre._`);
        return;
      }
      const ms = Date.now() - inicio;

      if (!r) {
        await sendText(destinoBancada,
          `🤖 *A IA não soube dizer* (${ms}ms).\n\n` +
          `Numa conversa real o cliente receberia o aviso de opção inválida, como hoje.` +
          (jaECliente ? `\n\n⚠️ A frase parece de quem JÁ é cliente, então orçamento estava bloqueado de propósito.` : ""));
        return;
      }

      const leitura = r.acao === "servicos"
        ? `📦 Orçamento de: *${r.servicos.map(id => SERVICOS_NOMES[id]).join(", ")}*`
        : `📋 Menu, opção *${r.opcaoMenu}* - ${LABELS_MENU[r.opcaoMenu]}\n_(o cliente ainda confirmaria antes de entrar no fluxo)_`;

      await sendText(destinoBancada,
        `🤖 *Bancada da IA* (${ms}ms)\n\n` +
        `_"${frase}"_\n\n` +
        `${leitura}\n\n` +
        `Confiança: *${r.confianca}*` +
        (jaECliente ? `\n\n⚠️ Frase de quem já é cliente: orçamento bloqueado, só menu.` : ""));
      return;
    }

    // ======================================================
    // COMANDO #limparcliente — remover cliente manual
    // ======================================================
    if (corpoNormalizado.startsWith("#limparcliente")) {

      delete sessions["__cliente_manual__"];

      console.log("🧹 [MANUAL] Cliente manual removido.");

      await sendText(
        destinoOperador,
        "🧹 Cliente manual removido.\nAgora o bot tentará identificar automaticamente."
      );

      return;
    }

    // ======================================================
    // PAUSA ESPECIAL
    // COMANDO: pausarespecial 21 99999-8888
    // ======================================================
    if (corpoNormalizado.startsWith("pausarespecial")) {
      const telefone = corpoMensagem.slice(15).trim();
      
      const sucesso = await pausarEspecial(telefone);
      
      if (sucesso) {
        // ✅ NÃO deletar sessions global!
        // A pausa é controlada por sessoesRetomadas[telefonNorm] (JSON)
        // ou por pausado=1 no DB — Sessions global é para fluxo de orçamento/menu

        await sendText(destinoOperador, `✅ Cliente PAUSADO!`);
      } else {
        await sendText(destinoOperador, `❌ Falha ao pausar — verifique a conexão com o servidor`);
      }
      return;
    }

    // ======================================================
    // RETOMAR ESPECIAL
    // COMANDO: retomarespecial 21 99999-8888
    // ======================================================
    if (corpoNormalizado.startsWith("retomarespecial")) {
      const telefone = corpoMensagem.slice(16).trim();

      const sucesso = await retomarEspecial(telefone);

      if (sucesso) {
        // ✅ NÃO deletar sessions global!
        // A retomada é controlada por sessoesRetomadas[telefonNorm] (JSON)
        // ou por pausado=0 no DB — Sessions global é para fluxo de orçamento/menu

        await sendText(destinoOperador, `✅ Cliente RETOMADO!`);
      } else {
        await sendText(destinoOperador, `❌ Número não encontrado (JSON nem DB)`);
      }
      return;
    }

    // ======================================================
    // LISTAR PAUSA ESPECIAL
    // COMANDO: listarpausas
    // ======================================================
    if (corpoNormalizado === "listarpausas") {
      listarPausadosEspeciais();
      await sendText(destinoOperador, `📋 Lista enviada ao console`);
      return;
    }

    // ======================================================
    // PAUSAR (pausa normal - só de operador)
    // COMANDO: pausar 21 99999-8888
    // ======================================================
    if (corpoNormalizado.startsWith("pausar")) {
      const normalizado = normalizarNumero(numero);
      pausarCliente(normalizado);
      await sendText(destinoOperador, `⏸ Atendimento pausado para ${normalizado}`);
      return;
    }

    // ======================================================
    // LIBERAR (26/10/2026, pedido do Mario)
    // COMANDO: liberar 21 99999-8888
    // Tira a pausa normal SEM mandar nada ao cliente. O `retomar` manda
    // "Vamos continuar?" e reenvia a última pergunta (ou o menu), o que é
    // ruim para quem foi pausado "na dúvida" e nem está esperando resposta.
    // ======================================================
    if (corpoNormalizado.startsWith("liberar")) {
      const normalizado = normalizarNumero(numero);
      if (!normalizado) {
        await sendText(destinoOperador, `❌ Não entendi o número. Use: *liberar 21 99999-8888*`);
        return;
      }
      const estava = estaPausado(normalizado);
      retomarCliente(normalizado);
      const aindaEspecial = estaPausadoEspecial(normalizado)
        ? `\n⚠️ Ele continua em *pausa especial* (use *retomarespecial* para tirar).`
        : "";
      await sendText(destinoOperador, estava
        ? `🔓 Liberado: ${normalizado}. O bot volta a responder se ele escrever. *Nada foi enviado ao cliente.*${aindaEspecial}`
        : `ℹ️ ${normalizado} não estava pausado. *Nada foi enviado ao cliente.*${aindaEspecial}`);
      return;
    }

    // ======================================================
    // RETOMAR
    // COMANDO: retomar 21 99999-8888
    // ======================================================
    if (corpoNormalizado.startsWith("retomar")) {
      const normalizado = normalizarNumero(numero);
      retomarCliente(normalizado);

      // 📌 AVISAR O CLIENTE QUE RETOMOU
      await sendTyping(normalizado);
      await new Promise(r => setTimeout(r, 500));
      await sendText(normalizado, "Vamos continuar?");
      
      // 📌 VERIFICAR EM QUE PASSO ESTAVA E REENVIAR ÚLTIMA PERGUNTA
      const session = sessions[normalizado];
      if (session && session.step) {
        console.log(`📌 Cliente estava em: ${session.step}`);
        await sendText(destinoOperador, `▶ Atendimento retomado para ${normalizado} (estava em: ${session.step})`);
        
        // 📌 REENVIAR ÚLTIMA PERGUNTA SE EXISTIR
        if (session.ultimaPerguntaNaoRespondida) {
          await new Promise(r => setTimeout(r, 500));
          console.log(`📌 Reenviando pergunta: ${session.ultimaPerguntaNaoRespondida}`);
          await sendTyping(normalizado);
          await sendText(normalizado, session.ultimaPerguntaNaoRespondida);
        }
      } else {
        console.log(`📌 Cliente não tinha sessão, enviando menu inicial`);
        await mostrarMenuInicial(normalizado);
        await sendText(destinoOperador, `▶ Atendimento retomado para ${normalizado} (sem contexto anterior)`);
      }
      return;
    }

    // ======================================================
    // RESETAR (12/11/2026: agora e SILENCIOSO)
    // COMANDO: resetar 21 99999-8888
    // Apaga a sessao e tira a pausa; NAO envia nada ao cliente (nem o menu).
    // A pessoa so recebe as boas-vindas quando ELA escrever. Para o comportamento antigo
    // (resetar E mandar o menu na hora), use `iniciarsessao`.
    // ======================================================
    if (corpoNormalizado.startsWith("resetar")) {
      if (!numero) { await sendText(destinoOperador, "⚠ Formato: *resetar 21 99999-8888*"); return; }
      const normalizado = normalizarNumero(numero);
      retomarCliente(normalizado);
      const tinha = !!sessions[normalizado];
      delete sessions[normalizado];
      await sendText(destinoOperador, `🧹 Atendimento resetado para ${normalizado}${tinha ? "" : " (não havia sessão)"}. Nada foi enviado ao cliente: ele recebe as boas-vindas quando escrever.`);
      return;
    }

    // ======================================================
    // INICIAR SESSAO (era o antigo "resetar")
    // COMANDO: iniciarsessao 21 99999-8888
    // Apaga a sessao E manda o menu inicial na hora (o cliente recebe uma mensagem que nao pediu).
    // ======================================================
    if (corpoNormalizado.startsWith("iniciarsessao")) {
      if (!numero) { await sendText(destinoOperador, "⚠ Formato: *iniciarsessao 21 99999-8888*"); return; }
      const normalizado = normalizarNumero(numero);
      retomarCliente(normalizado);
      delete sessions[normalizado];
      await mostrarMenuInicial(normalizado);
      /* 12/11/2026: o menu saiu por ORDEM DO OPERADOR, nao porque o cliente escreveu. Sem esta marca o job de
         abandono achava que ele tinha escrito e mandava orcamento 1h depois, sem a pessoa ter pedido nada
         (numero resetado por engano). Com `false`, o job nao envia orcamento a quem so recebeu o menu. */
      if (sessions[normalizado]) sessions[normalizado].clienteEscreveuTexto = false;
      await sendText(destinoOperador, `🔄 Sessão iniciada para ${normalizado}: menu enviado.`);
      return;
    }

    // ======================================================
    // REPLAY DE CONVERSA — RECONSTRUIR SESSÃO DO CLIENTE
    // COMANDO: respondercliente NUMERO
    //          [colar a conversa exportada do WhatsApp]
    //
    // O sistema extrai só as respostas do cliente, faz replay
    // silencioso de todas exceto a última, e processa a última
    // normalmente — o cliente recebe a próxima pergunta.
    // ======================================================
    if (corpoNormalizado.startsWith("respondercliente")) {

      // --- Parsear cabeçalho e corpo ---
      const linhasCmd = corpoMensagem.split("\n");
      const primeiraLinha = linhasCmd[0] || "";
      // Número = tudo que vem depois de "respondercliente" na 1ª linha (nada
      // mais é esperado ali), então formatos com espaço (+55 21 97707-2974,
      // (21) 97707-2974 etc.) funcionam — antes só o 1º token era usado.
      const numeroRaw = primeiraLinha.replace(/^respondercliente/i, "").trim();
      const corpoConversa = linhasCmd.slice(1).join("\n");

      if (!numeroRaw) {
        await sendText(destinoOperador,
          "⚠ Formato:\n*respondercliente NUMERO*\n[cole a conversa exportada do WhatsApp abaixo]"
        );
        return;
      }

      const numeroCliente = normalizarNumero(numeroRaw);
      if (!numeroCliente || numeroCliente.length < 10) {
        await sendText(destinoOperador,
          `⚠ Número inválido: *${numeroRaw}*\n\n` +
          "Formatos aceitos:\n" +
          "  +55 21 98539-2405\n  55 21 98539-2405\n  21 98539-2405\n  +5521985392405\n  21985392405\n  985392405\n\n" +
          "Exemplo: *responder 21 98539-2405 2*"
        );
        return;
      }

      // --- Detectar se veio conversa para replay ---
      const temConversa = /\[[\d:,\/ ]+\]/.test(corpoConversa);

      if (!temConversa) {
        await sendText(destinoOperador,
          "⚠ Nenhuma conversa detectada.\n\n" +
          "Cole a conversa exportada do WhatsApp logo abaixo do número:\n\n" +
          "*respondercliente 5521995021656*\n" +
          "[01:37] +55 21 995...: 1\n" +
          "[01:37] Foto Cabine: Perfeito!...\n" +
          "..."
        );
        return;
      }

      // --- Extrair só as mensagens do CLIENTE ---
      function parsearConversa(texto, clienteNum) {
        const clienteDigits = clienteNum.replace(/\D/g, "");
        const msgs = [];
        let ultimaFoiBot = false; // a ÚLTIMA fala colada foi do bot (não do cliente)?
        for (const linha of texto.split("\n")) {
          // Formato: [HH:MM, DD/MM/YYYY] Speaker: conteudo
          //      ou  [HH:MM] Speaker: conteudo
          const match = linha.match(/^\[[\d:,\/ ]+\]\s+(.+?):\s*(.+)$/);
          if (!match) continue;
          const speaker = match[1].trim();
          const conteudo = match[2].trim();
          if (!conteudo) continue;
          // Verifica se o speaker é o cliente comparando dígitos finais
          const speakerDigits = speaker.replace(/\D/g, "");
          const isCliente =
            speakerDigits.length >= 6 && (
              speakerDigits === clienteDigits ||
              clienteDigits.endsWith(speakerDigits.slice(-10)) ||
              speakerDigits.endsWith(clienteDigits.slice(-10))
            );
          if (isCliente) {
            msgs.push(conteudo);
            ultimaFoiBot = false;
          } else {
            // Linha do bot (nome sem número) ou de terceiro: a conversa, até aqui,
            // terminou numa fala que NÃO é do cliente.
            ultimaFoiBot = true;
          }
        }
        return { msgs, ultimaFoiBot };
      }

      const { msgs: mensagensCliente, ultimaFoiBot } = parsearConversa(corpoConversa, numeroCliente);

      if (mensagensCliente.length === 0) {
        await sendText(destinoOperador,
          `⚠ Nenhuma mensagem do cliente *${numeroCliente}* encontrada na conversa.\n\n` +
          "Verifique se o número está correto e se a conversa foi exportada corretamente."
        );
        return;
      }

      // --- Helper: criar mensagem simulada ---
      function criarSimulada(numero, texto) {
        const ts = Date.now() + Math.random();
        return {
          from: numero + "@c.us", phone: numero, to: null,
          body: texto, text: { message: texto },
          isGroup: false, isGroupMsg: false,
          fromMe: false, fromApi: false,
          messageId: "replay-" + ts, id: "replay-" + ts,
          type: "text", isNewsletter: false, isEdit: false,
          chatName: null, senderName: null,
          quotedMsg: null, quotedMessage: null
        };
      }

      // --- Reconstruir sessão do zero ---
      // Cria sessão já com menuInicialEnviado=true (menu já foi exibido ao cliente)
      delete sessions[numeroCliente];
      sessions[numeroCliente] = {
        step: "aguardando_opcao",
        menuInicialEnviado: true,
        enviouAvaliacao: false,
        enviouApresentacao: false,
        primeiraRodadaFinalizada: false,
        segundaRodadaFinalizada: false,
        orcamento: { servicosEnviados: [] },
        servicosEnviados: [],
        enviandoAvaliacao: false,
        processandoServico: false,
        enviandoOrcamentos: false,
        enviandoOrcamentosManualmente: false,
        ultimaInteracao: Date.now(),
        lembreteOrcamentoEnviado: false,
        ultimaPerguntaNaoRespondida: null
      };

      // Se a conversa colada TERMINA com mensagem do bot, a próxima pergunta JÁ foi
      // enviada ao cliente (está colada) — então reproduzimos TODAS as respostas em
      // SILÊNCIO e NÃO reenviamos nada (senão o bot manda a mesma pergunta de novo,
      // caso Rayane 29/06). Só quando a conversa termina numa resposta do CLIENTE
      // (ele respondeu e o bot não respondeu de volta, ex.: sistema reiniciou) é que
      // a última vai em modo NORMAL, p/ o cliente receber a próxima pergunta.
      const reenviarProxima = !ultimaFoiBot;
      const qtdSilenciosa = reenviarProxima
        ? mensagensCliente.length - 1
        : mensagensCliente.length;

      await sendText(destinoOperador,
        `🔄 Reconstruindo sessão de *${numeroCliente}*...\n` +
        `📋 ${mensagensCliente.length} mensagens do cliente encontradas:\n` +
        mensagensCliente.map((m, i) => `${i + 1}. "${m}"`).join("\n") +
        (reenviarProxima
          ? `\n\n➡️ A conversa termina numa resposta do cliente — vou reenviar a próxima pergunta.`
          : `\n\n🤫 A conversa termina numa mensagem do bot — a última pergunta já foi enviada, então NÃO vou reenviar nada.`)
      );

      // --- Replay silencioso ---
      ativarModoSilencioso(numeroCliente);
      let replayOk = true;
      try {
        for (let i = 0; i < qtdSilenciosa; i++) {
          const msg = mensagensCliente[i];
          const stepAntes = sessions[numeroCliente]?.step;
          console.log(`🔇 [Replay ${i + 1}/${qtdSilenciosa}] step=${stepAntes} msg="${msg}"`);
          await handleIncomingMessage(criarSimulada(numeroCliente, msg));
          await new Promise(r => setTimeout(r, 80)); // pequena pausa anti-race
        }
      } catch (e) {
        replayOk = false;
        console.error("🚨 [Replay] Erro durante replay silencioso:", e.message);
        await sendText(destinoOperador, `❌ Erro no replay: ${e.message}`);
      } finally {
        desativarModoSilencioso(numeroCliente);
      }

      if (!replayOk) return;

      if (reenviarProxima) {
        // --- Última mensagem em modo normal (cliente recebe a próxima pergunta) ---
        const ultima = mensagensCliente[mensagensCliente.length - 1];
        const stepFinal = sessions[numeroCliente]?.step || "?";
        console.log(`▶️ [Replay FINAL] step=${stepFinal} msg="${ultima}"`);

        await handleIncomingMessage(criarSimulada(numeroCliente, ultima));

        await sendText(destinoOperador,
          `✅ Sessão reconstruída com sucesso!\n\n` +
          `👤 Cliente: *${numeroCliente}*\n` +
          `📩 Última resposta reproduzida: *"${ultima}"*\n` +
          `📍 Step final: *${sessions[numeroCliente]?.step || "?"}*\n\n` +
          `O cliente acabou de receber a próxima pergunta e pode continuar normalmente.`
        );
      } else {
        // Conversa terminou numa msg do bot: tudo reproduzido em silêncio, nada reenviado.
        await sendText(destinoOperador,
          `✅ Sessão reconstruída com sucesso!\n\n` +
          `👤 Cliente: *${numeroCliente}*\n` +
          `📍 Step final: *${sessions[numeroCliente]?.step || "?"}*\n\n` +
          `A última pergunta já tinha sido enviada ao cliente, então *nada foi reenviado*. ` +
          `É só aguardar a resposta dele a partir desse ponto.`
        );
      }
      return;
    }

    // ======================================================
    // RESPONDER NO LUGAR DO CLIENTE
    // COMANDO: responder NUMERO RESPOSTA
    // Ex: responder 5521995021656 pular
    //     responder 5521995021656 2
    // ======================================================
    if (corpoNormalizado.startsWith("responder")) {
      // Separa NUMERO (formatação livre: +55 21 97707-2974, (21) 97707-2974,
      // 21 977072974 etc.) do resto da linha (a resposta em si) — antes só o
      // 1º token era considerado número, quebrando formatos com espaço.
      const corpoSemComando = corpoMensagem.trim().replace(/^responder\s+/i, "");
      const { numero: numeroRaw, resto: respostaTexto } = extrairNumeroComResto(corpoSemComando);

      if (!numeroRaw || !respostaTexto) {
        await sendText(
          destinoOperador,
          "⚠ Formato correto:\n*responder NUMERO RESPOSTA*\n\n" +
          "Exemplos:\n" +
          "  `responder 5521995021656 pular`\n" +
          "  `responder 5521995021656 2`\n" +
          "  `responder 5521995021656 nome@email.com`"
        );
        return;
      }

      const numeroCliente = normalizarNumero(numeroRaw);

      if (!numeroCliente || numeroCliente.length < 10) {
        await sendText(destinoOperador,
          `⚠ Número inválido: *${numeroRaw}*\n\n` +
          "Formatos aceitos:\n" +
          "  +55 21 98539-2405\n  55 21 98539-2405\n  21 98539-2405\n  +5521985392405\n  21985392405\n  985392405\n\n" +
          "Exemplo: *responder 21 98539-2405 2*"
        );
        return;
      }

      const sessaoCliente = sessions[numeroCliente];
      if (!sessaoCliente) {
        await sendText(
          destinoOperador,
          `⚠ Nenhuma sessão ativa para *${numeroCliente}*.\n` +
          `Use *resetar ${numeroCliente}* para reiniciar o atendimento.`
        );
        return;
      }

      // Destrava antes de injetar: tira da pausa do operador e, se o fluxo
      // foi pausado (3 erros) ou encerrado por follow-up, volta ao passo
      // onde o cliente travou — assim a resposta entra no lugar certo.
      if (estaPausado(numeroCliente)) retomarCliente(numeroCliente);
      if ((sessaoCliente.step === "pausado_fluxo" || sessaoCliente.step === "pausado_followup")
          && sessaoCliente.stepAnterior) {
        sessaoCliente.step = sessaoCliente.stepAnterior;
        sessaoCliente.avisouOperadorFollowup = false;
      }

      console.log(`🎭 [OPERADOR] Injetando resposta "${respostaTexto}" para ${numeroCliente} (step: ${sessaoCliente.step})`);

      // Monta uma mensagem simulada no mesmo formato que a Z-API envia
      const mensagemSimulada = {
        from:           numeroCliente + "@c.us",
        phone:          numeroCliente,
        to:             null,
        body:           respostaTexto,
        text:           { message: respostaTexto },
        isGroup:        false,
        isGroupMsg:     false,
        fromMe:         false,
        fromApi:        false,
        messageId:      "op-inject-" + Date.now(),
        id:             "op-inject-" + Date.now(),
        type:           "text",
        isNewsletter:   false,
        isEdit:         false,
        chatName:       null,
        senderName:     null,
        quotedMsg:      null,
        quotedMessage:  null
      };

      await handleIncomingMessage(mensagemSimulada);
      await sendText(
        destinoOperador,
        `✅ Resposta *"${respostaTexto}"* injetada para *${numeroCliente}*\n` +
        `Step anterior: ${sessaoCliente.step} → Step atual: ${sessions[numeroCliente]?.step || "?"}`
      );
      return;
    }

    // ======================================================
    // COMANDOS MANUAIS (#fotocabine, #totem, etc.)
    // ======================================================
    if (corpoNormalizado.startsWith("#")) {
      console.log("⚙️ Executando comando manual do operador:", corpoMensagem);

      // ======================================================
      // FLAG "+completo" (2026-07-15)
      // ======================================================
      // Por padrão o comando manual agora manda SÓ O PREÇO, igual ao fluxo
      // automático (o cliente pede os detalhes no menu se quiser). Com
      // "+completo" em qualquer lugar do lote, manda a apresentação inteira
      // (fotos/vídeos) como era antes — útil para lead frio que nunca viu o
      // serviço. É flag do LOTE, não de cada comando, igual ao "->".
      // Ex.: #fotocabine 0,2,120,6,1 +completo -> 5521999999999
      const enviarCompleto = /\+completo\b/i.test(corpoMensagem);
      // Tira a flag antes de parsear: senão ela entra nos parâmetros do
      // último comando e quebra o split.
      const corpoComandos = String(corpoMensagem).replace(/\+completo\b/gi, " ");

      const comandos = corpoComandos
        .replace(/\n/g, " ")
        .replace(/;/g, " , ")
        .replace(/\s+#/g, " , #")
        .split(/,(?=\s*#)/g)
        .map(c => c.trim())
        .filter(c => c.startsWith("#"));

      if (comandos.length === 0) {
        await sendText(destinoOperador, "⚠ Nenhum comando manual válido encontrado.");
        return;
      }

      // ======================================================
      // COMANDO ESPECIAL: #orcamentomanual — guia rápido do operador
      // Monta as listas a partir das CONSTANTES reais (comandosServicos e
      // celebracoes), então o guia nunca fica desatualizado. Não precisa de
      // cliente destino, por isso é tratado antes da resolução do cliente.
      // ======================================================
      /* Apelidos do guia + tolerância a erro de digitação (comandoBate).
         "#orcamentomanuel" mandou o Mario para a parede de "não identifiquei
         o cliente" em 02/09/2026. */
      const APELIDOS_GUIA = [
        "#orcamentomanual", "#ajuda", "#comandos", "#guia", "#guiarapido", "#help"
      ];
      const pedeGuia = comandos.some(c => comandoBate(c.split(" ")[0], APELIDOS_GUIA));

      if (pedeGuia) {
        const listaServicos = Object.keys(comandosServicos)
          .sort((a, b) => comandosServicos[a] - comandosServicos[b])
          .map(s => `• ${s}`)
          .join("\n");

        const listaCelebr = Object.keys(celebracoes)
          .sort((a, b) => Number(a) - Number(b))
          .map(k => `*${k}* - ${celebracoes[k]}`)
          .join("\n");

        const guia1 =
          "📋 *ORÇAMENTO MANUAL — GUIA RÁPIDO*\n\n" +
          "*MODELO:*\n" +
          "#servico  A,B,C,D,E  TELEFONE\n\n" +
          "*O QUE É CADA NÚMERO:*\n" +
          "*A* = avaliação da empresa (*1* envia / *0* não envia)\n" +
          "*B* = celebração (ver lista na próxima mensagem)\n" +
          "*C* = nº de convidados\n" +
          "*D* = horas contratadas\n" +
          "*E* = dias (só vale p/ Corporativo; nos outros é sempre 1)\n\n" +
          "*EXEMPLOS:*\n" +
          "#plataforma360 1,8,250,4,1 5521999999999\n" +
          "_360, com avaliação, Corporativo, 250 convidados, 4h, 1 dia_\n\n" +
          "#fotocabine 0,1,150,5,1 +completo 5521999999999\n" +
          "_Cabine, sem avaliação, 15 anos, 150 convidados, 5h_\n\n" +
          "*TELEFONE:* no fim, com ou sem seta\n" +
          "#fotocabine 0,1,50,4,1 5521999999999\n" +
          "#fotocabine 0,1,50,4,1 -> 5521999999999\n\n" +
          "*MAIS DE UM SERVIÇO NA MESMA MENSAGEM:*\n" +
          "Emende os comandos. Serve *vírgula*, *espaço* ou *linha nova*: " +
          "o que separa é o próprio *#*.\n\n" +
          "#fotocabine 0,1,150,5,1, #somdj 0,1,150,5,1 5521999999999\n\n" +
          "📌 *O telefone vai UMA vez só, no fim de tudo* (ou com a seta, em " +
          "qualquer lugar).\n" +
          "📌 _Sai *um PDF só*, com todos os serviços do lote._\n" +
          "📌 _A avaliação sai *uma vez* por lote, mesmo com o *A* em 1 em " +
          "todos os comandos._\n" +
          "📌 _O *+completo* vale para o lote inteiro, não para um serviço só._";

        const guia2 =
          "📋 *ORÇAMENTO MANUAL — LISTAS*\n\n" +
          "*SERVIÇOS:*\n" + listaServicos + "\n\n" +
          "*CELEBRAÇÕES (o número do B):*\n" + listaCelebr + "\n\n" +
          "*SÓ PREÇO x COMPLETO:*\n" +
          "• *Sem flag* (padrão): manda *só o preço* (PDF). O cliente pede as fotos no menu se quiser.\n" +
          "• *+completo*: manda a *apresentação inteira* (fotos, vídeos, pacotes) e depois o PDF. Use para cliente que *nunca viu* o serviço.\n\n" +
          "*DESLOCAMENTO (#local):*\n" +
          "🟢 *Se o cliente JÁ informou o bairro e a cidade no atendimento, não precisa fazer nada:* o bot usa o local que ele deu e o deslocamento vai junto do orçamento.\n\n" +
          "Use o *#local* quando o cliente *não* informou, ou para *trocar* o que ele disse:\n" +
          "#local Califórnia, Nova Iguaçu\n" +
          "_Vale para o *próximo orçamento* e depois é apagado._\n" +
          "_Para apagar um local errado: *#local* sozinho._\n" +
          "_Só a cidade também funciona: #local Nova Iguaçu_\n" +
          "📌 _Depois do envio eu te aviso aqui o valor aplicado (tabela ou estimado por distância), ou que não consegui calcular._\n\n" +
          "*DATA DO EVENTO (#data):*\n" +
          "#data 20/12/2026\n" +
          "_Mesma regra do #local: vale para o *próximo orçamento* e some._\n" +
          "_É OPCIONAL. Sem ela o PDF sai e avisa que o parcelamento_\n" +
          "_no PIX depende da data._\n\n" +
          "*ORÇAMENTO COMPLETO (serviço gerado na hora):*\n" +
          "#data 20/12/2026, #local Califórnia, Nova Iguaçu, #totemretro 0,1,150,5,1\n" +
          "_Com os dois, o PDF já sai com a data e com o deslocamento._\n" +
          "_Sem a data o PDF sai igual, só dizendo que é a combinar._\n" +
          "_Sem o #local vale o local que o CLIENTE informou._\n\n" +
          "⚠️ *Não funciona em grupo* — mande daqui ou no chat do cliente.";

        // Comandos de ATENDIMENTO (pausa e retomada), 26/10/2026: o guia só
        // listava os de orçamento e o operador não tinha onde ver o resto.
        const guia3 =
          "📋 *COMANDOS DE ATENDIMENTO*\n\n" +
          "Todos com o telefone do cliente no fim (ou respondendo a mensagem dele).\n\n" +
          "*pausar 21 99999-8888*\n" +
          "_O bot fica mudo com esse cliente (atendimento manual)._\n\n" +
          "*liberar 21 99999-8888*\n" +
          "_Tira a pausa SEM enviar nada ao cliente. Use quando pausou na dúvida._\n\n" +
          "*retomar 21 99999-8888*\n" +
          "_Tira a pausa e MANDA \"Vamos continuar?\" com a última pergunta (ou o menu)._\n\n" +
          "*resetar 21 99999-8888*\n" +
          "_Apaga a sessão e manda o menu de boas-vindas._\n\n" +
          "*pausarespecial* / *retomarespecial 21 99999-8888*\n" +
          "_Pausa que sobrevive a reinício (amigos, fornecedores, outros robôs)._\n\n" +
          "*listarpausas*\n" +
          "_Lista as pausas especiais no console._";

        await sendText(destinoOperador, guia1);
        await sendText(destinoOperador, guia2);
        await sendText(destinoOperador, guia3);
        return;
      }

      // ======================================================
      // #local Bairro, Cidade — define o local para o deslocamento
      // Tratado AQUI, ANTES de resolver o cliente destino: sozinho ele não
      // precisa de cliente (senão o bot responde "não consegui identificar o
      // cliente"). Fica guardado em sessions["__local_manual__"], igual ao
      // #cliente, para valer mesmo quando o serviço vier em OUTRA mensagem.
      // Lê o texto CRU: o parser de parâmetros troca espaço por vírgula e
      // quebraria nome composto ("Nova Iguaçu" -> "Nova" + "Iguaçu").
      // ======================================================
      const cmdLocal = comandos.find(c => c.split(" ")[0].toLowerCase() === "#local");
      if (cmdLocal) {
        // tira TODOS os #local da fila (o resto segue normal)
        for (let i = comandos.length - 1; i >= 0; i--) {
          if (comandos[i].split(" ")[0].toLowerCase() === "#local") comandos.splice(i, 1);
        }
        // Tira um telefone colado no fim ("#local Bairro, Cidade 5521999999999"),
        // senão ele entrava no nome da cidade e a consulta falhava.
        const bruto  = cmdLocal.slice("#local".length)
                                .replace(/[-+\d\s()]{8,}$/, "")
                                .trim();
        const partes = bruto.split(",").map(s => s.trim()).filter(Boolean);

        if (partes.length === 0) {
          delete sessions["__local_manual__"];
          await sendText(destinoOperador,
            "📍 Local apagado.\nUse: *#local Bairro, Cidade* (ou só *#local Cidade*)");
        } else {
          // USO ÚNICO + validade. Antes ficava guardado "até trocar" e grudou
          // num orçamento de OUTRO cliente 2 dias depois, com deslocamento
          // errado (22/07). Local errado é pior que local nenhum.
          sessions["__local_manual__"] = partes.length >= 2
            ? { bairro: partes[0], cidade: partes.slice(1).join(", "), em: Date.now() }
            : { bairro: "",        cidade: partes[0],                  em: Date.now() };
          const L = sessions["__local_manual__"];
          const ondeFmt = (L.bairro ? L.bairro + " — " : "") + L.cidade;
          console.log(`📍 [MANUAL] Local guardado (uso único): bairro="${L.bairro}" cidade="${L.cidade}"`);
          await sendText(destinoOperador,
            `📍 Local definido: *${ondeFmt}*\n` +
            `Vale para o *próximo orçamento* e depois é apagado.\n` +
            `_Se enviar outro orçamento, mande o #local de novo._`);
        }

        // Só o #local nesta mensagem → nada mais a fazer (não exige cliente)
        if (comandos.length === 0) return;
      }

      // ======================================================
      // #data DD/MM/AAAA — data do evento para o orçamento MANUAL
      // Irmão do #local: mesmo uso único e mesma validade de 30 min.
      // 🚨 Nasceu com o orçamento AUTOMÁTICO (Totem Retrô): o PDF gerado na
      // hora EXIGE data (o endpoint devolve `data_invalida` sem ela) e o
      // comando manual não tinha como informar. Nos PDFs estáticos isso não
      // fazia falta, então só vale para serviço automático.
      // ======================================================
      const cmdData = comandos.find(c => c.split(" ")[0].toLowerCase() === "#data");
      if (cmdData) {
        for (let i = comandos.length - 1; i >= 0; i--) {
          if (comandos[i].split(" ")[0].toLowerCase() === "#data") comandos.splice(i, 1);
        }

        // Tira um telefone colado no fim ("#data 20/12/2026 5521999999999") e a
        // vírgula do separador de comandos ("#data 20/12/2026, #totemretro ...").
        // 🚨 NÃO dá para reaproveitar o strip do #local aqui: o [-+\d\s()]{11,}
        // dele engolia o ANO junto com o telefone e a data virava "20/12/".
        // Aqui o telefone só sai quando é um bloco separado de 10 a 13 dígitos.
        const brutoData = cmdData.slice("#data".length)
                                 .replace(/\s+(?:->\s*)?\+?\d{10,13}\s*$/, "")
                                 .replace(/[,\s]+$/, "")
                                 .trim();

        if (!brutoData) {
          delete sessions["__data_manual__"];
          await sendText(destinoOperador,
            "📅 Data apagada.\nUse: *#data 20/12/2026* (aceita *20/12* e por extenso)");
        } else {
          const df = parsearDataFlex(brutoData);
          const hojeData = new Date();
          hojeData.setHours(0, 0, 0, 0);

          if (!df) {
            await sendText(destinoOperador,
              "⚠ Não entendi a data. Use *#data 20/12/2026*, *#data 20/12* ou *#data 9 de setembro*.");
          } else if (df.date < hojeData) {
            await sendText(destinoOperador,
              `⚠ A data *${df.str}* já passou. O orçamento gerado não aceita data no passado.`);
          } else {
            sessions["__data_manual__"] = { str: df.str, em: Date.now() };
            console.log(`📅 [MANUAL] Data guardada (uso único): ${df.str}`);
            await sendText(destinoOperador,
              `📅 Data do evento: *${df.str}*\n` +
              `Vale para o *próximo orçamento* e depois é apagada.\n` +
              `_Só é obrigatória nos serviços com orçamento gerado na hora (hoje: Totem Retrô)._`);
          }
        }

        // Só o #data nesta mensagem → nada mais a fazer (não exige cliente)
        if (comandos.length === 0) return;
      }

      // ======================================================
      // RESOLVER CLIENTE DESTINO (MANUAL) — PRIORIDADE + VALIDAÇÃO
      // ======================================================
      let numeroCliente = null;

      const operador = normalizarNumero(OPERADOR_TELEFONE_ID);

      // Telefones reais BR: 10 a 13 dígitos (com ou sem DDI)
      function ehTelefoneValido(num) {
        if (!num) return false;
        const n = String(num).replace(/\D+/g, "");
        return n.length >= 10 && n.length <= 13;
      }

      // ======================================================
      // CAMADA A — alvo explícito no comando: "... -> 5521999999999"
      // ======================================================
      const matchSeta = String(corpoMensagem || "").match(/->\s*([\d+\-\s()]+)/);
      if (matchSeta && matchSeta[1]) {
        const alvo = normalizarNumero(matchSeta[1]);
        if (ehTelefoneValido(alvo) && alvo !== operador) {
          numeroCliente = alvo;
          console.log("📌 Cliente via '->':", numeroCliente);
        }
      }

      // ======================================================
      // CAMADA A.1 — telefone inline no fim do comando
      // Ex: #fotocabine 1,1,50,4,1 2199999-9888
      //     #fotoeucaristia 1,1,15/06 +55 21 99999-9888
      // ======================================================
      if (!numeroCliente) {
        for (const c of comandos) {
          /* Aceita o número como o operador copia do WhatsApp, inclusive com
             parêntese no DDD. 🚨 Antes o regex começava em \d, então
             "(21) 96708-2501" casava só a partir do "96708-2501" e o DDD se
             PERDIA — o normalizador então assumia 21 e um "(11) ..." de São
             Paulo viraria número do Rio (mensagem para a pessoa errada). */
          const matchInline = c.match(/[ \t](\+?[\d(][\d\s\-().]{6,}\d)\s*$/);
          if (matchInline) {
            const rawPhone = matchInline[1].trim();
            const digits = rawPhone.replace(/\D/g, '');
            if (digits.length >= 8 && digits.length <= 15) {
              const alvo = normalizarNumero(rawPhone);
              if (alvo && ehTelefoneValido(alvo) && alvo !== operador) {
                numeroCliente = alvo;
                console.log("📌 Cliente via inline phone:", numeroCliente);
                break;
              }
            }
          }
        }
      }

      // ======================================================
      // CAMADA 0 — #cliente (manual explícito)
      // ======================================================
      if (!numeroCliente && sessions["__cliente_manual__"]) {
        const manual = normalizarNumero(sessions["__cliente_manual__"]);
        if (ehTelefoneValido(manual) && manual !== operador) {
          numeroCliente = manual;
          console.log("📌 Cliente via #cliente:", numeroCliente);
        }
      }

      // ======================================================
      // CAMADA 1 — quotedMsg
      // ======================================================
      if (!numeroCliente && message.quotedMsg?.phone) {
        const q = normalizarNumero(message.quotedMsg.phone);
        if (ehTelefoneValido(q) && q !== operador) {
          numeroCliente = q;
          console.log("📌 Cliente via quotedMsg:", numeroCliente);
        }
      }

      // ======================================================
      // CAMADA 2 — destino real do webhook (se for telefone)
      // ======================================================
      const destinoRaw = message.to || message.phone || message.chatId || null;
      const destinoNum = destinoRaw ? normalizarNumero(String(destinoRaw)) : null;

      if (!numeroCliente && ehTelefoneValido(destinoNum) && destinoNum !== operador) {
        numeroCliente = destinoNum;
        console.log("📌 Cliente via destino do webhook:", numeroCliente);
      }

      // ======================================================
      // CAMADA 3 — __ultimo_cliente__ DESATIVADO
      // Evita envio acidental quando comando é digitado em grupo
      // ou salvo em qualquer outro contexto que não o chat do cliente.
      // ======================================================

      // ======================================================
      // FALHA TOTAL — nenhuma camada identificou o cliente
      // ======================================================
      if (!numeroCliente) {
        await sendText(
          destinoOperador,
          "⚠ Não consegui identificar o cliente destino.\n\n" +
          "Escolha uma das formas abaixo:\n\n" +
          "1️⃣ *Envie o comando no chat do cliente* (método principal)\n\n" +
          "2️⃣ *Número inline no comando:*\n" +
          "   `#fotocabine 0,1,50,4,1 2199999-9888`\n" +
          "   `#fotocabine 0,1,50,4,1 +55 21 99999-9888`\n\n" +
          "3️⃣ *Seta (->):*\n" +
          "   `#fotocabine 0,1,50,4,1 -> 5521993290588`\n\n" +
          "💡 *+completo* manda as fotos junto (padrão é só o preço):\n" +
          "   `#fotocabine 0,1,50,4,1 +completo -> 5521993290588`\n\n" +
          "4️⃣ *Responda a mensagem do cliente* com o comando\n\n" +
          "5️⃣ *#cliente NUMERO* antes do comando\n\n" +
          "⚠ *Nunca envie comandos em grupos* — o bot não consegue identificar o cliente destino."
        );
        return;
      }

      const chatIdCliente = numeroCliente;

      const estavaPausado = estaPausado(chatIdCliente);
      if (estavaPausado) retomarCliente(chatIdCliente);

      if (!sessions[chatIdCliente]) {
        sessions[chatIdCliente] = {
          step: "aguardando_opcao",
          enviouAvaliacao: false,
          enviouApresentacao: false,
          primeiraRodadaFinalizada: false,
          segundaRodadaFinalizada: false,
          orcamento: { servicosEnviados: [] },
          servicosEnviados: [],
          enviandoAvaliacao: false,
          processandoServico: false,
          enviandoOrcamentos: false,
          enviandoOrcamentosManualmente: false, // 🚨 NOVO - bloquear durante envio manual
          ultimaInteracao: Date.now(),
          lembreteOrcamentoEnviado: false
        };
      }

      const session = sessions[chatIdCliente];

      // Inicializar array de serviços se não existir
      if (!session.orcamento.servicosEnviados) {
        session.orcamento.servicosEnviados = [];
      }

      // 🚨 ATIVAR FLAG DE ENVIO MANUAL - BLOQUEAR MENSAGENS DO CLIENTE
      session.enviandoOrcamentosManualmente = true;
      
      // Sem aviso de "aguarde": o cliente recebe o orçamento na hora.

      let controlaMsgManual = 0;
      let controlaMsgManual2 = 0;
      let avaliacaoEnviadaNesteLote = false; // flag local — ignora session.enviouAvaliacao do fluxo automático
      // Ids dos serviços deste lote, para o orçamento gerado sair num PDF só.
      const _servicosDoLote = [];

      /* 📅📍 DATA E LOCAL ANTES DE ENVIAR — 🚨 A ORDEM É O BUG (Mario, 17/08/2026).
         O `#data` e o `#local` eram aplicados DEPOIS do laço de envio, e para o
         serviço com orçamento GERADO na hora (Totem Retrô) isso chega tarde: o
         PDF já saiu, sem data e sem bairro, então o cliente recebia a proposta
         com "deslocamento a consultar" mesmo com o operador tendo informado o
         local. Com PDF estático não aparecia, porque lá data e bairro não entram
         no arquivo.
         Zerar antes também é mais correto: bairro velho de outro orçamento não
         vaza para dentro do PDF novo (foi o caso de 22/07).
         O CÁLCULO do deslocamento e as mensagens seguem depois do laço, onde
         sempre estiveram; aqui só resolvemos os VALORES. */
      const LOCAL_VALIDADE_MS = 30 * 60 * 1000;
      let localManual = sessions["__local_manual__"];
      if (localManual && localManual.em && (Date.now() - localManual.em) > LOCAL_VALIDADE_MS) {
        console.log(`📍 [MANUAL] #local expirado (${localManual.cidade}) — ignorado`);
        delete sessions["__local_manual__"];
        localManual = null;
      }
      // Consome já: mesmo se algo falhar adiante, não sobra para o próximo.
      if (localManual) delete sessions["__local_manual__"];

      let dataManual = sessions["__data_manual__"];
      if (dataManual && dataManual.em && (Date.now() - dataManual.em) > LOCAL_VALIDADE_MS) {
        console.log(`📅 [MANUAL] #data expirada (${dataManual.str}) — ignorada`);
        delete sessions["__data_manual__"];
        dataManual = null;
      }
      if (dataManual) delete sessions["__data_manual__"];

      if (session.orcamento) {
        if (dataManual) {
          session.orcamento.data = dataManual.str;
          console.log(`📅 [MANUAL] Data aplicada ANTES do envio: ${dataManual.str}`);
        }
        // Quem manda no local desta rodada (ver resolverLocalOrcamentoManual).
        const _loc = resolverLocalOrcamentoManual(session.orcamento, localManual);
        session.orcamento.bairro = _loc.bairro;
        session.orcamento.cidade = _loc.cidade;
        session.orcamento.deslocamento = null; // sempre recalculado abaixo
        if (_loc.acao === "manual") {
          session.orcamento._localOrigem = "manual";
          console.log(`📍 [MANUAL] Local do #local: ${_loc.bairro || ''} / ${_loc.cidade}`);
        } else if (_loc.acao === "limpar") {
          session.orcamento._localOrigem = null;
          console.log("📍 [MANUAL] Sem #local: apaguei o local do orçamento manual anterior.");
        } else if (_loc.acao === "cliente") {
          console.log(`📍 [MANUAL] Sem #local, usando o local que o CLIENTE informou: ${_loc.bairro || ''} / ${_loc.cidade || ''}`);
        }
      }

      /* Conta os comandos do lote. `controlaMsgManual2` conta os que deram
         certo, e a comparação dos dois é o que decide se o resumo final sai.
         🚨 Aqui havia um `sendText(destinoOperador, "controlaMsgManual = N")`
         por comando: eco de depuração que chegava ao operador em toda venda,
         e que com o lote de 3 serviços virava 3 mensagens de lixo antes do
         orçamento. A CONTAGEM continua; só o eco saiu. (Mario, 03/09/2026.) */
      controlaMsgManual += comandos.length;

      let envioManualInterrompido = false;
      for (const cmd of comandos) {
        /* Mesmo freio do envio automático: se o operador mandar "pausar" no
           meio de um lote de vários serviços, o resto não sai. Ver
           envioFoiInterrompido. */
        if (envioFoiInterrompido(chatIdCliente)) {
          envioManualInterrompido = true;
          console.log(`⏸️ [MANUAL] Envio parado em ${chatIdCliente} (pausado no meio do lote).`);
          break;
        }

        console.log("⚙️ [MANUAL] Processando:", cmd);

        const nomeComando = cmd.split(" ")[0].toLowerCase();

        const parametrosTexto = cmd.replace(nomeComando, "")
          .trim()
          .replace(/[.;\s]+/g, ",");

        const parametros = parametrosTexto
          .split(",")
          .map(p => p.trim())
          .filter(p => p.length > 0);

        // ======================================================
        // COMANDO ESPECIAL: #tarefas — listar tarefas abertas
        // ======================================================
        if (nomeComando === "#tarefas") {
          await handleComandoTarefas(OPERADOR_TELEFONE_ID);
          controlaMsgManual2++;
          continue;
        }

        // ======================================================
        // COMANDO ESPECIAL: #ok ID — concluir tarefa
        // ======================================================
        if (nomeComando === "#ok") {
          const idTarefa = parametros[0] || cmd.split(" ")[1];
          await handleComandoOk(OPERADOR_TELEFONE_ID, idTarefa);
          controlaMsgManual2++;
          continue;
        }

        // ======================================================
        // COMANDO ESPECIAL: #fotoeucaristia paroquia,capela,data
        // ======================================================
        if (nomeComando === "#fotoeucaristia") {
          const paroquiaId = parseInt(parametros[0], 10);
          const capelaId = parseInt(parametros[1], 10);
          const dataEucaristia = parametros[2] || "a confirmar";
          try {
            await enviarEucaristiaManual(chatIdCliente, paroquiaId, capelaId, dataEucaristia);
            // Finaliza o fluxo — cliente não recebe mais nada do bot
            session.step = "aguardando_retorno";
            await sendText(destinoOperador, `✅ Informações de 1ª Eucaristia enviadas para *${chatIdCliente}*`);
          } catch (e) {
            await sendText(destinoOperador, `❌ Erro ao enviar Eucaristia: ${e.message}`);
          }
          controlaMsgManual2++;
          continue;
        }

        // ======================================================
        // COMANDO ESPECIAL: #todosorcamentos — manda TODOS os orçamentos
        // (mesma entrega enxuta do lembrete de 1h: avaliação + PDF/link de
        // cada serviço + resumo com todos os links). Serve para acionar na
        // mão os leads parados que não responderam ao follow-up.
        // Uso: #todosorcamentos            (usa o que já está na sessão)
        //      #todosorcamentos 9,200,5    (celebração, convidados, horas)
        // ======================================================
        if (nomeComando === "#todosorcamentos") {
          const clbP   = Number(parametros[0]) || null;
          const convP  = Number(parametros[1]) || null;
          const horasP = Number(parametros[2]) || null;

          session.orcamento = session.orcamento || {};
          if (clbP)   session.orcamento.celebracaoId = clbP;
          if (convP)  session.orcamento.convidados   = convP;
          if (horasP) session.orcamento.horas        = horasP;

          try {
            await enviarOrcamentosAutomaticos(chatIdCliente, session);
            await sendText(destinoOperador, `✅ Todos os orçamentos enviados para *${chatIdCliente}*`);
          } catch (e) {
            await sendText(destinoOperador, `❌ Erro ao enviar os orçamentos: ${e.message}`);
          }
          // return: `enviarOrcamentosAutomaticos` já mandou o fecho completo.
          // Com `continue`, o bloco pós-loop mandaria o fecho DE NOVO.
          return;
        }

        // ======================================================
        // COMANDO: #enviarfaltantes [HH:MM] — manda só os serviços que
        // AINDA NÃO foram enviados a este cliente. Sem hora, vai agora;
        // com hora, fica agendado para o horário de hoje (ou amanhã, se a
        // hora já passou). Nasceu do caso real das 23h40: a cliente pediu
        // todos os serviços, parte já tinha ido, e mandar o resto de
        // madrugada não faz sentido.
        // ======================================================
        if (nomeComando === "#enviarfaltantes") {
          const enviados = session.orcamento?.servicosEnviados || [];
          // Lista canônica (inclui o Totem Retrô); escrita à mão ela ficava velha
          // a cada serviço novo no menu.
          const faltantes = TODOS_SERVICOS.filter(s => !enviados.includes(s));

          if (!faltantes.length) {
            await sendText(destinoOperador, `✅ *${chatIdCliente}* já recebeu todos os serviços.`);
            return;
          }

          const hora = (parametros[0] || "").match(/^(\d{1,2}):?(\d{2})?$/);
          if (hora) {
            const h = String(hora[1]).padStart(2, "0");
            const m = String(hora[2] || "00").padStart(2, "0");

            /* Guarda o instante ABSOLUTO (ms), não o texto "HH:MM".
               Com texto, um agendamento para 22:00 nunca disparava: a
               comparação de string quebra na virada do dia. */
            const agoraSP = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
            let faltaMin = (Number(h) * 60 + Number(m)) - (agoraSP.getHours() * 60 + agoraSP.getMinutes());
            if (faltaMin <= 0) faltaMin += 24 * 60;   // já passou hoje → amanhã

            session.envioFaltantesEm = Date.now() + faltaMin * 60 * 1000;
            session.envioFaltantesHora = `${h}:${m}`;
            session.envioFaltantesCriadoEm = Date.now();
            // Onde confirmar quando o envio sair: no grupo, se foi agendado
            // no grupo; no DM do operador, se foi no privado.
            session.envioFaltantesDestino = destinoOperador;

            const madrugada = Number(h) >= 21 || Number(h) < 7;
            await sendText(destinoOperador,
              `⏰ Agendado: os *${faltantes.length} serviço(s)* que faltam vão para *${chatIdCliente}* às *${h}:${m}*`
              + (faltaMin > 12 * 60 ? " (amanhã)" : "") + "."
              + (madrugada ? "\n\n⚠️ Fora do horário comercial — o cliente vai receber nesse horário mesmo." : "")
            );
          } else {
            try {
              await enviarOrcamentosAutomaticos(chatIdCliente, session, faltantes);
              await sendText(destinoOperador,
                `✅ Enviados os *${faltantes.length} serviço(s)* que faltavam para *${chatIdCliente}*.`
              );
            } catch (e) {
              await sendText(destinoOperador, `❌ Erro ao enviar: ${e.message}`);
            }
          }
          /* return (e não continue): o bloco pós-loop dispara o FECHO do
             orçamento (resumo + parcelamento + vantagem + menu) quando
             controlaMsgManual === controlaMsgManual2. No teste de 11/08 isso
             fez o cliente receber o fecho na hora, mesmo com o envio AGENDADO
             para as 8h. Aqui o envio já é completo (ou nem aconteceu ainda),
             então nada deve rodar depois. */
          return;
        }

        // ======================================================
        // COMANDO: #cancelaragendamento — desmarca o envio agendado
        // pelo #enviarfaltantes (útil para testar de novo ou quando o
        // cliente responde antes da hora).
        // ======================================================
        if (nomeComando === "#cancelaragendamento" || nomeComando === "#cancelaragendamentos") {
          if (session.envioFaltantesEm) {
            const hora = session.envioFaltantesHora || "";
            delete session.envioFaltantesEm;
            delete session.envioFaltantesHora;
            delete session.envioFaltantesCriadoEm;
            await sendText(destinoOperador,
              `🚫 Agendamento das *${hora}* cancelado para *${chatIdCliente}*. Nada será enviado.`
            );
          } else {
            await sendText(destinoOperador,
              `ℹ️ *${chatIdCliente}* não tem envio agendado.`
            );
          }
          return;
        }

        /* 🚨 Tolera erro de digitação (Mario, 06/09/2026). Era igualdade
           exata: "#fotocabinne" ou "#iluminação" com acento caíam no
           "comando não reconhecido" e o cliente não recebia nada. Mesma
           história do #orcamentomanuel de 02/09. */
        const cmdServico = resolverComandoServico(nomeComando);
        if (!cmdServico) {
          await sendText(destinoOperador,
            `⚠ Comando não reconhecido: ${nomeComando}\n\n` +
            `Os comandos de serviço são:\n` +
            Object.keys(comandosServicos).map(c => `• ${c}`).join("\n") +
            `\n\n_Digite *#ajuda* para o guia completo._`);
          continue;
        }
        if (cmdServico !== nomeComando) {
          console.log(`⌨️ [MANUAL] "${nomeComando}" entendido como "${cmdServico}"`);
          await sendText(destinoOperador, `⌨️ Entendi *${nomeComando}* como *${cmdServico}*.`);
        }

        const servicoId = comandosServicos[cmdServico];

        // ✅ CORRETO: Primeiro parâmetro controla envio de avaliação
        const enviarAvaliacao = Number(parametros[0]) === 1;  // 1 = sim, 0 = não
        const celebracaoId = Number(parametros[1]) || 1;
        const convidados = Number(parametros[2]) || 50;
        const horas = Number(parametros[3]) || 4;
        let dias = Number(parametros[4]) || 1;

        if (celebracaoId !== 8) dias = 1;

        // Atualizar dados do evento
        session.orcamento = {
          ...session.orcamento,
          celebracaoId,
          convidados,
          horas,
          dias,
          servicosEnviados: session.orcamento.servicosEnviados || []
        };

        // ✅ Enviar avaliação UMA VEZ por lote se o operador solicitou (parâmetro 1)
        // Usa flag LOCAL para não depender do session.enviouAvaliacao do fluxo automático
        if (enviarAvaliacao && !avaliacaoEnviadaNesteLote) {
          console.log(`📊 Enviando avaliação da empresa (solicitado pelo operador)...`);
          await enviarAvaliacaoEmpresa(chatIdCliente, sessions);

          // Aguardar avaliação terminar
          while (session.enviandoAvaliacao) {
            await new Promise(r => setTimeout(r, 300));
          }

          avaliacaoEnviadaNesteLote = true;
          session.enviouAvaliacao = true;
        }

        // apenasOrcamento: manda só o preço (padrão novo). Com "+completo",
        // vai a apresentação inteira, como era antes.
        // ehUltimo/ehUltimoComMoldura ficam true = comportamento de hoje
        // (cada comando manda sua moldura); só a flag nova muda algo.
        sessions[chatIdCliente]._envioMultiplo = {
          apenasOrcamento:    !enviarCompleto,
          ehUltimo:           true,
          ehUltimoComMoldura: true,
          servicosNaLista:    [servicoId]
        };

        try {
          // ✅ IMPORTANTE: Passar modoManual=true para NÃO re-enviar avaliação
          await enviarOrcamentoUnificado(
            chatIdCliente,
            servicoId,
            celebracaoId,
            convidados,
            horas,
            dias,
            true  // modoManual=true
          );
        } finally {
          delete sessions[chatIdCliente]?._envioMultiplo;
        }

        controlaMsgManual2++; // eco de debug removido em 03/09/2026

        // 📌 REGISTRAR SERVIÇO ENVIADO
        registrarServicoEnviado(session, servicoId);
        if (!_servicosDoLote.includes(servicoId)) _servicosDoLote.push(servicoId);

        // Com "+completo" o cliente JÁ viu as fotos: marca como detalhado para
        // o menu não oferecer "mais detalhes" de algo que ele acabou de ver.
        if (enviarCompleto) registrarServicoDetalhado(session, servicoId);

        // 📌 INCREMENTAR CONTADOR        
        console.log(`📌 Processado ${controlaMsgManual} de ${comandos.length} comandos`);

        await new Promise(r => setTimeout(r, 500));

        console.log("📌 Cliente via destino do webhook:", controlaMsgManual);
        console.log("📌 Cliente via destino do webhook:", numeroCliente);
      }

      // O placar dos contadores agora vai só para o LOG. Ele chegava ao
      // operador em toda venda, junto do orçamento do cliente.
      console.log(`📌 [MANUAL] comandos=${controlaMsgManual} enviados=${controlaMsgManual2}`);

      /* 🧾 Orçamento GERADO no comando manual: também UM PDF SÓ, com todos os
         serviços migrados do lote (`#fotocabine ..., #totemretro ...` numa
         mensagem = 1 PDF com os dois). Roda depois do laço, quando a lista
         inteira já é conhecida, e depois do bloco de data/local acima, que é o
         que garante data e bairro DENTRO do PDF. */
      /* Parou no meio: o cliente pausado não pode receber a cauda (PDF,
         resumo, despedida, menu). O operador é avisado do que faltou e de
         como continuar (retomar + #enviarfaltantes). */
      if (envioManualInterrompido || envioFoiInterrompido(chatIdCliente)) {
        await avisarEnvioInterrompido(
          chatIdCliente,
          session.orcamento?.servicosEnviados || [],
          _servicosDoLote.length ? _servicosDoLote : TODOS_SERVICOS
        );
        session.enviandoOrcamentosManualmente = false;
        return;
      }

      if (_servicosDoLote.length > 0) {
        await enviarOrcamentoGerado(chatIdCliente, session, _servicosDoLote);
      }

      // 🚗 Deslocamento do orçamento MANUAL (#local): consultado ANTES da
      // decisão do resumo, para valer nos dois caminhos.
      // O cliente PRECISA receber o deslocamento junto do orçamento, mesmo que
      // o resumo não rode (foi o que aconteceu: o fluxo parou no PDF e o valor
      // teve que ir na mão). Se o resumo for sair, ele já mostra o bloco; se
      // não, mandamos o deslocamento como mensagem própria — sem duplicar.
      // USO ÚNICO + validade de 30 min: o #local vale só para o orçamento
      // seguinte. Sem isso ele vazava para o próximo cliente (aconteceu em
      // 22/07: orçamento de Casamento saiu com o bairro do orçamento anterior).
      // 📌 A data e o local já foram resolvidos e consumidos ANTES do laço de
      // envio (ver o bloco no começo do bloco manual). Aqui só resta CALCULAR o
      // deslocamento e montar as mensagens.
      let textoDeslocManual = null;

      /* 🚗 Roda TAMBÉM sem #local (Mario, 01/09/2026). Antes só calculava
         quando o operador digitava o #local, então o cliente que já tinha
         informado bairro e cidade no fluxo recebia o orçamento manual SEM o
         deslocamento — e o valor tinha que ir na mão depois. */
      const _cidadeDesloc = localManual
        ? localManual.cidade
        : (session.orcamento?.cidade || session.orcamento?.bairro || "");
      const _temLocalDesloc = !!(localManual || session.orcamento?.bairro || session.orcamento?.cidade);

      if (_temLocalDesloc) {
        await consultarDeslocamento(session);
        const d = session.orcamento.deslocamento;

        if (d && d.gratis) {
          textoDeslocManual =
            "\n🚗 *Deslocamento GRÁTIS!* 🎉\n" +
            `Este mês estamos com uma *condição super especial* para eventos em *${d.cidade}*: ` +
            "o deslocamento está saindo *Grátis*!";
        } else if (d && d.estimado && d.valor > 0) {
          const v = Number(d.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          textoDeslocManual =
            "\n🚗 *Deslocamento*\n" +
            `Para *${d.cidade || d.bairro}*, o deslocamento fica em torno de *R$ ${v}*.\n` +
            "É um valor aproximado, a gente confirma certinho no fechamento do seu orçamento! 😊";
        } else if (d && d.valor > 0) {
          const v = Number(d.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          textoDeslocManual =
            "\n🚗 *Deslocamento*\n" +
            `Deslocamento para *${d.bairro ? d.bairro + " — " : ""}${d.cidade}*: ` +
            `Valor do Pacote Escolhido + *R$ ${v}*`;
        }

        await sendText(
          destinoOperador,
          d
            ? `🚗 Deslocamento aplicado: *${d.gratis ? "GRÁTIS" : "R$ " + d.valor}*` +
              `${d.estimado ? ` (estimado por distância, ${d.km} km)` : " (tabela)"}`
            : `⚠ Não consegui calcular o deslocamento para *${_cidadeDesloc}*. O orçamento vai sem o valor.`
        );
      }

      const vaiTerResumo = (controlaMsgManual === controlaMsgManual2 && session.orcamento.servicosEnviados.length > 0);

      // Rede de segurança: sem resumo, o deslocamento vai sozinho ao cliente.
      if (textoDeslocManual && !vaiTerResumo) {
        await sendTyping(chatIdCliente);
        await sendText(chatIdCliente, textoDeslocManual.trim());
      }

      if (vaiTerResumo) {
        // 📌 AGUARDAR UM POUCO ANTES DO RESUMO
        await new Promise(r => setTimeout(r, 800));

        // 📌 ENVIAR RESUMO DO EVENTO PARA O CLIENTE (já inclui o deslocamento)
        await enviarResumoCliente(chatIdCliente, session);

        // 📌 MENSAGENS FINAIS PARA O CLIENTE
        await new Promise(r => setTimeout(r, 500));
        await sendTyping(chatIdCliente);
        await sendText(chatIdCliente, "Perfeito! Qualquer dúvida estou por aqui 😊");

        await new Promise(r => setTimeout(r, 300));

        await sendTyping(chatIdCliente);
        await sendText(chatIdCliente, "Deus abençoe você e sua família, grandiosamente!!!");

        // Menu pós-orçamento, igual ao fluxo automático (antes o manual
        // terminava sem menu e o cliente ficava sem caminho). O menu é
        // dinâmico: com "+completo" ele não oferece detalhes do que o cliente
        // acabou de ver.
        await perguntarPosOrcamento(chatIdCliente, session);

        // 📌 ENVIAR RESUMO PARA O OPERADOR
        await new Promise(r => setTimeout(r, 500));
        await enviarResumoOperador(chatIdCliente, session, nomeOperador(remetenteReal));

        // 📌 REPAUSAR SE ESTAVA PAUSADO
        if (estavaPausado) pausarCliente(chatIdCliente);

        await sendText(
          destinoOperador,
          `✅ Orçamento manual enviado para *${chatIdCliente}*`
        );
      }

      // 🚨 DESATIVAR FLAG DE ENVIO MANUAL - ACEITAR MENSAGENS DO CLIENTE NOVAMENTE
      session.enviandoOrcamentosManualmente = false;

      return;
    }
  }  

  // ======================================================
  // 🔐 REVOGAÇÃO DOS PARABÉNS (25/11/2026, privacidade 2C)
  // Vale em QUALQUER estado, até para número pausado: registra sempre.
  // Só revoga os parabéns, não bloqueia o atendimento. Responde quando o
  // pedido é claro (fala de parabéns/aniversário) ou veio logo depois da
  // nossa comemoração; o "sair" solto no meio do orçamento segue o fluxo
  // normal (desistência) depois de registrado.
  // ======================================================
  if (!isOperador && message.isGroup !== true) {
    const tipoRevog = pedidoDeRevogacao(corpoMensagem);
    if (tipoRevog) {
      const rv = await revogarParabens(chatId, corpoMensagem);
      console.log(`🔐 ${chatId} revogou os parabéns (${tipoRevog}; PhotoMusic Pro: ${rv.remoto ? "registrado" : "só no bot"})`);
      const calado = estaPausado(chatId) || estaPausadoEspecial(chatId);
      if (tipoRevog === "natural" || recebeuComemorativa(chatId)) {
        if (!calado) await sendText(chatId, RESPOSTA_REVOGACAO);
        return;
      }
    }
  }

  // ======================================================
  // ✅ VERIFICAR PAUSA ESPECIAL (BLOQUEIA FLUXO NORMAL)
  // ======================================================
  if (!isOperador && estaPausadoEspecial(chatId)) {
    console.log(`🔒 Cliente em pausa especial permanente: ${chatId}`);
    return;  // Bloqueia fluxo normal APENAS para cliente
  }

  // ======================================================
  // 🛡️ ANTI-LOOP — para o ping-pong com outro chatbot
  // ======================================================
  if (!isOperador) {
    const veredito = registrarMensagemAntiLoop(chatId, corpoMensagem);
    if (veredito.bloquear) {
      pausarCliente(chatId);
      console.log(`🛑 ANTI-LOOP: ${chatId} pausado automaticamente (${veredito.motivo})`);
      try {
        await sendText(
          OPERADOR_TELEFONE_ID,
          `🛑 *Anti-loop acionado*\n\n` +
          `Pausei automaticamente o número *${chatId}*.\n` +
          `Motivo: ${veredito.motivo}.\n\n` +
          `Isso costuma ser outro chatbot respondendo sozinho. ` +
          `Se for cliente de verdade, libere com:\n*retomar ${chatId}*`
        );
      } catch (e) {
        console.error(`⚠️ Falha ao avisar operador do anti-loop: ${e.message}`);
      }
      return; // bot fica mudo a partir daqui
    }
  }

  // ======================================================
  // IMPEDIR QUE O OPERADOR CAIA NO FLUXO DO CLIENTE
  // ======================================================
  if (isOperador) {
    console.log("👨‍💼 Mensagem do operador ignorada após comandos.");
    return;
  }

  // ======================================================
  // 📸 ATALHO DA FOTO POR CÓDIGO (Lumen Capture)
  // Roda ANTES da máquina de estados: quem escaneia o QR na cabine já vem
  // com "Código: XXXXXX" e recebe o link na hora, mesmo com o menu aberto.
  // ======================================================
  try {
    if (await tratarCodigoFoto(chatId, corpoMensagem, sessions[chatId])) {
      marcarConvidadoEvento(chatId);
      return;
    }
  } catch (e) {
    console.error("❌ Falha no atalho da foto por código:", e.message);
    // A mensagem TEM código de foto: se falhar, avisa o convidado em vez de
    // deixar a mensagem cair no menu (foi o que aconteceu no teste de 30/07).
    if (temCodigoFoto(corpoMensagem)) {
      await sendText(chatId, "Tive um problema para buscar suas fotos 😕 Chame o nosso operador no evento, por favor.");
      return;
    }
  }

  // ======================================================
  // CONTROLE DE MENSAGENS DUPLICADAS
  // ======================================================

  // tenta pegar um identificador estável da Z-API
  const stableId =
    message.messageId ||
    message.id ||
    message.data?.messageId ||
    message.data?.id ||
    message.timestamp ||
    message.messageTimestamp ||
    message.data?.timestamp ||
    null;

  // monta chave única
  const chaveUnica = stableId
    ? `${chatId}-${stableId}`
    : `${chatId}-${corpoNormalizado}`;

  // evita bloquear eventos sem texto quando não houver id
  if (!stableId && !corpoNormalizado) return;

  if (mensagensProcessadas.has(chaveUnica)) {
    console.log(`⚠️ Mensagem duplicada ignorada: ${chaveUnica}`);
    return;
  }

  mensagensProcessadas.add(chaveUnica);
  setTimeout(() => mensagensProcessadas.delete(chaveUnica), 60000);

  // ======================================================
  // IGNORAR GRUPOS E NEWSLETTERS
  // ======================================================
  if (message.isGroup === true) {
    console.log("⚠️ Ignorando mensagem de grupo:", chatId);
    return;
  }

  if (message.isNewsletter === true) {
    console.log("⚠️ Ignorando newsletter:", chatId);
    return;
  }

  // ======================================================
  // BLOQUEIO DO CLIENTE PAUSADO
  // ======================================================
  if (estaPausado(chatIdNormalizado)) {
    console.log(`⏸ Cliente ${chatIdNormalizado} está pausado. Mensagem ignorada.`);
    return;
  }

  // ======================================================
  // BLOQUEAR MENSAGENS DURANTE ENVIO MANUAL DE ORÇAMENTOS
  // ======================================================
  if (sessions[chatId] && sessions[chatId].enviandoOrcamentosManualmente) {
    console.log(`🚫 Cliente ${chatId} enviou mensagem durante envio manual. Ignorando até completar.`);
    return; // ✅ Apenas ignora, sem enviar mensagem
  }

  // ======================================================
  // FOLLOW-UP V2 (13/11/2026): resposta rapida 1/2/3 e pedido para parar.
  // Fica ANTES da criacao de sessao: sem isto o "1" de quem nao tinha sessao
  // abria o menu como "opcao 1 = orcamento".
  // ======================================================
  // 13/11/2026: "quero contratar" (PDF, follow-up, frase) em QUALQUER estado da conversa
  if (await tratarQueroContratar(chatId, corpoMensagem)) return;
  // plugin sem a chave da conversão: o pedido segue avisando o lead como antes
  // (a resposta rápida do follow-up tem caminho próprio logo abaixo: não avisa duas vezes)
  if (clienteQuerFechar(corpoMensagem) && !(marcaAtiva(chatId) && qualRespostaRapida(corpoMensagem))) avisarLeadRespondeu(chatId, corpoMensagem);

  if (await tratarFollowupV2(chatId, corpoMensagem)) return;

  // ======================================================
  // CRIAÇÃO DE SESSÃO
  // ======================================================
  if (!sessions[chatId]) {
    console.log(`🆕 Criando sessão para cliente ${chatId}`);

    sessions[chatId] = {
      step: "aguardando_opcao",
      menuInicialEnviado: false,
      // Só foto/figurinha/GIF/emoji não conta (ver jobs/lembreteOrcamento.js)
      clienteEscreveuTexto: temTextoDeVerdade(corpoMensagem),

      enviouAvaliacao: false,
      enviouApresentacao: false,
      primeiraRodadaFinalizada: false,
      segundaRodadaFinalizada: false,
      orcamento: { servicosEnviados: [] },
      servicosEnviados: [],
      enviandoAvaliacao: false,
      processandoServico: false,
      enviandoOrcamentos: false,
      ultimaInteracao: Date.now(),
      lembreteOrcamentoEnviado: false,
      ultimaPerguntaNaoRespondida: null
    };

    /* ❤️ A PRIMEIRA MENSAGEM TAMBÉM PODE SER CARINHO (Mario, 26/10/2026).
       A Elza recebeu o "feliz aniversário" e respondeu com um ÁUDIO e uma
       FIGURINHA. Como ela não tinha sessão, o áudio (sem texto) criou a sessão
       e abriu o MENU DE BOAS-VINDAS aqui, antes de o filtro de agradecimento
       (mais abaixo, no passo do menu) ter chance de rodar. O menu armou o
       lembrete e, às 11:00, ela recebeu "Vamos montar o seu orçamento?".
       Resposta a comemoração (ou carinho puro) responde com carinho e NÃO abre
       menu; a sessão fica com `menuInicialEnviado: false`, que o lembrete já
       trata como "ainda não houve menu". Quem PEDE algo passa direto. */
    if (ehAgradecimento(corpoMensagem, chatId)) {
      await responderCarinho(chatId, sessions[chatId],
        recebeuComemorativa(chatId) ? "respondeu à nossa comemoração (1ª mensagem)" : "mensagem só de carinho (1ª mensagem)");
      return;
    }

    /* 🤝 13/11/2026 (caso Adrielen): quem abre a conversa dizendo que JA CONTRATOU vai direto ao suporte,
       sem o menu de boas-vindas. 🎞️ Quem abre perguntando da TIRINHA escolhe entre os 3 servicos. */
    if (pedeAtendente(corpoMensagem)) { await tratarPedidoDeHumano(chatId, sessions[chatId], corpoMensagem); return; }   // 🙋 18/11/2026
    if (jaContratou(corpoMensagem)) {
      console.log(`🤝 ${chatId} disse que já contratou (1ª mensagem): suporte direto, sem menu.`);
      sessions[chatId].menuInicialEnviado = true;
      await sendTyping(chatId);
      await sendText(chatId, `${saudacaoPorHora()}! ❤️ ${prefixoApresentacao(sessions[chatId])}Que bom falar com você!\n\nVocê já tem um serviço contratado com a gente. Como posso te ajudar?`);
      pausarCliente(chatIdNormalizado);
      return;
    }
    if (await tratarTirinha(chatId, sessions[chatId], corpoMensagem, detectarServicosNoTexto(corpoMensagem))) return;
    // 📝 13/11/2026 (caso Gabriela): primeira mensagem já é o pedido completo = orçamento direto, sem menu
    if (await iniciarOrcamentoPorBriefing(chatId, sessions[chatId], corpoMensagem)) return;
    // 📌 dados ditos já na 1ª mensagem (data, bairro, convidados, celebração) ficam guardados para só confirmar depois
    await guardarDadosLivres(sessions[chatId], corpoMensagem);
    guardarConvidadosLivres(sessions[chatId], corpoMensagem);
    guardarCelebracaoLivre(sessions[chatId], corpoMensagem);
    // 🔁 13/11/2026 (caso Luciana): quem ja tem orcamento de evento futuro nao recebe o menu de cliente novo
    if (await tentarRetomarCliente(chatId, sessions[chatId])) return;

    await mostrarMenuInicial(chatId);
    return;
  }

  // ======================================================
  // SESSÃO FINALIZADA — ignora silenciosamente
  // (evita reenvio do menu inicial após término do orçamento)
  // ======================================================
  if (sessions[chatId]?.step === "finalizado") {
    // O cliente escolheu ENCERRAR (opção "por enquanto é só"), mas os botões do
    // menu pós-orçamento continuam na tela dele. Se depois ele clicar/enviar
    // "1" (mais detalhes) ou "2" (mais orçamento), REABRE o fluxo em vez de
    // ficar mudo (pedido do Mario 26/07). Qualquer outra coisa segue ignorada.
    const sFin   = sessions[chatId];
    const optsFin = sFin._menuPos || [];
    const escFin  = optsFin.find(o => o.id === String(corpoMensagem).trim());
    if (escFin && escFin.acao !== "fim") {
      sFin.step = "orcamento_pos";
      sFin.tentativasInvalidasPos = 0;
      sFin.ultimaInteracao = Date.now();
      console.log(`🔄 Reativando pós-orçamento p/ ${chatId} (escolheu "${escFin.acao}" após encerrar).`);
      await processarOrcamentoPos(chatId, sFin, corpoMensagem);
      return;
    }
    if (await tratarAlteracaoDeServicos(chatId, sFin, corpoMensagem)) return;   // 08/12/2026: "queria sem a lembrança"
    // 13/11/2026: pediu de novo o orçamento que já recebeu ("quero do 360", "não achei")
    if (await reenviarOrcamentoPedido(chatId, sFin, corpoMensagem)) return;
    console.log(`ℹ️ Sessão finalizada para ${chatId}. Mensagem ignorada.`);
    return;
  }

  const session = sessions[chatId];
  session.ultimaInteracao = Date.now();
  if (temTextoDeVerdade(corpoMensagem)) session.clienteEscreveuTexto = true;

  // ======================================================
  // FALLBACK: se step estiver vazio/inválido, reabre o menu
  // (evita o "Nenhum fluxo correspondente..." quando sessão foi criada por envio manual)
  // ======================================================
  if (!session.step) {
    console.log(`🧭 Step vazio para ${chatId}. Reenviando menu inicial.`);
    await mostrarMenuInicial(chatId);
    return;
  }

  // ======================================================
  // GUARD — fluxo encerrado por follow-up (Camada A)
  // O cliente não finalizou, o follow-up chegou e encerrou o fluxo
  // antigo para a resposta não colidir. Bot fica quieto e avisa o
  // operador na 1ª resposta do cliente, para ele assumir.
  // ======================================================
  /* 🔁 VOLTOU DEPOIS DO "SAIR" (Mario, 03/12/2026, caso Jonathas): ele digitou "Sair" (o bot parou os envios),
     depois "Oi" e pediu "o mesmo orçamento com apenas 4 horas". O bot ficou mudo esperando o operador. Quem volta
     a escrever por conta própria quer atendimento: o bot retoma. Lembretes automáticos continuam DESLIGADOS
     (optOutLembretes). Só cumprimento ("Oi"): pergunta "Como posso te ajudar?". Pedido: tenta entender; se não
     entender, avisa que vai chamar alguém da equipe e passa para o operador. */
  if (session.step === "pausado_followup" && session.saiuPeloSair) {
    delete session.saiuPeloSair;
    console.log(`🔁 ${chatId} voltou a escrever depois do "Sair": bot retoma.`);
    if (ehSoCumprimento(corpoMensagem)) {
      session.step = "retorno_como_ajudar";
      const primeiro = primeiroNomeComposto(session.nome || session.orcamento?.nome || "");
      await sendTyping(chatId);
      await sendText(chatId, `Que bom ter você de volta${primeiro ? ", *" + primeiro + "*" : ""}! 😊 Como posso te ajudar?`);
      return;
    }
    await atenderRetorno(chatId, session, corpoMensagem);
    return;
  }

  // 03/12/2026: resposta ao "Como posso te ajudar?" de quem voltou depois do "Sair"
  if (session.step === "retorno_como_ajudar") {
    if (ehSoCumprimento(corpoMensagem)) { await sendText(chatId, "Me conta: como posso te ajudar? 😊"); return; }
    await atenderRetorno(chatId, session, corpoMensagem);
    return;
  }

  if (session.step === "pausado_followup") {
    if (await guardarEmailDepoisDoAtendente(chatId, session, corpoMensagem)) return;   // 14/12/2026 (caso Eliana)
    if (!session.avisouOperadorFollowup) {
      session.avisouOperadorFollowup = true;
      try {
        await sendText(
          OPERADOR_TELEFONE_ID,
          `📩 *Cliente respondeu após follow-up*\n` +
          `${chatId}\n` +
          `_"${corpoMensagem}"_\n\n` +
          `O fluxo automático foi encerrado — *assuma o atendimento* por aqui.`
        );
      } catch (e) { console.warn(`⚠️ aviso operador follow-up: ${e.message}`); }
    }
    console.log(`🔒 ${chatId} em pausado_followup. Operador avisado, bot não responde.`);
    return;
  }

  // ======================================================
  // GUARD — fluxo pausado por excesso de erros (Etapa 2)
  // O operador já foi avisado no momento da pausa; bot fica mudo.
  // ======================================================
  if (session.step === "pausado_fluxo") {
    console.log(`🔒 ${chatId} em pausado_fluxo. Operador já avisado, bot não responde.`);
    return;
  }

  // ======================================================
  // GUARD — fluxo finalizado, não processar mais mensagens
  // ======================================================
  if (session.step === "aguardando_retorno") {
    console.log(`🔒 ${chatId} em aguardando_retorno. Mensagem ignorada.`);
    return;
  }

  // 🚪 Desistiu no meio do orçamento: encerra com educação e não insiste
  // (caso Carlos, 22/10/2026 - ver ehDesistencia). Fica DEPOIS dos guards de
  // pausa, para nunca falar por cima de um atendimento manual.
  if (passoDeColetaDoOrcamento(session) && ehDesistencia(corpoMensagem, session.step)) {
    await tratarDesistenciaOrcamento(chatId, session);
    return;
  }

  // 🙋 18/11/2026: pediu para falar com uma pessoa (em qualquer passo; nunca é "opção inválida")
  if (session.step !== "orcamento_duvida" && pedeAtendente(corpoMensagem)) {   // "duvida" já vai inteira para a equipe
    await tratarPedidoDeHumano(chatId, session, corpoMensagem);
    return;
  }

  // 💬 PEDIU O VALOR ou NÃO SABE o dado (caso real 13/11/2026 01h31): entrega o
  // preliminar NA HORA, sem insistir na pergunta e sem esperar os 60 minutos.
  if (passoDeColetaDoOrcamento(session) && querValorAgora(session, corpoMensagem)) {
    await enviarValorImediato(chatId, session, corpoMensagem);
    return;
  }

  /* ======================================================
     🛒 PEDIDO FEITO PELO CATÁLOGO DO WHATSAPP (2026-09-07)
     ======================================================
     O cliente marcou os produtos no catálogo e enviou. Antes disto o corpo da
     mensagem chegava VAZIO (a Z-API manda `order`, não `text.message`) e o bot
     ficava mudo justamente com quem já tinha escolhido o que queria.

     Fica DEPOIS dos guards de pausa (pausado_followup / pausado_fluxo /
     aguardando_retorno): pedido de catálogo não fura pausa. E fica ANTES do
     roteamento por step de propósito: a escolha no catálogo é a ação mais
     recente do cliente, então ela reinicia o fluxo em vez de esperar a
     resposta de uma pergunta antiga. */
  if (message.pedidoCatalogo) {
    const idsCatalogo = servicosDoPedidoCatalogo(message.pedidoCatalogo);
    const itensCatalogo = message.pedidoCatalogo.itens || [];
    console.log(`🛒 Pedido do catálogo de ${chatId}: ` +
      `${itensCatalogo.map(i => `${i.nome}${i.sku ? ` [${i.sku}]` : ""}`).join(" | ")} ` +
      `-> serviços ${idsCatalogo.join(", ") || "(nenhum reconhecido)"}`);

    // O cliente pode escrever um recado junto do pedido; isso não pode se perder.
    if (message.pedidoCatalogo.observacao) {
      try {
        await sendText(OPERADOR_TELEFONE_ID,
          `🛒 *Pedido pelo catálogo* — ${chatId}\n` +
          `${itensCatalogo.map(i => `• ${i.nome}`).join("\n")}\n\n` +
          `✍️ Recado do cliente:\n_"${message.pedidoCatalogo.observacao}"_`);
      } catch (e) { console.warn(`⚠️ aviso do recado do catálogo: ${e.message}`); }
    }

    if (idsCatalogo.length) {
      /* Entra no MESMO caminho de quem escreve "quero cabine e 360". O step
         volta para o menu antes da chamada porque é dele que a retomada
         (`lembreteRetomarStep`) parte, e não de um passo antigo pela metade. */
      session.step = "aguardando_opcao";
      session.menuInicialEnviado = true;
      await enviarOrcamentoPadraoDetectado(chatId, session, idsCatalogo, { origemCatalogo: true });
      return;
    }

    /* Nenhum item reconhecido (produto novo no catálogo, nome mudado). Não
       adivinhamos: agradecemos, mostramos o menu e chamamos o operador. */
    try {
      await sendText(OPERADOR_TELEFONE_ID,
        `⚠️ *Pedido do catálogo não reconhecido* — ${chatId}\n` +
        `${itensCatalogo.map(i => `• ${i.nome}${i.sku ? ` [SKU ${i.sku}]` : " [sem SKU]"}`).join("\n")}\n\n` +
        `O cliente recebeu o menu. Confira o nome e o SKU do produto no catálogo.`);
    } catch (e) { console.warn(`⚠️ aviso de catálogo não reconhecido: ${e.message}`); }

    await sendTyping(chatId);
    await sendText(chatId,
      `${saudacaoPorHora()}! ❤️\n\n` +
      `Recebi o seu pedido pelo catálogo, muito obrigado! 😊\n\n` +
      `Só para eu não errar o seu orçamento, me diz qual opção abaixo tem a ver ` +
      `com o que você quer:`);
    session.step = "aguardando_opcao";
    session.menuInicialEnviado = true;
    await mostrarMenuInicial(chatId);
    return;
  }

  // ======================================================
  // 📸 FOTO PELO MENU 7: resposta a "deseja baixar sua foto da festa X?" (18/11/2026)
  // ======================================================
  if (session.step === "foto_menu7_confirmar") {
    const evTocado = eventoTocadoNaLista(message, session);
    if (evTocado) { await reenviarFotoDoEvento(chatId, session, evTocado); return; }
    const resp = respostaFotoMenu7(corpoMensagem);
    if (resp === "1" && fotoMenu7Valida(session)) {
      await sendTyping(chatId);
      await sendText(chatId, session.fotoMenu7.mensagem);   // a MESMA mensagem, com o mesmo link
      session.step = "aguardando_opcao";
      session.menuInicialEnviado = false;   // como na 1a entrega: sem lembrete de orcamento
      return;
    }
    if (resp === "2") {
      session.fotoMenu7 = null;
      session.step = "aguardando_opcao";
      await mostrarMenuInicial(chatId);
      return;
    }
    // outra coisa = outro assunto: segue o fluxo normal com ESTA mensagem
    session.fotoMenu7 = null;
    session.step = "aguardando_opcao";
  }

  // ======================================================
  // 📸 CONVIDADO DE EVENTO: so entra no funil se pedir (ver marcarConvidadoEvento)
  // ======================================================
  if (session.step === "aguardando_opcao" && ehConvidadoEvento(session)) {
    const pedido = normalizarParaBusca(corpoMensagem || "");
    if (CONVIDADO_PEDIU_FUNIL.test(pedido)) {
      // pediu: deixa de ser so convidado e recebe o menu normal (com o funil)
      session.convidadoEvento = null;
      await mostrarMenuInicial(chatId);
      return;
    }
    const agoraConv = Date.now();
    if (!session.convidadoEventoRespostaEm
        || (agoraConv - session.convidadoEventoRespostaEm) >= CONVIDADO_EVENTO_RESPOSTA_INTERVALO) {
      session.convidadoEventoRespostaEm = agoraConv;
      await sendTyping(chatId);
      await sendText(chatId,
        `Suas fotos estão no link que te mandei acima 📸\n\n` +
        `Se o link pedir para confirmar o acesso, toque nele no *mesmo celular* e no *mesmo navegador* ` +
        `em que você abriu da primeira vez. Qualquer dúvida, fale com o nosso operador no evento 😊\n\n` +
        `Quer um orçamento para o seu evento? É só digitar *orçamento*. ❤️`);
    }
    return;
  }

  // ======================================================
  // 👥 Convidados ditos em qualquer ponto antes da pergunta (13/11/2026, caso Sheila)
  const convidadosNovos = guardarConvidadosLivres(session, corpoMensagem);
  guardarCelebracaoLivre(session, corpoMensagem);   // 🎉 "aniversário da minha filha de 11 anos" (13/11/2026)

  /* 📋 01/12/2026 (caso Agencia Fuego): o pedido COMPLETO chegou no meio do orcamento (aqui, no passo do nome da
     agencia): data, horario, local, publico e servico em linhas "Rotulo: valor". Antes so os convidados eram vistos e
     o texto inteiro podia virar o nome da empresa. Agora usa tudo o que veio e pergunta so o que falta. */
  if (await aplicarBriefingNoMeioDoOrcamento(chatId, session, corpoMensagem)) return;

  // 🔁 CLIENTE QUE VOLTA: qual evento (varios orcamentos em aberto) e o que fazer (13/11/2026, caso Luciana)
  if (session.step === "retorno_escolher_assunto") {
    const itensR = (session.retorno && session.retorno.itens) || [];
    if (!itensR.length) { session.retorno = null; await mostrarMenuInicial(chatId); return; }
    const k = escolhaItem(corpoMensagem, itensR);
    if (k === null) {
      session.retornoInvalidas = (session.retornoInvalidas || 0) + 1;
      if (session.retornoInvalidas >= 3) { session.retorno = null; await mostrarMenuInicial(chatId); return; }
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n" +
        itensR.map((it, i) => `*${i + 1}* - ${linhaItem(it, session.retorno.ehEmpresa)}`).join("\n"));
      return;
    }
    session.retornoInvalidas = 0;
    const it = itensR[k];
    if (it.tipo === "evento") {   // evento contratado = suporte (equipe assume)
      await sendTyping(chatId);
      await sendText(chatId, `Que bom! ❤️ Vou chamar a nossa equipe para te ajudar com o seu evento${it.e.data_evento ? " de *" + it.e.data_evento + "*" : ""}. Em instantes te respondemos por aqui.`);
      try {
        await sendText(OPERADOR_TELEFONE_ID, `🔁 *Cliente com evento contratado* - ${chatId}\n` +
          `Evento nº *${it.e.id}*: ${[it.e.motivo, it.e.data_evento].filter(Boolean).join(" · ")}` + (it.e.nome ? `\nContratante: ${it.e.nome}` : "") +
          "\n\nPediu suporte sobre o evento. O bot parou neste número: assuma o atendimento por aqui.");
      } catch (e) { console.warn(`⚠️ aviso de evento contratado ao operador: ${e.message}`); }
      session.retorno = null;
      pausarCliente(chatIdNormalizado);
      return;
    }
    if (it.tipo === "orcamento") {
      await apresentarRetorno(chatId, session, session.retorno.orcamentos.indexOf(it.o));
      return;
    }
    if (it.tipo === "novo") { await iniciarNovoOrcamentoRetorno(chatId, session, chatIdNormalizado); return; }
    session.retorno = null;   // outro assunto
    await mostrarMenuInicial(chatId);
    return;
  }
  if (session.step === "retorno_opcao" && session.retorno && Array.isArray(session.retorno.orcamentos)) {
    const opR = opcaoRetorno(corpoMensagem);
    if (!opR) {
      session.retornoInvalidas = (session.retornoInvalidas || 0) + 1;
      if (session.retornoInvalidas >= 3) { session.retorno = null; await mostrarMenuInicial(chatId); return; }
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n" + linhasOpcoesRetorno());
      return;
    }
    session.retornoInvalidas = 0;
    await executarOpcaoRetorno(chatId, session, opR, chatIdNormalizado, corpoMensagem);
    return;
  }

  // 🎞️ ESCOLHA ENTRE OS 3 SERVICOS DA TIRINHA (13/11/2026)
  if (session.step === "escolher_tirinha") {
    const txtT = String(corpoMensagem || "");
    let escolhidos = escolhaTirinha(txtT);
    if (!escolhidos) {
      const porNome = detectarServicosNoTexto(txtT).filter(id => SERVICOS_NOMES[id]);
      if (porNome.length) escolhidos = porNome;
    }
    if (!escolhidos || !escolhidos.length) {
      if (querValorAgora(session, txtT)) escolhidos = [...SERVICOS_TIRINHA];   // "quanto custa?" = mostra os 3
    }
    if (!escolhidos || !escolhidos.length) {
      await sendText(chatId, "*⚠ Responda com o número da opção* (ex.: *1*, *13* ou *1,3*):\n" + linhasEscolhaTirinha());
      return;
    }
    const extras = Array.isArray(session.tirinhaExtras) ? session.tirinhaExtras : [];
    session.tirinhaExtras = null;
    const ids = [...escolhidos, ...extras.filter(id => !escolhidos.includes(id))];
    await iniciarOrcamentoComServicosDitos(chatId, session, ids, { porNome: true });
    return;
  }

  // MENU INICIAL
  // ======================================================
  if (session.step === "aguardando_opcao") {
  const texto = (corpoMensagem || "").trim();
  /* 🚨 O TÍTULO VALE TANTO QUANTO O NÚMERO. Ver opcaoPorTitulo(): a cliente
     Helena respondeu "Solicitar um orçamento" e o bot devolveu "Opção
     inválida", porque só sabia ler dígito. */
  const opcaoMenu = opcaoPorTitulo(texto, LABELS_MENU) || texto.replace(/\D+/g, "");
  // 🔁 14/12/2026 (caso ALINE): "Sim, é isso" com uma opção esperando confirmação = confirmou (nunca pede de novo)
  if (session.opcaoMenuPendente && opcaoPorTitulo(texto, ROTULOS_CONFIRMACAO) === "1") {
    const op = session.opcaoMenuPendente;
    session.opcaoMenuPendente = null;
    await executarOpcaoMenu(chatId, session, op, chatIdNormalizado);
    return;
  }
  await guardarDadosLivres(session, texto);   // data/bairro ditos em texto livre (13/11/2026)
  if (session.step === "aguardando_opcao" && await responderDisponibilidade(chatId, session, texto)) return;   // "tem vaga dia 27?"

  /* 📸 FOTO PELO MENU 7 (18/11/2026): quem ja recebeu o link e manda algo SEM intencao clara
     (emoji, "oi", "a foto nao abriu"...) recebe a pergunta das fotos, no lugar do menu de
     boas-vindas e do carinho. Pedido claro segue o fluxo normal: opcao do menu, servico
     citado, orcamento/menu/contratar/valor, ja contratou, veio do site. */
  if (!session.menuInicialEnviado && fotoMenu7Valida(session)) {   // 18/11 (Mario): QUALQUER mensagem pergunta
    const nomeFesta = session.fotoMenu7.nome ? `da festa *${session.fotoMenu7.nome}*` : "da festa";
    session.step = "foto_menu7_confirmar";
    await sendTyping(chatId);
    await sendButtonList(chatId,
      `Oi! 😊 Você deseja baixar novamente a sua foto ${nomeFesta}?`,
      [{ id: "1", label: ROTULOS_FOTO_MENU7["1"] }, { id: "2", label: ROTULOS_FOTO_MENU7["2"] }]);
    return;
  }

  /* ❤️ AGRADECIMENTO NÃO ABRE MENU (Mario, 15/10/2026).
     A Patrícia respondeu ao "feliz aniversário" com "💖💖💖💖" e recebeu o menu
     de boas-vindas, depois "Opção inválida" e, 2h depois, "Vamos montar o seu
     orçamento?". Mario: *"quando for essas msg de comemoração, mesmo que a
     pessoa envie uma msg, será na maioria das vezes agradecimento - não é para
     enviar orçamento"*.
     📌 `ehAgradecimento` já deixa passar quem PEDE alguma coisa ("obrigada!
     quanto custa a cabine?"), senão o conserto viraria um bot mudo para quem
     quer comprar - erro pior.
     📌 Não marca `menuInicialEnviado`: sem essa marca o lembrete de 2h também
     não dispara (ver jobs/lembreteOrcamento.js), que era a terceira mensagem
     errada que ela recebeu. */
  // Um "não" logo depois da nossa comemoração também desliga os lembretes,
  // mas a resposta continua sendo só o carinho (sem "não vou mais incomodar").
  if (opcaoMenu === "" && recebeuComemorativa(chatId) && ehRecusaAoMenu(texto)) {
    session.optOutLembretes = true;
  }
  if (opcaoMenu === "" && ehAgradecimento(texto, chatId)) {
    await responderCarinho(chatId, session,
      recebeuComemorativa(chatId) ? "respondeu à nossa comemoração" : "mensagem só de carinho");
    return;
  }

  // 🚫 Recusou o menu/lembrete: agradece, desliga os lembretes e não repete
  // o aviso de "opção inválida" (só com o menu já enviado e sem número válido).
  if (opcaoMenu === "" && session.menuInicialEnviado && ehRecusaAoMenu(texto)) {
    if (!session.optOutLembretes) {
      await tratarRecusaAoMenu(chatId, session);
    } else {
      console.log(`🚫 ${chatId} já recusou antes: fico quieto.`);
    }
    return;
  }

  // ✅ PRIMEIRO CONTATO REAL:
  // se o menu ainda não foi enviado, a primeira mensagem do cliente SEMPRE recebe boas-vindas.
  // - Se ele mandou texto (sem número): envia menu e para.
  // - Se ele mandou "1..7": envia menu e já processa a opção na mesma mensagem (sem exigir repetir).
  /* Atalho de quem veio da página do serviço: pula o menu de boas-vindas e
     vai direto ao valor. Fica ANTES do mostrarMenuInicial de propósito.
     De quebra grava a origem, que é o que o Diagnóstico do Funil precisa
     para separar o lead do SITE do lead que chegou pelo ChatBot. */
  if (!session.menuInicialEnviado && VEIO_DO_SITE.test(normalizarParaBusca(texto))) {
    const _servSite = detectarServicosNoTexto(texto);
    if (_servSite.length) {
      session.menuInicialEnviado = true;
      session.orcamento = session.orcamento || {};
      if (!session.orcamento.ondeEncontrou) session.orcamento.ondeEncontrou = "Site";
      await enviarOrcamentoPadraoDetectado(chatId, session, _servSite, { origemSite: true });
      return;
    }
  }

  /* 🤝 JA CONTRATOU = SUPORTE DIRETO (13/11/2026, caso Adrielen "fechou uma contratacao para o dia 28/11"):
     sem menu de boas-vindas e sem "confirme a opcao 4". Vale na primeira mensagem e no menu ja enviado. */
  // 🚨 "28/11" ou "15/12 às 17:30" deixam DÍGITOS em opcaoMenu: o teste certo é "não é uma opção de 1 a 7"
  const ehOpcaoDoMenu = ["1", "2", "3", "4", "5", "6", "7"].includes(opcaoMenu);
  if (!ehOpcaoDoMenu && jaContratou(texto)) {
    console.log(`🤝 ${chatId} disse que já contratou: suporte direto (opção 4), sem menu.`);
    session.menuInicialEnviado = true;
    session.opcaoMenuPendente = null;
    await sendTyping(chatId);
    await sendText(chatId, `${saudacaoPorHora()}! ❤️ ${prefixoApresentacao(session)}Que bom falar com você!\n\nVocê já tem um serviço contratado com a gente. Como posso te ajudar?`);
    pausarCliente(chatIdNormalizado);
    return;
  }

  // 📝 Pedido completo (serviço/valor + detalhes) = orçamento direto, sem menu (13/11/2026, caso Gabriela)
  if (!ehOpcaoDoMenu && await iniciarOrcamentoPorBriefing(chatId, session, texto)) return;

  if (!session.menuInicialEnviado) {
    await mostrarMenuInicial(chatId);

    // Primeira mensagem já citando o serviço ("quanto custa a cabine?"):
    // boas-vindas e, na sequência, o valor. Ver detectarServicosNoTexto.
    if (opcaoMenu === "") {
      const _serv1 = detectarServicosNoTexto(texto);
      if (await tratarTirinha(chatId, session, texto, _serv1)) return;
      if (_serv1.length) {
        await iniciarOrcamentoComServicosDitos(chatId, session, _serv1, { porNome: true });
        return;
      }
      /* 🤖 O detector não achou palavra nenhuma. A IA ainda pode entender
         ("queria algo pros convidados tirarem foto na festa"). Aqui só
         vale serviço: o menu de boas-vindas acabou de ser mostrado, e
         propor uma opção logo depois seria atropelar a escolha dele. */
      await tentarRoteadorIA(chatId, session, texto, { permitirMenu: false });
      return;
    }
  }

  // ✅ CONFIRMAÇÃO DA OPÇÃO: antes de entrar no fluxo, o cliente confirma
  // que escolheu mesmo aquela opção (evita digitar 2 em vez de 1 e cair
  // no fluxo errado, precisando resetar a sessão).
  if (["1","2","3","4","5","6","7"].includes(opcaoMenu)) {
    await pedirConfirmacaoOpcao(chatId, session, opcaoMenu);
    return;
  }

  /* 🚨 Antes daqui: o serviço dito por extenso. Sem isso o bot repetia o
     MESMO menu de boas-vindas que acabou de mandar (foi o que o cliente
     21 96882-3244 recebeu duas vezes em 01/09/2026, com a palavra "cabine"
     escrita na mensagem dele). */
  if (opcaoMenu === "") {
    const _serv2 = detectarServicosNoTexto(texto);
    if (await tratarTirinha(chatId, session, texto, _serv2)) return;
    if (_serv2.length) {
      await iniciarOrcamentoComServicosDitos(chatId, session, _serv2, { porNome: true });
      return;
    }
  }

  /* 🤖 ÚLTIMA PARADA ANTES DO "OPÇÃO INVÁLIDA".
     É aqui que a IA ganha o seu dinheiro: a partir deste ponto, o cliente já
     ia receber a parede de "escolha uma opção válida". É o ponto do funil
     onde ele desiste. Se a IA entender a mensagem, ela entra no fluxo certo;
     se não entender, cai no mesmo aviso de sempre, uma linha abaixo. */
  if (await tentarRoteadorIA(chatId, session, texto)) return;

  /* Texto sem número OU número fora de 1-7: os dois são a mesma coisa para o
     cliente (ele não escolheu opção nenhuma), então recebem o mesmo aviso.
     O menu de boas-vindas NÃO é reenviado: ver avisoOpcaoInvalidaMenu(). */
  await sendText(chatId, avisoOpcaoInvalidaMenu());
  return;
  }

  // ======================================================
  // CONFIRMAÇÃO DA OPÇÃO DO MENU
  // ======================================================
  if (session.step === "confirmar_opcao_menu") {
    // 🚨 Ver opcaoPorTitulo(): "Quero outra opção" é resposta de botão e não
    // tem dígito nenhum. Antes disso, a cliente Helena caiu no fluxo errado.
    const resp =
      opcaoPorTitulo(corpoMensagem, ROTULOS_CONFIRMACAO) ||
      (corpoMensagem || "").replace(/\D+/g, "");

    if (resp === "1") {
      const op = session.opcaoMenuPendente;
      session.opcaoMenuPendente = null;
      await executarOpcaoMenu(chatId, session, op, chatIdNormalizado);
      return;
    }

    if (resp === "2") {
      session.opcaoMenuPendente = null;
      session.step = "aguardando_opcao";
      session.menuInicialEnviado = true;
      await sendTyping(chatId);
      await sendText(chatId, "Sem problema! 😊 Escolha a opção desejada:");
      await sendTyping(chatId);
      await sendText(chatId, mensagemBoasVindas3);
      return;
    }

    /* 🚨 ELA DISSE O QUE QUERIA, O BOT SÓ NÃO PERGUNTOU DIREITO.
       A Helena, presa nesta tela, escreveu "Orçamento para 3h". Repetir
       "responda 1 ou 2" é o pior que o bot pode fazer: o cliente falou.
       Antes do aviso seco, tentamos entender e REDIRECIONAR. */
    // 📝 escreveu o pedido completo em vez de 1/2: usa o texto (13/11/2026, caso Gabriela)
    if (await iniciarOrcamentoPorBriefing(chatId, session, corpoMensagem || "")) return;
    const _servConf = detectarServicosNoTexto(corpoMensagem || "");
    if (await tratarTirinha(chatId, session, corpoMensagem || "", _servConf)) { session.opcaoMenuPendente = null; return; }
    if (_servConf.length) {
      session.opcaoMenuPendente = null;
      await iniciarOrcamentoComServicosDitos(chatId, session, _servConf, { porNome: true });
      return;
    }
    if (await tentarRoteadorIA(chatId, session, corpoMensagem || "")) {
      session.opcaoMenuPendente = null;
      return;
    }

    // resposta inválida na confirmação
    await sendTyping(chatId);
    await sendText(
      chatId,
      "Por favor, responda apenas *1* (Sim, é isso) ou *2* (Não, escolher outra opção). 😊"
    );
    return;
  }

  // ======================================================
  // SELEÇÃO DE EVENTO
  // ======================================================
  if (session.step === "aguardando_numero_evento") {
    const numero = corpoMensagem.trim();
    const evento = session.eventosLista?.find(e => e.numero === numero);

    if (!evento) {
      let mensagemErro = "⚠️ Opção inválida! Digite apenas o número do evento:\n\n";
      (session.eventosLista || []).forEach((e) => {
        mensagemErro += `*${e.numero}* - ${e.nome}\n`;
      });
      await sendTyping(chatId);
      await sendText(chatId, mensagemErro);
      return;
    }

    await sendTyping(chatId);
    const mensagemFoto = await apresentarEvento(numero, chatId);
    await sendText(chatId, mensagemFoto);
    // 📸 18/11/2026 (Adriana): guarda a entrega para oferecer de novo se ele mandar algo depois
    session.fotoMenu7 = { numero: String(numero), nome: evento.nome || "", mensagem: mensagemFoto, em: Date.now(),
      eventos: (session.eventosLista || []).map((e) => ({ numero: String(e.numero), nome: e.nome || "" })) };

    // ✅ “Encerra” o atendimento do convidado:
    // volta pro menu, mas força que a PRÓXIMA mensagem dispare boas-vindas novamente
    session.step = "aguardando_opcao";
    session.eventosLista = null;
    session.menuInicialEnviado = false; // ✅ chave da correção
    return;
  }

// ======================================================
// EUCARISTIA — NOME RESPONSÁVEL
// ======================================================
if (session.step === "eucaristia_nome") {
  const nome = capitalizarPalavras(corpoMensagem);
  if (!nome || nome.length < 2) {
    await sendText(chatId, "*⚠ Informe um nome válido.*");
    return;
  }

  session.eucaristia.nomeResponsavel = nome;
  session.step = "eucaristia_paroquia";

  await sendTyping(chatId);
  // 🧪 TESTE DE BOTÕES (2026-07-15): a 1ª Eucaristia é o laboratório porque o
  // fluxo está parado até 2027 — se a lista falhar, ninguém perde venda.
  // O público aqui é o mesmo da paróquia (pais, avós, catequistas), e o
  // sendOptionList já leva o menu numerado no texto: quem não vir a lista
  // digita o número como sempre.
  await sendOptionList(
    chatId,
    "Por favor, escolha a Paróquia que seu filho faz catequese:",
    Object.keys(paroquiasEucaristia).map(k => ({
      id: String(k),
      title: paroquiasEucaristia[k].nome
    })),
    { title: "Paróquias", buttonLabel: "Ver paróquias" }
  );
  return;
}

// ======================================================
// EUCARISTIA — PARÓQUIA
// ======================================================
if (session.step === "eucaristia_paroquia") {
  const opcao = parseInt(corpoMensagem.replace(/\D+/g, ""), 10);

  if (![1, 2].includes(opcao)) {
    await sendText(chatId, "*⚠ Opção inválida! Digite 1 ou 2.*");
    return;
  }

  session.eucaristia.paroquiaId = opcao;
  session.eucaristia.paroquiaNome = paroquiasEucaristia[opcao].nome;
  session.step = "eucaristia_capela";

  const capelas = paroquiasEucaristia[opcao].capelas;

  await sendTyping(chatId);
  // Lista montada dinamicamente (5 capelas na São José, 3 na São Sebastião).
  // É o mesmo padrão que o menu da paróquia vai usar — por isso este passo é
  // o mais valioso do teste.
  await sendOptionList(
    chatId,
    "Qual a Capela?",
    Object.keys(capelas).map(k => ({ id: String(k), title: capelas[k] })),
    { title: "Capelas", buttonLabel: "Ver capelas" }
  );
  return;
}

// ======================================================
// EUCARISTIA — CAPELA
// ======================================================
if (session.step === "eucaristia_capela") {
  const paroquiaId = session.eucaristia?.paroquiaId;
  const capelas = paroquiasEucaristia[paroquiaId]?.capelas || {};

  const opcao = parseInt(corpoMensagem.replace(/\D+/g, ""), 10);

  if (!capelas[opcao]) {
    await sendText(chatId, "*⚠ Capela inválida! Digite um número da lista.*");
    return;
  }

  session.eucaristia.capelaId = opcao;
  session.eucaristia.capelaNome = capelas[opcao];
  session.step = "eucaristia_qtd_criancas";

  await sendTyping(chatId);
  await sendText(chatId, "Você tem quantas crianças na catequese? (*Digite somente número*)");
  return;
}

// ======================================================
// EUCARISTIA — QUANTIDADE DE CRIANÇAS
// ======================================================
if (session.step === "eucaristia_qtd_criancas") {
  const qtd = parseInt(corpoMensagem.replace(/\D+/g, ""), 10);

  if (isNaN(qtd) || qtd <= 0) {
    await sendText(chatId, "*⚠ Digite apenas um número válido.*");
    return;
  }

  session.eucaristia.qtdCriancas = qtd;

  if (qtd === 1) {
    session.step = "eucaristia_nome_crianca";
    await sendTyping(chatId);
    await sendText(chatId, "Qual o nome da Criança?");
    return;
  }

  session.step = "eucaristia_nomes_criancas";
  await sendTyping(chatId);
  await sendText(chatId, "Quais os nomes das Crianças? (*Separe por vírgula*)");
  return;
}

// ======================================================
// EUCARISTIA — NOME DA CRIANÇA (1)
// ======================================================
if (session.step === "eucaristia_nome_crianca") {
  const nomeCrianca = capitalizarPalavras(corpoMensagem);

  if (!nomeCrianca || nomeCrianca.length < 2) {
    await sendText(chatId, "*⚠ Informe um nome válido.*");
    return;
  }

  session.eucaristia.nomesCriancas = [nomeCrianca];
  session.step = "eucaristia_catequista";

  await sendTyping(chatId);
  await sendText(chatId, "Qual o nome do(a) Catequista?");
  return;
}

// ======================================================
// EUCARISTIA — NOMES DAS CRIANÇAS (2+)
// ======================================================
if (session.step === "eucaristia_nomes_criancas") {
  const nomes = corpoMensagem
    .split(",")
    .map(n => capitalizarPalavras(n.trim()))
    .filter(n => n.length >= 2);

  if (nomes.length === 0) {
    await sendText(chatId, "*⚠ Informe pelo menos um nome válido (separe por vírgula).*");
    return;
  }

  session.eucaristia.nomesCriancas = nomes;
  session.step = "eucaristia_catequista";

  await sendTyping(chatId);
  await sendText(chatId, "Qual o nome do(a) Catequista?");
  return;
}

// ======================================================
// EUCARISTIA — CATEQUISTA + ENVIO FINAL
// ======================================================
if (session.step === "eucaristia_catequista") {
  const catequista = capitalizarPalavras(corpoMensagem);

  if (!catequista || catequista.length < 2) {
    await sendText(chatId, "*⚠ Informe um nome válido.*");
    return;
  }

  session.eucaristia.catequista = catequista;

  // ======================================================
  // EUCARISTIA — RESUMO (para conferência)
  // ======================================================
  const nomesCriancas = Array.isArray(session.eucaristia.nomesCriancas)
    ? session.eucaristia.nomesCriancas.join(", ")
    : "";

  // define singular ou plural automaticamente
const labelCriancas =
  session.eucaristia.qtdCriancas === 1
    ? "Criança na catequese"
    : "Crianças na catequese";

const resumoEucaristia =
  `*${session.eucaristia.nomeResponsavel || "Cliente"}*, aqui está o resumo da sua solicitação:\n\n` +
  `* Responsável: *${session.eucaristia.nomeResponsavel || "-"}*\n` +
  `* Paróquia: *${session.eucaristia.paroquiaNome || "-"}*\n` +
  `* Capela: *${session.eucaristia.capelaNome || "-"}*\n` +
  `* ${labelCriancas}: *${session.eucaristia.qtdCriancas || "-"}*\n` +
  `* Nome(s) da(s) criança(s): *${nomesCriancas || "-"}*\n` +
  `* Catequista: *${session.eucaristia.catequista || "-"}*`;

  await sendTyping(chatId);
  await sendText(chatId, resumoEucaristia);

  await sendTyping(chatId);
  await sendText(chatId, "💰 Segue o arquivo com o orçamento da *Cobertura Fotográfica* 📸✨");

  // tenta enviar como arquivo, e se não der, segue com o link
  try {
    await sendTyping(chatId);
    await sendFileByUrl(chatId, EUCARISTIA_PDF_URL, "DOCUMENT", "");
  } catch (e) {
    console.log("⚠️ Falha ao enviar PDF como arquivo, enviando apenas link:", e?.message || e);
  }

  await sendTyping(chatId);
  await sendText(
    chatId,
    "🔗 Caso tenha dificuldade para baixar o PDF, aqui está o link direto:\n" +
    EUCARISTIA_PDF_URL
  );

  await sendTyping(chatId);
  await sendText(
    chatId,
    "Segue o link do formulário com os dados para preencher contrato do Serviço de Cobertura Fotográfica:\n" +
    EUCARISTIA_FORM_URL
  );
  
  await sendTyping(chatId);
  await sendText(
    chatId,
    "💚 Segue o link para pagamento via *PIX* para o Serviço de Cobertura Fotográfica:\n" +
    EUCARISTIA_PIX_URL
  );

  await sendTyping(chatId);
  await sendText(
    chatId,
    "💳 Segue o link para pagamento via *Cartão de Crédito* para o Serviço de Cobertura Fotográfica:\n" +
    EUCARISTIA_CARTAO_URL
  );

  await sendTyping(chatId);
  await sendText(chatId, "Por favor, pedimos para informe quando o formulário estiver preenchido.");

  await sendTyping(chatId);
  await sendText(chatId, "Enviaremos o contrato assinado com a forma de pagamento escolhida.");

  // =========================
  // PRAZOS DE PAGAMENTO POR PARÓQUIA
  // =========================
  if (session.eucaristia.paroquiaId === 2) {
    // Paróquia São Sebastião
    await sendTyping(chatId);
    await sendText(chatId, "⚠️ Informamos que o pagamento do serviço deverá estar quitado até a data da 1ª Eucaristia.");
  }

  if (session.eucaristia.paroquiaId === 1) {
    // Paróquia São José
    await sendTyping(chatId);
    await sendText(chatId, "⚠️ Informamos que o pagamento do serviço deverá estar quitado até o dia *05/05/2026*.");
  }

  await sendTyping(chatId);
  await sendText(chatId, "Perfeito! Qualquer dúvida estou por aqui 😊");

  await sendTyping(chatId);
  await sendText(chatId, "Deus abençoe você e sua família, grandiosamente!!!");

  // Finaliza o fluxo — bot não responde mais mensagens deste cliente
  session.step = "aguardando_retorno";
  return;
}

  // ======================================================
  // ORÇAMENTO — NOME
  // ======================================================
  // ======================================================
  // ORÇAMENTO — CLIENTE QUE VOLTA: CONFIRMAR OU CORRIGIR (12/11/2026)
  // ======================================================
  if (session.step === "orcamento_reuso") {
    const t = normalizarParaBusca(String(corpoMensagem || "")).trim();
    const c = session.clienteConhecido || {};
    // 4 / "corrigir meu nome": só então pede o nome (vale para ESTE atendimento; contratos,
    // eventos e orçamentos antigos não são tocados)
    if (/^4$/.test(t) || /(corrig|nome errado|meu nome|trocar o nome|mudar o nome|alterar o nome)/.test(t)) {
      session.step = "orcamento_nome";
      await sendTyping(chatId);
      await enviarPerguntaESalvar(chatId, session, "Sem problemas! Qual o seu nome?");
      return;
    }
    // "sim / pode usar" (texto do modelo antigo) = o mesmo tipo da última vez
    const mesmo = /^(sim|isso|pode|ok|certo|usar|esses|mesmos?)\b/.test(t) ? c.perfil : null;
    const perfil = mesmo || perfilDaResposta(corpoMensagem);
    if (perfil && c.nome) {
      session.orcamento.nome = c.nome;
      session.orcamento.perfil = perfil;
      // empresa/agência guardada só vale se o tipo for o MESMO da última vez
      if (perfil === c.perfil && c.empresa && perfil !== "social") session.orcamento.empresa = c.empresa;
      session.orcamento.reusoConfirmado = perfil === c.perfil;
      lembrarCliente(session);
      await seguirParaServicos(chatId, session);
      return;
    }
    await sendText(chatId, "*⚠ Responda com o número da opção:*\n" + OPCOES_REUSO.map(o => `*${o.id}* - ${o.label}`).join("\n"));
    return;
  }

  // ======================================================
  // ORÇAMENTO — PERFIL: FESTA, EMPRESA OU AGÊNCIA (12/11/2026)
  // ======================================================
  if (session.step === "orcamento_perfil") {
    const perfil = perfilDaResposta(corpoMensagem);
    if (!perfil) {
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n*1* - Festa ou evento pessoal\n*2* - Empresa\n*3* - Agência de eventos");
      return;
    }
    session.orcamento.perfil = perfil;
    lembrarCliente(session);
    await seguirParaServicos(chatId, session);
    return;
  }

  if (session.step === "orcamento_nome") {
    const cru = (corpoMensagem || "").trim();

    /* 🚨 BRIEFING COLADO NO LUGAR DO NOME (caso ADERJ, 12/09/2026)
       ======================================================
       O cliente corporativo cola o pedido inteiro (data, local, horário,
       serviços) e isso virava o NOME, porque a única regra aqui era ter 2
       caracteres. No resumo do evento saía "Nome: Olá! Tudo Bem? sou Da Aderj
       – Associação De Atacadistas...", com cada palavra capitalizada.

       O texto NÃO é descartado: fica em `orcamento.textoLivre` para o operador
       ver e para a Fase 3 da IA extrair os campos em vez de perguntar tudo de
       novo (foi o que afundou o atendimento da ADERJ). */
    if (pareceBriefing(cru)) {
      session.orcamento.textoLivre = cru;
      /* 13/11/2026 (caso Raquel/Petrobras): usa nome, servico, data, horario, convidados e local que vieram no texto e
         pergunta SO o que falta. Dois eventos no mesmo texto (2 contagens de convidados) vai para a equipe. */
      const rb = await aplicarBriefingLivre(chatId, session, cru);
      if (rb.multiEvento && (session.eventosPendentes || []).length) {
        await sendTyping(chatId);
        await sendText(chatId, `Recebi as informações dos *dois eventos*, obrigado! 😊 Vou montar uma proposta de cada, começando pelo de *${session.orcamento.convidados} convidados*.`);
      }
      if (rb.util >= 2) { await completarBriefing(chatId, session); return; }
      if (rb.nome) { await seguirDepoisDoNome(chatId, session); return; }
      /* 🤖 12/11/2026: com IA_EXTRACAO ligada, nome/perfil/servicos que a pessoa
         ja escreveu sao aproveitados (validados contra o catalogo); o resto fica
         em `sugestoesIA` so como pista. Desligada ou com falha = fluxo de sempre. */
      const ia = await extrairDaMensagemLivre(cru);
      if (ia) {
        session.orcamento.sugestoesIA = { celebracao: ia.celebracao, convidados: ia.convidados, local: ia.local, dataTexto: ia.dataTexto };
        if (ia.perfil && !session.orcamento.perfil) session.orcamento.perfil = ia.perfil;
        const jaTem = Array.isArray(session.orcamento.servicosPrevios) && session.orcamento.servicosPrevios.length > 0;
        if (ia.servicos.length && !jaTem) session.orcamento.servicosPrevios = ia.servicos;
        if (ia.nome) {
          session.orcamento.nome = capitalizarPalavras(ia.nome);
          await sendTyping(chatId);
          await sendText(chatId, "Recebi todas as informações, obrigado! 😊 Já anotei aqui.");
          await seguirDepoisDoNome(chatId, session);
          return;
        }
      }
      await sendTyping(chatId);
      await sendText(chatId,
        "Recebi todas as informações, obrigado! 😊 Já anotei aqui.\n\n" +
        "Só me diga o *seu nome* (só o nome mesmo), que eu sigo com o orçamento."
      );
      try {
        await sendText(OPERADOR_TELEFONE_ID,
          `📋 *Briefing colado no orçamento* — ${chatId}\n\n` +
          `${cru.slice(0, 500)}${cru.length > 500 ? "..." : ""}\n\n` +
          `O bot pediu só o nome. Os dados acima NÃO entram sozinhos no orçamento ainda.`);
      } catch (e) { console.warn(`⚠️ aviso de briefing: ${e.message}`); }
      return;
    }

    const nome = capitalizarPalavras(cru);

    if (!nome || nome.length < 2) {
      await sendText(chatId, "*⚠ Informe um nome válido.*");
      return;
    }

    /* 12/11/2026 (caso Leidiana): "80 pessoas" virou "Seu nome é 80 Pessoas?". Numero,
       "pessoas", "convidados" ou "horas" nao e nome: pede so o nome (sem perder a resposta). */
    if (/\d/.test(cru) || /\b(pessoas?|convidados?|horas?|hrs?)\b/i.test(normalizarParaBusca(cru))) {
      await sendText(chatId, "Essa informação eu pergunto daqui a pouco, combinado? 😊 Agora me diga só o *seu nome*, por favor.");
      return;
    }

    session.orcamento.nome = nome;
    /* 💬 12/11/2026 (Rapha, conversao): sem o "Seu nome e X?". O nome aparece no
       resumo final e pode ser corrigido la (escrevendo "nome" na tela de correcao). */
    await seguirDepoisDoNome(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — CONFIRMAÇÃO DO NOME
  // ======================================================
  // ======================================================
  // RETOMADA APÓS O ENVIO AUTOMÁTICO DOS ORÇAMENTOS
  // (lembrete de 1h mandou tudo e perguntou se quer personalizar)
  // ======================================================
  if (session.step === "lembrete_retomar") {
    const r = (corpoMensagem || "").trim().toLowerCase();

    if (r === "1" || r.startsWith("sim")) {
      /* 13/11/2026 (caso Gabriela): o preliminar saiu a partir do PEDIDO COMPLETO da 1ª mensagem; continuar =
         perguntar só o que ainda falta, com o que ela já disse guardado. */
      if (session.lembreteRetomarStep === "orcamento_completar") {
        await sendTyping(chatId);
        await sendText(chatId, "Ótimo! ❤️ Já tenho o que você me contou. Só faltam alguns detalhes:");
        await completarBriefing(chatId, session);
        return;
      }
      /* 09/12/2026 (caso Rafael): dados essenciais completos e orçamento já entregue = NÃO volta às perguntas extras
         (detalhes, e-mail, aniversário): parte para a contratação. */
      if (dispensarPerguntasExtras(session) && PASSOS_PERGUNTAS_EXTRAS.has(session.lembreteRetomarStep)) { await seguirParaContratar(chatId, session); return; }
      // Ver resolverRetomada: quem nunca interagiu COMEÇA, não "continua".
      const ret = resolverRetomada(session);
      session.step = ret.passo;
      await sendTyping(chatId);
      await sendText(chatId, ret.abertura);
      await sendTyping(chatId);
      await sendText(chatId, ret.pergunta);
      session.ultimaPerguntaNaoRespondida = ret.pergunta;
      return;
    }

    if (r === "2" || r.startsWith("nao") || r.startsWith("não") || r.startsWith("agora")) {
      session.step = "aguardando_opcao";
      // 🚨 10/11/2026: quem recusa DEPOIS de receber os orçamentos nao esta
      // "parado no menu". Sem desligar a marca, o lembrete "Vamos montar o seu
      // orcamento? ... nao deu pra escolher a opcao" chegava 1h depois.
      session.menuInicialEnviado = false;
      await sendTyping(chatId);
      await sendText(chatId,
        "Tudo bem! 😊 Os orçamentos ficam aí com você, sem pressa e sem compromisso.\n\n" +
        "Quando quiser, é só me chamar que eu monto um do seu jeitinho. ❤️"
      );
      return;
    }

    /* 09/12/2026 (caso Rafael): orçamento completo e entregue. Pergunta de disponibilidade responde pela agenda; o resto vai
       para o menu pós-orçamento (contratar, dúvida para a equipe...), sem refazer o questionário. */
    if (dispensarPerguntasExtras(session) && PASSOS_PERGUNTAS_EXTRAS.has(session.lembreteRetomarStep)) {
      if (ehPerguntaDeDisponibilidade(corpoMensagem)) {
        await responderDisponibilidadeDoOrcamento(chatId, session, corpoMensagem);
        await seguirParaContratar(chatId, session, "Os dados do seu evento já estão no orçamento. ❤️");
        return;
      }
      session.orcamento.situacao = "definitivo";
      session.step = "orcamento_pos";
      await processarOrcamentoPos(chatId, session, corpoMensagem);
      return;
    }
    /* 12/11/2026 (caso Leidiana): o cliente respondeu outra coisa. Em vez de
       repetir "quer um personalizado?", CONTINUA de onde parou: a resposta vale
       para a pergunta pendente. Passo do nome (ou comeco): faz a pergunta. */
    /* 13/11/2026 (caso Raquel): a pessoa respondeu o convite com um TEXTO LONGO (data, horario, convidados...): usa o que veio. */
    if (pareceBriefing(corpoMensagem)) {
      const rb = await aplicarBriefingLivre(chatId, session, corpoMensagem);
      if (rb.multiEvento && (session.eventosPendentes || []).length) {
        await sendTyping(chatId);
        await sendText(chatId, `Recebi as informações dos *dois eventos*, obrigado! 😊 Vou montar uma proposta de cada, começando pelo de *${session.orcamento.convidados} convidados*.`);
      }
      if (rb.util >= 1 || rb.nome) { await completarBriefing(chatId, session); return; }
    }
    const retC = resolverRetomada(session);
    if (retC.doZero || retC.passo === "orcamento_nome") {
      session.step = "orcamento_nome";
      await sendTyping(chatId);
      await sendText(chatId, ABERTURA_DO_ZERO);
      await sendTyping(chatId);
      await sendText(chatId, PERGUNTA_NOME);
      session.ultimaPerguntaNaoRespondida = PERGUNTA_NOME;
      return;
    }
    if (retC.passo === "orcamento_nome_confirmar") {
      await seguirParaServicos(chatId, session);
      return;
    }
    session.step = retC.passo;   // sem return: o bloco do passo, mais abaixo, trata ESTA mensagem
  }

  if (session.step === "orcamento_nome_confirmar") {
    const respNome = corpoMensagem.trim();

    if (respNome !== "1" && respNome !== "2") {
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n*1* - Sim\n*2* - Não");
      return;
    }

    if (respNome === "2") {
      session.orcamento.nome = null;
      session.step = "orcamento_nome";
      await sendTyping(chatId);
      await sendText(chatId, "Sem problemas! Qual o seu nome?");
      return;
    }

    await seguirParaServicos(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — SERVIÇOS DE INTERESSE (antes do evento)
  // ======================================================
  if (session.step === "orcamento_servicos_previa") {
    const servicos = extrairServicosDaMensagem(corpoMensagem);

    if (servicos.length === 0) {
      session.tentativasInvalidasEscolher = (session.tentativasInvalidasEscolher || 0) + 1;
      if (session.tentativasInvalidasEscolher >= 3) {
        await autoPausarFluxo(chatId, session, "respostas inválidas na escolha de serviços");
        return;
      }
      await sendText(chatId, "*⚠ Digite pelo menos um número válido entre 0 e 8* (9 = todos os serviços).");
      return;
    }
    session.tentativasInvalidasEscolher = 0;

    // Mesma regra do passo de entrega: Iluminação não é vendida sozinha, e o
    // Som Completo com DJ já a inclui.
    if (!session.primeiraRodadaFinalizada && servicos.includes(8)) {
      if (servicos.length === 1) {
        await sendTyping(chatId);
        await sendText(chatId,
          "⚠️ A *Iluminação de Pista de Dança* não pode ser contratada sozinha.\n\n" +
          "Ela só pode ser contratada junto com outro serviço da PhotoMusic.\n\n" +
          "👉 *Exceto quando você contrata o Som Completo com DJ*, pois nesse caso a iluminação já está inclusa."
        );
        await sendTyping(chatId);
        await sendText(chatId, "Escolha novamente os serviços desejados (ex: *035* ou *0,3,5*):\n\n" + linhasMenuServicos(TODOS_SERVICOS));
        return;
      }
      if (servicos.includes(7)) {
        await sendTyping(chatId);
        await sendText(chatId,
          "✨ A Iluminação de Pista de Dança já está *inclusa* no serviço de Som Completo com DJ.\n" +
          "Não é necessário contratar separadamente."
        );
        const semLuz = servicos.filter(s => s !== 8);
        servicos.length = 0;
        servicos.push(...semLuz);
      }
    }

    // A escolha só vale depois do "são esses mesmo?": o cliente pode querer mudar.
    session.orcamento.servicosPrevios = servicos;
    await mostrarConfirmacaoServicos(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — CONFIRMAR OS SERVIÇOS ESCOLHIDOS
  // ======================================================
  if (session.step === "orcamento_servicos_confirmar") {
    /* 🔁 12/11/2026 (Rapha): confirmar, TROCAR, ADICIONAR ou REMOVER sem recomecar.
       O cliente costuma escolher o servico errado; e aqui tambem aparece o
       interesse por mais um servico. Nada do que ja foi respondido se perde. */
    const prevConf = Array.isArray(session.orcamento.servicosPrevios) ? session.orcamento.servicosPrevios : [];
    const r = respostaConfirmacaoServicos(corpoMensagem, prevConf.length);
    if (!r) {
      if (convidadosNovos) {
        await sendText(chatId, `Anotei: cerca de *${convidadosNovos} convidados* 😊\n\nAgora me confirma os serviços:\n` + linhasOpcoesConfServicos(prevConf.length));
        return;
      }
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n" + linhasOpcoesConfServicos(prevConf.length));
      return;
    }

    if (r === "2") {
      session.orcamento.servicosPrevios = null;
      session.step = "orcamento_servicos_previa";
      await perguntarServicosPrevia(chatId, session);
      return;
    }

    if (r === "3") {
      const restantesConf = TODOS_SERVICOS.filter(s => !prevConf.includes(s) && !(s === 8 && prevConf.includes(7)));
      if (restantesConf.length === 0) {
        await sendText(chatId, "Você já escolheu todos os nossos serviços. 😊");
        await mostrarConfirmacaoServicos(chatId, session);
        return;
      }
      session.step = "orcamento_servicos_adicionar";
      await enviarPerguntaESalvar(chatId, session,
        "Qual serviço você quer *adicionar*? (digite o número; para mais de um, separe por vírgula)\n\n" +
        linhasMenuServicos(restantesConf));
      return;
    }

    if (r === "4") {
      session.step = "orcamento_servicos_remover";
      await enviarPerguntaESalvar(chatId, session,
        "Qual serviço você quer *remover*? (digite o número)\n\n" + linhasMenuServicos(prevConf));
      return;
    }

    // social: menu de celebracoes (9 opcoes, cabe na lista); empresa/agencia: direto ao corporativo
    await seguirParaCelebracao(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — CELEBRAÇÃO
  // ======================================================
  // ======================================================
  // ORÇAMENTO — ADICIONAR / REMOVER SERVIÇO (12/11/2026)
  // ======================================================
  if (session.step === "orcamento_servicos_adicionar" || session.step === "orcamento_servicos_remover") {
    const prevAR = Array.isArray(session.orcamento.servicosPrevios) ? session.orcamento.servicosPrevios : [];
    const lidos = extrairServicosDaMensagem(corpoMensagem);
    const adicionar = session.step === "orcamento_servicos_adicionar";
    const alvo = adicionar ? lidos.filter(s => !prevAR.includes(s)) : lidos.filter(s => prevAR.includes(s));
    if (alvo.length === 0) {
      await sendText(chatId, adicionar
        ? "*⚠ Digite o número do serviço que você quer adicionar.*"
        : "*⚠ Digite o número de um dos serviços escolhidos para remover.*");
      return;
    }
    let novaLista = adicionar ? prevAR.concat(alvo) : prevAR.filter(s => !alvo.includes(s));
    if (novaLista.includes(7) && novaLista.includes(8)) {
      novaLista = novaLista.filter(s => s !== 8);
      await sendText(chatId, "✨ A Iluminação de Pista de Dança já está *inclusa* no Som Completo com DJ.");
    }
    if (novaLista.length === 0 || (novaLista.length === 1 && novaLista[0] === 8)) {
      session.orcamento.servicosPrevios = null;
      session.step = "orcamento_servicos_previa";
      if (novaLista.length === 1) {
        await sendText(chatId, "⚠️ A *Iluminação de Pista de Dança* não pode ser contratada sozinha.");
      }
      await perguntarServicosPrevia(chatId, session);
      return;
    }
    session.orcamento.servicosPrevios = novaLista;
    await mostrarConfirmacaoServicos(chatId, session);
    return;
  }

  // 🎂 RESPOSTA DA IDADE (Mario, 13/11/2026): "11" -> Aniversário Adolescente, sem a lista de celebrações
  if (session.step === "orcamento_celebracao_idade") {
    const mId = String(corpoMensagem || "").match(/\d{1,3}/);
    const opId = mId ? celebracaoDaIdade(Number(mId[0])) : null;
    if (opId) { await anotarCelebracao(chatId, session, opId, Number(mId[0])); return; }
    // não respondeu com número: mostra a lista de celebrações de sempre (nunca trava a pessoa)
    const dlI = session.dadosLivres || {};
    dlI.celebracaoPerguntarIdade = null;
    await seguirParaCelebracao(chatId, session);
    return;
  }

  // 🎂 14/11/2026: resposta do aniversário (opcional; nunca trava)
  if (session.step === "orcamento_aniv_info") {
    const o = session.orcamento;
    const id = Number(o.celebracaoId);
    const info = lerInfoAniversario(corpoMensagem, id);
    if (!info.pular) {
      if (info.genero) o.anivGenero = info.genero;
      if (info.quem) o.anivQuem = info.quem;
      if (info.idadesTexto) o.idadesTexto = info.idadesTexto;   // irmãos: as duas idades, a celebração escolhida fica
      if (info.idade) {
        const certo = celebracaoDaIdade(info.idade);
        if (certo && certo !== id) {
          // idade não combina com a celebração escolhida: CONFIRMA com o cliente antes de mudar (vai para o PDF)
          o._anivNovaCeleb = certo; o._anivIdade = info.idade;
          session.step = "orcamento_aniv_confirma";
          const perg = `Com *${info.idade} anos*, o aniversário fica como *${celebracoes[certo]}*. Posso ajustar?`;
          await sendTyping(chatId);
          await sendButtonList(chatId, perg, [{ id: "1", label: "Sim, ajustar" }, { id: "2", label: "Não, manter" }]);
          session.ultimaPerguntaNaoRespondida = perg + "\n*1* - Sim, ajustar\n*2* - Não, manter";
          return;
        }
        o.idadeCelebrada = info.idade;
      }
    }
    await abrirColetaDoEvento(chatId, session);
    await perguntarConvidados(chatId, session, "Quantos convidados?");
    return;
  }
  if (session.step === "orcamento_aniv_confirma") {
    const o = session.orcamento;
    const n = normalizarParaBusca(corpoMensagem || "");
    if (n === "1" || /^(sim|pode|ajust|isso|ok)/.test(n)) {
      o.celebracaoId = o._anivNovaCeleb; o.celebracao = celebracoes[o._anivNovaCeleb];
    }
    o.idadeCelebrada = o._anivIdade;
    delete o._anivNovaCeleb; delete o._anivIdade;
    await abrirColetaDoEvento(chatId, session);
    await perguntarConvidados(chatId, session, "Quantos convidados?");
    return;
  }

  // 💍 14/11/2026: resposta de "quantos anos de casamento?" - nunca trava (sem número, segue sem os anos)
  if (session.step === "orcamento_bodas_anos") {
    const anos = anosDeCasamentoDaResposta(corpoMensagem);
    if (anos) session.orcamento.anosCasamento = anos;
    await abrirColetaDoEvento(chatId, session);
    await perguntarConvidados(chatId, session, "Quantos convidados?");
    return;
  }

  if (session.step === "orcamento_celebracao") {
    const opcao = parseInt(corpoMensagem, 10);

    if (![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(opcao)) {
      await sendText(chatId, "*⚠ Opção inválida! Digite um número válido.*");
      return;
    }

    if (opcao === 9) {
      session.step = "orcamento_celebracao_outros";
      await sendTyping(chatId);
      await sendText(chatId, "Por favor, descreva o que você vai celebrar:");
      return;
    }

    session.orcamento.celebracao = celebracoes[opcao];
    session.orcamento.celebracaoId = opcao;

    if (await perguntarAnosBodas(chatId, session)) return;   // 💍 14/11/2026
    if (await perguntarInfoAniversario(chatId, session)) return;   // 🎂 14/11/2026
    await abrirColetaDoEvento(chatId, session);

    /* 🚨 CORPORATIVO PERGUNTA O NOME DA EMPRESA (Mario, 19/08/2026).
       Sem isso a proposta de evento de empresa saía no nome da PESSOA que
       pediu (caso CIS Brasil: "Proposta-Liz-Santiago" para um orçamento do
       setor de Compras). O fluxo do bot nunca coletava esse dado, então
       corporativo pelo WhatsApp caía sempre no "Evento-Corporativo".
       É a ÚNICA celebração que ganha pergunta a mais, de propósito: em evento
       social não existe empresa e a pergunta só atrapalharia. */
    if (opcao === 8) {
      session.step = "orcamento_empresa";
      await enviarPerguntaESalvar(chatId, session, "Qual o *nome da empresa*? (se preferir não informar, digite *pular*)");
      return;
    }

    await perguntarConvidados(chatId, session, "Quantos convidados?");
    return;
  }

  // ======================================================
  // ORÇAMENTO — CELEBRAÇÃO OUTROS
  // ======================================================
  // ======================================================
  // ORÇAMENTO — NOME DA EMPRESA (só no corporativo)
  // ======================================================
  if (session.step === "orcamento_empresa") {
    const txt   = String(corpoMensagem || "").trim();
    const pulou = txt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === "pular";

    /* Nome de empresa curto demais quase sempre é erro de digitação, e o nome
       vai para o ARQUIVO da proposta que o cliente recebe. Melhor perguntar de
       novo do que mandar "Proposta-PhotoMusic-Producoes-X.pdf". */
    if (!pulou && txt.length < 2) {
      await sendText(chatId, "*⚠ Não entendi o nome da empresa.* Digite o nome, ou *pular* se preferir não informar.");
      return;
    }

    session.orcamento.empresa = pulou ? "" : capitalizarPalavras(txt);
    lembrarCliente(session);
    await perguntarConvidados(chatId, session, "Quantos convidados? (*Digite somente número*)");
    return;
  }

  if (session.step === "orcamento_celebracao_outros") {
    session.orcamento.celebracao = corpoMensagem;
    session.orcamento.celebracaoId = 9;
    session.step = "orcamento_convidados";

    await abrirColetaDoEvento(chatId, session);
    await perguntarConvidados(chatId, session, "Quantos convidados? (*Digite somente número*)");
    return;
  }

  // ======================================================
  // ORÇAMENTO — CONVIDADOS
  // ======================================================
  if (session.step === "orcamento_convidados_confirmar") {
    const r = normalizarParaBusca(String(corpoMensagem || "")).trim();
    const dl = session.dadosLivres || {};
    const sim = /^1$/.test(r) || /^(sim|isso|certo|correto|ok|exato|e isso)\b/.test(r);
    const outro = /^2$/.test(r) || /^(nao|outro|errado|mudou)\b/.test(r);
    if (sim && dl.convidados) {
      session.orcamento.convidados = dl.convidados;
      await seguirAposConvidados(chatId, session);
      return;
    }
    if (outro || sim) {
      session.step = "orcamento_convidados";
      await enviarPerguntaESalvar(chatId, session, "Quantos convidados? (*Digite somente número*)");
      return;
    }
    if (/\d{2,4}/.test(r)) { session.step = "orcamento_convidados"; }   // ja digitou o numero: o passo de baixo grava
    else {
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n*1* - Sim, isso\n*2* - Outro número");
      return;
    }
  }

  if (session.step === "orcamento_convidados") {
    // 13/11/2026 (caso real 18h43): "20 crianças e 50 adultos" virava 2050. Agora soma (faixa = o maior).
    const convidados = convidadosDaResposta(corpoMensagem);

    if (isNaN(convidados) || convidados <= 0) {
      // 13/11/2026: o aviso seco nao dizia o que fazer; agora repete a pergunta com exemplo.
      await sendText(chatId, "*⚠ Não entendi a quantidade.* Quantos convidados, mais ou menos? Digite só o número (ex.: *80*).");
      return;
    }

    session.orcamento.convidados = convidados;
    await seguirAposConvidados(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — QUANTOS DIAS (corporativo/outros, antes da data)
  // ======================================================
  if (session.step === "orcamento_dias") {
    const txtDias = corpoMensagem.trim();

    // Aceita somente dígitos — "20/01" (data) ou texto são rejeitados
    if (!/^\d+$/.test(txtDias)) {
      await sendText(chatId, "*⚠ Digite apenas o número de dias.* (Ex: *2*)");
      return;
    }

    const dias = parseInt(txtDias, 10);

    if (dias <= 0 || dias > 90) {
      await sendText(chatId, "*⚠ Quantidade de dias inválida!* Digite um número entre *1* e *90*.");
      return;
    }

    /* 🚨 EVENTO DE 90 DIAS (caso ADERJ, 12/09/2026)
       ======================================================
       O limite era 1 a 90 e o bot ACEITAVA CALADO. Um número digitado no
       lugar errado virava um evento de 90 dias, e o fluxo passava a pedir
       data e horário NOVENTA vezes ("Dia 3 de 90" no atendimento real).
       Ninguém contrata foto cabine por 90 dias: acima de DIAS_SEM_CONFIRMAR
       o cliente confirma antes, e o operador fica sabendo. */
    if (precisaConfirmarDias(dias)) {
      session.orcamento.diasPendente = dias;
      session.step = "orcamento_dias_confirmar";
      await sendTyping(chatId);
      await sendButtonList(
        chatId,
        `Só confirmando 😊 o seu evento tem mesmo *${dias} dias*?\n\n` +
        `Se foi engano, é só escolher "Não" que eu pergunto de novo.`,
        [
          { id: "1", label: `Sim, são ${dias} dias` },
          { id: "2", label: "Não, digitei errado" }
        ]
      );
      return;
    }

    await aplicarDiasDoEvento(chatId, session, dias);
    return;
  }

  // ======================================================
  // ORÇAMENTO — CONFIRMAÇÃO DE EVENTO COM MUITOS DIAS
  // ======================================================
  if (session.step === "orcamento_dias_confirmar") {
    const resp = interpretarSimNao(corpoMensagem);

    if (!resp) {
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n*1* - Sim\n*2* - Não");
      return;
    }

    const dias = session.orcamento.diasPendente;
    session.orcamento.diasPendente = null;

    if (resp === "2") {
      session.step = "orcamento_dias";
      await sendText(chatId, "Sem problema! 😊 *Quantos dias* tem o seu evento?");
      return;
    }

    /* Confirmado mesmo assim: avisa o operador, porque evento longo de
       verdade quase sempre precisa de proposta na mão, não da tabela. */
    try {
      await sendText(OPERADOR_TELEFONE_ID,
        `📅 *Evento de ${dias} dias confirmado pelo cliente* — ${chatId}\n\n` +
        `O fluxo automático vai pedir data e horário de cada dia. ` +
        `Se for caso de proposta na mão, assuma a conversa.`);
    } catch (e) { console.warn(`⚠️ aviso de evento longo: ${e.message}`); }

    await aplicarDiasDoEvento(chatId, session, dias);
    return;
  }

  // ======================================================
  // ORÇAMENTO — HORÁRIOS IGUAIS PARA TODOS OS DIAS?
  // ======================================================
  if (session.step === "orcamento_horarios_iguais") {
    const resp = interpretarSimNao(corpoMensagem);

    if (!resp) {
      await sendText(chatId,
        "*⚠ Responda com o número da opção:*\n*1* - Sim\n*2* - Não"
      );
      return;
    }

    if (resp === "1") {
      // Mesmos horários → pedir todas as datas e depois horário padrão
      session.step = "orcamento_datas_multiplas";
      await sendTyping(chatId);
      await sendText(
        chatId,
        /* 🚨 DATAS SEGUIDAS = UMA DATA SO (Mario, 13/10/2026), igual ao
           formulario do site e a tela do operador. O numero de dias ja foi
           informado, entao a primeira data basta: o resto o sistema conta.
           Pedir o intervalo inteiro era pedir de novo o que ele ja sabe. */
        `📅 Seu evento tem *${session.orcamento.dias} dias*. Você *não precisa digitar data por data* 😊\n\n` +
        `• *Dias seguidos:* me mande só a *primeira data*\n   Ex: *01/08/2026* (eu conto os ${session.orcamento.dias} dias)\n` +
        `• *Datas separadas:* mande todas, por vírgula\n   Ex: *01/08/2026, 03/08/2026, 05/08/2026*\n\n` +
        `Pode abreviar: *30/8/26*.`
      );
      return;
    }

    // Horários diferentes → coletar data+hora por dia
    session.orcamento.diasDetalhes = [];
    session.orcamento.diaAtual    = 1;
    session.step = "orcamento_dia_data";
    await sendTyping(chatId);
    await sendText(
      chatId,
      `📅 *Dia 1 de ${session.orcamento.dias}*\n` +
      `Qual a data? *(Ex: 01/06/2026)*`
    );
    return;
  }

  // ======================================================
  // ORÇAMENTO — DATAS MÚLTIPLAS (mesmos horários)
  // ======================================================
  if (session.step === "orcamento_datas_multiplas") {
    const datas = extrairDatasCorporativas(corpoMensagem);   // pode crescer abaixo

    if (!datas.length) {
      await sendText(chatId,
        "*⚠ Não consegui entender as datas.*\n\n" +
        "Você pode mandar um *intervalo* (ex: *01/08/2026 a 08/08/2026*), " +
        "*datas separadas* por vírgula (ex: *01/08/2026, 03/08/2026*) " +
        "ou *misturar* (ex: *01 a 03/08/2026, 07/08/2026*)."
      );
      return;
    }

    /* 🚨 UMA DATA SO = DIAS SEGUIDOS (Mario, 13/10/2026). O cliente manda a
       primeira e o bot conta os dias, igual ao formulario do site e a tela do
       operador. Antes ele tinha de digitar o intervalo inteiro - informacao
       que o sistema JA TEM, porque o numero de dias foi perguntado antes. */
    if (datas.length === 1 && Number(session.orcamento.dias) > 1) {
      const [dd, mm, aaaa] = datas[0].split("/").map(Number);
      const base = new Date(aaaa, mm - 1, dd, 12, 0, 0);
      for (let i = 1; i < Number(session.orcamento.dias); i++) {
        const d = new Date(base);
        d.setDate(d.getDate() + i);
        datas.push(
          String(d.getDate()).padStart(2, "0") + "/" +
          String(d.getMonth() + 1).padStart(2, "0") + "/" + d.getFullYear()
        );
      }
    }

    session.orcamento.datasCorporativo = datas;
    session.orcamento.data             = datas[0]; // primeira como referência

    // As DATAS mandam: ajusta o nº de dias ao que foi informado, em vez de
    // re-perguntar (re-perguntar é justamente o que faz o cliente desistir).
    const aviso_dias = (datas.length !== session.orcamento.dias)
      ? `\n\n_Ajustei para *${datas.length} dias*, conforme as datas._`
      : "";
    session.orcamento.dias = datas.length;

    session.step = "orcamento_hora_inicio";
    await enviarPerguntaESalvar(chatId, session,
      `✅ Entendi *${datas.length} data(s)*: ${datas.join(", ")}.${aviso_dias}\n\n` +
      "Qual o *horário de início* (válido para todos os dias)? *(Ex: 08:00 ou 8h)*"
    );
    return;
  }

  // ======================================================
  // ORÇAMENTO — DATA DE CADA DIA (horários diferentes)
  // ======================================================
  if (session.step === "orcamento_dia_data") {
    const dataFlex = parsearDataFlex(corpoMensagem);

    if (!dataFlex) {
      await sendText(chatId, "*⚠ Data inválida!* Use *01/06/2026*, *01/06* ou por extenso, *9 de setembro*.");
      return;
    }

    const hojeDia = new Date();
    hojeDia.setHours(0, 0, 0, 0);

    if (dataFlex.date < hojeDia) {
      await sendText(chatId, "*⚠ A data do evento não pode estar no passado!*");
      return;
    }

    const diaIdx = (session.orcamento.diaAtual || 1) - 1;

    if (!session.orcamento.diasDetalhes) session.orcamento.diasDetalhes = [];
    session.orcamento.diasDetalhes[diaIdx] = { data: dataFlex.str };

    session.step = "orcamento_dia_hora_inicio";
    await sendTyping(chatId);
    await sendText(
      chatId,
      `⏰ *Dia ${session.orcamento.diaAtual}* — Qual o *horário de início*? *(Ex: 08:00 ou 8h)*`
    );
    return;
  }

  // ======================================================
  // ORÇAMENTO — HORA INÍCIO DE CADA DIA
  // ======================================================
  if (session.step === "orcamento_dia_hora_inicio") {
    const diaIdxIni = (session.orcamento.diaAtual || 1) - 1;

    // respondeu o intervalo inteiro ("19h as 23h")? salva os dois e segue
    const intervaloDia = normalizarIntervaloHorario(corpoMensagem);
    if (intervaloDia) {
      const detalhes = session.orcamento.diasDetalhes[diaIdxIni];
      detalhes.horaInicio = intervaloDia.inicio;
      detalhes.horaFim    = intervaloDia.fim;
      await sendTyping(chatId);
      await sendText(chatId, `⏰ *Dia ${session.orcamento.diaAtual}*: das *${intervaloDia.inicio}* às *${intervaloDia.fim}*.`);
      await avancarAposHoraFimDoDia(chatId, session);
      return;
    }

    const horario = normalizarHorario(corpoMensagem);

    if (!horario) {
      await sendText(chatId, "*⚠ Horário inválido!* Use o formato *08:00*.");
      return;
    }

    const diaIdx = diaIdxIni;
    session.orcamento.diasDetalhes[diaIdx].horaInicio = horario;
    session.step = "orcamento_dia_hora_fim";

    await sendTyping(chatId);
    await sendText(
      chatId,
      `⏰ *Dia ${session.orcamento.diaAtual}* — Qual o *horário de término*? *(Ex: 18:00 ou 18h)*`
    );
    return;
  }

  // ======================================================
  // ORÇAMENTO — HORA FIM DE CADA DIA
  // ======================================================
  if (session.step === "orcamento_dia_hora_fim") {
    // Se repetir o intervalo aqui ("19h as 23h"), o término é a SEGUNDA hora.
    const intervaloFimDia = normalizarIntervaloHorario(corpoMensagem);
    const horario = intervaloFimDia ? intervaloFimDia.fim : normalizarHorario(corpoMensagem);

    if (!horario) {
      await sendText(chatId, "*⚠ Horário inválido!* Use o formato *18:00*.");
      return;
    }

    const diaIdx    = (session.orcamento.diaAtual || 1) - 1;
    const totalDias = session.orcamento.dias || 1;

    // Hora igual à de início não é aceita (ex: 17h e 17:00)
    if (session.orcamento.diasDetalhes[diaIdx].horaInicio === horario) {
      await sendText(chatId, "*⚠ O horário de término não pode ser igual ao de início!* Informe o horário em que o evento termina.");
      return;
    }

    session.orcamento.diasDetalhes[diaIdx].horaFim = horario;
    await avancarAposHoraFimDoDia(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — DATA
  // ======================================================
  // ======================================================
  // ORÇAMENTO — CONFIRMAR A DATA / O BAIRRO DITOS EM TEXTO LIVRE (13/11/2026)
  // ======================================================
  // ======================================================
  // ORÇAMENTO — COMPLETAR SO O QUE FALTA DO BRIEFING (13/11/2026)
  // ======================================================
  if (session.step === "orcamento_completar") {
    const orc = session.orcamento; const falta = orc._faltante; const txt = String(corpoMensagem || "").trim();
    const recusar = async (m) => { await sendText(chatId, m); };
    if (falta === "nome") {
      const ex = extrairBriefing(txt).nome;
      const nome = ex || (pareceBriefing(txt) || /\d/.test(txt) ? "" : capitalizarPalavras(txt));
      if (!nome || nome.length < 2) return recusar("*⚠ Informe só o seu nome*, por favor.");
      orc.nome = nome;
    } else if (falta === "servicos_confirmar") {
      const rr = normalizarParaBusca(txt);
      if (/^1$/.test(rr) || /^(sim|isso|certo|correto|ok)\b/.test(rr)) { orc._servicosConfirmados = true; }
      else if (/^2$/.test(rr) || /^(nao|outro|errado|trocar)\b/.test(rr)) { orc.servicosPrevios = null; session.step = "orcamento_servicos_previa"; await perguntarServicosPrevia(chatId, session); return; }
      else return recusar("*⚠ Responda com o número da opção:*\n*1* - Sim, é isso\n*2* - Outro serviço");
    } else if (falta === "celebracao") {
      const op = parseInt(txt, 10);
      if (![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(op)) return recusar("*⚠ Digite o número da celebração na lista.*");
      orc.celebracaoId = op; orc.celebracao = celebracoes[op];
      await abrirColetaDoEvento(chatId, session);
    } else if (falta === "convidados") {
      const n = parseInt(txt.replace(/\D+/g, ""), 10);
      if (!n || n < 1 || n > 5000) return recusar("*⚠ Digite só o número de convidados.* (ex: 120)");
      orc.convidados = n;
    } else if (falta === "data") {
      const f = parsearDataFlex(txt); const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
      if (!f) return recusar("*⚠ Data inválida!* Use *01/02/2026*, *01/02* ou por extenso, *9 de setembro*.");
      if (f.date < hoje) return recusar("*⚠ A data do evento não pode estar no passado!*");
      orc.data = f.str;
    } else if (falta === "horario") {
      const iv = normalizarIntervaloHorario(txt);
      if (!iv) return recusar("*⚠ Horário inválido!* Use, por exemplo, *17h30 às 20h*.");
      orc.horaInicio = iv.inicio; orc.horaFim = iv.fim;
      orc.duracao = calcularDuracaoEvento(iv.inicio, iv.fim); orc.horas = Number.parseInt(orc.duracao, 10) || 2;
    } else if (falta === "local_confirmar") {
      const dl = session.dadosLivres || {}; const r = normalizarParaBusca(txt);
      if (/^1$/.test(r) || /^(sim|isso|certo|e ai|e aqui)\b/.test(r)) { orc.bairro = dl.bairro; orc.cidade = dl.cidade; orc._localOrigem = "cliente"; }
      else { orc._faltante = "local"; await completarBriefing(chatId, session); return; }
    } else if (falta === "local" || falta === "cidade") {
      if (txt.length < 2 || !/[a-zA-ZÀ-ÿ]/.test(txt)) return recusar("*⚠ Informe o bairro e a cidade* (ex: Flamengo, Rio de Janeiro).");
      if (falta === "cidade") { orc.cidade = capitalizarPalavras(txt); }
      else {
        const [b1, c1] = txt.split(/\s*[,\-\/]\s*/);
        orc.bairro = capitalizarPalavras(b1); orc._localOrigem = "cliente";
        if (c1) orc.cidade = capitalizarPalavras(c1);
        else { const p = await inferirCidadePorBairro(orc.bairro); if (p) { orc.bairro = p.bairro; orc.cidade = p.cidade; } else { orc._faltante = "cidade"; session.step = "orcamento_completar"; await enviarPerguntaESalvar(chatId, session, "Qual a *cidade* do evento?"); return; } }
      }
    }
    await completarBriefing(chatId, session);
    return;
  }

  if (session.step === "orcamento_data_confirmar") {
    const r = normalizarParaBusca(String(corpoMensagem || "")).trim();
    const dl = session.dadosLivres || {};
    const sim = /^1$/.test(r) || /^(sim|isso|e essa|essa mesma|certo|correto|ok)\b/.test(r);
    const outra = /^2$/.test(r) || /^(nao|outra|errado|outro)\b/.test(r);
    if (sim && dl.data) {
      const f = parsearDataFlex(dl.data);
      const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
      if (f && f.date >= hoje) {
        session.orcamento.data = f.str;
        session.step = "orcamento_hora_inicio";
        await enviarPerguntaESalvar(chatId, session, "Qual o horário de início? (*Ex: 18:00 ou 18h*)");
        return;
      }
    }
    if (outra || sim) {
      session.step = "orcamento_data";
      await enviarPerguntaESalvar(chatId, session, "Qual a data do evento? (Ex: *01/06/2026* ou *9 de setembro*)");
      return;
    }
    const dig = parsearDataFlex(corpoMensagem);   // o cliente ja digitou a data certa
    if (dig) { session.step = "orcamento_data"; }   // cai no passo normal logo abaixo, que valida e grava
    else {
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n*1* - Sim, é essa\n*2* - Outra data");
      return;
    }
  }

  if (session.step === "orcamento_bairro_confirmar") {
    const r = normalizarParaBusca(String(corpoMensagem || "")).trim();
    const dl = session.dadosLivres || {};
    const sim = /^1$/.test(r) || /^(sim|isso|e aqui|e ai|certo|correto|ok)\b/.test(r);
    const outro = /^2$/.test(r) || /^(nao|outro|errado|outra)\b/.test(r);
    if (sim && dl.bairro && dl.cidade) {
      session.orcamento.bairro = dl.bairro;
      session.orcamento.cidade = dl.cidade;
      session.orcamento._localOrigem = "cliente";
      session.step = "orcamento_salao";
      await enviarPerguntaESalvar(chatId, session, "Qual o nome do *salão/local* do evento?\nSe ainda não tiver definido, responda *pular*.");
      return;
    }
    if (outro || sim) {
      session.step = "orcamento_bairro";
      await enviarPerguntaESalvar(chatId, session, "Qual o *bairro* do evento?");
      return;
    }
    session.step = "orcamento_bairro";   // digitou outro bairro: o passo normal trata ESTA mensagem
  }

  if (session.step === "orcamento_data") {
    const dataFlex = parsearDataFlex(corpoMensagem);

    if (!dataFlex) {
      await sendText(chatId, "*⚠ Data inválida!* Use *01/02/2026*, *01/02* ou por extenso, *9 de setembro*.");
      return;
    }

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    if (dataFlex.date < hoje) {
      await sendText(chatId, "*⚠ A data do evento não pode estar no passado!*");
      return;
    }

    session.orcamento.data = dataFlex.str;
    session.step = "orcamento_hora_inicio";

    await enviarPerguntaESalvar(chatId, session, "Qual o horário de início? (*Ex: 18:00 ou 18h*)");
    return;
  }

  // ======================================================
  // ORÇAMENTO — HORA INÍCIO
  // ======================================================
  if (session.step === "orcamento_hora_inicio") {
    // Muita gente responde o intervalo inteiro ("19h as 23h"). Nesse caso
    // salvamos início E término de uma vez e pulamos a próxima pergunta.
    const intervalo = normalizarIntervaloHorario(corpoMensagem);
    if (intervalo) {
      session.orcamento.horaInicio = intervalo.inicio;
      session.orcamento.horaFim    = intervalo.fim;
      // mesmo cálculo do passo "orcamento_hora_fim"
      session.orcamento.duracao = calcularDuracaoEvento(intervalo.inicio, intervalo.fim);
      session.orcamento.horas   = Number.parseInt(session.orcamento.duracao, 10) || 2;

      await sendTyping(chatId);
      await sendText(chatId, `⏰ Anotado: das *${intervalo.inicio}* às *${intervalo.fim}*.`);

      await seguirAposHorarioDoEvento(chatId, session);   // 14/11/2026: mesmo caminho do término
      return;
    }

    const horarioNormalizado = normalizarHorario(corpoMensagem);

    if (!horarioNormalizado) {
      await sendText(chatId, "*⚠ Horário inválido!* Use o formato *18:00*.");
      return;
    }

    session.orcamento.horaInicio = horarioNormalizado;
    session.step = "orcamento_hora_fim";

    await enviarPerguntaESalvar(chatId, session, "Qual o horário de término? (*Ex: 23:00 ou 23h*)");
    return;
  }

  // ======================================================
  // ORÇAMENTO — HORA FIM
  // ======================================================
  if (session.step === "orcamento_hora_fim") {
    // Se repetir o intervalo aqui ("19h as 23h"), o término é a SEGUNDA hora.
    const intervaloFim = normalizarIntervaloHorario(corpoMensagem);
    const horarioNormalizado = intervaloFim ? intervaloFim.fim : normalizarHorario(corpoMensagem);

    if (!horarioNormalizado) {
      await sendText(chatId, "*⚠ Horário inválido!* Use o formato *23:00*");
      return;
    }

    const [horaInicio, minInicio] = session.orcamento.horaInicio.split(":").map(Number);
    const [horaFim, minFim] = horarioNormalizado.split(":").map(Number);

    let minutosInicio = horaInicio * 60 + minInicio;
    let minutosFim = horaFim * 60 + minFim;

    // Hora igual à de início não é aceita (ex: 17h e 17:00)
    if (minutosFim === minutosInicio) {
      await sendText(chatId, "*⚠ O horário de término não pode ser igual ao de início!* Informe o horário em que o evento termina.");
      return;
    }

    if (minutosFim < minutosInicio) {
      minutosFim += 24 * 60; // evento vira a madrugada
    }

    session.orcamento.horaFim = horarioNormalizado;
    session.orcamento.duracao = calcularDuracaoEvento(
      session.orcamento.horaInicio,
      session.orcamento.horaFim
    );

    // FIX: garantir horas numéricas para os serviços
    session.orcamento.horas = Number.parseInt(session.orcamento.duracao, 10) || 2;

    await seguirAposHorarioDoEvento(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — PERÍODO DO SERVIÇO (evento de 7h ou mais) - Mario, 14/11/2026
  // ======================================================
  if (session.step === "orcamento_periodo_servico") {
    const n = normalizarParaBusca(corpoMensagem || "");
    if (n === "2" || /\b(menor|menos|parte|algumas horas)\b/.test(n)) {
      session.step = "orcamento_periodo_servico_horario";
      await enviarPerguntaESalvar(chatId, session,
        `De que horas a que horas você quer o serviço? O evento vai das *${session.orcamento.horaInicio}* às *${session.orcamento.horaFim}*. (ex: *14h às 18h*)`);
      return;
    }
    if (n === "1" || /\b(todo|inteiro)\b/.test(n)) {
      session.orcamento.periodoServicoDecidido = true;
      await seguirAposHorarioDoEvento(chatId, session);
      return;
    }
    await sendText(chatId, "*⚠ Responda* *1* para o evento todo ou *2* para um período menor.");
    return;
  }

  if (session.step === "orcamento_periodo_servico_horario" || session.step === "orcamento_periodo_servico_fim") {
    const o = session.orcamento;
    if (/\b(evento todo|o tempo todo|inteiro)\b/.test(normalizarParaBusca(corpoMensagem || ""))) {   // mudou de ideia
      o.periodoServicoDecidido = true; delete o._servicoInicio;
      await seguirAposHorarioDoEvento(chatId, session);
      return;
    }
    let ini, fim;
    const iv = normalizarIntervaloHorario(corpoMensagem);
    if (session.step === "orcamento_periodo_servico_fim") {
      ini = o._servicoInicio;
      fim = iv ? iv.fim : normalizarHorario(corpoMensagem);
    } else if (iv) {
      ini = iv.inicio; fim = iv.fim;
    } else {
      ini = normalizarHorario(corpoMensagem);
      if (!ini) { await sendText(chatId, "*⚠ Horário inválido!* Responda com o início e o término do serviço, por exemplo *14h às 18h*."); return; }
      o._servicoInicio = ini;
      session.step = "orcamento_periodo_servico_fim";
      await enviarPerguntaESalvar(chatId, session, "E que horas *termina* o serviço? (ex: *18h*)");
      return;
    }
    if (!fim) { await sendText(chatId, "*⚠ Horário inválido!* Use o formato *18:00*"); return; }
    if (!servicoDentroDoEvento(o, ini, fim)) {
      session.step = "orcamento_periodo_servico_horario";
      delete o._servicoInicio;
      await sendText(chatId,
        `*⚠ O serviço precisa ficar dentro do horário do evento* (das *${o.horaInicio}* às *${o.horaFim}*) e ser menor que ele.\n\n` +
        "De que horas a que horas você quer o serviço? (ex: *14h às 18h*). Se for o evento todo, responda *evento todo*.");
      return;
    }
    // o horário do EVENTO fica guardado; o orçamento vai com o período do SERVIÇO
    o.horarioEvento = { inicio: o.horaInicio, fim: o.horaFim };
    o.horaInicio = ini; o.horaFim = fim;
    o.duracao = calcularDuracaoEvento(ini, fim);
    o.horas = Number.parseInt(o.duracao, 10) || 2;
    o.periodoServicoDecidido = true;
    delete o._servicoInicio;
    await sendTyping(chatId);
    await sendText(chatId, `⏰ Anotado: o serviço será das *${ini}* às *${fim}* (*${o.horas} horas*), dentro do evento das ${o.horarioEvento.inicio} às ${o.horarioEvento.fim}. O orçamento vai com esse período. 😊`);
    session.step = "orcamento_bairro";
    await perguntarBairroEvento(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — DOIS PERÍODOS NO MESMO DIA (corporativo)
  // ======================================================
  if (session.step === "orcamento_2_periodos") {
    const resp = (corpoMensagem || "").trim().toLowerCase();
    const sim  = resp === "1" || resp.startsWith("sim");
    const nao  = resp === "2" || resp.startsWith("nao") || resp.startsWith("não");

    if (!sim && !nao) {
      await sendText(chatId, "*⚠ Responda* *1* para Sim ou *2* para Não.");
      return;
    }

    if (nao) {
      session.step = "orcamento_bairro";
      await perguntarBairroEvento(chatId, session);
      return;
    }

    session.step = "orcamento_periodo2_inicio";
    await enviarPerguntaESalvar(chatId, session,
      `Certo. O primeiro horário é das *${session.orcamento.horaInicio}* às *${session.orcamento.horaFim}*.\n\nQue horas começa o *segundo horário*? (ex: *20:00*)`);
    return;
  }

  if (session.step === "orcamento_periodo2_inicio") {
    /* 🚨 14/11/2026 (orçamento 705): o cliente respondeu 10:00 às 20:00 para um 1º horário de 14:00 às 20:00 -
       o 2º começava ANTES e por cima do 1º, e o PDF cobrou 16 horas com retorno e estacionamento.
       Agora: o 2º tem de começar depois que o 1º termina; quem se confundiu pode dizer que é um horário só. */
    if (ehUmHorarioSo(corpoMensagem)) {
      desfazerSegundoPeriodo(session.orcamento);
      session.step = "orcamento_bairro";
      await sendText(chatId, `Certo, fica *um horário só*: das *${session.orcamento.horaInicio}* às *${session.orcamento.horaFim}*. 😊`);
      await perguntarBairroEvento(chatId, session);
      return;
    }
    const h = normalizarHorario(corpoMensagem);
    if (!h) {
      await sendText(chatId, "*⚠ Horário inválido!* Use o formato *20:00*");
      return;
    }
    if (!segundoPeriodoDepoisDoPrimeiro(session.orcamento, h)) {
      await sendText(chatId,
        `*⚠ O segundo horário precisa começar depois das ${session.orcamento.horaFim}*, quando termina o primeiro (das ${session.orcamento.horaInicio} às ${session.orcamento.horaFim}).\n\n` +
        "Que horas começa o *segundo horário*? Se o evento é *um horário só*, responda *um horário só* (e, se o primeiro horário estiver errado, dá para corrigir no resumo, antes do orçamento).");
      return;
    }
    session.orcamento.horaInicio2 = h;
    session.step = "orcamento_periodo2_fim";
    await enviarPerguntaESalvar(chatId, session, "E que horas *termina* o segundo horário? (ex: *23:00*)");
    return;
  }

  if (session.step === "orcamento_periodo2_fim") {
    const h = normalizarHorario(corpoMensagem);
    if (!h) {
      await sendText(chatId, "*⚠ Horário inválido!* Use o formato *23:00*");
      return;
    }

    if (h === session.orcamento.horaInicio2) {
      await sendText(chatId, `*⚠ O segundo horário precisa terminar depois das ${session.orcamento.horaInicio2}.* Que horas ele termina? (ex: *23:00*)`);
      return;
    }
    session.orcamento.horaFim2 = h;
    /* 🚨 Os DOIS periodos juntos, na ordem. Guardar so o segundo faria o
       motor perder o primeiro e cobrar um evento menor do que o real. */
    session.orcamento.periodos = [
      { inicio: session.orcamento.horaInicio,  fim: session.orcamento.horaFim },
      { inicio: session.orcamento.horaInicio2, fim: session.orcamento.horaFim2 }
    ];

    session.step = "orcamento_bairro";
    await perguntarBairroEvento(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — BAIRRO
  // ======================================================
  if (session.step === "orcamento_bairro") {
    const txtBairro = (corpoMensagem || "").trim();
    // Bairro precisa ter pelo menos uma letra — evita que um número solto
    // (ex: "13" digitado por engano) seja aceito e desloque todo o fluxo.
    if (txtBairro.length < 2 || !/[a-zA-ZÀ-ÿ]/.test(txtBairro)) {
      await sendText(chatId, "*⚠ Informe o nome do bairro* (ex: *Recreio*). Não use apenas números.");
      return;
    }

    // 18/11/2026 (Mario): quem digita só "Barra" quer dizer Barra da Tijuca (Barra Mansa, Barra do Piraí etc. têm nome completo)
    // e "Recreio" é Recreio dos Bandeirantes (Mario, 18/11/2026)
    const _apelidoBairro = { barra: "Barra da Tijuca", recreio: "Recreio dos Bandeirantes" }[
      txtBairro.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim()];
    session.orcamento.bairro = capitalizarPalavras(_apelidoBairro || txtBairro);
    // Marca a ORIGEM: local dito pelo cliente nunca pode ser apagado pelo
    // orcamento manual (ver o bloco de #local no comando manual).
    session.orcamento._localOrigem = "cliente";

    /* 🏙️ A CIDADE QUE O BAIRRO JÁ DIZ (Mario, 22/10/2026). O cliente que
       acabou de escrever "Ipanema" achou que o bot devia saber que é no Rio e
       parou de responder. Quando a tabela de deslocamento reconhece o bairro,
       o bot só CONFIRMA a cidade (1 toque) em vez de perguntar. Confirma, e não
       assume, porque "Centro" existe em várias cidades. */
    const palpite = await inferirCidadePorBairro(session.orcamento.bairro);

    /* Bairro que só existe em UMA cidade (ex.: Ipanema, só no Rio): segue direto
       para o salão, sem perguntar nada. A cidade fica gravada e aparece na tela
       de conferência (campo "Cidade", que o cliente ainda pode corrigir) e no
       resumo do orçamento; o deslocamento é calculado com ela. */
    if (palpite && palpite.unico) {
      session.orcamento.bairro = palpite.bairro;
      session.orcamento.cidade = palpite.cidade;
      session.step = "orcamento_salao";
      await enviarPerguntaESalvar(
        chatId,
        session,
        "Qual o nome do *salão/local* do evento?\nSe ainda não tiver definido, responda *pular*."
      );
      return;
    }

    if (palpite) {
      session.orcamento._palpiteLocal = palpite;
      session.step = "orcamento_cidade_confirmar";
      const perg = `O bairro *${palpite.bairro}* fica em *${palpite.cidade}*, certo?`;
      await sendTyping(chatId);
      await sendButtonList(chatId, perg, [
        { id: "1", label: "Sim, é isso" },
        { id: "2", label: "É em outra cidade" }
      ]);
      session.ultimaPerguntaNaoRespondida = `${perg}\n*1* - Sim, é isso\n*2* - É em outra cidade`;
      return;
    }

    session.step = "orcamento_cidade";
    await enviarPerguntaESalvar(chatId, session, "Qual a *cidade* do evento?");
    return;
  }

  // ======================================================
  // ORÇAMENTO — CONFIRMAR A CIDADE DEDUZIDA PELO BAIRRO
  // ======================================================
  if (session.step === "orcamento_cidade_confirmar") {
    const r = (corpoMensagem || "").trim();
    if (r !== "1" && r !== "2") {
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n*1* - Sim, é isso\n*2* - É em outra cidade");
      return;
    }

    const palpite = session.orcamento._palpiteLocal;
    session.orcamento._palpiteLocal = null;

    if (r === "2" || !palpite) {
      session.step = "orcamento_cidade";
      await enviarPerguntaESalvar(chatId, session, "Sem problema! Qual a *cidade* do evento?");
      return;
    }

    // O nome oficial do bairro corrige digitação ("ipanem" vira "Ipanema").
    session.orcamento.bairro = palpite.bairro;
    session.orcamento.cidade = palpite.cidade;
    session.step = "orcamento_salao";
    await enviarPerguntaESalvar(
      chatId,
      session,
      "Qual o nome do *salão/local* do evento?\nSe ainda não tiver definido, responda *pular*."
    );
    return;
  }

  // ======================================================
  // ORÇAMENTO — CIDADE
  // ======================================================
  if (session.step === "orcamento_cidade") {
    const txtCidade = (corpoMensagem || "").trim();
    if (txtCidade.length < 2 || !/[a-zA-ZÀ-ÿ]/.test(txtCidade)) {
      await sendText(chatId, "*⚠ Informe o nome da cidade* (ex: *Rio de Janeiro*). Não use apenas números.");
      return;
    }

    session.orcamento.cidade = capitalizarPalavras(txtCidade);
    session.step = "orcamento_salao";
    await enviarPerguntaESalvar(
      chatId,
      session,
      "Qual o nome do *salão/local* do evento?\nSe ainda não tiver definido, responda *pular*."
    );
    return;
  }

  // ======================================================
  // ORÇAMENTO — SALÃO
  // ======================================================
  if (session.step === "orcamento_salao") {
    const txtSalao = corpoMensagem.trim();
    const pulou = txtSalao.toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "") === "pular";

    if (!pulou && txtSalao.length < 2) {
      await sendText(chatId, "*⚠ Informe o nome do salão* ou responda *pular*.");
      return;
    }

    /* 18/11/2026 (Mario, cliente da Barra): o operador respondeu a CIDADE na mão e o bot já foi para o salão; a cliente,
       que ainda não tinha visto isso, respondeu a cidade ("Rio de Janeiro") e o bot a gravou como nome do salão
       (e o salão de verdade virou "onde nos encontrou"). Resposta do salão que é só a cidade (ou o bairro) já
       informada = resposta atrasada da pergunta anterior: não grava nada e pede o salão de novo. */
    const _nz = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
    if (!pulou && _nz(txtSalao) && (_nz(txtSalao) === _nz(session.orcamento.cidade) || _nz(txtSalao) === _nz(session.orcamento.bairro))) {
      await sendText(chatId, "Anotado! 😊 Agora me diga o *nome do salão/local* do evento. Se ainda não tiver definido, responda *pular*.");
      return;
    }

    session.orcamento.salao = pulou ? null : capitalizarPalavras(txtSalao);

    // Consulta o valor de deslocamento e corrige o bairro (fuzzy) ANTES
    // de compor orc.local, para o nome corrigido entrar no resumo
    await consultarDeslocamento(session);

    // Mantém orc.local composto para o resumo e demais etapas do fluxo
    session.orcamento.local = [
      session.orcamento.salao,
      session.orcamento.bairro,
      session.orcamento.cidade
    ].filter(Boolean).join(", ");

    // cliente que voltou e confirmou os dados: a origem ja e conhecida
    if (session.orcamento.reusoConfirmado && session.clienteConhecido && session.clienteConhecido.ondeEncontrou) {
      session.orcamento.ondeEncontrou = session.clienteConhecido.ondeEncontrou;
      await perguntarDetalhes(chatId, session);
      return;
    }
    session.step = "orcamento_onde_encontrou";
    await enviarPerguntaESalvar(chatId, session, "Onde nos encontrou?");
    return;
  }

  /* 09/12/2026 (caso Rafael): nos passos das perguntas extras e da revisão, com orçamento completo e já entregue:
     disponibilidade = responde pela agenda e segue para contratar; "não quero corrigir", "tudo certo", "já passei
     tudo" (ou o "1" da revisão sem nada alterado) = segue para contratar, sem reenviar o orçamento. */
  if (PASSOS_PERGUNTAS_EXTRAS.has(session.step) && dispensarPerguntasExtras(session)) {
    if (ehPerguntaDeDisponibilidade(corpoMensagem)) {
      await responderDisponibilidadeDoOrcamento(chatId, session, corpoMensagem);
      await seguirParaContratar(chatId, session, "Os dados do seu evento já estão no orçamento. ❤️");
      return;
    }
    if (!session.orcamento.alteradoDepoisDoOrcamento
        && (querSeguirSemCorrigir(corpoMensagem) || (session.step === "orcamento_confirmar" && String(corpoMensagem || "").trim() === "1"))) {
      await seguirParaContratar(chatId, session);
      return;
    }
  }

  // ======================================================
  // ORÇAMENTO — ONDE ENCONTROU
  // ======================================================
  if (session.step === "orcamento_onde_encontrou") {
    session.orcamento.ondeEncontrou = capitalizarPalavras(corpoMensagem);
    lembrarCliente(session);
    await perguntarDetalhes(chatId, session);
    return;
  }

  // ======================================================
  // GARANTIR OBJETO CLIENTE
  // ======================================================
  if (!session.cliente) {
    session.cliente = {
      email: null,
      dataNascimento: null
    };
  }

  // ======================================================
  // ======================================================
  // ORÇAMENTO — DETALHES
  // ======================================================
  if (session.step === "orcamento_detalhes") {
    const respDetalhes = interpretarSimNao(corpoMensagem);
    if (!respDetalhes) {
      await sendText(chatId, "*⚠ Responda com o número da opção:*\n*1* - Sim\n*2* - Não");
      return;
    }

    if (respDetalhes === "1") {
      session.step = "orcamento_detalhes_texto";
      await enviarPerguntaESalvar(chatId, session, "*Digite os detalhes adicionais:*");
      return;
    }

    session.orcamento.detalhes = null;

    await sendTyping(chatId);
    await sendText(
      chatId,
      "*Para deixar seu orçamento ainda mais completo, posso te pedir duas informações rápidas?*"
    );

    await perguntarEmailOpcional(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — DETALHES TEXTO
  // ======================================================
  if (session.step === "orcamento_detalhes_texto") {
    /* 09/12/2026 (caso Rafael): a pergunta dele ("vocês têm a data 19/12?") virava "Detalhes do evento: Acho Q Ontem...". */
    if (ehPerguntaDeDisponibilidade(corpoMensagem)) {
      await responderDisponibilidadeDoOrcamento(chatId, session, corpoMensagem);
      const pd = "Se quiser registrar mais algum detalhe do evento, é só escrever. Se não, responda *não* que eu sigo. 😊";
      await sendText(chatId, pd);
      session.ultimaPerguntaNaoRespondida = pd;
      return;
    }
    // "não", "nada", "já passei tudo": sem detalhes extras. Texto livre fica como foi escrito (sem Maiúscula em Toda Palavra).
    session.orcamento.detalhes = querSeguirSemCorrigir(corpoMensagem) ? null : (String(corpoMensagem || "").trim().replace(/^./, c => c.toUpperCase()) || null);

    await sendTyping(chatId);
    await sendText(
      chatId,
      "*Para deixar seu orçamento ainda mais completo, posso te pedir duas informações rápidas?*"
    );

    await perguntarEmailOpcional(chatId, session);
    return;
  }

  // ======================================================
  // COLETAR E-MAIL OPCIONAL (NÃO BLOQUEANTE)
  // ======================================================
  if (session.step === "coletar_email_opcional") {
    const r = String(corpoMensagem || "").trim();

    if (r === "1") {
      session.step = "coletar_email_valor";
      const p = "Perfeito! Qual o seu *e-mail*?";
      await sendTyping(chatId);
      await sendText(chatId, p);
      session.ultimaPerguntaNaoRespondida = p;
      return;
    }

    // "2" (Não) ou qualquer outra coisa: segue sem e-mail. O campo é opcional,
    // não pode travar a entrega do orçamento (caso Rayane, 26/06).
    session.orcamento.email = null;
    await perguntarNascimentoOpcional(chatId, session);
    return;
  }

  // ======================================================
  // E-MAIL — RECEBER O VALOR
  // ======================================================
  if (session.step === "coletar_email_valor") {

    // Remove asteriscos/formatação do WhatsApp e espaços — "*email@x.com" vira "email@x.com"
    const texto = corpoMensagem.trim().replace(/[*_~`'"<>()\[\]\s]/g, "");

    // Valida com caracteres reais de e-mail (letras, números, . _ % + -)
    const regexEmail = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;

    if (regexEmail.test(texto)) {
      session.orcamento.email = texto.toLowerCase();
    } else {
      // E-mail inválido: avisa UMA vez e segue. Nunca travar o orçamento por
      // causa de um campo opcional.
      session.orcamento.email = null;
      await sendTyping(chatId);
      await sendText(chatId, "Não consegui ler esse e-mail, mas sem problema: seu orçamento vai pelo WhatsApp mesmo 😉");
    }

    await perguntarNascimentoOpcional(chatId, session);
    return;
  }

  // ======================================================
  // COLETAR NASCIMENTO OPCIONAL (NÃO BLOQUEANTE)
  // ======================================================
  if (session.step === "coletar_nascimento_opcional") {
    const r = String(corpoMensagem || "").trim();

    if (r === "1") {
      // 🔐 25/11/2026: PROVA INDIVIDUAL do consentimento (LGPD art. 8, § 2):
      // a pessoa tocou em "Sim" nesta pergunta, com este texto, neste momento.
      session.orcamento.consentiuParabensEm = new Date().toISOString();
      session.orcamento.perguntaParabens = PERGUNTA_PARABENS_INTEGRAL;   // 26/11: texto + botoes
      session.step = "coletar_nascimento_valor";
      const p = "Informe sua *data de nascimento* *(exemplo: 01/02/1985)*.";
      await sendTyping(chatId);
      await sendText(chatId, p);
      session.ultimaPerguntaNaoRespondida = p;
      return;
    }

    // "2" (Não) ou qualquer outra coisa: segue sem a data.
    session.orcamento.dataNascimento = null;
    session.orcamento.consentiuParabensEm = null;
    await mostrarConfirmacaoOrcamento(chatId, session);
    return;
  }

  // ======================================================
  // NASCIMENTO — RECEBER O VALOR
  // ======================================================
  if (session.step === "coletar_nascimento_valor") {

    const texto = corpoMensagem.trim();
    const regexData = /^(0[1-9]|[12][0-9]|3[01])[\/.\-](0[1-9]|1[0-2])[\/.\-](\d{2}|\d{4})$/;

    // Palavras aceitas para pular (case-insensitive, ignora acentos)
    const textoNorm = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const isPular = ["pular", "nao", "n", "nao tenho", "nao quero", "nao sei",
                     "sem data", "nenhuma", "ok", "pass", "skip"].includes(textoNorm)
                  || textoNorm.startsWith("nao ");

    if (isPular) {
      session.orcamento.dataNascimento = null;
      session.orcamento.consentiuParabensEm = null;
      await sendTyping(chatId);
    } else if (regexData.test(texto)) {
      session.orcamento.dataNascimento = texto;
      await sendTyping(chatId);
    } else {
      // Entrada inválida → solicitar novamente
      await sendTyping(chatId);
      await sendText(chatId, "*⚠ Formato inválido.* Use o formato DD/MM/AAAA (ex: 01/02/1985) ou responda *pular*.");
      return;
    }

    // Antes de escolher serviços, mostra a confirmação dos dados do evento
    await mostrarConfirmacaoOrcamento(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — CONFIRMAÇÃO DOS DADOS (revisão antes do orçamento)
  // ======================================================
  if (session.step === "orcamento_confirmar") {
    const r = (corpoMensagem || "").trim();
    if (r !== "1" && r !== "2") {
      await sendText(chatId, "*⚠ Responda:* *1* para confirmar ou *2* para corrigir.");
      return;
    }
    if (r === "1") {
      // Confirmado → segue para escolher serviços
      session.correcaoFila = null;
      session.correcaoAtual = null;

      /* Serviços já escolhidos no começo (orcamento_servicos_previa): entrega
         direto, sem perguntar de novo. Quem entrou por outro caminho (retomada
         do lembrete, orçamento manual) não tem a escolha e vê o menu como antes. */
      const previos = session.orcamento && session.orcamento.servicosPrevios;
      if (Array.isArray(previos) && previos.length > 0) {
        session.tentativasInvalidasEscolher = 0;
        const pediuTodosPrev = TODOS_SERVICOS.every(s => previos.includes(s) || (s === 8 && previos.includes(7)));
        await enviarMultiplosOrcamentos(chatId, [...previos], { todos: pediuTodosPrev });
        session.primeiraRodadaFinalizada = true;
        // Como no passo de escolha: quem define o step é o perguntarPosOrcamento().
        return;
      }

      session.step = "orcamento_escolher_servico";
      await enviarPerguntaESalvar(chatId, session, textoMenuServicos());
      return;
    }
    // r === "2" → pede os números dos campos a corrigir
    session.step = "orcamento_corrigir_escolher";
    await sendTyping(chatId);
    const textoEscolherCorrecao =
      "Digite os *números* dos itens que deseja corrigir (para mais de um, separe por vírgula, ex: *3,4*):\n\n" +
      CAMPOS_CORRIGIVEIS.map(c => `*${c.id}* - ${c.label}`).join("\n") +
      "\n\n_Para corrigir o seu nome, escreva *nome*._";
    await sendText(chatId, textoEscolherCorrecao);
    session.ultimaPerguntaNaoRespondida = textoEscolherCorrecao; // caso Leandra, 08/11/2026
    return;
  }

  // ======================================================
  // ORÇAMENTO — ESCOLHER O QUE CORRIGIR
  // ======================================================
  if (session.step === "orcamento_corrigir_escolher") {
    const pediuNome = /\bnome\b/i.test(corpoMensagem || "");
    const unicos = extrairNumerosCampos(corpoMensagem, CAMPOS_CORRIGIVEIS.length);
    if (unicos.length === 0 && !pediuNome) {
      await sendText(chatId, "*⚠ Digite os números dos itens a corrigir, separados por vírgula* (ex: *3,4*).");
      return;
    }
    // Monta a fila na ordem dos campos
    session.correcaoFila = CAMPOS_CORRIGIVEIS.filter(c => unicos.includes(c.id));
    if (pediuNome) session.correcaoFila.unshift({ id: 0, label: "Nome", tipo: "nome" });
    await pedirProximaCorrecao(chatId, session);
    return;
  }

  // ======================================================
  // ORÇAMENTO — APLICAR CORREÇÃO DE UM CAMPO
  // ======================================================
  if (session.step === "orcamento_corrigir_valor") {
    const campo = session.correcaoAtual || {};
    const orc = session.orcamento;
    const txt = (corpoMensagem || "").trim();
    let ok = false;

    switch (campo.tipo) {
      case "celebracao": {
        const op = parseInt(txt, 10);
        if ([1,2,3,4,5,6,7,8,9].includes(op)) {
          orc.celebracaoId = op;
          orc.celebracao = celebracoes[op];
          /* Saiu de corporativo: a empresa não faz mais sentido e ficaria
             nomeando a proposta de um evento social. */
          if (op !== 8) orc.empresa = "";
          ok = true;
        }
        break;
      }
      /* 🚨 A EMPRESA NÃO ENTRA em CAMPOS_CORRIGIVEIS: a lista é limitada a 10
         de propósito (limite da lista clicável do WhatsApp), e passar disso
         reabre o bug dos números de 2 dígitos. Quem quiser corrigir a empresa
         corrige a "Celebração", escolhe 8 de novo e o bot repergunta - por
         isso este `case` existe, mesmo sem id na lista. */
      case "nome": {
        if (txt.length >= 2) { orc.nome = capitalizarPalavras(txt); ok = true; }
        break;
      }
      case "empresa": {
        const pulou = txt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === "pular";
        if (pulou) { orc.empresa = ""; ok = true; }
        else if (txt.length >= 2) { orc.empresa = capitalizarPalavras(txt); ok = true; }
        break;
      }
      case "numero": {
        const n = parseInt(txt.replace(/\D+/g, ""), 10);
        if (!isNaN(n) && n > 0) { orc.convidados = n; ok = true; }
        break;
      }
      case "data": {
        const d = parsearDataFlex(txt);
        const hoje = new Date(); hoje.setHours(0,0,0,0);
        if (d && d.date >= hoje) { orc.data = d.str; ok = true; }
        break;
      }
      case "hora_ini": {
        const h = normalizarHorario(txt);
        if (h) { orc.horaInicio = h; desfazerSegundoPeriodo(orc); delete orc.horarioEvento; ok = true; }   // 14/11: o 2º horário antigo não vale mais
        break;
      }
      case "hora_fim": {
        const h = normalizarHorario(txt);
        if (h) { orc.horaFim = h; desfazerSegundoPeriodo(orc); delete orc.horarioEvento; ok = true; }
        break;
      }
      case "bairro": {
        if (txt.length >= 2 && /[a-zA-ZÀ-ÿ]/.test(txt)) { orc.bairro = capitalizarPalavras(txt); orc._localOrigem = "cliente"; ok = true; }
        break;
      }
      case "cidade": {
        if (txt.length >= 2 && /[a-zA-ZÀ-ÿ]/.test(txt)) { orc.cidade = capitalizarPalavras(txt); orc._localOrigem = "cliente"; ok = true; }
        break;
      }
      case "salao": {
        const pulou = txt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === "pular";
        orc.salao = pulou ? null : capitalizarPalavras(txt);
        ok = true;
        break;
      }
      case "onde": {
        if (txt.length >= 2) { orc.ondeEncontrou = capitalizarPalavras(txt); ok = true; }
        break;
      }
      case "detalhes": {
        const pulou = txt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === "pular";
        orc.detalhes = pulou ? null : capitalizarPalavras(txt);
        ok = true;
        break;
      }
      case "email": {
        const limpo = txt.replace(/[*_~`'"<>()\[\]\s]/g, "");
        const pulou = limpo.toLowerCase() === "pular";
        if (pulou) { orc.email = null; ok = true; }
        else if (/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/.test(limpo)) {
          orc.email = limpo.toLowerCase(); ok = true;
        }
        break;
      }
      case "nascimento": {
        const pulou = txt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") === "pular";
        const regexNasc = /^(0[1-9]|[12][0-9]|3[01])[\/.\-](0[1-9]|1[0-2])[\/.\-](\d{2}|\d{4})$/;
        if (pulou) { orc.dataNascimento = null; ok = true; }
        else if (regexNasc.test(txt)) { orc.dataNascimento = txt; ok = true; }
        break;
      }
    }

    if (!ok) {
      await sendText(chatId, "*⚠ Valor inválido.* Tente novamente.");
      return; // permanece no mesmo campo
    }

    // Campo corrigido → remove da fila e vai ao próximo (ou reconfirma)
    if (session.correcaoFila) session.correcaoFila.shift();

    /* Corrigiu para CORPORATIVO: pergunta a empresa em seguida, senão a
       proposta sairia no nome da pessoa. Entra na FRENTE da fila para o
       cliente responder enquanto ainda está no assunto. */
    if (campo.tipo === "celebracao" && orc.celebracaoId === 8 && !orc.empresa) {
      session.correcaoFila = session.correcaoFila || [];
      session.correcaoFila.unshift({ id: 0, label: "Empresa", tipo: "empresa" });
    }
    await pedirProximaCorrecao(chatId, session);
    return;
  }


  // ======================================================
  // ORÇAMENTO — PRIMEIRA RODADA DE SERVIÇOS
  // ======================================================
  if (session.step === "orcamento_escolher_servico") {
    // 08/12/2026: "quero retirar a 5" era lido como "quero a 5"
    if (await tratarAlteracaoDeServicos(chatId, session, corpoMensagem, { numeros: true })) return;
    const servicos = extrairServicosDaMensagem(corpoMensagem);
    if (!servicos.length) servicos.push(...detectarServicosNoTexto(corpoMensagem).filter(id => SERVICOS_NOMES[id]));   // "cabine" escrito

    if (servicos.length === 0) {
      // Após 3 tentativas inválidas → auto-pausa e chama o operador
      session.tentativasInvalidasEscolher = (session.tentativasInvalidasEscolher || 0) + 1;
      if (session.tentativasInvalidasEscolher >= 3) {
        await autoPausarFluxo(chatId, session, "respostas inválidas na escolha de serviços");
        return;
      }
      const jaTem = servicosDoOrcamentoAtual(session);
      if (!jaTem.length) { await sendText(chatId, "*⚠ Digite pelo menos um número válido entre 0 e 8* (9 = todos os serviços)."); return; }
      await sendText(chatId,
        "Me diga o *número* do serviço que você quer acrescentar 😊\n\n" + linhasMenuServicos(servicosParaOrcar(session)) +
        (jaTem.length > 1 ? "\n\n✂️ Para *tirar* um serviço do que já recebeu, escreva *tirar* e o nome dele." : ""));
      return;
    }
    // Reseta o contador ao acertar
    session.tentativasInvalidasEscolher = 0;

    // ======================================================
    // REGRA ESPECIAL — ILUMINAÇÃO (8) NÃO PODE SER SOZINHA
    // MAS APENAS NA PRIMEIRA RODADA
    // ======================================================
    if (!session.primeiraRodadaFinalizada) {

      if (servicos.includes(8)) {

        // Iluminação sozinha → bloquear
        if (servicos.length === 1) {
          await sendTyping(chatId);
          await sendText(
            chatId,
            "⚠️ A *Iluminação de Pista de Dança* não pode ser contratada sozinha.\n\n" +
            "Ela só pode ser contratada junto com outro serviço da PhotoMusic.\n\n" +
            "👉 *Exceto quando você contrata o Som Completo com DJ*, pois nesse caso a iluminação já está inclusa."
          );

          // Voltar ao menu de escolha de serviços
          await sendTyping(chatId);
          await sendText(
            chatId,
            "Escolha novamente os serviços desejados (ex: *035* ou *0,3,5*):\n\n" +
            linhasMenuServicos(TODOS_SERVICOS)
          );

          return;
        }

        // Se DJ (7) estiver junto, remover iluminação duplicada
        if (servicos.includes(7)) {
          await sendTyping(chatId);
          await sendText(
            chatId,
            "✨ A Iluminação de Pista de Dança já está *inclusa* no serviço de Som Completo com DJ.\n" +
            "Não é necessário contratar separadamente."
          );

          const filtrados = servicos.filter(s => s !== 8);
          servicos.length = 0;
          servicos.push(...filtrados);
        }
      }
    }

    // Sem "aguarde": o orçamento sai na hora, o aviso só somava ruído
    // (decisão do Mario, 11/08/2026).
    // "Todos" = 9, a palavra "todos" ou cada número digitado (a Iluminação
    // conta como pedida quando saiu por já vir no Som com DJ).
    const pediuTodos = TODOS_SERVICOS.every(s => servicos.includes(s) || (s === 8 && servicos.includes(7)));
    await enviarMultiplosOrcamentos(chatId, servicos, { todos: pediuTodos });

    session.primeiraRodadaFinalizada = true;
    // ⚠️ NÃO definir step aqui: quem manda é o perguntarPosOrcamento(), chamado
    // no fim do enviarMultiplosOrcamentos. Havia um `step = "orcamento_mais_servicos"`
    // nesta linha que SOBRESCREVIA o "orcamento_pos" recém-definido — o cliente
    // via o menu novo (Quero mais detalhes) mas a resposta era processada pelo
    // menu ANTIGO, onde "1" = "sim, quero mais orçamentos". Bug pego pelo Mario
    // no teste de 16/07: clicou em "Quero mais detalhes" e caiu na lista de
    // serviços. A captura de aniversário também já é feita lá dentro.
    return;
  }

  // ======================================================
  // ORÇAMENTO — MAIS SERVIÇOS (SEGUNDA RODADA)
  // ======================================================
  // ======================================================
  // MENU PÓS-ORÇAMENTO (dinâmico) — detalhes / mais orçamento / é só
  // ======================================================
  if (session.step === "orcamento_pos") {
    await processarOrcamentoPos(chatId, session, corpoMensagem);
    return;
  }

  // 02/12/2026: "Quero este orçamento com menos horas" - quantas horas
  if (session.step === "orcamento_menos_horas") {
    if (/^(voltar|cancelar|menu)$/.test(normalizarParaBusca(corpoMensagem).trim())) { await perguntarPosOrcamento(chatId, session); return; }
    await aplicarMenosHoras(chatId, session, lerHorasPedidas(corpoMensagem));
    return;
  }

  // 14/11/2026: opção 2 do menu final ("Tenho uma dúvida") - o que ele escrever vai para a equipe
  if (session.step === "orcamento_tirar_servico") {
    const tT = normalizarParaBusca(corpoMensagem).trim();
    if (/^(voltar|cancelar|menu|nao|nenhum)$/.test(tT)) { await perguntarPosOrcamento(chatId, session); return; }
    const altT = lerAlteracaoDeServicos(/^\d+$/.test(tT) ? "tirar " + tT.split("").join(" ") : corpoMensagem, servicosDoOrcamentoAtual(session), PALAVRAS_SERVICO, EXIBICAO_PARA_ID)
              || lerAlteracaoDeServicos("tirar " + corpoMensagem, servicosDoOrcamentoAtual(session), PALAVRAS_SERVICO, EXIBICAO_PARA_ID);
    if (altT && altT.lista) { await refazerComServicos(chatId, session, altT); return; }
    await encaminharDuvidaPos(chatId, session, corpoMensagem);   // não entendeu: a equipe responde
    return;
  }

  if (session.step === "orcamento_duvida") {
    // 08/12/2026 (caso Eduarda): "tirar a lembrança e ficar só com a plataforma e o DJ" o bot resolve sozinho
    if (session._duvidaTipo !== "outro_evento" && await tratarAlteracaoDeServicos(chatId, session, corpoMensagem)) return;
    await encaminharDuvidaPos(chatId, session, corpoMensagem);
    return;
  }

  // ======================================================
  // ESCOLHER QUAL SERVIÇO DETALHAR
  // ======================================================
  // Aceita VÁRIOS serviços de uma vez, no formato do menu de orçamento
  // ("1,3,4", "134", "9" = todos) — Mario, 17/08/2026.
  if (session.step === "orcamento_escolher_detalhe") {

    const paraDetalhar = servicosParaDetalhar(session);
    const escolhidos   = extrairServicosDetalhe(corpoMensagem, paraDetalhar);

    if (escolhidos.length === 0) {
      session.tentativasInvalidasDetalhe = (session.tentativasInvalidasDetalhe || 0) + 1;
      if (session.tentativasInvalidasDetalhe >= 3) {
        await autoPausarFluxo(chatId, session, "respostas inválidas ao escolher o detalhe");
        return;
      }
      await sendTyping(chatId);
      await sendText(
        chatId,
        "*⚠ Não entendi.* " + textoMenuDetalhes(paraDetalhar)
      );
      return;
    }

    session.tentativasInvalidasDetalhe = 0;
    await enviarDetalhesEmLote(chatId, session, escolhidos);
    // Mesmo resumo do outro caminho de detalhes: sao 2 pontos, ver acima.
    await enviarResumoCliente(chatId, session);
    await perguntarPosOrcamento(chatId, session);
    return;
  }

  if (session.step === "orcamento_mais_servicos") {

    if (corpoMensagem !== "1" && corpoMensagem !== "2") {
      // Conta tentativas inválidas — após 3 auto-pausa e chama o operador
      session.tentativasInvalidasMaisServicos = (session.tentativasInvalidasMaisServicos || 0) + 1;
      if (session.tentativasInvalidasMaisServicos >= 3) {
        await autoPausarFluxo(chatId, session, "respostas inválidas em 'deseja mais serviços'");
        return;
      }
      await sendTyping(chatId);
      await sendText(chatId, "Por favor, responda apenas *1* para mais orçamentos ou *2* para encerrar.");
      return;
    }

    // Reseta contador ao responder corretamente
    session.tentativasInvalidasMaisServicos = 0;

    // Cliente NÃO quer mais orçamentos — sessão permanece ativa (step finalizado)
    if (corpoMensagem === "2") {
      await sendTyping(chatId);
      await sendText(chatId, "Perfeito! Qualquer dúvida é só me chamar 😊");
      session.step = "finalizado";
      return;
    }

    // Cliente quer mais orçamentos → gerar lista atualizada
    // Lista canônica: com a lista à mão o Totem Retrô nunca era oferecido aqui.
    const restantes = TODOS_SERVICOS.filter(
      s => !session.orcamento.servicosEnviados.includes(s)
    );

    if (restantes.length === 0) {
      await sendTyping(chatId);
      await sendText(chatId, "Você já recebeu orçamento de todos os serviços disponíveis 😊");
      session.step = "finalizado";
      return;
    }

    session.step = "orcamento_escolher_servico";

    await sendTyping(chatId);
    await sendText(
      chatId,
      "Certo! Me diga de quais *outros serviços* você deseja orçamento (digite apenas os números):\n\n" +
      // Sai do mesmo lugar do menu principal, então o Totem Retrô aparece aqui
      // também (era o que faltava: ele não entrava no "mais orçamento").
      linhasMenuServicos(restantes)
    );

    return;
  }

  console.log("ℹ️ Nenhum fluxo correspondente ao step atual, mensagem ignorada.");
}

// ======================================================
// EXPORTAÇÃO
// ======================================================
module.exports = {
  handleIncomingMessage,
  // para teste-dois-periodos-conferencia.js e teste-periodo-servico.js (14/11/2026)
  servicoDentroDoEvento,
  segundoPeriodoDepoisDoPrimeiro,
  valorCampoResumo,
  // para teste-menu-final-orcamento.js (14/11/2026)
  perguntarPosOrcamento,
  montarMenuPosOrcamento,
  acaoMenuPosPorTexto,
  // para teste-convidado-evento.js (Smart Fit Pavuna, 07/10/2026)
  marcarConvidadoEvento,
  ehConvidadoEvento,
  CONVIDADO_PEDIU_FUNIL,
  // para teste-desistencia-e-servicos-primeiro.js (22/10/2026)
  ehDesistencia,
  ehRecusaAoMenu,
  passoDeColetaDoOrcamento,
  msgAbencoarEvento,
  listaNomesServicos,
  inferirCidadePorBairro,
  // Exposto para o banco de medicao do anti-loop (teste-antiloop-menu.js):
  // sem teste, a regra volta a engolir resposta de menu sem ninguem ver.
  registrarMensagemAntiLoop,
  // para teste-acentos.js
  interpretarSimNao,
  clienteQuerContratar,
  // idem, para teste-local-orcamento-manual.js
  resolverLocalOrcamentoManual,
  // idem, para teste-servico-por-extenso.js
  detectarServicosNoTexto,
  PALAVRAS_SERVICO,
  EXIBICAO_PARA_ID,
  VEIO_DO_SITE,
  // idem, para teste-pedido-catalogo.js (pedido do catálogo do WhatsApp)
  servicosDoPedidoCatalogo,
  // idem, para teste-comando-guia.js
  comandoBate,
  // idem, para teste-comando-servico.js
  resolverComandoServico,
  comandosServicos,
  // idem, para teste-parar-envio.js
  envioFoiInterrompido,
  // para teste-envio-direto.js (07/10/2026)
  enviarMultiplosOrcamentos,
  temTextoDeVerdade,
  // idem, para teste-numero-whatsapp.js
  limparPontuacaoNumero,
  normalizarNumero,
  extrairNumero,
  // idem, para teste-menu-opcao-invalida.js
  avisoOpcaoInvalidaMenu,
  LABELS_MENU,
  // idem, para teste-briefing-e-dias.js (o caso ADERJ de 12/09/2026)
  pareceBriefing,
  precisaConfirmarDias,
  DIAS_SEM_CONFIRMAR,
  // idem, para teste-resposta-por-titulo.js (o caso Helena de 15/09/2026)
  opcaoPorTitulo,
  // idem, para teste-rapha-entendimento-livre.js (data so com numeros, 13/11/2026)
  parsearDataFlex,
  ROTULOS_CONFIRMACAO,
  // idem, para teste-retomar-personalizado.js
  resolverRetomada,
  // 🚨 Lista canônica dos serviços do menu, na ordem do menu. Os jobs
  // (envio agendado, lembrete) precisam dela: cada cópia escrita à mão
  // envelhecia e deixava serviço novo de fora.
  TODOS_SERVICOS,
  /* 🚨 Exportada para o lembrete montar a lista de serviços a partir da MESMA
     fonte do menu. Cópia escrita à mão envelhece e troca o serviço do cliente
     em silêncio: ver o caso Monique em jobs/lembreteOrcamento.js. */
  linhasMenuServicos,
  SERVICOS_NOMES,
  EXIBICAO_PARA_ID,
  // usados pelo jobs/lembreteOrcamento no lembrete de 1h (entrega enxuta
  // de todos os orçamentos + captura do lead p/ o follow-up assumir).
  capturarClienteOrcamento,
  enviarOrcamentosAutomaticos
};

// ======================================================
// RESUMO DO CLIENTE (OPERADOR)
// ===================================================

/**
 * 12/11/2026 (caso Leidiana): quem JA DISSE o que quer, em texto livre
 * ("qual o valor da foto lembranca e da foto cabine"), nao escolhe servico de novo,
 * mas PRECISA passar os dados do evento para o orcamento sair personalizado. Antes o
 * bot mandava na hora o orcamento-base (200 convidados, 5h, "Outros"), e as respostas
 * que ela digitava durante o envio ("80 pessoas", "4 horas") se perdiam. Agora abre o
 * questionario com o servico ja anotado (a confirmacao com trocar/adicionar continua).
 * Quem chega pela PAGINA DO SERVICO ou pelo CATALOGO continua recebendo o valor na hora.
 */
async function iniciarOrcamentoComServicosDitos(chatId, session, ids, opcoes = {}) {
  const lista = (ids || []).slice(0, 6);
  const nomes = lista.map(id => SERVICOS_NOMES[id]).filter(Boolean);
  const comE = nomes.length > 1
    ? nomes.slice(0, -1).join(", ") + " e " + nomes[nomes.length - 1]
    : (nomes[0] || "nosso serviço");
  console.log(`🔎 Serviço citado por extenso por ${chatId}: ${lista.join(", ")} (${comE}) - abrindo o questionário`);

  session.orcamento = { servicosEnviados: [], servicosPrevios: [...lista], servicosPorNome: !!opcoes.porNome };
  session.servicosEnviados = [];
  session.lembreteOrcamentoEnviado = false;
  session.optOutLembretes = false;

  await sendTyping(chatId);
  await sendText(chatId,
    `${saudacaoPorHora()}! ❤️\n\n` + prefixoApresentacao(session) +
    `Vi que você quer saber sobre *${comE}*. Para o valor sair *feito para o seu evento* ` +
    `(e não um valor genérico), preciso de algumas informações. São perguntas rapidinhas! 😊`
  );
  await sendTyping(chatId);
  await sendText(chatId, MSG_CARTAO_PARCELAS);
  session.step = "orcamento_nome";
  await enviarPerguntaESalvar(chatId, session, PERGUNTA_NOME);
}

/**
 * ORÇAMENTO PADRÃO DO SERVIÇO QUE O CLIENTE CITOU POR EXTENSO.
 *
 * Reaproveita inteiro o envio do lembrete de 1h (mesmos fallbacks: até 200
 * convidados, 4h5h, celebração "Outros"), só que com UMA lista curta e com a
 * abertura certa para quem acabou de chegar. Ele já termina oferecendo o
 * orçamento personalizado, então o cliente não fica num beco.
 */
async function enviarOrcamentoPadraoDetectado(chatId, session, ids, opcoes = {}) {
  // Teto de 3: quem escreve um texto citando meia dúzia de serviços quer o
  // menu, não seis apresentações seguidas.
  const lista = ids.slice(0, 3);
  const nomes = lista.map(id => SERVICOS_NOMES[id]).filter(Boolean);
  const comE  = nomes.length > 1
    ? nomes.slice(0, -1).join(", ") + " e " + nomes[nomes.length - 1]
    : (nomes[0] || "nosso serviço");

  console.log(`🔎 Serviço citado por extenso por ${chatId}: ${lista.join(", ")} (${comE})`);

  session.orcamento = session.orcamento || { servicosEnviados: [] };

  /* Quem chegou pelo CATÁLOGO recebe agradecimento pelo pedido, não o
     "vi que você quer saber sobre": ele já escolheu, não está perguntando. */
  /* Quem veio da PÁGINA DO SERVIÇO já leu tudo sobre ele. A abertura não
     repete a apresentação, só confirma que chegou e entrega o valor. */
  const prefAb = prefixoApresentacao(session);   // 🤖 Rapha se apresenta (uma vez) sem atrasar o valor
  const textoAbertura = opcoes.origemSite
    ? `${saudacaoPorHora()}! ❤️

` +
      prefAb + `Que bom que você chegou pela nossa página de *${comE}*! 😊

` +
      `Já te mando o valor sem você precisar esperar.

` +
      `_É o nosso orçamento base: evento de até 200 convidados, de 4h a 5h._`
    : opcoes.origemCatalogo
    ? `${saudacaoPorHora()}! ❤️

` +
      prefAb + `Recebi o seu pedido pelo catálogo: *${comE}*. Obrigado por escolher a ` +
      `PhotoMusic! 😊

` +
      `Já te mando o valor sem você precisar esperar.

` +
      `_É o nosso orçamento base: evento de até 200 convidados, de 4h a 5h._`
    : `${saudacaoPorHora()}! ❤️

` +
      prefAb + `Vi que você quer saber sobre *${comE}*, já te mando o valor ` +
      `sem você precisar esperar. 😊

` +
      `_É o nosso orçamento base: evento de até 200 convidados, de 4h a 5h._`;

  // 12/11/2026: o servico que ele ja disse vale para o questionario (nao pergunta de novo).
  if (!Array.isArray(session.orcamento.servicosPrevios) || session.orcamento.servicosPrevios.length === 0) {
    session.orcamento.servicosPrevios = [...lista];
  }
  await enviarOrcamentosAutomaticos(chatId, session, lista, { textoAbertura });

  /* Não precisa mexer no "de onde parou": quem chega por aqui estava no menu,
     e resolverRetomada() já manda esse caso para o começo do questionário.
     Este arquivo tinha a regra escrita à mão, o que deixava DUAS versões dela
     no código, e só esta cobria o cliente. A do job continuava muda. */
}

/**
 * ENVIO AUTOMÁTICO DE TODOS OS ORÇAMENTOS (lembrete de 1h).
 * Versão ENXUTA: usa apenasOrcamento (avaliação + nome do serviço + PDF/link),
 * sem o fluxo de fotos e vídeos — senão viram ~80 mensagens e o cliente se perde.
 * Fecha com o RESUMO de todos os links (enviarResumoCliente).
 * Fallbacks: sem horário → 4h5h (horas=5); sem celebração → Outros (9) e 200
 * convidados; corporativo → avisa que o valor atende até 200 pessoas.
 */
/* ======================================================
   FREIO DO ENVIO DE ORÇAMENTO (Mario, 07/09/2026)
   ======================================================
   O operador já tinha como parar o bot (`pausar NUMERO`), e cada serviço checa
   a pausa entre uma mensagem e outra. O que faltava era o freio no LAÇO: com o
   número pausado no meio do envio, o laço continuava chamando os próximos
   serviços (cada um só voltava vazio) e, no fim, ainda saíam o PDF, o resumo,
   as mensagens de despedida e o menu. O cliente pausado recebia a cauda toda.

   Agora o laço para na hora e o operador é avisado do que faltou. Para
   continuar de onde parou: `retomar NUMERO` e depois `#enviarfaltantes`, que
   manda só os serviços que ainda não foram.
*/
function envioFoiInterrompido(chatId) {
  return estaPausado(chatId) || estaPausadoEspecial(chatId);
}

/** Avisa o operador o que faltou e como continuar. */
async function avisarEnvioInterrompido(chatId, enviados, lista) {
  const nome = (id) => SERVICOS_NOMES[id] || `#${id}`;
  const faltaram = (lista || []).filter(id => !(enviados || []).includes(id));
  try {
    await sendText(
      OPERADOR_TELEFONE_ID,
      `⏸️ *Envio de orçamento interrompido*\n\n` +
      `Número: *${chatId}*\n` +
      `Já tinha recebido: ${enviados.length ? enviados.map(nome).join(", ") : "nada ainda"}\n` +
      `Faltaram: ${faltaram.length ? faltaram.map(nome).join(", ") : "nenhum"}\n\n` +
      `Para continuar de onde parou:\n` +
      `1) *retomar ${chatId}*\n` +
      `2) *#enviarfaltantes* no chat dele`
    );
  } catch (e) {
    console.warn(`⚠️ aviso de envio interrompido falhou: ${e.message}`);
  }
}

async function enviarOrcamentosAutomaticos(chatId, session, listaServicos = null, opcoes = {}) {
  if (!session) return;
  const passoOriginal = session.step;

  session.orcamento = session.orcamento || {};
  const orc = session.orcamento;
  if (!Array.isArray(orc.servicosEnviados)) orc.servicosEnviados = [];
  /* 09/12/2026 (caso Rafael): com os dados essenciais todos informados o orçamento NÃO é "preliminar": sai definitivo, sem
     "ajustar com os dados do seu evento" (ele já deu) e sem voltar às perguntas extras. Lido ANTES das estimativas. */
  const completo = dadosEssenciaisCompletos(orc);

  /* 🚨 ORCAMENTO PRELIMINAR (12/11/2026, caso Leidiana / orc. 598).
     Antes, os valores de referencia (celebracao "Outros", 200 convidados, 5h)
     eram GRAVADOS na conversa: o questionario seguia como se o cliente tivesse
     respondido isso. Agora entram so durante o pedido do PDF e sao desfeitos
     logo depois; o que o cliente ja informou e usado como esta. */
  const estimados = {};
  if (!orc.celebracaoId) { orc.celebracaoId = 9; estimados.celebracaoId = true; }
  if (!orc.horas && !orc.duracao && !orc.horaInicio) { orc.horas = 5; estimados.horas = true; }
  if (!orc.convidados) { orc.convidados = 200; estimados.convidados = true; }
  const orcAntes = { horas: estimados.horas ? undefined : orc.horas, convidados: estimados.convidados ? undefined : orc.convidados };

  /* 📍 30/11/2026 (caso Gávea, 21 98384-1944): "dia 6 de dezembro, 14h as 22h na gávea". Data e horário entraram,
     mas o bairro ficou só guardado para "confirmar depois" (dadosLivres) e o preliminar saiu sem local e sem
     deslocamento. O bairro já foi conferido na tabela do PhotoMusic Pro (nome igual ao digitado): é o que o
     cliente disse, então entra igual à data e ao horário. O resumo final continua deixando corrigir. */
  await usarBairroDito(session);

  const clb   = Number(orc.celebracaoId);
  const conv  = Number(orc.convidados);
  const horas = Number(orc.horas) || 5;
  const dias  = orc.dias || 1;
  const nome  = orc.nome ? primeiroNomeComposto(orc.nome) : "";
  const saud  = saudacaoPorHora();
  const ola   = nome ? `${saud}, *${nome}*!` : `${saud}!`;

  /* 🎯 PRELIMINAR ENXUTO (12/11/2026, aprovado pelo ChatGPT): quem abandonou SEM escolher servico recebe
     3 principais (Foto Cabine, Totem Retro, Plataforma 360) + 5 combinacoes, em 4h e 5h, em vez do catalogo
     inteiro. So no job de abandono (opcoes.enxuto), so social. Quem escolheu servico segue so com o que escolheu. */
  const semListaPropria = !(Array.isArray(listaServicos) && listaServicos.length);
  const corporativo = orc.perfil === "empresa" || orc.perfil === "agencia" || (!estimados.celebracaoId && Number(orc.celebracaoId) === 8);
  const enxuto = !!opcoes.enxuto && semListaPropria && !corporativo;
  let lista = enxuto ? [...SERVICOS_ENXUTO] : (semListaPropria ? [...TODOS_SERVICOS] : listaServicos);
  let retroIncluido = false;
  // ✨ Totem Retro junto do Totem Fotografico (e da Cabine no casamento) - Mario, 13/11/2026
  if (!enxuto && !semListaPropria) {
    const comRetro = comRetroSugerido(lista, estimados.celebracaoId ? null : orc.celebracaoId);
    if (comRetro.length > lista.length) {
      console.log(`✨ ${chatId}: Totem Retrô incluído junto no envio automático (${lista.join(",")} -> ${comRetro.join(",")})`);
      lista = comRetro;
      retroIncluido = true;   // a nota vai DEPOIS da abertura, sem trocar a abertura padrao
    }
  }

  try {
    if (envioFoiInterrompido(chatId)) {
      await avisarEnvioInterrompido(chatId, orc.servicosEnviados, lista);
      return;
    }

    await sendTyping(chatId);
    await sendText(chatId, opcoes.textoAbertura || ((opcoes.direto || completo)
      ? `${ola} ❤️\n\nSegue o seu orçamento, sem compromisso. 😊`
      : `${ola} ❤️\n\nVi que a gente não terminou o seu orçamento e não quero te deixar esperando. Já te mando os valores. 😊`));
    // o que e estimativa e o deslocamento (sem a celebracao "Outros" escrita ao cliente)
    if (!completo) await sendText(chatId, notaPreliminar(Object.assign({}, orc, orcAntes), !!opcoes.textoAbertura));
    if (retroIncluido) await sendText(chatId, MSG_RETRO_SUGERIDO);

    /* 📄 ENVIO COMERCIAL (12/11/2026): PRIMEIRO o PDF e o link alternativo.
       Avaliacoes, depoimentos e videos ficam no "Quero mais detalhes". */
    const gerados = lista.filter(id => usaOrcamentoGerado(id, clb));
    gerados.forEach(id => registrarServicoEnviado(session, id));
    try {
      if (gerados.length) await enviarOrcamentoGerado(chatId, session, lista, enxuto ? { modelo: "preliminar_enxuto", situacao: completo ? "definitivo" : "preliminar" } : { situacao: completo ? "definitivo" : "preliminar" });
    } catch (e) {
      console.error("⚠️ orçamento gerado não saiu (preliminar):", e.message);
    }

    // Servico sem preco automatico nesta celebracao: a mensagem propria dele ("orcamento especial").
    const semPreco = lista.filter(id => !gerados.includes(id));
    for (let i = 0; i < semPreco.length; i++) {
      if (envioFoiInterrompido(chatId)) {
        await avisarEnvioInterrompido(chatId, orc.servicosEnviados || [], lista);
        return;
      }
      sessions[chatId]._envioMultiplo = { apenasOrcamento: true, ehUltimo: i === semPreco.length - 1, ehUltimoComMoldura: false, servicosNaLista: lista };
      try {
        await enviarOrcamentoUnificado(chatId, semPreco[i], clb, conv, horas, dias, true);
        registrarServicoEnviado(session, semPreco[i]);
      } catch (e) {
        console.error(`⚠️ falha no serviço ${semPreco[i]}:`, e.message);
      }
      await new Promise(r => setTimeout(r, 600));
    }
    delete sessions[chatId]._envioMultiplo;
  } finally {
    // desfaz as estimativas: o questionario continua com o que o CLIENTE disse
    if (estimados.celebracaoId) delete orc.celebracaoId;
    if (estimados.horas) delete orc.horas;
    if (estimados.convidados) delete orc.convidados;
  }

  if (envioFoiInterrompido(chatId)) return;
  await fecharEnvioAutomatico(chatId, session, passoOriginal, completo);
}

/** Cauda comum do envio automático (normal e direto): resumo, captura do
 *  lead e o convite para o orçamento personalizado. */
async function fecharEnvioAutomatico(chatId, session, passoOriginal, completo = false) {
  // Resumo final com TODOS os links (é o que amarra tudo pro cliente)
  try { await enviarResumoCliente(chatId, session); } catch (e) {
    console.error("⚠️ resumo não enviado:", e.message);
  }

  // Captura o lead: é o que faz o follow-up assumir daqui em diante
  try { await capturarClienteOrcamento(chatId, session); } catch (e) {
    console.error("⚠️ captura do lead falhou:", e.message);
  }

  /* 09/12/2026 (caso Rafael): dados completos = nada de "quer que eu ajuste?"; segue para a contratação. */
  // 14/12/2026: o que saiu agora foi feito SEM os dados do evento? (o preliminar generico nao conta como "ja recebeu")
  session.orcamento.enviadoSemDados = !completo && !dadosEssenciaisCompletos(session.orcamento);
  if (completo) {
    session.orcamento.preliminarEnviadoEm = Date.now();
    await seguirParaContratar(chatId, session, "Os dados do seu evento já estão no orçamento. ❤️ Se quiser ajustar alguma coisa, é só me dizer.");
    return;
  }

  // Convite para personalizar, retomando de onde parou
  /* 12/11/2026: estado proprio do PRELIMINAR. A proxima resposta do cliente
     continua o questionario de onde parou (ver "lembrete_retomar"); a proposta
     final substitui esta (ver enviarMultiplosOrcamentos). */
  session.orcamento.situacao = "preliminar";
  session.orcamento.preliminarEnviadoEm = Date.now();
  session.lembreteRetomarStep = passoOriginal;
  session.step = "lembrete_retomar";
  await sendTyping(chatId);
  await sendButtonList(
    chatId,
    "Este é um orçamento *preliminar*. Quer que eu ajuste com os dados do seu evento? É rapidinho, continuamos de onde paramos.",
    [{ id: "1", label: "Sim, quero" }, { id: "2", label: "Agora não" }]
  );
}

/**
 * Quantas parcelas no PIX o cliente tem até a data do evento.
 * Conta o MÊS ATUAL (em que ele fecha o contrato) até o mês do evento,
 * com teto de 10. Sem data informada, devolve null (mensagem genérica).
 */
/**
 * "Bom dia" / "Boa tarde" / "Boa noite" pela hora de Brasília no momento do
 * envio — que, no envio AGENDADO, é exatamente a hora marcada pelo operador.
 */
function saudacaoPorHora() {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const h = d.getHours();
  if (h >= 5 && h < 12)  return "Bom dia";
  if (h >= 12 && h < 18) return "Boa tarde";
  return "Boa noite";
}

/**
 * Quantas parcelas no PIX o cliente tem até a data do evento.
 * Conta o MÊS ATUAL (em que ele fecha o contrato) até o mês do evento,
 * com teto de 6, a mesma regra do gerador (PhotoMusic_Orcamentos::PIX_MAX_PARCELAS,
 * ver pix_parcelas()). Sem data informada, devolve null (mensagem genérica).
 *
 * 🐛 CORRIGIDO 2026-08 (Mario): desde a migração para o orçamento GERADO pelo
 * PhotoMusic Pro (9 de 9 serviços, 18/08/2026), o cartão já é 10x sem juros
 * para todo mundo e o PIX é o parcelamento de 3 a 6x pela data do evento.
 * Este teto ficou esquecido em 10 (herança do tempo dos PDFs prontos de 3x) e
 * o bot chegou a prometer PIX em 10x, quando o correto era 6x.
 */
/* Parcelas do CARTÃO. Espelha `PhotoMusic_Orcamentos::CARTAO_PARCELAS` do
   gerador: o PDF que o cliente recebe diz "em até 10x sem juros", então a
   mensagem do bot tem que dizer o mesmo número. Mudou lá, mude aqui. */
const CARTAO_PARCELAS = 10;

/* ABERTURA: seca e informativa de propósito. Aqui o cliente ainda não disse
   nada, nem o nome; o objetivo é só tirar a objeção de valor da frente antes
   das ~10 perguntas do questionário. */
const MSG_CARTAO_PARCELAS =
  `💳 *Parcelamento no Cartão*\n\n` +
  `Você pode parcelar em até *${CARTAO_PARCELAS}x sem juros* no cartão de crédito, ` +
  `sem acréscimo nenhum sobre o valor da proposta. 🙌`;

/**
 * DEPOIS DO RESUMO: mesma informação, tom de carinho (pedido do Mario,
 * 24/08/2026). Aqui ele já viu o preço, então é o momento da objeção.
 * Segue os 3 ingredientes do tom da casa: carinho + referência ao evento dele,
 * a condição como FACILITADOR (não como isca) e um convite para contar o que
 * está segurando.
 *
 * 🚨 CONVITE, NÃO PERGUNTA DIRETA: depois desta vêm o PIX, a Vantagem, o "como
 * contratar" e o menu numerado "1 - mais detalhes / 2 - mais orçamento". Uma
 * pergunta aberta aqui faria o cliente responder no meio da fila e cair no
 * menu errado, que é o tipo de colisão que já travou cliente antes.
 * 📌 Só roda em evento SOCIAL: em corporativo a decisão é de outra natureza e
 * o Mario não quis esta mensagem lá.
 */
function montarCartaoCarinho() {
  return (
    `💳 *E dá para caber no seu bolso* ❤️\n\n` +
    `A gente sabe que organizar um evento é muita coisa ao mesmo tempo, e não queremos que o valor ` +
    `fique no caminho do dia que você imaginou.\n\n` +
    `Por isso você pode dividir em até *${CARTAO_PARCELAS}x sem juros* no cartão, ` +
    `sem nenhum acréscimo sobre o valor da proposta. Assim dá para garantir a sua data com tranquilidade ` +
    `e cuidar do resto com calma. 🙌\n\n` +
    `Se tiver alguma coisa te segurando, o valor, a data ou qualquer detalhe, é só me contar. ` +
    `Sem pressa e sem compromisso, a gente vê o melhor jeito juntos. ❤️`
  );
}

function parcelasPixAteEvento(dataStr) {
  const m = String(dataStr || "").match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;

  const mesEvento = Number(m[2]);
  const anoEvento = Number(m[3]);

  const hoje = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const meses = (anoEvento - hoje.getFullYear()) * 12
              + (mesEvento - (hoje.getMonth() + 1))
              + 1; // +1 = inclui o mês atual

  if (!Number.isFinite(meses) || meses < 1) return 1;
  return Math.min(6, meses);
}

async function enviarResumoCliente(chatId, session) {
  try {
    const orc = session.orcamento || {};
    
    // Se não há serviços nem dados de celebração, não envia
    if (!orc.servicosEnviados || orc.servicosEnviados.length === 0) {
      if (!orc.nome && !orc.celebracaoId) {
        return;
      }
    }

    const linhas = [];
    linhas.push("*RESUMO DO EVENTO — ORÇAMENTO ENVIADO*\n");

    let index = 1;

    // ✅ Corrigido: usar `orc.nome` em vez de `orc.cliente`
    if (orc.nome) linhas.push(`${index++}. Nome: *${orc.nome}*`);
    // Empresa logo depois do nome: em corporativo é ela que assina a proposta.
    if (orc.empresa) linhas.push(`${index++}. Empresa: *${orc.empresa}*`);
    if (orc.email) linhas.push(`${index++}. E-mail: ${orc.email}`);
    if (orc.dataNascimento) linhas.push(`${index++}. Data de Nascimento: *${orc.dataNascimento}*`);

    if (orc.celebracaoId) {
      linhas.push(`${index++}. Celebração: *${textoCelebracao(orc)}*`);
    }
    
    if (orc.convidados) {
      linhas.push(`${index++}. Convidados: *${orc.convidados}*`);
    }
    
    // Multi-dias: mostrar cronograma por dia se disponível
    if (orc.diasDetalhes?.length) {
      linhas.push(`${index++}. Dias de Evento: *${orc.dias}*`);
      orc.diasDetalhes.forEach((d, i) => {
        linhas.push(`   📅 Dia ${i + 1}: *${d.data}* — ${d.horaInicio} às ${d.horaFim}`);
      });
    } else if (orc.datasCorporativo?.length) {
      // Mesmos horários, múltiplas datas
      linhas.push(`${index++}. Dias de Evento: *${orc.dias}*`);
      linhas.push(`   📅 Datas: *${orc.datasCorporativo.join(", ")}*`);
      if (orc.horaInicio) linhas.push(`   ⏰ Início: *${orc.horaInicio}*  Término: *${orc.horaFim || "—"}*`);
    } else {
      // 1 dia — exibição normal
      if (orc.data)      linhas.push(`${index++}. Data do Evento: *${orc.data}*`);
      if (temDoisPeriodos(orc)) {   // 14/11/2026 (orçamento 705): o operador não via o 2º horário
        linhas.push(`${index++}. Horários (2 no mesmo dia): *${textoDoisPeriodos(orc)}*`);
      } else {
        if (orc.horaInicio) linhas.push(`${index++}. Horário de Início: *${orc.horaInicio}*`);
        if (orc.horaFim)   linhas.push(`${index++}. Horário de Término: *${orc.horaFim}*`);
        if (orc.horas)     linhas.push(`${index++}. Duração: *${orc.horas} horas*`);
        if (orc.horarioEvento) linhas.push(`   🕒 Horário do EVENTO: ${orc.horarioEvento.inicio} às ${orc.horarioEvento.fim} (cliente quer o serviço só no período acima)`);
      }
    }

    // ✅ Corrigido: usar `orc.local` (já estava correto)
    if (orc.local) linhas.push(`${index++}. Local do Evento: *${orc.local}*`);
    if (orc.origemLead) linhas.push(`${index++}. Onde nos encontrou: *${orc.origemLead}*`);
    
    // ✅ Corrigido: usar `orc.detalhes` em vez de `orc.observacoes`
    if (orc.detalhes) linhas.push(`${index++}. Detalhes do Evento: *${orc.detalhes}*`);

    // 🎯 MOSTRAR SERVIÇOS ENVIADOS COM LINKS DOS ORÇAMENTOS
    const servicosMap = {
      1: "Foto Cabine",
      2: "Totem Fotográfico",
      3: "Plataforma 360",
      4: "Foto Paparazzi Digital",
      5: "Foto Lembrança",
      6: "Cobertura Fotográfica",
      7: "Som Completo com DJ",
      8: "Iluminação para Pista de Dança",
      13: "Totem Retrô"
    };

    const linksOrcamento = orc.linksOrcamento || {};
    const servicosIds = orc.servicosEnviados || [];

    if (servicosIds.length > 0) {
      /* 🚨 "ORCADO", nao "CONTRATADO" (Mario, 14/10/2026). Este resumo sai
         quando o cliente PEDE o orcamento - nada foi fechado ainda. Dizer
         "contratado" num resumo que vai para o operador faz parecer venda
         fechada, e e a diferenca entre um lead em negociacao e um evento
         confirmado na agenda. */
      linhas.push(`\n${index++}. Serviço(s) orçado(s):`);
      /* 🚨 AGRUPA OS SERVIÇOS QUE DIVIDEM O MESMO PDF (18/08/2026).
         Desde que o orçamento virou 1 PDF para N serviços, o MESMO link fica
         gravado em `linksOrcamento` para cada id, e o resumo repetia o arquivo
         uma vez por serviço: "Totem Retrô 🔗 link" e "Plataforma 360 🔗 link".
         O cliente lê como se fossem 2 propostas. Agora sai
         "Totem Retrô e Plataforma 360 🔗 link": uma linha por ARQUIVO.
         Serviço sem link fica em linha própria, sem inventar arquivo. */
      const porLink = new Map();
      const semLink = [];

      for (const id of servicosIds) {
        const nome = servicosMap[id];
        if (!nome) continue;
        const link = linksOrcamento[id];
        if (!link) { semLink.push(nome); continue; }
        if (!porLink.has(link)) porLink.set(link, []);
        porLink.get(link).push(nome);
      }

      // "A", "A e B", "A, B e C": o "e" antes do último, como se fala.
      const juntarNomes = (ns) => ns.length <= 1
        ? (ns[0] || "")
        : ns.slice(0, -1).join(", ") + " e " + ns[ns.length - 1];

      for (const [link, nomes] of porLink) {
        linhas.push(`   • *${juntarNomes(nomes)}*`);
        linhas.push(`     🔗 ${link}`);
      }
      for (const nome of semLink) {
        linhas.push(`   • *${nome}*`);
      }
    }

    // Contagem de serviços p/ a Vantagem (regra do Mario):
    // Grupo Foto (Cabine 1, Totem 2, Paparazzi 4, Foto Lembrança 5) conta como 1
    // serviço só (o cliente escolhe apenas um deles). Iluminação (8) é add-on/
    // brinde (vai junto do Som/DJ) e NÃO conta na contagem.
    const SERVICOS_SIMILARES = [1, 2, 4, 5];
    const ID_ILUMINACAO = 8;
    const distintos = new Set(
      servicosIds
        .filter(id => id !== ID_ILUMINACAO)
        .map(id => (SERVICOS_SIMILARES.includes(id) ? "similar" : id))
    );
    const nServicos = distintos.size;

    // 🚗 Deslocamento — após todos os serviços
    if (orc.deslocamento?.gratis) {
      linhas.push(
        "\n🚗 *Deslocamento GRÁTIS!* 🎉\n" +
        `Este mês estamos com uma *condição super especial* para eventos em *${orc.deslocamento.cidade}*: ` +
        "o deslocamento está saindo *Grátis*!"
      );
    } else if (orc.deslocamento?.estimado && orc.deslocamento?.valor > 0) {
      // Cidade sem valor na tabela: valor calculado por distância (Google Maps).
      // O cliente NÃO sabe da composição (nem que o de longe inclui hospedagem);
      // recebe um valor aproximado, confirmado no fechamento.
      const valorFmt = Number(orc.deslocamento.valor)
        .toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const ondeFmt = orc.deslocamento.cidade || orc.deslocamento.bairro || "o local informado";
      linhas.push(
        "\n🚗 *Deslocamento*\n" +
        `Para *${ondeFmt}*, o deslocamento fica em torno de *R$ ${valorFmt}*.\n` +
        "É um valor aproximado, a gente confirma certinho no fechamento do seu orçamento! 😊"
      );
    } else if (orc.deslocamento?.valor != null && !isNaN(orc.deslocamento.valor) && orc.deslocamento.valor > 0) {
      const valorFmt = Number(orc.deslocamento.valor)
        .toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      /* Vários dias: a equipe vai e volta TODO dia (sem hospedagem), então o
         deslocamento se repete. O orçamento gerado já cobra assim (13/10/2026). */
      const _diasDesl = Number(orc.dias) || 1;
      const _totalDesl = Number(orc.deslocamento.valor) * _diasDesl;
      const _porDia = _diasDesl > 1
        ? ` por dia (*${_diasDesl} dias* = *R$ ${_totalDesl.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}*, ida e volta em cada dia)`
        : "";
      linhas.push(
        "\n🚗 *Deslocamento*\n" +
        `Deslocamento para *${orc.deslocamento.bairro} — ${orc.deslocamento.cidade}*: ` +
        `Custo do Pacote Escolhido + *R$ ${valorFmt}*${_porDia}`
      );
    } else {
      linhas.push(
        "\n🚗 *Observação importante sobre deslocamento*\n" +
        "O custo de deslocamento *não está incluso* neste orçamento.\n" +
        "Ele será calculado e enviado posteriormente de acordo com o local informado."
      );
    }

    // 🎁 A Vantagem Exclusiva saiu daqui: agora vai como MENSAGEM SEPARADA,
    // logo depois do resumo, e em TODOS os orçamentos (ver mais abaixo).

    // Multi-dia: nota de orçamento personalizado em preparo
    if ((orc.dias || 1) > 1 && (orc.diasDetalhes?.length || orc.datasCorporativo?.length) && !orc.orcamentoAutomatico) {
      linhas.push(
        "\n📋 *Orçamento:*\n" +
        "Nossa equipe está analisando os detalhes de cada dia e enviará o orçamento *personalizado e completo* em breve.\n" +
        "⏱️ *Prazo estimado:* até *24 horas úteis.*"
      );
    }

    linhas.push(`\n${index++}. Origem: *PhotoMusic Produções*`);
    linhas.push(`${index++}. Enviado em: *${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}*`);

    await sendTyping(chatId);
    await sendText(chatId, linhas.join("\n"));

    // 💠 PARCELAMENTO NO PIX — mensagem separada, em destaque, logo após o
    // resumo. Vale para social e "outros"; NÃO vai em evento corporativo.
    // Quando o cliente já informou a data, dizemos quantas parcelas ele tem
    // de fato (do mês atual até o mês do evento, teto de 6).
    if (Number(orc.celebracaoId) !== 8) {

      /* 💳 CARTÃO ANTES DO PIX (Mario, 24/08/2026).
         🚨 A informação do cartão tinha SUMIDO do bot: ela morava dentro da
         "Vantagem exclusiva", que oferecia 6x/9x como prêmio por fechar 2 ou 3
         serviços. Quando o orçamento gerado passou a dar 10x para todo mundo,
         aquela oferta virou pior que o padrão e foi removida - mas ninguém pôs
         o 10x em outro lugar, e o cliente ficou sem saber do cartão.
         Vem ANTES do PIX porque é a condição mais forte e vale para qualquer
         data; o PIX depende de quantos meses faltam para o evento. */
      await new Promise(r => setTimeout(r, 600));
      await sendTyping(chatId);
      await sendText(chatId, montarCartaoCarinho());

      const nParc = parcelasPixAteEvento(orc.data);
      const txtPix = nParc
        ? `💠 *Parcelamento no PIX*\n\n` +
          `Você pode dividir o valor no PIX *até a data do seu evento*, em até *6x*.\n\n` +
          `Como o seu evento é em *${orc.data}*, dá para parcelar em até *${nParc}x no PIX*. 🙌`
        : `💠 *Parcelamento no PIX*\n\n` +
          `Você pode dividir o valor no PIX *até a data do seu evento*, em até *6x*. 🙌\n\n` +
          `Me conta a data que eu já te digo em quantas vezes dá para parcelar.`;

      await new Promise(r => setTimeout(r, 600));
      await sendTyping(chatId);
      await sendText(chatId, txtPix);
    }

    // 🎁 Vantagem Exclusiva — mensagem SEPARADA, logo após o resumo, em TODOS
    // os orçamentos (mesmo com 1 serviço, como isca p/ incluir mais um).
    await new Promise(r => setTimeout(r, 600));
    await sendTyping(chatId);
    await sendText(chatId, montarVantagemExclusiva(nServicos, orc.deslocamento));

    // 📝 Como contratar (informação de contratação, sempre após o resumo)
    await new Promise(r => setTimeout(r, 600));
    await sendTyping(chatId);
    await sendText(chatId, MSG_COMO_CONTRATAR);

  } catch (erro) {
    console.error("Erro ao enviar resumo para o cliente:", erro);
  }
}

// 🎁 Vantagem Exclusiva — enviada como mensagem própria, após o resumo, em TODOS
// os orçamentos. R$ 200 de desconto a partir do 2º serviço (quando há 2+).
//
// 🚨 O VALOR TEM QUE SER O MESMO DO PDF. Quem manda é a constante
// COMBO_DESCONTO do PhotoMusic Pro (includes/orcamentos/class-photomusic-
// orcamentos.php), que passou de 100 para 200 em 14/09/2026. Este texto é
// escrito à mão aqui: mexeu lá, mexa aqui, senão o WhatsApp promete metade do
// que o PDF concede.
//
// 🐛 CORRIGIDO 2026-08 (Mario): a escada antiga oferecia "6x/9x sem juros no
// cartão" como se fosse exclusividade de quem fechasse 2 ou 3 serviços. Desde
// a migração para o orçamento GERADO pelo PhotoMusic Pro (18/08/2026), o
// cartão já é *10x sem juros* para QUALQUER orçamento, com 1 serviço só.
// Oferecer 6x/9x como "vantagem exclusiva" virou pior que o padrão e perdeu o
// sentido — a vantagem real de fechar 2+ serviços é só o desconto em R$.
function montarVantagemExclusiva(nServicos, deslocamento) {
  const gratis = !!(deslocamento && deslocamento.gratis);
  const fimDesloc = gratis
    ? ", e o seu deslocamento continua *totalmente grátis*! 🚗🎉"
    : "!";

  let corpo;
  if (nServicos >= 2) {
    corpo =
      "Contratando *2 ou mais serviços*, você garante *R$ 200,00 de desconto* " +
      "a partir do segundo serviço";
  } else {
    // 1 serviço — isca p/ o cliente incluir mais um
    corpo =
      "Incluindo *mais um serviço*, você garante *R$ 200,00 de desconto* a partir do segundo";
  }

  return "🎁 *Vantagem exclusiva!*\n" + corpo + fimDesloc;
}

// Texto padrão "como contratar" — usado no WhatsApp (resumo) e no e-mail do orçamento.
const MSG_COMO_CONTRATAR =
  "📝 *Para contratar nossos serviços*, é só nos enviar:\n\n" +
  "• O(s) *serviço(s)* desejado(s)\n" +
  "• O *pacote* e o *tempo* de cada serviço\n" +
  "• A *forma de pagamento*\n\n" +
  "Com essas informações, enviamos o *link do formulário* já com os seus dados para gerar o contrato. " +
  "Todo o processo de assinatura é *100% digital*, feito aqui no nosso sistema. ✍️";

// ======================================================
// RESUMO PARA O OPERADOR (APÓS ENVIO MANUAL)
// ======================================================
async function enviarResumoOperador(chatIdCliente, session, quemEnviou = "") {
  try {
    const orc = session.orcamento || {};

    const linhas = [];
    linhas.push("📊 *RESUMO DO ENVIO MANUAL*\n");

    if (quemEnviou) linhas.push(`- Comando enviado por: *${quemEnviou}*`);
    linhas.push(`- Cliente: *${chatIdCliente}*`);
    
    if (orc.celebracaoId) {
      linhas.push(`- Celebração: *${textoCelebracao(orc)}*`);
    }

    if (orc.empresa) linhas.push(`- Empresa: *${orc.empresa}*`);

    if (orc.convidados) {
      linhas.push(`- Convidados: *${orc.convidados}*`);
    }
    
    if (orc.horas) linhas.push(`- Tempo do evento: *${orc.horas} horas*`);

    if (orc.dias && orc.dias > 1) {
      linhas.push(`- Dias: *${orc.dias}*`);
    }

    if (orc.local) linhas.push(`- Local: *${orc.local}*`);
    if (orc.deslocamento?.gratis) {
      linhas.push(`- Deslocamento: *GRÁTIS — promoção* (${orc.deslocamento.cidade})`);
    } else if (orc.deslocamento?.valor != null && orc.deslocamento.valor > 0) {
      const valorDesloc = Number(orc.deslocamento.valor)
        .toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      linhas.push(`- Deslocamento: *R$ ${valorDesloc}* (${orc.deslocamento.bairro}/${orc.deslocamento.cidade})`);
    }

    const servicos = (orc.servicosEnviados || [])
      .map(id => ({
        1: "Foto Cabine",
        2: "Totem Fotográfico",
        3: "Plataforma 360",
        4: "Paparazzi",
        5: "Foto Lembrança",
        6: "Cobertura Fotográfica",
        7: "Som DJ",
        8: "Iluminação",
        13: "Totem Retrô"
      }[id]))
      .filter(Boolean)
      .join(", ");

    if (servicos) {
      linhas.push(`- Serviço(s): *${servicos}*`);
    }

    linhas.push(`- Enviado em: *${new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}*`);

    await sendTyping(OPERADOR_TELEFONE_ID);
    await sendText(OPERADOR_TELEFONE_ID, linhas.join("\n"));

  } catch (erro) {
    console.error("Erro ao enviar resumo para o operador:", erro);
  }
}


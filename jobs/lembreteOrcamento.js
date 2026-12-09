// jobs/lembreteOrcamento.js — Lembrete de orçamento ABANDONADO no meio
// ---------------------------------------------------------------------
// Quando o cliente começa a pedir um orçamento e PARA no meio das
// perguntas (ex.: parou no "horário de término"), ele nunca finaliza e a
// gente perde o contato. Este job varre as sessões, encontra quem travou
// num passo de coleta do orçamento e manda lembretes para motivar a voltar.
//
// Cadência (2026-08-05, medida desde a ÚLTIMA mensagem do cliente):
//   30min → lembrete carinhoso ("vi que paramos no meio")
//   1h    → ENTREGA todos os orçamentos + pergunta se quer personalizar,
//           e ENCERRA o lembrete. Daí em diante quem age é o follow-up
//           (jobs/followupLeads.js), que começa após o orçamento enviado.
// A régua antiga (2h → 24h → 72h → 96h) demorava dias para entregar preço,
// que é justamente o que o cliente veio buscar.
//
// ESPAÇAMENTO MÍNIMO (GAP_MIN ~20min): evita que os dois saiam colados quando
// o de 30min fica represado pela janela da noite e só sai às 7h.
//
// CORTE POR DATA DO EVENTO (se o cliente já informou a data): a última msg sai
// até ~2 dias antes do evento. A <=3 dias, a última chamada é antecipada; a <=2
// dias, para de incomodar o cliente e avisa o operador; evento já passado encerra.
//
// Regras: NUNCA envia entre 20h e 7h (Brasília); respeita a pausa especial;
// cada estágio sai só uma vez; se o cliente avança de pergunta, o ciclo de
// lembretes reinicia naquele novo passo; sessões com mais de 7 dias de
// inatividade são ignoradas (velhas demais).

const { primeiroNomeComposto } = require("../utils/nomeProprio.js");   // 30/11: nome composto (Ana Paula)
const cron = require("node-cron");
const { esperaEntreEnvios } = require("../utils/intervaloEnvio.js");
const { sendText, sendButtonList, estaPausadoEspecial, estaPausado } = require("../utils/index.js");
const { sessions } = require("../utils/sessions");
const { recebeuComemorativa } = require("../utils/carinho.js");
const { contatoDeEventoRecente } = require("../utils/contatoEvento.js");   // 09/12/2026: caso Paloma
const { dadosEssenciaisCompletos, dispensarPerguntasExtras, PASSOS_PERGUNTAS_EXTRAS } = require("../utils/orcamentoCompleto.js");   // 09/12/2026: orçamento completo e entregue não é abandono

const TIMEZONE = "America/Sao_Paulo";

// Operador que recebe o aviso de lead parado (mesmo número usado no index.js)
const OPERADOR_TELEFONE_ID = "5521964428172@c.us";

// Limiares (ms)
const DIA    = 24 * 60 * 60 * 1000;
// RÉGUA NOVA (2026-08-05, pedido do Mario): 30min = lembrete carinhoso;
// 1h = manda TODOS os orçamentos e ENCERRA o lembrete. Depois disso quem
// segue é o follow-up (followupLeads), que começa após o orçamento enviado.
// Antes era 2h → 24h → 72h → 96h(operador), régua longa demais: o cliente
// ficava dias sem receber preço, que é o que ele veio buscar.
const H30M   = 30 * 60 * 1000;
const H1H    = 60 * 60 * 1000;
const H_MAX  = 7  * DIA; // > 7 dias parado = ignora (sessão velha)

// Espaçamento mínimo ENTRE lembretes enviados ao mesmo cliente. Sem isso, se
// o lembrete de 2h "vence" de madrugada e só sai às 7h, o de 24h (medido desde
// a última msg do cliente) vence poucas horas depois e os dois saem colados —
// parece chato. Com este intervalo, o 2º só sai ~1 dia após o 1º (na prática,
// o de 2h vira "manhã seguinte" e o de 24h vira ~48h). O de 72h segue no 72h.
// Com a régua curta (30min → 1h) o espaçamento vira ~20 MINUTOS: só evita que
// os dois saiam colados quando o 1º ficou represado pela janela da noite.
const GAP_MIN = 20 * 60 * 1000;

// Corte por proximidade do evento: a ÚLTIMA mensagem deve sair até 2 dias antes
// do evento — depois disso o cliente (e a gente) precisa de tempo para organizar.
// Se faltam <= 3 dias e ainda não enviamos a última chamada, antecipamos ela;
// dentro de 2 dias do evento, paramos com o cliente e avisamos o operador.
const CORTE_DIAS_ANTES   = 2; // não enviar lembrete ao cliente nos 2 dias finais
const ANTECIPA_DIAS_ANTES = 3; // a <=3 dias do evento, dispara a última chamada já

// Passos de COLETA do orçamento (antes da entrega dos valores). Quem está
// aqui e ficou em silêncio é um abandono recuperável.
const PASSOS_QUESTIONARIO = new Set([
  "orcamento_nome", "orcamento_nome_confirmar",
  // 🚨 Passos novos (12/11/2026): perfil (festa/empresa/agência) e "cliente que
  // volta" confirmando os dados. Entram AQUI na hora em que nascem (lição de 15/08).
  "orcamento_perfil", "orcamento_reuso", "orcamento_data_confirmar", "orcamento_bairro_confirmar", "orcamento_completar",
  // 13/11/2026 (NAZ): confirmar os convidados ditos antes e escolher entre os 3 servicos da tirinha.
  "orcamento_convidados_confirmar", "escolher_tirinha",
  // 13/11/2026 (caso Gabriela, 3h parada): a confirmacao "Solicitar um orcamento? 1 - Sim" ficou fora da regua.
  // So conta quando a opcao pendente e a 1 (orcamento); ver o filtro no laco.
  "confirmar_opcao_menu",
  // 13/11/2026 (Mario): "quantos anos sua filha vai completar?"
  "orcamento_celebracao_idade",
  // 🚨 Passos novos (22/10/2026): os serviços agora são escolhidos LOGO DEPOIS
  // do nome, e a cidade ganhou uma confirmação. Entram aqui na mesma hora em
  // que nascem (a lição de 15/08).
  "orcamento_servicos_previa", "orcamento_servicos_confirmar",
  "orcamento_cidade_confirmar",
  "orcamento_celebracao", "orcamento_celebracao_outros",
  // 🚨 Passo novo (19/08/2026): só aparece no corporativo, mas quem para nele
  // abandona o orçamento igual. Ver a lição de 15/08, quando 2 clientes reais
  // ficaram sem receber porque o passo novo não entrou nesta lista.
  "orcamento_empresa",
  "orcamento_convidados", "orcamento_dias",
  "orcamento_horarios_iguais", "orcamento_datas_multiplas",
  "orcamento_dia_data", "orcamento_dia_hora_inicio", "orcamento_dia_hora_fim",
  "orcamento_data", "orcamento_hora_inicio", "orcamento_hora_fim",
  // 🚨 Passos novos (13/10/2026), so no corporativo: dois horarios no
  // mesmo dia. Entram AQUI na mesma hora em que nascem - foi esquecer
  // isto que deixou 2 clientes reais sem lembrete e sem orcamento em
  // 15/08, e o passo `orcamento_empresa` repetiu o erro depois.
  "orcamento_2_periodos", "orcamento_periodo2_inicio", "orcamento_periodo2_fim",
  "orcamento_periodo_servico", "orcamento_periodo_servico_horario", "orcamento_periodo_servico_fim",   // 14/11/2026
  "orcamento_bodas_anos", "orcamento_aniv_info", "orcamento_aniv_confirma",   // 14/11/2026: acolhimento (lead não some)
  "orcamento_bairro", "orcamento_cidade", "orcamento_salao",
  "orcamento_onde_encontrou", "orcamento_detalhes", "orcamento_detalhes_texto",
  // Etapas opcionais finais (e-mail/nascimento): o orçamento só é ENTREGUE depois
  // delas, então quem para aqui também abandona o orçamento (caso Rayane 2026-06-26).
  // Desde 2026-07-15 cada uma tem 2 passos: a pergunta Sim/Não (_opcional) e a
  // coleta do dado (_valor). Os dois abandonam igual.
  "coletar_email_opcional", "coletar_nascimento_opcional",
  "coletar_email_valor", "coletar_nascimento_valor",
  // Reta final: revisar os dados (confirmar) e ESCOLHER OS SERVIÇOS. O orçamento
  // só sai DEPOIS de escolher o serviço, então quem para aqui também abandonou
  // sem receber nada (caso real 28/06). OBS: orcamento_escolher_servico é
  // reaproveitado no "deseja mais serviços?" — nesse caso o cliente JÁ recebeu um
  // orçamento; a guarda em executar...() ignora esse reuso (não é abandono).
  "orcamento_confirmar", "orcamento_escolher_servico",
  // 🚨 FLUXO DE CORREÇÃO (2026-08-15): o cliente pede "corrigir algo" na
  // confirmação e some no meio. Estes 2 passos estavam FORA da lista, então
  // o job ignorava esses leads por completo — nem lembrete, nem orçamento.
  // Foi o que travou 2 clientes reais.
  "orcamento_corrigir_escolher", "orcamento_corrigir_valor"
]);

// Passo do MENU INICIAL: cliente recebeu as boas-vindas (1-7 opções) e não
// respondeu nada. Sem lembrete aqui o lead simplesmente some logo na entrada
// do funil, antes mesmo de começar um orçamento (caso Heciomar/Susteiner,
// 2026-07-07: reunião não avançava porque ele nunca respondia ao menu).
const PASSO_MENU_INICIAL = "aguardando_opcao";
PASSOS_QUESTIONARIO.add(PASSO_MENU_INICIAL);

/* ======================================================
   🚨 A LISTA DE SERVIÇOS NUNCA É ESCRITA À MÃO AQUI
   ======================================================
   Caso real (cliente Monique, 13/09/2026): ela parou na escolha do serviço e o
   lembrete de 1h mandou uma lista VELHA, de antes da renumeração de 17/08. Não
   foi só o Totem Retrô faltando: os números saíram DESLOCADOS. O lembrete dizia
   "1 - Foto Cabine", mas quem digita 1 recebe o Totem Retrô, e a Foto Cabine,
   que é o carro-chefe, nem aparecia na lista (ela é o 0).

   Ou seja: o cliente pediria Foto Cabine e receberia outro serviço, calado.

   A lista agora sai de `linhasMenuServicos(TODOS_SERVICOS)`, a mesma função do
   menu de verdade. `require` preguiçoso porque o index.js requer este arquivo
   de volta (é o mesmo motivo do require lá embaixo, em `enviarOrcamentosAutomaticos`). */
function textoEscolherServico() {
  const { linhasMenuServicos, TODOS_SERVICOS } = require("../index.js");
  return (
    "Falta só escolher os serviços que deseja orçamento " +
    "(para mais de um, digite os números juntos ou separados por vírgula, ex: *035* ou *0,3,5*):\n\n" +
    linhasMenuServicos(TODOS_SERVICOS)
  );
}

// Pergunta amigável por passo (usada se a sessão não guardou o texto exato)
const PERGUNTA_POR_PASSO = {
  "orcamento_nome": "Qual o seu nome?",
  "orcamento_nome_confirmar": "Só confirmando: o seu nome está correto? (1 - Sim / 2 - Não)",
  "orcamento_perfil": "O orçamento é para quem? (1 - Festa ou evento pessoal / 2 - Empresa / 3 - Agência de eventos)",
  "orcamento_data_confirmar": "A data que você comentou está certa? (1 - Sim, é essa / 2 - Outra data)",
  "orcamento_convidados_confirmar": "A quantidade de convidados que você comentou está certa? (1 - Sim, isso / 2 - Outro número)",
  "escolher_tirinha": "Qual serviço da foto tirinha você quer orçar? (1 - Foto Cabine / 2 - Totem Fotográfico / 3 - Totem Retrô / 4 - Todos)",
  "confirmar_opcao_menu": "Vamos montar o seu orçamento? (1 - Sim, é isso / 2 - Quero outra opção)",
  "orcamento_celebracao_idade": "Quantos anos vai completar quem faz aniversário? (Digite só o número)",
  "orcamento_bairro_confirmar": "O bairro que você comentou está certo? (1 - Sim, é aí / 2 - Outro bairro)",
  "orcamento_reuso": "Posso usar os dados da última vez? (1 - Sim, usar / 2 - Corrigir dados)",
  "orcamento_servicos_confirmar": "Os serviços que você escolheu estão certos? (1 - Sim, é isso / 2 - Trocar serviço / 3 - Adicionar outro serviço / 4 - Remover um serviço)",
  "orcamento_cidade_confirmar": "A cidade do evento está certa? (1 - Sim, é isso / 2 - É em outra cidade)",
  "orcamento_celebracao": "O que você vai celebrar?",
  "orcamento_celebracao_outros": "O que você vai celebrar?",
  "orcamento_empresa": "Qual o nome da empresa?",
  "orcamento_convidados": "Quantos convidados?",
  "orcamento_dias": "Quantos dias de evento?",
  "orcamento_horarios_iguais": "Os horários são iguais em todos os dias? (1 - Sim / 2 - Não)",
  "orcamento_datas_multiplas": "Quais são as datas do evento?",
  "orcamento_dia_data": "Qual a data desse dia do evento?",
  "orcamento_dia_hora_inicio": "Qual o horário de início?",
  "orcamento_dia_hora_fim": "Qual o horário de término?",
  "orcamento_data": "Qual a data do evento? (Ex: 01/02/2026)",
  "orcamento_hora_inicio": "Qual o horário de início? (Ex: 18:00 ou 18h)",
  "orcamento_hora_fim": "Qual o horário de término? (Ex: 23:00 ou 23h)",
  "orcamento_bairro": "Em qual bairro será o evento?",
  "orcamento_cidade": "Em qual cidade será o evento?",
  "orcamento_salao": "Qual o nome do salão/local? (ou digite *pular*)",
  "orcamento_onde_encontrou": "Só uma curiosidade: como você nos conheceu?",
  "orcamento_detalhes": "Quer adicionar algum detalhe sobre o evento? (1 - Sim / 2 - Não)",
  "orcamento_detalhes_texto": "Pode me contar os detalhes do seu evento.",
  "coletar_email_opcional": "Falta pouco para finalizar seu orçamento! Deseja informar seu *e-mail* para receber o orçamento em PDF também?\n*1* - Sim\n*2* - Não",
  "coletar_email_valor": "Falta pouco para finalizar seu orçamento! Qual o seu *e-mail*?",
  // 26/11/2026: mesmo texto aprovado da pergunta dos parabens (a prova grava esse texto)
  "coletar_nascimento_opcional": "Falta pouco para finalizar seu orçamento! 😊\n\n🎂 Podemos lembrar de você em uma data especial?\n\nVocê gostaria de receber uma mensagem de feliz aniversário da PhotoMusic Produções pelo WhatsApp?\n\nÉ totalmente opcional e você pode cancelar a qualquer momento respondendo SAIR.\n*1* - Sim, quero receber! 🥰\n*2* - Não, obrigado(a)",
  "coletar_nascimento_valor": "Falta pouco para finalizar seu orçamento! Sua data de nascimento (ex: 01/02/1985).",
  "orcamento_confirmar": "Faltou só revisar os dados e confirmar pra eu enviar o orçamento. Está tudo certo?\n*1* - Sim, quero o orçamento\n*2* - Corrigir algo",
  // Sai da função acima, nunca escrito à mão. Ver o caso Monique (13/09/2026).
  get "orcamento_escolher_servico"() { return textoEscolherServico(); },
  get "orcamento_servicos_previa"() { return textoEscolherServico(); }
};

// Descrição curta do passo para o aviso do operador
const DESCRICAO_PASSO = {
  "orcamento_nome": "nome", "orcamento_nome_confirmar": "confirmar nome",
  "orcamento_perfil": "tipo de cliente (festa, empresa ou agência)", "orcamento_reuso": "confirmar os dados da última vez",
  "orcamento_data_confirmar": "confirmar a data", "orcamento_bairro_confirmar": "confirmar o bairro", "orcamento_completar": "completar os dados do evento",
  "orcamento_convidados_confirmar": "confirmar os convidados", "escolher_tirinha": "escolher o serviço da tirinha",
  "confirmar_opcao_menu": "confirmar que quer o orçamento (opção 1 do menu)",
  "orcamento_celebracao_idade": "idade de quem faz aniversário",
  "orcamento_servicos_previa": "escolher os serviços de interesse",
  "orcamento_servicos_confirmar": "confirmar os serviços escolhidos",
  "orcamento_cidade_confirmar": "confirmar a cidade",
  "orcamento_celebracao": "tipo de celebração", "orcamento_celebracao_outros": "tipo de celebração",
  "orcamento_convidados": "nº de convidados", "orcamento_dias": "nº de dias",
  "orcamento_horarios_iguais": "horários iguais?", "orcamento_datas_multiplas": "datas",
  "orcamento_dia_data": "data do dia", "orcamento_dia_hora_inicio": "horário de início",
  "orcamento_dia_hora_fim": "horário de término",
  "orcamento_data": "data do evento", "orcamento_hora_inicio": "horário de início",
  "orcamento_hora_fim": "horário de término",
  "orcamento_bairro": "bairro", "orcamento_cidade": "cidade", "orcamento_salao": "salão/local",
  "orcamento_onde_encontrou": "como nos conheceu", "orcamento_detalhes": "detalhes do evento",
  "orcamento_detalhes_texto": "detalhes do evento",
  "coletar_email_opcional": "e-mail: quer informar? (opcional, falta finalizar)",
  "coletar_email_valor": "e-mail (opcional, falta finalizar)",
  "coletar_nascimento_opcional": "nascimento: quer informar? (opcional, falta finalizar)",
  "coletar_nascimento_valor": "nascimento (opcional, falta finalizar)",
  "orcamento_confirmar": "confirmar os dados", "orcamento_escolher_servico": "escolher os serviços",
  "aguardando_opcao": "escolher a opção do menu inicial (nem começou o orçamento)"
};

function horaSaoPaulo() {
  const fmt = new Intl.DateTimeFormat("pt-BR", { timeZone: TIMEZONE, hour: "2-digit", hour12: false });
  return parseInt(fmt.format(new Date()), 10);
}

/* Janela de envio automático. 🚨 Ia até 19h59 e isso escondia um caso comum:
   quem escreve no comecinho da noite. Cliente de 04/09/2026 chegou às 19:56;
   o empurrão venceria 20:26 e os orçamentos 20:56, os dois na faixa bloqueada,
   e ela só receberia tudo às 7h do dia seguinte. Nada se perdia, mas o lead
   esfriava a noite inteira. Mario decidiu (04/09/2026) esticar para 22h.
   🕙 05/09/2026, Mario: o começo saiu das 7h para as **10h**. Às 7h a
   mensagem chega antes de a pessoa estar olhando o celular, some no meio das
   notificações da manhã e vira "lida sem resposta". Vale para TODOS os envios
   automáticos, não só este.
   O parâmetro `hora` existe para o banco de medição; em produção ninguém
   passa nada e vale a hora de São Paulo. */
const JANELA_INICIO = 10;  // primeira hora permitida
const JANELA_FIM    = 22;  // primeira hora BLOQUEADA (permite até 21h59)

function dentroDaJanela(hora = horaSaoPaulo()) {
  return hora >= JANELA_INICIO && hora < JANELA_FIM;
}

// Lê a data do evento da sessão ("DD/MM/AAAA" em orcamento.data) → Date 00:00,
// ou null se não informada/!inválida. (orcamento.data é sempre o 1º dia, mesmo
// em eventos de vários dias.)
function dataEvento(s) {
  const str = s.orcamento && s.orcamento.data;
  if (!str) return null;
  const m = String(str).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const d = new Date(`${m[3]}-${m[2]}-${m[1]}T00:00:00`);
  return isNaN(d.getTime()) ? null : d;
}

function perguntaPendente(s) {
  // A pergunta CANÔNICA do passo atual tem prioridade: o campo guardado
  // (ultimaPerguntaNaoRespondida) podia ficar DESATUALIZADO e reenviar uma pergunta
  // que o cliente já respondeu (caso Rayane: parou no e-mail, lembrete mandava o salão).
  return PERGUNTA_POR_PASSO[s.step]
    || (s.ultimaPerguntaNaoRespondida && String(s.ultimaPerguntaNaoRespondida).trim())
    || null;
}

// ======================================================
// QUANTAS PERGUNTAS AINDA FALTAM (honestidade na comunicação)
// ------------------------------------------------------
// Problema real (relatado pelo Mario em 22/07/2026): os lembretes diziam
// "falta só uma coisinha" / "essa última pergunta" mesmo quando ainda faltavam
// 9 perguntas. O cliente respondia esperando o orçamento, vinha OUTRA pergunta,
// ele se sentia enganado e parava de responder (caso Ana Caroline, 17-20/07).
// Agora só dizemos "falta pouco" quando é VERDADE; caso contrário avisamos que
// são mais algumas perguntas, sem prometer o orçamento na resposta seguinte.
// ======================================================
const ORDEM_PASSOS = [
  "orcamento_nome",
  "orcamento_nome_confirmar",
  "orcamento_perfil",
  "orcamento_reuso",
  "orcamento_servicos_previa",
  "orcamento_servicos_confirmar",
  "orcamento_celebracao",
  "orcamento_celebracao_outros",
  "orcamento_convidados",
  "orcamento_dias",
  "orcamento_horarios_iguais",
  "orcamento_datas_multiplas",
  "orcamento_dia_data",
  "orcamento_dia_hora_inicio",
  "orcamento_dia_hora_fim",
  "orcamento_data",
  "orcamento_hora_inicio",
  "orcamento_hora_fim",
  "orcamento_bairro",
  "orcamento_cidade",
  "orcamento_cidade_confirmar",
  "orcamento_salao",
  "orcamento_onde_encontrou",
  "orcamento_detalhes",
  "orcamento_detalhes_texto",
  "coletar_email_opcional",
  "coletar_email_valor",
  "coletar_nascimento_opcional",
  "coletar_nascimento_valor",
  "orcamento_confirmar",
  "orcamento_escolher_servico"
];

// Nº de perguntas que ainda faltam (inclui a atual). null = passo desconhecido.
function passosRestantes(step) {
  const i = ORDEM_PASSOS.indexOf(step);
  return i === -1 ? null : (ORDEM_PASSOS.length - i);
}

// Frase honesta sobre o que falta. Só promete "falta pouco" quando falta pouco.
function textoDoQueFalta(step) {
  const n = passosRestantes(step);
  if (n === null) return "a gente continua de onde parou";
  if (n <= 1)     return "falta *só essa última pergunta*";
  if (n <= 3)     return `faltam *só mais ${n} perguntinhas*`;
  return "são mais *algumas perguntas rápidas* (leva menos de 2 minutos)";
}

// Lembrete de quem PAROU NO MENU INICIAL (nunca respondeu 1-7). Título/gancho
// na 1ª linha (aparece no preview da lista de conversas do WhatsApp) para
// motivar o cliente a abrir a mensagem — pedido da Adriana, 2026-07-07.
function montarMensagemMenu(devido) {
  switch (devido) {
    case 1: // 2h
      return (
        `*🎁 Vamos montar o seu orçamento?*\n\n` +
        `Oi! 😊 Vi que você chegou aqui na *PhotoMusic Produções* mas não deu pra escolher a opção. Sem problema!\n\n` +
        `Digite *1* que eu começo: faço algumas perguntas rápidas sobre o seu evento ` +
        `e aí sim te mando os valores certinhos, tudo personalizado. Leva menos de 2 minutos!\n\n` +
        `Ficou alguma dúvida de como funciona? Me conta que eu te explico! 🙏`
      );
    case 2: // 24h
      return (
        `*💬 Ainda por aqui pra te ajudar!*\n\n` +
        `Oi! ❤️ Passando de novo, porque aqui na *PhotoMusic Produções* a gente gosta de cuidar de cada família que nos procura.\n\n` +
        `Se quiser seguir com o seu orçamento, é só digitar *1*: são algumas perguntas rápidas sobre o seu evento ` +
        `e depois eu te mando os valores. Se tiver alguma coisa te deixando na dúvida, me fala, sem compromisso! 🙏`
      );
    case 3: // 72h — última chamada
    default:
      return (
        `*⏳ Última chamada: seu orçamento te espera!*\n\n` +
        `Oi! ❤️ Aqui é da *PhotoMusic Produções*. Não queria que você ficasse sem saber os valores pro seu evento.\n\n` +
        `Se ainda tiver interesse, é só digitar *1*: eu te faço algumas perguntas rápidas e já monto o orçamento. ` +
        `E se algo te segurou até aqui, me conta com sinceridade, que a gente encontra um jeito juntos! 🙌`
      );
  }
}

function montarMensagem(devido, s) {
  if (s.step === PASSO_MENU_INICIAL) return montarMensagemMenu(devido);

  const nome       = primeiroNomeComposto((s.orcamento && s.orcamento.nome) || "") || "";
  const ola        = nome ? `Oi, *${nome}*!` : "Oi!";
  const celebracao = (s.orcamento && s.orcamento.celebracao) || "o seu evento";
  const pergunta   = perguntaPendente(s);
  const oQueFalta  = textoDoQueFalta(s.step);
  const linhaPerg  = pergunta
    ? `\n\n👉 ${pergunta}`
    : `\n\nÉ só me mandar um *oi* que a gente continua de onde parou! 🙌`;

  switch (devido) {
    case 1: // 2h
      return (
        `${ola} 😊 Vi que começamos o seu orçamento para *${celebracao}* e paramos no meio do caminho.\n\n` +
        `Pra eu montar um *orçamento personalizado* pro seu evento (e não um valor genérico 😉), ` +
        `${oQueFalta}. Continuamos de onde paramos?` +
        linhaPerg
      );
    case 2: // 24h
      return (
        `${ola} 😊 Passando pra lembrar do seu orçamento de *${celebracao}*.\n\n` +
        `Do ponto onde paramos, ${oQueFalta} e aí eu te envio os valores certinhos. Posso continuar?` +
        linhaPerg
      );
    case 3: // 72h — última chamada
    default:
      return (
        `${ola} 😊 Não quero que você fique sem o seu orçamento de *${celebracao}*.\n\n` +
        `Retomando de onde paramos, ${oQueFalta} e eu finalizo o seu orçamento. Vamos lá? 🙌` +
        linhaPerg
      );
  }
}

/**
 * 1h parado: entrega TODOS os orçamentos em vez de ficar cobrando.
 * Regras de fallback (Mario, 2026-08-05):
 *   • sem horário informado → pacote 4h5h (horas = 5)
 *   • sem celebração        → "Outros" (id 9) e até 200 pessoas
 *   • corporativo           → avisa que o valor atende até 200 pessoas
 * Começa pelas AVALIAÇÕES (prova social) e manda os 8 serviços em lotes
 * 3 + 3 + 2, com 15s entre os lotes (anti-bloqueio da Meta).
 */
async function enviarTodosOrcamentos(chatId, s) {
  // A entrega em si vive no index.js (junto dos outros envios). Aqui o job
  // só decide QUANDO. require tardio p/ evitar import circular no boot.
  const { enviarOrcamentosAutomaticos } = require("../index.js");
  s.lembreteRetomarPergunta = PERGUNTA_POR_PASSO[s.step] || "";
  // Sem NENHUMA informação do evento: envio direto (o arquivo primeiro, sem
  // fotos, avaliações depois). Mario, 07/10/2026. Lido ANTES do envio, que
  // preenche os padrões (Outros, 200 convidados, 4h5h).
  // Quem já escolheu os serviços no começo recebe SÓ eles (22/10/2026).
  const previos = s.orcamento && Array.isArray(s.orcamento.servicosPrevios) && s.orcamento.servicosPrevios.length
    ? [...s.orcamento.servicosPrevios] : null;
  /* 12/11/2026: sem NENHUM servico escolhido, o preliminar vai ENXUTO (3 principais + 5 combinacoes, 4h e 5h).
     Com servico escolhido, so o que ele escolheu (previos). */
  await enviarOrcamentosAutomaticos(chatId, s, previos, { direto: semInfoDoEvento(s), enxuto: !previos });
}

/** O cliente não passou nada do evento (só o nome não conta). */
function semInfoDoEvento(s) {
  const o = s.orcamento || {};
  return !o.celebracaoId && !o.celebracao && !o.convidados && !o.data
      && !o.horaInicio && !o.bairro && !o.cidade && !o.salao;
}

function montarMensagemOperador(chatId, s, dEvento) {
  const nome       = (s.orcamento && s.orcamento.nome) || "(sem nome)";
  const celebracao = (s.orcamento && s.orcamento.celebracao) || "(não informado)";
  const passo      = DESCRICAO_PASSO[s.step] || s.step;

  let linhaData = "", motivo;
  if (dEvento) {
    const dataStr = (s.orcamento && s.orcamento.data) || "";
    const hojeZero = new Date(); hojeZero.setHours(0, 0, 0, 0);
    const faltam = Math.round((dEvento.getTime() - hojeZero.getTime()) / DIA);
    linhaData = `Data do evento: ${dataStr}${faltam >= 0 ? ` (faltam ${faltam} dia(s))` : ""}\n`;
    motivo = `O evento está se aproximando e o cliente não finalizou o orçamento. ` +
             `Vale um contato manual enquanto ainda dá tempo de organizar. 🙏`;
  } else {
    motivo = `O cliente não respondeu aos 3 lembretes automáticos do orçamento. ` +
             `Vale um contato manual. 🙏`;
  }

  return (
    `🙋 *Lead de orçamento parado*\n` +
    `${chatId}\n` +
    `Nome: ${nome}\n` +
    `Evento: ${celebracao}\n` +
    linhaData +
    `Parou em: ${passo}\n\n` +
    motivo
  );
}

// ======================================================
// EXECUÇÃO
// ======================================================
async function executarLembreteOrcamento() {
  // 27/11: WhatsApp desconectado = a rotina PAUSA sem marcar nada como enviado (roda no proximo ciclo)
  if (require("../utils/conexaoZapi.js").pausarSeDesconectado("lembrete de orcamento")) return;
  if (!dentroDaJanela()) return; // proteção extra à janela (ver JANELA_FIM)

  console.log("\n⏰ ===== LEMBRETE DE ORÇAMENTO ABANDONADO =====");
  const agora = Date.now();
  let enviados = 0, avisosOperador = 0, erros = 0;
  let idxEnvio = 0; // p/ o intervalo anti-bloqueio entre envios do mesmo ciclo

  for (const chatId of Object.keys(sessions)) {
    const s = sessions[chatId];
    try {
      // MIGRAÇÃO (1x por sessão): quem recebeu a 1ª versão do envio automático
      // (fluxo COMPLETO, com fotos e vídeos de cada serviço) ficou com dezenas
      // de mensagens e sem entender nada. Reabre p/ receber a versão ENXUTA
      // (avaliação + nome + PDF/link + resumo com todos os links).
      if (s && s.lembreteOrcEstagio === 9 && !s.envioEnxutoOk) {
        s.envioEnxutoOk = true;
        s.lembreteOrcEstagio = 1;
        s.lembreteOrcUltimoEnvio = 0;
        if (s.step === "lembrete_retomar") {
          s.step = s.lembreteRetomarStep || "orcamento_nome";
        }
      }

      if (!s || !PASSOS_QUESTIONARIO.has(s.step)) continue;
      if (!s.ultimaInteracao) continue;

      /* 09/12/2026 (caso Rafael, Casamento 19/12): dados essenciais completos e orçamento JÁ entregue = não é abandono.
         Parar numa pergunta extra (detalhes, e-mail, aniversário) ou na revisão não gera lembrete de "continuar de onde
         paramos" nem reenvio do mesmo orçamento: quem age daqui em diante é o follow-up. */
      if (s.orcamento && PASSOS_PERGUNTAS_EXTRAS.has(s.step) && dispensarPerguntasExtras(s)) continue;

      // 🚪 Quem DISSE que não quer mais atendimento nunca recebe lembrete nem
      // orçamento automático (caso Carlos, 22/10/2026: levou o lembrete e bloqueou).
      if (s.optOutLembretes) continue;
      // 13/11/2026 (caso Gabriela): o operador ja mandou a proposta pelo gerador = nada de preliminar por cima
      if (s.orcamentoManualEm) continue;

      // O passo "escolher serviço" é reaproveitado no "deseja mais serviços?":
      // se o cliente JÁ recebeu algum orçamento, não é abandono — não incomoda.
      if (s.step === "orcamento_escolher_servico"
          && s.orcamento && Array.isArray(s.orcamento.servicosEnviados)
          && s.orcamento.servicosEnviados.length > 0) continue;

      // "aguardando_opcao" também é reaproveitado (ex.: fim do atendimento de
      // convidado/eucaristia, voltando ao hub). Só é abandono de verdade quando
      // o menu de boas-vindas FOI mesmo mostrado nesta rodada e o cliente sumiu.
      if (s.step === PASSO_MENU_INICIAL && !s.menuInicialEnviado) continue;
      // confirmacao do menu so e abandono de ORCAMENTO quando a opcao pendente e a 1 (suporte, Eucaristia etc. ficam fora)
      if (s.step === "confirmar_opcao_menu" && String(s.opcaoMenuPendente || "") !== "1") continue;

      /* 🚨 10/11/2026: quem JA RECEBEU os orcamentos e voltou ao menu (disse
         "Agora nao" ou "Nao" nos detalhes) nunca recebe "Vamos montar o seu
         orcamento? ... nao deu pra escolher a opcao". Dai em diante quem age
         e o follow-up. Vale para os dois lugares onde os servicos enviados
         ficam guardados e para o estagio 9 (envio automatico concluido). */
      if (s.step === PASSO_MENU_INICIAL) {
        const jaRecebeu =
          s.lembreteOrcEstagio === 9
          || (s.orcamento && Array.isArray(s.orcamento.servicosEnviados) && s.orcamento.servicosEnviados.length > 0)
          || (Array.isArray(s.servicosEnviados) && s.servicosEnviados.length > 0);
        if (jaRecebeu) continue;
      }

      /* ❤️ Quem acabou de receber o nosso "feliz aniversário" e respondeu (texto,
         áudio, figurinha) está AGRADECENDO, não abrindo atendimento: nenhum
         lembrete de "vamos montar o seu orçamento?" (caso Elza, 26/10/2026,
         que recebeu o lembrete das 11:00 depois de mandar um áudio). A janela
         é a mesma do filtro de carinho (72h). Só vale para quem parou no MENU:
         quem já está respondendo o orçamento pediu orçamento de verdade. */
      if (s.step === PASSO_MENU_INICIAL && recebeuComemorativa(chatId)) continue;

      const inativo = agora - s.ultimaInteracao;
      if (inativo < H30M) continue;     // ainda cedo
      if (inativo > H_MAX) continue;    // velha demais — ignora

      /* 09/12/2026 (caso Paloma, evento de 07/12): quem tem relação com um evento RECENTE (contratante, representante ou a
         caixa "Também recebem o link do contratante", até 30 dias depois) e só recebeu o MENU não ganha o lembrete
         "Vamos montar o seu orçamento?" nem o orçamento preliminar: não é lead frio. Se escolher pedir orçamento (opção 1),
         o passo a passo e a régua seguem como sempre. */
      if (s.step === PASSO_MENU_INICIAL) {
        const ce = await contatoDeEventoRecente(chatId);
        if (ce) {
          console.log(`   🎪 ${chatId}: ligado ao evento de ${ce.data_evento} (${ce.origem}), só o menu - sem lembrete nem orçamento automático.`);
          continue;
        }
      }

      // Se o cliente avançou de pergunta desde o último lembrete, reinicia o ciclo
      if (s.lembreteOrcStep !== s.step) {
        s.lembreteOrcStep = s.step;
        s.lembreteOrcEstagio = 0;
        s.lembreteOrcUltimoEnvio = 0;
      }
      const estagio      = s.lembreteOrcEstagio || 0;
      const ultimoEnvio  = s.lembreteOrcUltimoEnvio || 0;
      const dEvento      = dataEvento(s);

      // Evento já passou → encerra silenciosamente (não incomoda ninguém)
      if (dEvento) {
        const hojeZero = new Date(); hojeZero.setHours(0, 0, 0, 0);
        if (dEvento < hojeZero) { s.lembreteOrcEstagio = 4; continue; }
      }

      // Decide a AÇÃO deste ciclo: 'operador' | 'cliente' | 'orcamentos' | null
      let acao = null, devido = 0;
      const naFaixaCorte = dEvento && (agora >= dEvento.getTime() - CORTE_DIAS_ANTES * DIA);

      if (naFaixaCorte) {
        // Faltam <= 2 dias p/ o evento: não incomoda mais o cliente; chama o
        // operador (1x) p/ um contato manual enquanto ainda dá tempo de organizar.
        if (estagio < 4) acao = 'operador';
      } else {
        // Régua nova: 30min = lembrete · 1h = manda todos os orçamentos
        if (inativo >= H30M) devido = 1;
        if (inativo >= H1H)  devido = 2;

        if (devido > estagio) {
          if (!ultimoEnvio || (agora - ultimoEnvio) >= GAP_MIN || devido === 1) {
            // NÃO manda pro cliente se ele está em pausa especial OU em pausa do
            // operador (atendimento manual em andamento) — caso real 2026-07-07:
            // Heciomar e outros pausados receberam o lembrete indevido.
            if (!estaPausadoEspecial(chatId) && !estaPausado(chatId)) {
              acao = (devido === 2) ? 'orcamentos' : 'cliente';
            }
          }
        }
      }

      if (!acao) continue; // nada a enviar para este neste ciclo

      /* 09/12/2026: o preliminar JÁ foi entregue e os dados continuam incompletos = não manda o mesmo orçamento outra vez
         (o Rafael recebeu o #871 e, 1 dia depois, o #883 igual). O follow-up assume. */
      if (acao === 'orcamentos' && s.orcamento && s.orcamento.preliminarEnviadoEm && !dadosEssenciaisCompletos(s.orcamento)) {
        s.lembreteOrcEstagio = 9;
        console.log(`   ⏭️ ${chatId}: preliminar já enviado antes, não reenvia.`);
        continue;
      }

      /* 🚫 Só mandou foto, figurinha, GIF ou emoji (Mario, 07/10/2026): um
         amigo mandou um meme, ficou no menu e 1h depois recebeu o orçamento
         de todos os serviços. Sem nenhum texto de verdade não sai orçamento.
         `=== false` de propósito: sessão antiga (sem o campo) segue como era. */
      if (acao === 'orcamentos' && s.clienteEscreveuTexto === false) {
        console.log(`   🚫 ${chatId} só mandou mídia/emoji: orçamento automático não enviado.`);
        continue;
      }

      if (acao === 'operador') {
        // Aviso ao operador — vai independentemente da pausa especial do cliente
        await sendText(OPERADOR_TELEFONE_ID, montarMensagemOperador(chatId, s, dEvento));
        s.lembreteOrcEstagio = 4;
        s.lembreteOrcamentoEnviado = true;
        avisosOperador++;
        console.log(`   🙋 Operador avisado sobre lead parado: ${chatId}`);
      } else if (acao === 'orcamentos') {
        // 1h parado: em vez de ficar cobrando, ENTREGA o que o cliente veio
        // buscar (todos os orçamentos) e encerra o lembrete. O follow-up assume
        // daqui em diante, porque o lead passa a ter orçamento enviado.
        await enviarTodosOrcamentos(chatId, s);
        s.lembreteOrcEstagio = 9;          // encerrado: não há mais lembrete
        s.envioEnxutoOk = true;            // já recebeu a versão enxuta
        s.lembreteOrcUltimoEnvio = agora;
        s.lembreteOrcamentoEnviado = true;
        enviados++;
        console.log(`   📦 Orçamentos completos enviados para ${chatId} (parou em ${s.step})`);
      } else {
        await sendText(chatId, montarMensagem(devido, s));
        s.lembreteOrcEstagio = devido;
        s.lembreteOrcUltimoEnvio = agora;
        s.lembreteOrcamentoEnviado = true;
        enviados++;
        console.log(`   ✅ Lembrete ${devido} enviado para ${chatId} (parou em ${s.step})`);
      }

      // Intervalo anti-bloqueio da Meta (ver utils/intervaloEnvio.js).
      idxEnvio++;
      await new Promise(r => setTimeout(r, esperaEntreEnvios(idxEnvio)));
    } catch (e) {
      erros++;
      console.error(`   ❌ Erro no lembrete de ${chatId}: ${e.message}`);
    }
  }

  if (enviados || avisosOperador || erros) {
    console.log(`📊 Lembrete orçamento: ${enviados} enviado(s), ${avisosOperador} aviso(s) operador, ${erros} erro(s).`);
  }
  console.log("⏰ ===== FIM DO LEMBRETE DE ORÇAMENTO =====\n");
}

// ======================================================
// SCHEDULER — a cada 30 min, das 7h às 20h (Brasília)
// (a guarda dentroDaJanela() garante que nada saia fora da faixa mesmo nos
//  minutos finais do último ciclo. 🚨 O follow-up de leads, em followupLeads.js,
//  continua parando às 20h: ele aborda lead FRIO, este aqui responde a quem
//  acabou de falar. Se um dia forem igualados, tem que ser nos dois arquivos.)
// ======================================================
function inicializarLembreteOrcamento() {
  cron.schedule("*/30 10-22 * * *", () => {
    executarLembreteOrcamento();
  }, { timezone: TIMEZONE });

  console.log(`⏰ Lembrete de orçamento abandonado agendado (a cada 30 min, ${JANELA_INICIO}h às ${JANELA_FIM - 1}h59).`);
}

module.exports = {
  inicializarLembreteOrcamento,
  executarLembreteOrcamento,
  // para teste-janela-lembrete.js
  dentroDaJanela,
  JANELA_INICIO,
  JANELA_FIM,
  // para teste-lista-servicos-unica.js (o caso Monique, 13/09/2026)
  PERGUNTA_POR_PASSO,
  // para teste-envio-direto.js (07/10/2026)
  semInfoDoEvento
};

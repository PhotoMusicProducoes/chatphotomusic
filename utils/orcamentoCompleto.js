// utils/orcamentoCompleto.js
// 09/12/2026 (caso Rafael, Casamento 19/12): quando o cliente JA deu o que importa para o evento e JA recebeu o
// orcamento, o bot nao volta a perguntar detalhes, e-mail, aniversario nem "onde nos encontrou", e nao reenvia o
// orcamento: parte para a contratacao (o objetivo e fechar o trabalho).

/** Nome, celebracao, convidados, data, horario de inicio e fim e local (bairro+cidade ou salao). */
function dadosEssenciaisCompletos(orc) {
  const o = orc || {};
  const local = (o.bairro && o.cidade) || o.salao;
  return !!(o.nome && (o.celebracaoId || o.celebracao) && o.convidados && o.data && o.horaInicio && o.horaFim && local);
}

/** Ja recebeu orcamento (preliminar ou nao) nesta conversa? */
function orcamentoJaEntregue(orc) {
  const o = orc || {};
  return !!(o.preliminarEnviadoEm || (Array.isArray(o.servicosEnviados) && o.servicosEnviados.length));
}

/** Completo + ja recebeu: as perguntas extras (detalhes, e-mail, parabens, onde encontrou) NAO voltam. */
function dispensarPerguntasExtras(session) {
  const o = (session && session.orcamento) || {};
  return dadosEssenciaisCompletos(o) && orcamentoJaEntregue(o);
}

// Passos de pergunta EXTRA (nao mudam o orcamento) + a revisao final.
const PASSOS_PERGUNTAS_EXTRAS = new Set([
  "orcamento_onde_encontrou", "orcamento_detalhes", "orcamento_detalhes_texto",
  "coletar_email_opcional", "coletar_email_valor",
  "coletar_nascimento_opcional", "coletar_nascimento_valor",
  "orcamento_confirmar", "orcamento_corrigir_escolher",
]);

module.exports = { dadosEssenciaisCompletos, orcamentoJaEntregue, dispensarPerguntasExtras, PASSOS_PERGUNTAS_EXTRAS };

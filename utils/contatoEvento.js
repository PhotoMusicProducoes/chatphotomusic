// utils/contatoEvento.js
// 09/12/2026 (caso PALOMA, evento de 07/12): quem esta ligado a um evento RECENTE (contratante, representante ou a caixa "Tambem
// recebem o link do contratante" da tela do evento, ate 30 dias depois) so recebe o MENU. Nada de lembrete "Vamos montar o seu
// orcamento?" nem orcamento preliminar automatico: nao e lead frio. Se a pessoa ESCOLHER pedir orcamento, o fluxo segue como sempre.
// Fonte: rota /cliente-retorno do PhotoMusic Pro (campo `contato_evento`). Falha ou plugin antigo = fluxo de sempre.

const axios = require("axios");
const { PM_API_BASE, PM_API_KEY } = require("./config.js");

const VALE_MS = 6 * 60 * 60 * 1000;   // a rotina de lembrete roda a cada 30 min: nao consulta o site toda vez
const cache = new Map();              // telefone (so digitos) -> { em, valor }

/** Devolve { id, data_evento, motivo, origem, ate } ou null. */
async function contatoDeEventoRecente(chatId, deps = {}) {
  const tel = String(chatId || "").replace(/\D/g, "");
  if (tel.length < 8) return null;
  const agora = (deps.agora || Date.now)();
  const guardado = cache.get(tel);
  if (guardado && agora - guardado.em < VALE_MS) return guardado.valor;
  try {
    const r = await (deps.axios || axios).get(`${PM_API_BASE}/cliente-retorno`, {
      params: { telefone: tel }, headers: { "X-PM-Api-Key": PM_API_KEY }, timeout: 6000,
    });
    const d = r && r.data;
    const valor = d && d.ativo === true && d.contato_evento && d.contato_evento.id ? d.contato_evento : null;
    cache.set(tel, { em: agora, valor });
    return valor;
  } catch (e) {
    console.warn(`⚠️ contato de evento recente (${tel}): ${e.message}`);
    return null;   // sem resposta do site: nao guarda e segue o fluxo de sempre
  }
}

function limparCache() { cache.clear(); }

module.exports = { contatoDeEventoRecente, limparCache };

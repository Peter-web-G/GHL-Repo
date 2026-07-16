// name=integrations/ghl-claude/ghl-client.js
// Minimal helper functions for GoHighLevel API interactions.
// NOTE: GHL's public API surface/paths can change; adapt endpoints to your account's API.

const fetch = require('node-fetch');
const GHL_API_KEY = process.env.GHL_API_KEY;
const GHL_BASE = process.env.GHL_BASE_URL || 'https://api.gohighlevel.com/v1';
const ORG_ID = process.env.GHL_ORG_ID;

if (!GHL_API_KEY) {
  console.warn('Warning: GHL_API_KEY not set. GHL client will fail until configured.');
}

async function api(path, method = 'GET', body) {
  const url = `${GHL_BASE}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${GHL_API_KEY}`,
  };
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const resp = await fetch(url, opts);
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`GHL API ${method} ${url} failed: ${resp.status} ${text}`);
  }
  return resp.json().catch(() => ({}));
}

async function createNote(contactId, text) {
  // POST /contacts/{contactId}/notes
  if (!contactId) throw new Error('contactId required for createNote');
  return api(`/contacts/${contactId}/notes`, 'POST', { text });
}

async function sendMessageToContact(contactId, text) {
  // GHL has different messaging endpoints; this is an example pattern.
  // POST /conversations/send or /contacts/{id}/messages - adjust if needed.
  if (!contactId) throw new Error('contactId required for sendMessageToContact');
  return api(`/conversations/send`, 'POST', {
    contactId,
    channel: 'sms',
    message: text,
  });
}

async function sendMessageToPhone(phone, text) {
  // Fallback if contactId isn't available.
  return api(`/conversations/send`, 'POST', {
    toNumber: phone,
    channel: 'sms',
    message: text,
  });
}

async function moveContactInPipeline(contactId, pipelineId, stageId) {
  // Example endpoint — adapt to your GHL account's pipeline API.
  if (!contactId || !pipelineId || !stageId) throw new Error('contactId, pipelineId and stageId required');
  return api(`/pipelines/${pipelineId}/stages/${stageId}/move`, 'POST', {
    contactId,
  });
}

module.exports = {
  createNote,
  sendMessageToContact,
  sendMessageToPhone,
  moveContactInPipeline,
};

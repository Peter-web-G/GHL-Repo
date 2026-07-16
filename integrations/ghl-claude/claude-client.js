// name=integrations/ghl-claude/claude-client.js
// Small wrapper for Anthropic Claude calls using REST API.

const fetch = require('node-fetch');
const CLAUDE_API_KEY = process.env.CLAUDE_API_KEY;

async function complete(prompt, options = {}) {
  if (!CLAUDE_API_KEY) throw new Error('CLAUDE_API_KEY not set in environment');

  const model = options.model || process.env.CLAUDE_MODEL || 'claude-2.1';
  const temperature = options.temperature ?? 0.2;
  const maxTokens = options.max_tokens || 300;

  const body = {
    model,
    prompt: prompt,
    max_tokens: maxTokens,
    temperature,
  };

  const resp = await fetch('https://api.anthropic.com/v1/complete', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': CLAUDE_API_KEY
    },
    body: JSON.stringify(body),
    timeout: 30_000,
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Claude API error: ${resp.status} ${text}`);
  }

  const json = await resp.json();
  // Anthropic responses vary; prefer `completion` or `text`
  return (json.completion || json.text || json.output || JSON.stringify(json, null, 2));
}

module.exports = { complete };

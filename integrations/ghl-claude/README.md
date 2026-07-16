# name=integrations/ghl-claude/README.md
This integration receives GoHighLevel (GHL) workflow webhooks, calls Anthropic Claude to generate a brief summary and next step, then:
- Creates a note on the GHL contact
- Sends an SMS using GHL built-in messaging
- Updates the contact's pipeline/stage
- Sends an email to the contact using SendGrid

Files
- server.js - Express webhook receiver and orchestration
- claude-client.js - Anthropic Claude wrapper
- ghl-client.js - GHL REST helper functions
- .env.example - environment variables template
- package.json - dependencies and scripts

Quickstart
1. Copy integrations/ghl-claude/.env.example -> integrations/ghl-claude/.env and fill values.
2. Install deps: npm install
3. Run locally: npm run dev
4. Expose to the internet for testing (ngrok http 3000) and configure a GHL workflow to POST to:
   https://your-ngrok-id.ngrok.io/webhook/ghl

Environment variables
See .env.example. Required: CLAUDE_API_KEY, GHL_API_KEY, SENDGRID_API_KEY, FROM_EMAIL.
Optional: WEBHOOK_SECRET, PIPELINE_ID, PIPELINE_STAGE_ID, GHL_BASE_URL (default is https://api.gohighlevel.com/v1)

Notes
- GHL endpoints may differ between accounts or versions. If a request fails, check the GHL API docs or your account's API explorer and update ghl-client.js accordingly.
- The integration uses SendGrid for email; you may swap for SMTP or another provider.
- Keep API keys secret. Use environment variables or a secret manager in production.

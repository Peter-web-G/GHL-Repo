// name=integrations/ghl-claude/server.js
// Minimal Express server to receive GoHighLevel webhooks, call Anthropic Claude,
// create a note in GHL, send SMS via GHL built-in messaging, update a pipeline,
// and send an email via SendGrid.

const express = require('express');
const fetch = require('node-fetch');
const dotenv = require('dotenv');
const crypto = require('crypto');
const claude = require('./claude-client');
const ghl = require('./ghl-client');
const sgMail = require('@sendgrid/mail');

dotenv.config();
sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const app = express();
app.use(express.json());

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET;
const FROM_EMAIL = process.env.FROM_EMAIL;
const FROM_NAME = process.env.FROM_NAME || 'GHL Claude Bot';

function verifySignature(req) {
  if (!WEBHOOK_SECRET) return true;
  const sig = req.headers['x-ghl-signature'] || req.headers['x-signature'] || '';
  const payload = JSON.stringify(req.body);
  const h = crypto.createHmac('sha256', WEBHOOK_SECRET).update(payload).digest('hex');
  return h === sig;
}

app.post('/webhook/ghl', async (req, res) => {
  try {
    if (!verifySignature(req)) {
      return res.status(403).json({ error: 'invalid signature' });
    }

    const payload = req.body;
    // Example payload fields - adapt to your GHL webhook structure
    const contact = payload.contact || payload.contactData || {};
    const contactId = contact.id || payload.contactId || null;
    const contactName = contact.name || contact.firstName || 'Unknown';
    const contactEmail = contact.email || payload.email || null;
    const contactPhone = contact.phone || payload.phone || null;
    const message = payload.message || payload.form || JSON.stringify(payload, null, 2);

    // Build a prompt for Claude
    const prompt = `You are a helpful sales assistant. Given the lead info below, generate:\n` +
                   `1) A short friendly summary (1-2 sentences).\n` +
                   `2) A recommended single next step for sales (one short action).\n\n` +
                   `Lead name: ${contactName}\nContact email: ${contactEmail}\nContact phone: ${contactPhone}\nMessage:\n${message}\n\n` +
                   `Respond in plain text with a short 'Summary:' then 'Next step:'.`;

    const claudeResp = await claude.complete(prompt);
    const claudeText = claudeResp?.trim() || 'No response from Claude.';

    // 1) Create a note in GHL
    if (contactId) {
      await ghl.createNote(contactId, `Claude summary:\n${claudeText}`);
    } else {
      console.warn('No contact id in webhook payload; skipping note creation.');
    }

    // 2) Send SMS via GHL built-in messaging (if phone exists)
    if (contactPhone) {
      const smsText = `Hi ${contactName.split(' ')[0] || ''}, thanks for reaching out! ${claudeText.split('\n')[0]}`;
      try {
        if (contactId) {
          await ghl.sendMessageToContact(contactId, smsText);
        } else {
          await ghl.sendMessageToPhone(contactPhone, smsText);
        }
      } catch (err) {
        console.warn('GHL SMS send failed:', err.message || err);
      }
    }

    // 3) Update pipeline - requires PIPELINE_ID and PIPELINE_STAGE_ID in env or payload
    const pipelineId = process.env.PIPELINE_ID || payload.pipelineId;
    const pipelineStageId = process.env.PIPELINE_STAGE_ID || payload.pipelineStageId;
    if (contactId && pipelineId && pipelineStageId) {
      try {
        await ghl.moveContactInPipeline(contactId, pipelineId, pipelineStageId);
      } catch (err) {
        console.warn('Failed to update pipeline:', err.message || err);
      }
    }

    // 4) Send email via SendGrid (if email exists)
    if (contactEmail) {
      const msg = {
        to: contactEmail,
        from: {
          email: FROM_EMAIL,
          name: FROM_NAME,
        },
        subject: `Thanks for reaching out, ${contactName.split(' ')[0] || ''}`,
        text: `Hello ${contactName},\n\n${claudeText}\n\n— ${FROM_NAME}`,
      };

      try {
        await sgMail.send(msg);
      } catch (err) {
        console.warn('SendGrid send failed:', err.message || err.toString());
      }
    }

    // Respond quickly to the webhook
    res.status(200).json({ ok: true, summary: claudeText });
  } catch (err) {
    console.error('Webhook handler error:', err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`GHL-Claude webhook listening on port ${PORT}`));

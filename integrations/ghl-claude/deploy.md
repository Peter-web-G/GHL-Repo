# name=integrations/ghl-claude/deploy.md
Deployment notes

Cloud Run (Google Cloud)
1. Build a container (Dockerfile) or use a simple container builder. Example Dockerfile:

```
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
CMD ["node","server.js"]
```

2. Build and push the image, then deploy to Cloud Run and set environment variables in the service settings.
3. Ensure the endpoint is HTTPS and add it as the outgoing webhook URL in your GHL workflow.

Heroku
1. Create a new Heroku app.
2. Push the repo branch or use GitHub integration.
3. Set config vars in Heroku (CLAUDE_API_KEY, GHL_API_KEY, SENDGRID_API_KEY, FROM_EMAIL...).

Vercel
- For serverless function deploys, adapt server.js into an API route or use an Express adapter. Vercel serverless functions have different cold-start characteristics.

Security
- Use WEBHOOK_SECRET to verify incoming GHL webhook payloads. Configure the same secret in your GHL workflow if supported.
- Store secrets in the cloud provider's secret manager.

Monitoring and reliability
- Add logging, error reporting (Sentry), and retries/backoff around external API calls for production.


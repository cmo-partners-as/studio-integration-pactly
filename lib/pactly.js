// Pactly API client. Node.js 22, no dependencies. Docs: https://sign.pactly.eu/developers
import crypto from 'node:crypto';

const BASE = 'https://sign.pactly.eu/api/v1';

export class PactlyError extends Error {
  constructor(status, code, message) { super(message); this.name = 'PactlyError'; this.status = status; this.code = code; }
}

export function pactly({ apiKey = process.env.PACTLY_API_KEY, base = BASE, fetch: f = fetch } = {}) {
  if (!apiKey) throw new Error('PACTLY_API_KEY is not set.');
  async function call(method, path, body) {
    const res = await f(base + path, {
      method,
      headers: { Authorization: `Bearer ${apiKey}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(30000),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new PactlyError(res.status, data.error?.code ?? 'error', data.error?.message ?? `Pactly answered ${res.status}`);
    return data;
  }
  return {
    /** Mode (test or live), billing and credits. */
    account: () => call('GET', '/account'),
    /**
     * title, signers[], and text or pdf (Buffer). payment 'link' returns payment.url: a person reads
     * the agreement there and pays, and only then are the signers invited.
     */
    send: ({ title, signers, text, pdf, payment, market, deadlineDays, reference, webhookUrl, sendInvitations }) =>
      call('POST', '/signing-requests', {
        title, signers, payment, market, reference,
        document: pdf ? { pdf_base64: Buffer.from(pdf).toString('base64') } : { text },
        deadline_days: deadlineDays, webhook_url: webhookUrl, send_invitations: sendInvitations,
      }),
    status: (id) => call('GET', `/signing-requests/${encodeURIComponent(id)}`),
    list: (limit = 20) => call('GET', `/signing-requests?limit=${Number(limit)}`),
    remind: (id) => call('POST', `/signing-requests/${encodeURIComponent(id)}/remind`),
  };
}

/** True when the webhook came from Pactly. rawBody is the body exactly as received, before JSON.parse. */
export function verifyWebhook(rawBody, header, secret = process.env.PACTLY_WEBHOOK_SECRET, now = Date.now()) {
  const m = /^t=(\d+),v1=([a-f0-9]{64})$/.exec(String(header ?? ''));
  if (!m || !secret) return false;
  if (Math.abs(now / 1000 - Number(m[1])) > 300) return false; // older than 5 minutes: a replay
  const want = crypto.createHmac('sha256', secret).update(`${m[1]}.${rawBody}`).digest();
  return crypto.timingSafeEqual(want, Buffer.from(m[2], 'hex'));
}

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { pactly, verifyWebhook } from '../lib/pactly.js';

const fake = (status, body, seen = []) => Object.assign(async (url, init) => { seen.push({ url, init }); return { ok: status < 400, status, json: async () => body }; }, { seen });

test('send asks for a payment link and sends the key only in the header', async () => {
  const f = fake(201, { id: 'x', status: 'awaiting_payment' });
  const r = await pactly({ apiKey: 'pk_test_1', fetch: f }).send({ title: 'T', signers: ['a@example.com'], text: 'Hi', payment: 'link' });
  const { url, init } = f.seen[0];
  const body = JSON.parse(init.body);
  assert.equal(r.status, 'awaiting_payment');
  assert.equal(url, 'https://sign.pactly.eu/api/v1/signing-requests');
  assert.equal(init.headers.Authorization, 'Bearer pk_test_1');
  assert.equal(body.payment, 'link');
  assert.deepEqual(body.document, { text: 'Hi' });
});

test('a PDF goes as base64', async () => {
  const f = fake(201, {});
  await pactly({ apiKey: 'k', fetch: f }).send({ title: 'T', signers: [], pdf: Buffer.from('%PDF-') });
  assert.equal(JSON.parse(f.seen[0].init.body).document.pdf_base64, 'JVBERi0=');
});

test('an error carries the code and message from Pactly', async () => {
  const f = fake(402, { error: { code: 'insufficient_credits', message: 'No credits' } });
  await assert.rejects(pactly({ apiKey: 'k', fetch: f }).account(), { code: 'insufficient_credits', status: 402, message: 'No credits' });
});

test('webhook signature', () => {
  const t = 1765700000; const body = '{"type":"signing_request.completed"}';
  const v1 = crypto.createHmac('sha256', 's').update(`${t}.${body}`).digest('hex');
  assert.equal(verifyWebhook(body, `t=${t},v1=${v1}`, 's', t * 1000), true);
  assert.equal(verifyWebhook(body + ' ', `t=${t},v1=${v1}`, 's', t * 1000), false);
  assert.equal(verifyWebhook(body, `t=${t},v1=${v1}`, 's', (t + 301) * 1000), false);
  assert.equal(verifyWebhook(body, 'nonsense', 's'), false);
});

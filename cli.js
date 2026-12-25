#!/usr/bin/env node
// node cli.js account | list | status <id> | remind <id>
// node cli.js send --title "Loan agreement" --signers a@example.com,b@example.com --text agreement.md [--pdf file.pdf] [--pay-link] [--market no]
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { pactly } from './lib/pactly.js';

const { values: o, positionals: [cmd, id] } = parseArgs({
  allowPositionals: true,
  options: { title: { type: 'string' }, signers: { type: 'string' }, text: { type: 'string' }, pdf: { type: 'string' }, 'pay-link': { type: 'boolean' }, market: { type: 'string' } },
});
const run = {
  account: (p) => p.account(),
  list: (p) => p.list(),
  status: (p) => p.status(id),
  remind: (p) => p.remind(id),
  send: async (p) => p.send({
    title: o.title, signers: (o.signers ?? '').split(',').map((s) => s.trim()).filter(Boolean), market: o.market,
    text: o.text ? await readFile(o.text, 'utf8') : undefined, pdf: o.pdf ? await readFile(o.pdf) : undefined,
    payment: o['pay-link'] ? 'link' : undefined,
  }),
}[cmd];
if (!run) { console.error('Commands: account, list, status <id>, remind <id>, send'); process.exit(1); }
try { console.log(JSON.stringify(await run(pactly()), null, 2)); } catch (err) { console.error(err.message); process.exit(1); }

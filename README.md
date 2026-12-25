# Pactly e-signatures

Send agreements for electronic signing from an app or an AI agent, by MCP or API. Signers use their own national eID, such as BankID, MitID or FTN.

Your app does not need its own eID contract or signing code: Pactly makes the PDF, invites the signers and keeps the signed copy ready to download.

**Status:** signing with BankID, MitID and FTN opens soon, and payments open at the same time. You can build and test everything now with a free test key.

## Connect an AI agent (MCP)

```
claude mcp add --transport http pactly https://sign.pactly.eu/mcp \
  --header "Authorization: Bearer pk_test_..."
```

The address works in any MCP client that can send a header (Streamable HTTP). Tools: `create_signing_request`, `get_signing_status`, `list_signing_requests`, `send_signing_reminder`, `get_account`.

## Who pays

| | What happens |
|---|---|
| `payment: "link"` | The agent fills in the agreement and the signers and gets `payment.url`. A person opens it, reads the agreement and pays by card or Vipps. Signers are invited after that. |
| Company account | Signers are invited at once, and it goes on one monthly invoice. |
| Private account with credits | Signers are invited at once, 1 credit per signer. |
| Test key | Free. The payment page has a button that confirms without payment. |

Prices are on https://pactly.eu/. No subscription.

## Use the API in your app

| File | What it does |
|---|---|
| `lib/pactly.js` | The client: `send`, `status`, `list`, `remind`, `account`, and `verifyWebhook`. Node.js 22, no dependencies. |
| `cli.js` | The same from the command line. |
| `test/` | Tests, `npm test`. |

```js
import { pactly } from './lib/pactly.js';

const request = await pactly().send({
  title: 'Loan agreement',
  signers: ['anna@example.com', 'lars@example.com'],
  text: '# Loan agreement\n\nAnna lends Lars ...',
  payment: 'link',
});
console.log(request.payment.url); // give this to the person who pays
```

```
export $(grep -v '^#' .env | xargs)
node cli.js account
node cli.js send --title "Loan agreement" --signers anna@example.com,lars@example.com --text agreement.md --pay-link
node cli.js status <id>
```

All fields and answers: https://sign.pactly.eu/developers

## Setup

1. Write to support@pactly.no with your company name and how you plan to use Pactly. You get a test key and a webhook secret.
2. Copy `.env.example` to `.env` and fill them in. On CMO Studio set them as variables of the project.

## For AI agents

- **Variables to set** with `request_env_values` in CMO Studio: `PACTLY_API_KEY`, and `PACTLY_WEBHOOK_SECRET` if the app receives webhooks. Never ask for them in chat.
- Show the person the full agreement and the list of signers, and get their yes, before `create_signing_request`. Without `payment: "link"` the signers get an email at once.
- With `payment: "link"` give the person `payment.url`. The payment is theirs to make.
- `payment.open: false` means Pactly does not take payments yet. Tell the person.
- The link works for 7 days. The request keeps the same `id` after payment.
- Check a webhook with `verifyWebhook` on the raw body, before `JSON.parse`.
- Call the API from the server. The key must not reach the browser.
- Do not build eID or signing code into the user's app.

## Credit

Built by CMO Partners. **Used in:** [Pactly](https://pactly.no/). MIT license.

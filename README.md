# Krikbuzz Live

[![Verify match centre](https://github.com/devyanshujasud-ai/acciojob/actions/workflows/test.yml/badge.svg)](https://github.com/devyanshujasud-ai/acciojob/actions/workflows/test.yml)

Follow a simulated India–Australia T20 at Wankhede Stadium. Every delivery updates the score, commentary and batting figures. Rejoin after going offline and listen to a catch-up, explore an over or ask a question about recorded play.

![Desktop match centre](docs/desktop.png)

[Mobile screenshot](docs/mobile.png) · [Architecture and interview notes](ARCHITECTURE.md) · [API](docs/API.md) · [Evaluation report](REPORT.md) · [Deployment](docs/DEPLOY.md) · [AI usage and research](docs/AI-AND-RESEARCH.md)

## Run locally

Install Node.js 22.16+ and npm. Tested with Node 22.20. Node 22 may print an experimental SQLite warning.

```sh
git clone https://github.com/devyanshujasud-ai/acciojob.git
cd acciojob
npm ci
npm run dev
```

Open [localhost:3000](http://127.0.0.1:3000). The command builds once and starts the server. After source changes restart it. The simulator starts automatically with a seeded chase and loops on the same match ID. The data file defaults to `data/live.sqlite`. Stop with Ctrl+C.

### Test logins

- **Guest** — no login needed to view the match, scorecard, chat, insights, standings or Ask.
- **Fan** — choose **Sign in → New fan? Create an account**. Use a unique test address such as `fan-123@example.test`, a name and your own password of 8–256 characters. Use the same details to sign in again. There is no email delivery or verification.
- **Admin** — set `ADMIN_EMAIL` and a private `ADMIN_PASSWORD` of at least 12 characters before startup. Use a fresh address. Restart, then sign in through the same form or API. The admin-only action is `POST /api/matches/demo/simulate`. No fixed privileged login ships with the repository. Removing the environment values does not delete an existing account.

## Configure AI

A clean checkout starts in deterministic stats mode. To use the tested local setup, start Ollama with `llama3:latest` available, copy [.env.example](.env.example) to `.env` and restart. On PowerShell use `Copy-Item .env.example .env` on a new checkout. Run `node scripts/check-model.js` to exercise all four AI operations. Cloud configuration is documented in [deployment](docs/DEPLOY.md). Never commit the populated environment file.

## Try the product

1. Watch the live score and over chips. Filter commentary to wickets or boundaries, then open **Catch me up**.
2. Search for a batter in **Scorecard**. In **Insights**, select an over or change innings to see a completed recap.
3. Choose **Ask the match** and ask “Who is the top scorer?” or “What’s the run rate?” Voice entry depends on browser availability.
4. Sign up to join **Fan chat** and submit one free next-over pick. An exact pick earns 10 points, a neighbouring range earns 3, and the opposite range earns zero. Points have no monetary value.
5. Use the bell for opt-in Web Push. After the initial online visit, try the scorecard offline. Service workers require localhost or HTTPS.

## Verification

| Command | Coverage |
| --- | --- |
| `npm test` | Scoring, storage, HTTP contract, roles, abuse controls, AI guardrails, replay and concurrency |
| `npm run test:load` | 50 WebSockets and ten accelerated deliveries, no external service required |
| `npm run build` then `npm run test:browser` | Installed Chrome, fan journey, offline refresh and four viewport widths |
| `node scripts/live-check.js` | 50 clients against the local running match with ordered HTTP and WebSocket catch-up |
| `docker compose up --build` | Two Node services on ports 3000 and 3001 with a shared Docker volume and Redis. Stop the standalone server first |

The two-instance integration test runs when `TEST_REDIS_URL` is set. CI supplies Redis. For a different installed Chromium channel set `CHROME_CHANNEL`. The [evaluation report](REPORT.md) separates implemented features from pending public and device checks.

## Repository map

- `server/` contains authentication, SQLite persistence, routes, the simulator, the WebSocket hub, Redis, notifications and model selection.
- `shared/` contains cricket calculations, team configuration, quiz rules and commentary choices.
- `client/` contains React views and connection state. `public/` contains the offline worker and assets.
- `test/`, `browser/` and `scripts/` contain automated verification, bundling and load scripts.

This project was built with substantial AI assistance. See the [usage log](docs/AI-AND-RESEARCH.md) for details.

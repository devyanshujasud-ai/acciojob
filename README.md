# Krikbuzz Live

[![Build and tests](https://github.com/devyanshujasud-ai/acciojob/actions/workflows/test.yml/badge.svg)](https://github.com/devyanshujasud-ai/acciojob/actions/workflows/test.yml)
[![Public match check](https://github.com/devyanshujasud-ai/acciojob/actions/workflows/live.yml/badge.svg)](https://github.com/devyanshujasud-ai/acciojob/actions/workflows/live.yml)

**[Open the live match](https://krikbuzz-live-production-d91621db.up.railway.app/)** · [Run locally](#run-locally) · [Test logins](#test-logins) · [Architecture](ARCHITECTURE.md) · [API contract](docs/API.md) · [Test results](REPORT.md)

Krikbuzz Live is a mobile-first match centre for a simulated India–Australia T20. Follow every ball, rewind a turning point or ask who leads the scoring. Each supported answer includes the deliveries behind it, so you can check the result even as the score changes.

**Watch as a guest.** A new ball arrives about every 2.5 seconds. When a match ends, the next one starts automatically under the same ID, `demo`.

**Stack** · React · Node.js · Express · WebSockets · SQLite · SmolLM2 · Optional Redis

[![Desktop match centre showing the chase, over, commentary, next-over quiz and batting partnership](docs/desktop.png)](https://krikbuzz-live-production-d91621db.up.railway.app/)

## Try the match in two minutes

1. **Rewind a delivery.** Choose **Pause live**, then **Previous ball**. The scoreboard and batting pair move together. **Back to live** jumps to the latest delivery.
2. **Check an answer.** Open **Ask the match → Who is the top scorer? → Show the balls**. The answer stays tied to the delivery number shown, even when a new ball arrives. Try “Who will win tomorrow?” to see how the app handles a question outside the data.
3. **Test a reconnect.** Leave the page open, go offline for about ten seconds, then reconnect. Open **Catch me up → Replay details** to compare the last seen sequence with the recovered range.
4. **Explore an innings.** Search for a player in **Scorecard** or select a bar in **Insights** to inspect one over. **Preferences** offers Hindi commentary, spoken highlights and low data mode.

| Live commentary | Delivery replay | Answer evidence |
| :---: | :---: | :---: |
| [![Mobile scoreboard and commentary](docs/mobile.png)](docs/mobile.png) | [![Replay slider with an earlier score and batting pair](docs/replay.png)](docs/replay.png) | [![Top scorer answer and the contributing deliveries through ball 164](docs/evidence.png)](docs/evidence.png) |

## Feature status

| Area | What works | How to check |
| --- | --- | --- |
| Accounts and roles | Signup, login, logout and 24-hour bearer sessions. Only admins can advance the simulator manually. | [Auth tests](test/auth.test.js) |
| Live score | Wides and no-balls add runs without advancing the legal ball count. The scorecard tracks strike, wickets, partnerships, run rates and the chase. | [Scoring tests](test/delivery.test.js) |
| Reconnection | HTTP history and WebSocket replay use the same sequence numbers. The client rejects gaps and ignores duplicates. | [Replay test](test/realtime.test.js) |
| Predictions and leaderboard | One free pick per fan per over (`0-5`, `6-10` or `11+` runs). The first delivery locks entries, including a wide. Exact, adjacent and opposite ranges earn 10, 3 and 0 points. | [Concurrent submissions](test/contract.test.js) |
| Fan chat | Messages persist and appear live. Abuse returns HTTP 422. A sixth message within ten seconds returns 429. | [Chat tests](test/chat.test.js) |
| Match AI | Commentary, answers, moderation and three highlights per completed innings use constrained model choices with local fallbacks. | [AI usage log](#ai-usage-log) |
| Mobile and offline | The saved scorecard reopens offline after an online visit. Keyboard controls, replay and reconnect flows have browser tests. | [Browser tests](browser/) |
| Voice and alerts | Voice questions, spoken recaps and opt-in wicket notifications depend on browser support and permissions. Replay requests a temporary notification mute. | [Simulated browser tests](browser/access.spec.js) · [Push tests](test/push.test.js) |
| Two-instance delivery | Two Node instances share SQLite on one host and exchange events over Redis. CI tests this setup. The public demo uses one instance. | [Redis integration test](test/redis.test.js) |

Offline caching and Web Push require HTTPS or localhost. Real microphone capture, notification delivery and screen-reader navigation still need hands-on device checks.

## Run locally

Use Node.js **22.16 or newer** and npm. Local checks used Node 22.20. A fresh checkout runs with computed statistics and local commentary. You can try the full match flow without API keys, Redis or an external database.

```sh
git clone https://github.com/devyanshujasud-ai/acciojob.git
cd acciojob
npm ci
npm run dev
```

Open [localhost:3000](http://127.0.0.1:3000/). The first run creates `data/live.sqlite` and starts during a seeded chase so both innings are immediately available. Run `npm run dev` again after source changes. Check [local health](http://127.0.0.1:3000/api/health) for `{"status":"ok"}`.

### Test logins

| Role | Access |
| --- | --- |
| Guest | Open the app directly. Watch, rewind, inspect the scorecard, read chat or ask a question. |
| Fan | Choose **Sign in → New fan? Create an account**. Enter a display name, a unique test address such as `fan-4821@example.test` and your own 8–256 character password. Sign out and reuse those details to test login. No email is sent. |
| Admin | On a local checkout, set `ADMIN_EMAIL` to a fresh address and `ADMIN_PASSWORD` to a private password of at least 12 characters in `.env`. Restart and sign in. The admin action is `POST /api/matches/demo/simulate` with a bearer token. |

Public signup always creates a fan. There are no shared privileged credentials. Removing the admin settings later leaves the existing account in the database.

### Configuration

Use [`.env.example`](.env.example) as a reference. Create `.env` only for overrides and keep it out of Git. The example enables Ollama, so clear `LLM_URL` and `LLM_MODEL` if you only want local scorecard rules.

<details>
<summary><strong>Environment variables and defaults</strong></summary>

| Settings | Purpose |
| --- | --- |
| `HOST`, `PORT`, `DB_PATH` | Default to `127.0.0.1`, `3000` and `data/live.sqlite`. Use persistent storage when hosting. |
| `GGUF_PATH` | Load a CPU model in a child process. This takes priority over HTTP model settings. |
| `LLM_URL`, `LLM_MODEL`, `LLM_KEY`, `LLM_TIMEOUT_MS` | Configure Ollama or an OpenAI-compatible chat endpoint. Keep provider credentials on the server. |
| `REDIS_URL` | Enable cross-instance publishing. Both workers must use the same local database file. |
| `VAPID_SUBJECT`, `VAPID_PUBLIC`, `VAPID_PRIVATE` | Configure Web Push. The server generates and stores a key pair by default. |
| `TRUST_PROXY` | Set to `1` only behind one trusted reverse proxy. |

</details>

### Reproduce the hosted CPU model

<details>
<summary><strong>Install the optional CPU worker or use Ollama</strong></summary>

The hosted profile runs SmolLM2-135M-Instruct. The downloader verifies the pinned file size and SHA-256 digest. Allow about 105 MB for the model and use a platform with supported native binaries.

```sh
npm ci --prefix inference --ignore-scripts
node scripts/fetch-model.js
node inference/probe.js
```

Set `GGUF_PATH=data/smollm.gguf` in `.env` and restart. Check `matches[0].ai` in [the local match listing](http://127.0.0.1:3000/api/matches) once the worker is ready.

**Ollama alternative.** Start Ollama with `llama3:latest` available, leave `GGUF_PATH` unset and use the example HTTP settings. Run `node scripts/check-model.js` to exercise the four model operations.

</details>

<details>
<summary><strong>Run two instances with Redis and Docker Compose</strong></summary>

Stop the standalone server, then run `docker compose up --build`. Open ports [3000](http://127.0.0.1:3000/) and [3001](http://127.0.0.1:3001/) in separate windows. Both workers use one Docker volume and Redis. Run `docker compose down` to stop them.

</details>

## How a delivery reaches the screen

The [React client](client/main.jsx) loads the current match through the [Express API](server/routes.js), then subscribes to events over WebSocket. The [shared statistics code](shared/stats.js) calculates the same figures for the scorecard and question responses.

The [simulator](server/simulator.js) supplies an outcome. The [scoring engine](server/delivery.js) computes the new score, and the [server](server/engine.js) saves the delivery and settles any completed over in one SQLite transaction. After commit, the [WebSocket hub](server/hub.js) sends the ball with an immediate commentary line. Model work runs separately.

Suppose a fan last saw ball **405** and the server has reached **410**. The [client](client/useMatch.js) reconnects at `/ws?matchId=demo&since=405`. The hub sends **406–410** in order before live play resumes. A commentary correction for 407 never advances the cursor. The sequence keeps increasing across matches.

See [the architecture diagram, data model and scaling trade-offs](ARCHITECTURE.md) and [the full HTTP and WebSocket contract](docs/API.md).

<details>
<summary><strong>Try a live API request with Node.js 22</strong></summary>

Save this example as `check.mjs` and run `node check.mjs`. It requests the three most recent deliveries and prints a top-scorer answer for the current batting side. More balls may arrive between requests.

```js
const base = 'https://krikbuzz-live-production-d91621db.up.railway.app/api'
const { matches } = await fetch(base + '/matches').then(r => r.json())
const match = base + '/matches/demo'
const since = Math.max(0, matches[0].seq - 3)
const { balls } = await fetch(match + '/balls?since=' + since).then(r => r.json())
console.table(balls.map(({ seq, label, legal }) => ({ seq, label, legal })))

const reply = await fetch(match + '/ask', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ question: 'Who is the top scorer?' })
}).then(r => r.json())
console.log(reply.answer, reply.source, reply.evidence?.through)
```

</details>

## AI usage log

**At runtime**, the server calculates the facts. The model chooses among allowed outputs. For example, the [seeded test](test/chase.test.js) adds up R. Sharma’s deliveries to **42 runs**. The model can choose a short answer or one that includes the over. It cannot change 42. The [evidence view](docs/evidence.png) stays fixed as play continues.

| Operation | Model input and decision | If the model is unavailable |
| --- | --- | --- |
| Commentary | One recorded delivery and candidate lines | Keep the immediate local line |
| Ask the match | Supported question and two phrasings of one computed fact | Return the computed answer. Unsupported questions receive a refusal. |
| Chat moderation | Message text and an allow or block choice | Local abuse checks remain active. Subtle abuse can slip through. |
| Innings recap | Alternative sets of three verified highlights | Return the default three highlights |

**During development**, Codex assisted substantially with design, implementation, testing, documentation and deployment. An image model supplied the stadium backdrop. The screenshots come from the running app. The [full usage log](docs/AI-AND-RESEARCH.md) records the model experiments, safeguards, limitations, assets and international product references.

## Verification

On **25 December 2026**, a public check opened **50 WebSockets** and measured four common deliveries after all clients joined. All **200 updates** arrived in order. The worst observed latency upper bound was **386 ms**. The test also checked WebSocket and HTTP replay against the same cursor. This is a short sample from one network. The [report](REPORT.md) includes earlier slower runs and the measurement limits.

| Command | What it verifies |
| --- | --- |
| `npm test` | Scoring, roles, persistence, API contracts, AI safeguards and reconnects. The Redis test needs `TEST_REDIS_URL`, supplied in CI. |
| `npm run test:load` | 50 local sockets receiving ten accelerated deliveries each |
| `npm run build` then `npm run test:browser` | Installed Chrome, offline reload, account flow, replay and layouts from 320 to 1440 pixels |
| `node scripts/live-check.js` | 50 clients against a running local server, clock bounds and ordered replay |
| `node scripts/check-site.js` | A fresh phone-sized Chrome session, live updates, answer evidence, offline scorecard and reconnection |

The last two commands accept an optional origin as their final argument. They default to `http://127.0.0.1:3000`. Run load checks only against a service you control.

[CI results](https://github.com/devyanshujasud-ai/acciojob/actions/workflows/test.yml) · [Public load test](https://github.com/devyanshujasud-ai/acciojob/actions/runs/51267658089) · [Service health](https://krikbuzz-live-production-d91621db.up.railway.app/api/health) · [Deployment and rollback](docs/DEPLOY.md)

The Railway demo uses a pinned application revision and a persistent volume. Publishing a GitHub commit alone does not update the running service. A host must keep the Node process running for the simulator to continue.

# Krikbuzz Live · Round 2 project report

**25 December 2026 · [Open live match](https://krikbuzz-live-production-d91621db.up.railway.app/) · [Repository](https://github.com/devyanshujasud-ai/acciojob) · [Verified application revision](https://github.com/devyanshujasud-ai/acciojob/commit/88ffeedc8db27fcfa1d628a6d4cc2073f8930ca3)**

On 25 December, a fresh Chrome session on the public app received a live update, opened replay, inspected a model-assisted answer, reopened the saved scorecard offline and reconnected. A separate 50-client check received all 200 updates within a one-second bound. The biggest remaining risk is keeping the service available through 31 January.

![Krikbuzz Live desktop view](docs/desktop.png)

## Review the product in two minutes

1. Open the [live match](https://krikbuzz-live-production-d91621db.up.railway.app/) as a guest. Check that the ball chips change, rewind an over, step through deliveries, then return to live play.
2. In **Ask the match**, ask who leads the scoring. Tap **Show the balls**. The calculation stays frozen at its recorded sequence as the match advances. Try asking about tomorrow’s weather.
3. In **Preferences**, switch commentary to Hindi, enable spoken highlights or try low data mode. Briefly go offline, return, then open **Catch me up → Replay details**.
4. Open **Scorecard** to search players and **Insights** for over breakdowns and innings recaps. Sign up with a unique test email to use chat and the free points quiz. [Login and local admin instructions](README.md#test-logins) are in the README.

## Evaluation checklist

Weights are from the supplied brief. Only the organisers can award scores.

| Area | Weight | Implementation and evidence |
| --- | ---: | --- |
| M1 · Auth and roles | 10 | Salted scrypt hashes, expiring bearer sessions and admin-only simulation. Tests cover login, logout, duplicate signup, attempted role assignment and fan rejection. Public signup creates fans only. |
| M2 · Feed and data | 12 | A permanent demo loops through simulated T20s. Increasing sequence numbers, legal-ball overs, extras, wickets, free hits and run rates are stored in SQLite. Account, chat, picks and cursor survive restart tests. |
| M3 · Realtime | 20 | The server commits each delivery, replays strictly later sequences and switches each socket to live delivery. Public checks on 23 and 25 December passed on this release. Timing remains network-dependent. |
| M4 · Predictions | 15 | The server locks a next-over pick at the first delivery, including an extra. A transaction and unique key prevent double entries. Tests cover concurrency, late requests and 10/3/0 points. Live standings update after settlement. |
| M5 · Fan chat | 10 | Stored messages, WebSocket updates, a rolling five-message limit per ten seconds, local rules and model moderation. Tests check HTTP 422 for abuse and 429 for excess. The small model can misclassify messages. |
| M6 · AI | 18 | The score is published before model work. A valid local commentary line ships immediately. The model selects verified wording, answers and recaps. Unknown questions receive a refusal. Delivery evidence shows how the answer was calculated. |
| M7 · UX and engineering | 15 | Tests, documentation, responsive views at 320, 390, 820 and 1440 pixels, loading and error states, labels, keyboard controls and focus management. Manual screen-reader verification remains. |

## Extra features

The brief allows up to 30 bonus points. Availability and actual scoring depend on the review.

| Feature | Evidence and limits |
| --- | --- |
| G1 · Two instances | [GitHub Actions](https://github.com/devyanshujasud-ai/acciojob/actions/runs/51267260807) exercised two Node instances sharing SQLite with Redis pub/sub. The hosted demo runs one instance. Docker Compose itself has not been exercised here. |
| G2 · Innings recap | The public API returned both prior innings with three highlights each and model attribution. |
| Offline PWA | A fresh phone-sized Chrome context loaded the public app, went offline, reopened the saved scorecard and reconnected. |
| Wicket notifications | Opt-in Web Push with stored VAPID identity. Replay requests a renewable mute per tab. Tests cover subscription validation, expiry, multiple tabs and browser controls. Real push delivery remains unverified. |
| Voice Ask and playback | Browser recognition, typed fallback, spoken recaps and optional English or Hindi live audio. Simulated recognition and playback tests passed. Real microphone and speaker behaviour varies by device. |
| Extra interaction design | Rewind, a recovery count, answer evidence, an offline glossary, low data mode, over charts, commentary filters, player search and partnership tracking. [Research notes](docs/AI-AND-RESEARCH.md) describe product references from Australia and England. |

## Measurements

| Check | Observed result |
| --- | --- |
| [CI on the deployed source](https://github.com/devyanshujasud-ai/acciojob/actions/runs/51267260807) | 24 server tests including Redis and 13 Chrome checks passed. The accelerated 50-socket test received all 500 events with a 3 ms maximum on the runner. |
| Local checks | 23 server passes with Redis skipped locally. 13 Chrome passes. Accelerated fan-out delivered 500 events with p95 18 ms and maximum 21 ms. |
| 25 Dec · [Public check from the developer computer](scripts/live-check.js) | 50 sockets × 4 common balls after sequence 84,498. All 200 arrived in order. p95 upper bound 354 ms, worst 386 ms. Joining took 2,047 ms. Ball intervals were 2,503, 2,502 and 2,503 ms. |
| 23 Dec · [GitHub runner to public app](https://github.com/devyanshujasud-ai/acciojob/actions/runs/51267658089) | 50 sockets × 4 common balls. All 200 arrived in order. p95 upper bound 512 ms, worst 526 ms. Joining took 728 ms. Ball intervals were 2,603, 2,503 and 2,504 ms. |
| 23 Dec · Developer computer to public app | All 200 updates arrived in order. p95 upper bound 339 ms, worst 564 ms. Joining took 1,756 ms. Ball intervals were 2,503, 2,503 and 2,502 ms. |
| Reconnect | Each of these public runs replayed the next three expected sequences over WebSocket and HTTP. A separate Chrome check verified the cached scorecard and a return to Live. |
| Storage | The codec test reduced the sample JSON bodies from 84,547 to 27,415 bytes, approximately 68% smaller. This excludes database indexes, transport framing and assets. Every decoded field matched. |
| Hosted model | A fresh visitor got a model-selected top-scorer answer with supporting balls. The public endpoint also answered wickets remaining, explained that no chase target existed yet and refused a future result. |
| Repository | Public, created on 22 December. A scan of the first 104 commits for common credential patterns and sensitive filenames found two references to the same test fixture. Both versions create temporary passwords at runtime. No embedded credentials were identified by this limited check. |

**What the latency numbers mean.** The check waits for all subscribers to finish joining and replaying. It samples clock offset before and after and evaluates four subsequent common deliveries. An earlier release had a slow run from the developer computer with 70 of 200 upper bounds at or above one second, worst 3,591 ms. A [separate runner check](https://github.com/devyanshujasud-ai/acciojob/actions/runs/51266410090) on that version passed at 712 ms. The latest release avoids redundant frames and cache writes and reports server enqueue time. The improvement cannot be attributed to one change. Short tests do not guarantee future performance across networks.

## Still open before submission

- **Hosting through 31 January.** [Railway trial terms](https://docs.railway.com/pricing/free-plan) say services stop after 30 days or credit exhaustion. Monitor credits and storage, arrange continued hosting before that point and recheck the public link. The [deployment guide](docs/DEPLOY.md) explains the manually pinned revision.
- **Submission cutoff.** The [official rules](https://acciojob.com/aiopen/rules) give 26 December at 11:59 PM IST. The [event page](https://acciojob.com/aiopen) and supplied form indicate 27 December. Plan around the earlier cutoff. The form says links lock after submission.
- **Device verification.** Check actual push receipt, speech input and playback on the intended phone. Check keyboard and screen-reader navigation manually.
- **Authorship and walkthrough.** AI assistance was substantial. Review the [usage log](docs/AI-AND-RESEARCH.md) and the code. Only make accurate declarations. The rules describe a single 15–20 minute AI walkthrough after submission.

## Three-line description

Krikbuzz Live lets fans follow a simulated T20, rewind play, chat, predict over totals and catch up in English or Hindi.

React, Node.js, SQLite and WebSockets replay missed balls in order. SmolLM2 selects answers backed by the recorded deliveries.

Next, I’d test longer sessions across regions, verify phone accessibility and move shared storage to PostgreSQL for multiple hosts.

## Walkthrough questions

1. **How does a fan recover missed balls?** The client sends its last applied sequence. The server streams later committed rows in order before resuming live updates. A forward gap triggers recovery.
2. **How do answers stay factual?** The server identifies a supported question and calculates one answer. The model can only choose wording tied to that answer. The interface freezes the relevant deliveries and formula.
3. **What would fail first at 100,000 fans?** Socket queues, network egress and mass reconnects are likely pressure points. The next steps are multiple gateways, shared transactional storage, cached snapshots and a durable replay log. See [architecture and trade-offs](ARCHITECTURE.md).

[Mobile screenshot](docs/mobile.png) · [API contract](docs/API.md) · [Verification commands](README.md#verification)

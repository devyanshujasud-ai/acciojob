# Krikbuzz Live · Round 2 project report

**Review date — 23 December 2026, IST**

**Repository — [devyanshujasud-ai/acciojob](https://github.com/devyanshujasud-ai/acciojob)**

**Status — Built and tested locally. Public hosting and final submission are pending.**

![Krikbuzz Live desktop view](docs/desktop.png)

## Evaluation checklist

The weights below come from the supplied brief. They are not awarded scores.

| Area | Weight | Implementation and evidence |
| --- | ---: | --- |
| M1 · Auth and roles | 10 | Salted scrypt hashes, expiring bearer sessions, server roles and admin-only simulation. Tests cover duplicate signup, role injection, fan rejection, login and logout. |
| M2 · Feed and model | 12 | Per-delivery persistence, ordered replay, legal overs, extras, wickets, strike rotation, targets and run rates. Restart test preserves account, chat, picks and cursor. |
| M3 · Realtime | 20 | The demo loops roughly every 2.5 seconds per ball. Each socket replays in order before live delivery. Both local 50-client runs passed. The public one-second target is unverified. |
| M4 · Predictions | 15 | Server-authoritative next-over window. A unique database key and shared transaction enforce one entry. Tests race submissions, reject late entries and verify 10/3/0 scoring. Leaderboard updates are pushed. |
| M5 · Fan chat | 10 | Live persisted chat, rolling five messages per ten seconds, local and model moderation, 422 for abuse and 429 for excess. Filters have limits. |
| M6 · AI | 18 | Live commentary selection runs after persistence and publication. Question answering selects verified statistics or declines. Llama 3 exercised locally. A hosted provider still needs configuration. |
| M7 · Engineering and UX | 15 | Automated HTTP, WebSocket and browser tests, mobile layout, keyboard navigation, focus indicators, labels, loading, empty and error states. Manual screen-reader review is still advisable. |

## Optional features and bonus work

| Feature | Evidence and remaining checks |
| --- | --- |
| G1 · Redis | [GitHub Actions run](https://github.com/devyanshujasud-ai/acciojob/actions/runs/51141175971) passed with a Redis service and two app instances sharing a database. The Docker Compose topology itself has not been run here. |
| G2 · Innings recap | Three highlights chosen from computed facts. Insights retains the previous match recap. The local model returned a valid three-item selection. |
| Offline PWA | Chrome reloaded the cached app offline, displayed the scorecard and reconnected. |
| Wicket notifications | Opt-in Web Push, stored signing identity and unsubscribe flow. API validation tested. Actual device notification delivery has not been verified. |
| Voice Ask | Speech recognition and typed input, plus optional speech synthesis for recaps. Live microphone and speaker behaviour require device checks. |
| International app research | [Research notes](docs/AI-AND-RESEARCH.md) cover Australian and English references. Extra features include missed-play audio, boundary and wicket filters, selectable over charts, player search and partnership tracking. |

The brief lists up to 30 bonus points. Public operation is still required for live bonus evaluation.

## Test evidence

| Check | Observed result |
| --- | --- |
| Server suite | 16 local passes and one Redis test reserved for a configured Redis service. CI runs the extra test. |
| Accelerated fan-out | 50 sockets × 10 deliveries. All 500 received in sequence. One measured run had p95 of 8 ms and a maximum of 12 ms. |
| Continuous simulation with local AI configured | 50 sockets × 4 deliveries. All 200 received, maximum 4 ms. Reconnect and HTTP history agreed. |
| Browser | Six Chrome checks passed, covering signup, chat, a pick, Q&A, offline reload, and widths of 320, 390, 820 and 1440 pixels. |
| Real model | Local Llama 3 returned valid choices for a safe message, an insult, commentary, the top scorer and a three-highlight recap. |
| Repository | GitHub confirmed the repository is public and was created on 22 December after the stated opening date. History was checked for common credential patterns. No positive matches were found. |

Measurements use one machine and the server's delivery timestamp. They exclude public internet latency. Reproduce using the [README commands](README.md#verification) and inspect the [latest automated runs](https://github.com/devyanshujasud-ai/acciojob/actions).

## Submission readiness

- [x] Public repository, over 60 new commits, environment template, setup and test account instructions.
- [x] Architecture, exact contract reference, feature status, AI assistance log and mobile screenshot.
- [ ] The starting commit is dated 22 December and the implementation commits are dated 23 December. Five distinct days of contributions have not elapsed. Keep future changes genuine.
- [ ] Deploy on a persistent host, verify model connectivity, check a private browser window and rerun the public load test. Ensure continuous availability through January 31. Localhost is unsuitable as a submission URL.
- [ ] Verify microphone input, notification delivery and screen-reader navigation on actual devices.
- [ ] Review the programme's AI and authorship conditions. Significant AI assistance was used. Only make declarations that are true. No application was submitted.

The supplied form lists **27 December at 11:59 PM IST** as the deadline and says links lock after submission.

## Three-line project description

Krikbuzz Live follows a simulated T20 with instant scores, fan chat, over quizzes and a spoken catch-up.

React, Node, SQLite and WebSockets power ordered replay. A language model selects commentary and answers from verified match facts.

Next steps are public latency testing, device checks and moving the journal to Postgres for multi-host scaling.

## Walkthrough

1. **Why are reconnects reliable?** Every ball is committed before broadcast. A fan supplies the last applied sequence, replays strictly later rows and rejoins the live stream. Sequence gaps trigger recovery.
2. **How does AI stay factual?** The server computes the numbers. The model can select only one verified answer ID. Unknown questions receive a refusal, and model delays cannot delay a committed score.
3. **What breaks at 100,000 fans?** Socket fan-out, egress and reconnect queues are the first concerns. Multiple gateways, cached snapshots, a durable replay log and shared transactional storage are the next steps. See [the design notes](ARCHITECTURE.md).

[View the phone layout](docs/mobile.png) · [Deployment guide](docs/DEPLOY.md) · [API reference](docs/API.md)

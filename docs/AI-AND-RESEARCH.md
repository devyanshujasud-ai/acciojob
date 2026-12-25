# Design research and AI usage log

## International product references

[Cricket Australia Live](https://www.cricket.com.au/cricket-australia-live-app) highlights wicket replays and event alerts. [England Cricket](https://www.ecb.co.uk/mobile/) brings in-play highlights together with live scores. The [England Cricket app listing](https://play.google.com/store/apps/details?id=com.othermedia.EcbCricket) also describes personalised alerts and quizzes.

This project adapts those needs to a simulated feed. **Catch me up** uses up to 250 missed deliveries, or the last 18 on an uninterrupted connection. It totals runs and wickets and surfaces up to eight recent highlights with optional speech playback. **Insights** lets a fan select an over and examine its deliveries without leaving the live score. **Rewind** hides future scores, and **Show the balls** lets fans audit a saved answer. English and Hindi playback, a built-in cricket glossary and compact delivery data are intended to help on mobile devices. No claim of exclusive features is made.

## Development assistance

On December 23, 2026, Codex interpreted the supplied brief, researched features, wrote the application, tests and documentation, generated the commit sequence, and ran automated checks. The stadium backdrop was generated with an image model and compressed to WebP. The brand mark is original SVG. Flags come from flag-icons. The interface uses Lucide, Inter and Barlow Condensed. The screenshots in this repository were captured from the running project with Playwright.

On December 25, 2026, Codex revised the README, captured the replay and answer evidence screens from the seeded app, checked the public deployment in a fresh Chrome context and repeated the public 50-client test. The updated [report](../REPORT.md) records the results and limitations.

This is a substantial AI-assisted implementation. A candidate should check the programme rules, disclose this assistance and independently review the code before making any authorship declaration.

## Runtime AI

| Operation | Inputs and response boundary | Degraded behaviour |
| --- | --- | --- |
| Commentary | One committed delivery and valid sentence candidates. The model selects a sentence ID | A local line is already present before model work |
| Ask the match | Supported question and answer candidates from the selected innings | Local matching, or a refusal for unsupported questions |
| Moderation | Public chat message and allow/block choices | Local terms remain enforced. Subtle abuse may slip through |
| Innings summary | Computed facts grouped into verified lists of three | A deterministic three-item recap |

Commentary, question responses and recaps use constrained selection. The application constructs verified alternatives before asking the model. The question parser chooses the metric, and model output controls wording only. A timeout, cooldown or concurrency cap can skip model work. The first simulated history is seeded locally. The hosted CPU profile uses [SmolLM2-135M-Instruct Q4_K_M](https://huggingface.co/bartowski/SmolLM2-135M-Instruct-GGUF/tree/09816acd5d99df7be770d85ea30822623dab342c). [The downloader](../scripts/fetch-model.js) checks the file size and SHA-256 against the pinned revision. Run the [CPU setup and probe](../README.md#reproduce-the-hosted-cpu-model) to repeat the checks.

The small model's sentiment prompt was revised after a false rejection in testing. The revised local probe accepted four friendly messages and rejected three hostile examples, then produced constrained commentary, a top-scorer answer and three highlights. This is a small smoke test. Sentiment can confuse sports criticism with abuse, and multilingual insults may escape the filter. Hindi commentary is a delivery-based template translation with optional browser speech.

The local integration check used Llama 3 through [Ollama structured output](https://docs.ollama.com/capabilities/structured-outputs). An unconstrained probe returned extra text. Restricting replies to JSON string enums fixed the issue. A synthetic positive chat passed, an insult was blocked, and valid choices were returned for a single, the top scorer and three innings highlights. Run `node scripts/check-model.js` with Ollama and llama3:latest available to repeat. This script fails if the provider falls back. A different local tag can be supplied via OLLAMA_MODEL.

The server can also call an OpenAI-compatible endpoint, for example one following [Groq's API format](https://console.groq.com/docs/openai). With a remote provider, match facts, chat text and supported questions may leave the host. Account passwords and session tokens are not part of prompts. Voice recognition may use a browser vendor's speech service. Do not include sensitive information in chat or spoken questions.

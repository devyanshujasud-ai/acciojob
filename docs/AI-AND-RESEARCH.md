# Design research and AI usage log

## International product references

[Cricket Australia Live](https://www.cricket.com.au/cricket-australia-live-app) highlights wicket replays and event alerts. [England Cricket](https://www.ecb.co.uk/mobile/) brings in-play highlights together with live scores. The [England Cricket app listing](https://play.google.com/store/apps/details?id=com.othermedia.EcbCricket) also describes personalised alerts and quizzes.

This project adapts those needs to a simulated feed. **Catch me up** uses missed sequence numbers, or the last 18 deliveries on an uninterrupted connection. It totals runs and wickets and surfaces up to eight recent highlights with optional speech playback. **Insights** lets a fan select any over and examine its deliveries without leaving the live score. These are design choices, not a claim that no other app has similar features.

## Development assistance

On December 23, 2026, Codex interpreted the supplied brief, researched features, wrote the application, tests and documentation, generated the commit sequence, and ran automated checks. The stadium backdrop was generated with an image model and compressed to WebP. The brand mark is original SVG. Flags come from flag-icons. The interface uses Lucide, Inter and Barlow Condensed. The screenshots in this repository were captured from the running project with Playwright.

This is a substantial AI-assisted implementation. A candidate should check the programme rules, disclose this assistance and independently review the code before making any authorship declaration.

## Runtime AI

| Operation | Inputs and response boundary | Degraded behaviour |
| --- | --- | --- |
| Commentary | One committed delivery and valid sentence candidates. The model selects a sentence ID | A local line is already present before model work |
| Ask the match | Supported question and answer candidates from the selected innings | Local matching, or a refusal for unsupported questions |
| Moderation | Public chat message and allow/block choices | Local terms remain enforced. Subtle abuse may slip through |
| Innings summary | Computed facts grouped into verified lists of three | A deterministic three-item recap |

Commentary and recaps use constrained selection, not free-form prose. A provider timeout, cooldown or concurrency cap can skip model work. The interface reports configuration, which does not guarantee every event reached a provider. The first simulated history is seeded locally.

The local integration check used Llama 3 through [Ollama structured output](https://docs.ollama.com/capabilities/structured-outputs). An unconstrained probe returned extra text. Restricting replies to JSON string enums fixed the issue. A synthetic positive chat passed, an insult was blocked, and valid choices were returned for a single, the top scorer and three innings highlights. Run `node scripts/check-model.js` with Ollama and llama3:latest available to repeat. This script fails if the provider falls back. A different local tag can be supplied via OLLAMA_MODEL.

The server can also call an OpenAI-compatible endpoint, for example one following [Groq's API format](https://console.groq.com/docs/openai). With a remote provider, match facts, chat text and supported questions may leave the host. Account passwords and session tokens are not part of prompts. Voice recognition may use a browser vendor's speech service. Do not include sensitive information in chat or spoken questions.

# AI and AI-developer-tool API shutdowns (as of 27 December 2026)

Status labels used below:
- **FUTURE**: the date is after 27 December 2026.
- **PAST**: the date is on or before 27 December 2026.
- **CONFIRMED**: I opened the vendor's own page and read the date there.
- **NOT CONFIRMED**: the date comes from a search snippet, a tracker or a secondary site only.

Repository counts come from Sourcegraph's public code search. Treat them as floors, not totals. See the Gaps under adoption size for why.

## Which candidates rank highest for Sunset Radar?

### Takeaway
The best AI-only pick is OpenAI's text-to-speech models, which shut down on 6 January 2027. All three models that `/v1/audio/speech` supports go away, and the official replacement does not run on that endpoint. Its weakness is runway: only 10 days are left. If more runway matters more than a vendor switch, Microsoft Foundry Agents (classic), 31 March 2027, is the best AI option. Lemon Squeezy (payments, not AI, 31 March 2027) may beat both.

### Cited Findings

| Rank | What is ending | Date | Status | Forced vendor switch? | Main code signature |
|---|---|---|---|---|---|
| 1 | OpenAI text-to-speech models `tts-1`, `tts-1-hd`, `gpt-4o-mini-tts` | 6 Jan 2027 | FUTURE, CONFIRMED | Partly: the official path stays with OpenAI but on a different API | `audio.speech.create` with `tts-1` or `gpt-4o-mini-tts` |
| 2 | Microsoft Foundry Agents (classic) | 31 Mar 2027 | FUTURE, CONFIRMED | No, in-vendor rewrite | `agents.create_agent(`, `agents.threads.create`, `agents.runs.create_and_process` |
| 3 | Google Custom Search JSON API | 1 Jan 2027 | FUTURE (5 days), CONFIRMED | Yes for whole-web search | `googleapis.com/customsearch/v1` |
| 4 | Azure prompt flow | 20 Apr 2027 | FUTURE, CONFIRMED | Product switch, same vendor | `flow.dag.yaml`, `from promptflow` |
| 5 | Chroma Cloud | Writes stopped 7 Dec 2026, reads stopped 22 Dec 2026 | PAST (5 days), CONFIRMED | Yes, or self-host | `chromadb.CloudClient(`, `api.trychroma.com` |

- Sources: [OpenAI text-to-speech guide](https://developers.openai.com/api/docs/guides/text-to-speech), [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations), [Foundry Agents classic](https://learn.microsoft.com/en-us/azure/foundry-classic/agents/whats-new), [Custom Search JSON API](https://developers.google.com/custom-search/v1/overview), [prompt flow](https://learn.microsoft.com/en-us/azure/machine-learning/prompt-flow/overview-what-is-prompt-flow), [Chroma Cloud wind-down](https://www.trychroma.com/cloud-wind-down).

### Inferences
- OpenAI text-to-speech ranks first because it combines an official date, a workflow change rather than a model rename, and calls inside real product code. In a sample of 30 repository owners, 16 were GitHub organizations.
- Custom Search has the cleanest forced exit, but the fix is usually one search function. That is weak for a "needs engineering time" pitch.
- Prompt flow has the most distinctive file name and a real rebuild. The public footprint I could find is small and mostly Microsoft samples, so 100 company leads looks unlikely.
- Chroma Cloud users can move to open-source Chroma with a client change, so the pain may be lower than the shutdown suggests. The public footprint is also small.

### Gaps
- Nobody has confirmed that any candidate yields 100 company-owned repositories. That needs an authenticated GitHub code search. I had no GitHub login and the `gh` tool is not installed.

## What exactly ends, when, and what breaks, for each strong candidate?

### Takeaway
Five AI candidates have confirmed dates between 1 January and 20 April 2027 or ended within the last week. Three more confirmed ones are later or weaker: Google Video Intelligence, Instant Cloud and Azure Content Moderator.

### Cited Findings

**1. OpenAI text-to-speech: FUTURE, 6 January 2027**
- OpenAI's guide says the three models "are deprecated and will shut down on January 6, 2027", and "This is a change of API workflow: gpt-realtime-2.1-mini isn't a supported model for /v1/audio/speech." — [OpenAI text-to-speech guide](https://developers.openai.com/api/docs/guides/text-to-speech)
- The same guide lists only GPT-4o mini TTS, `tts-1` and `tts-1-hd` as models the `speech` endpoint supports. — [OpenAI text-to-speech guide](https://developers.openai.com/api/docs/guides/text-to-speech)
- OpenAI warns that with the replacement "The generated speech may not match your text word for word." It tells teams that need an exact reading to compare the recording with the source text. — [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations)
- Notice was given on 1 October 2026. — [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations)
- Code strings: `audio.speech.create`, `/v1/audio/speech`, `"tts-1"`, `"tts-1-hd"`, `"gpt-4o-mini-tts"`. — [OpenAI text-to-speech guide](https://developers.openai.com/api/docs/guides/text-to-speech)

**2. Microsoft Foundry Agents (classic): FUTURE, 31 March 2027**
- Microsoft says "Agents (classic) are now deprecated and will be retired on March 31, 2027. Use the new agents in the generally available Microsoft Foundry Agents Service." — [Microsoft Learn](https://learn.microsoft.com/en-us/azure/foundry-classic/agents/whats-new)
- Threads become conversations, runs become responses, and `create_agent()` becomes `create_version()`. `create_agent()` was removed in SDK v2.0.0. — [Microsoft migration guide](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/migrate)
- Connected Agents and Deep Research do not carry over. Microsoft suggests the A2A tool and a deep research model with web search. — [Microsoft migration guide](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/migrate)
- Microsoft offers a migration tool for code, but it does not move past runs, threads or messages. — [Microsoft migration guide](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/migrate)
- Code strings: `project_client.agents.create_agent(`, `agents.threads.create(`, `agents.messages.create(`, `agents.runs.create_and_process(`, and C# `CreateThreadAsync` or `CreateRunAsync`. — [Microsoft migration guide](https://learn.microsoft.com/en-us/azure/foundry/agents/how-to/migrate)

**3. Google Custom Search JSON API: FUTURE, 1 January 2027**
- "Existing Custom Search JSON API customers have until January 1, 2027 to transition to an alternative solution." The API is already closed to new customers. The page was last updated on 16 December 2026. — [Google](https://developers.google.com/custom-search/v1/overview)
- Google offers Vertex AI Search for up to 50 domains. For full web search it asks customers to contact Google. — [Google](https://developers.google.com/custom-search/v1/overview)
- Code strings: `googleapis.com/customsearch/v1`. From my own knowledge, not checked: `build("customsearch", "v1")`, `GOOGLE_CSE_ID` and LangChain's `GoogleSearchAPIWrapper`.

**4. Azure prompt flow: FUTURE, 20 April 2027**
- "Prompt flow in Microsoft Foundry and Azure Machine Learning will be retired on April 20, 2027." — [Microsoft Learn](https://learn.microsoft.com/en-us/azure/machine-learning/prompt-flow/overview-what-is-prompt-flow)
- The web authoring tool, the VS Code extensions and the container images stop being supported or available. The images `promptflow-runtime`, `promptflow-runtime-stable` and `promptflow-python` are named. — [Microsoft Learn](https://learn.microsoft.com/en-us/azure/machine-learning/prompt-flow/overview-what-is-prompt-flow)
- The replacement is Microsoft Agent Framework. Microsoft says migration includes "rebuilding the application or workflow in the new framework". — [Microsoft Tech Community](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/prompt-flow-is-being-retired/4513587)
- The two Microsoft pages disagree on interim support. The blog says security fixes continue until the date. The Learn page says the container images no longer receive security updates. — [Tech Community](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/prompt-flow-is-being-retired/4513587); contradicted by [Microsoft Learn](https://learn.microsoft.com/en-us/azure/machine-learning/prompt-flow/overview-what-is-prompt-flow)

**5. Chroma Cloud: PAST, 22 December 2026**
- Writes were disabled on 7 December 2026. From 22 December 2026 "Chroma Cloud will no longer serve read requests." Notice was published on 23 October 2026. — [Chroma](https://www.trychroma.com/cloud-wind-down)
- Open-source ChromaDB continues under Apache 2.0, and Replit will keep contributing. — [Chroma](https://www.trychroma.com/cloud-wind-down)

**Lower-ranked, dates confirmed on the vendor page**
- Google Video Intelligence API: FUTURE. Usable "until September 14, 2027, when it will be shut down." Google recommends Gemini models. Signature `videointelligence`. — [Google Cloud](https://docs.cloud.google.com/video-intelligence/docs/deprecations)
- Instant Cloud (database used by AI-built apps): FUTURE. "On August 31st, 2027, all cloud apps will shut down." Users can self-host. Signature `@instantdb/`. — [Instant](https://www.instantdb.com/essays/instant_team_joins_openai)
- Azure Content Moderator: FUTURE. The service page says 15 March 2027 and names Azure AI Content Safety as the replacement. — [Microsoft Learn](https://learn.microsoft.com/en-us/azure/ai-services/content-moderator/overview); contradicted by [Microsoft Lifecycle](https://learn.microsoft.com/en-us/lifecycle/end-of-support/end-of-support-2027), which lists 31 March 2027
- Firebase Studio: FUTURE, 22 March 2027. Remaining data is deleted. Replacements are Google Antigravity and Google AI Studio. Signature `.idx/dev.nix`. — [Firebase](https://firebase.google.com/docs/studio/migrating-project)
- Sourcegraph Cody: FUTURE, end of life on 31 January 2027. No one-for-one replacement is offered. — [Sourcegraph](https://sourcegraph.com/blog/sunsetting-cody-future-of-code-intelligence)
- Vertex Explainable AI: FUTURE, 16 March 2027. Vertex AI Feature Store (Legacy) and Optimized online serving: FUTURE, 17 February 2027. — [Google Cloud](https://docs.cloud.google.com/vertex-ai/docs/deprecations)
- Amazon Q Developer IDE plugins: FUTURE, 30 April 2027. Replacement is Kiro. — [AWS](https://docs.aws.amazon.com/general/latest/gr/sunset_services.html)
- Inception Mercury API: FUTURE by one day, 28 December 2026. — [Inception](https://docs.inceptionlabs.ai/support/wind-down)

### Inferences
- After 6 January 2027, no currently listed OpenAI model will serve `/v1/audio/speech`. OpenAI does not say the endpoint itself is being removed, so do not claim that.
- Products that must read exact text (audiobooks, accessibility, phone menus) have a strong reason to leave OpenAI for a dedicated text-to-speech vendor. This is my reading of the word-for-word warning, not an OpenAI statement.
- Firebase Studio is weak for leads. The `.idx/dev.nix` file only configures the editor, so deleting it does not break the product.
- Cody is a developer tool. Leaving it needs little change to product code.

### Gaps
- Chroma's page does not list code strings. `chromadb.CloudClient(` and `api.trychroma.com` are from my own knowledge plus code-search hits.
- I did not check whether Azure's own text-to-speech models offer a drop-in route for OpenAI users.

## What is the final status of the other vendors on the checklist?

### Takeaway
Most of the famous OpenAI and GitHub shutdowns are already past. No Anthropic, Langfuse, Portkey or Helicone API shutdown with a 2027 date turned up.

### Cited Findings

**OpenAI** (all from [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations), CONFIRMED)

| Item | Date | Status | Replacement |
|---|---|---|---|
| Realtime beta header `OpenAI-Beta: realtime=v1` | 12 May 2026 | PAST | Generally available Realtime API |
| Assistants API | 26 Aug 2026 | PAST | Responses and Conversations APIs |
| Videos API and Sora 2 models | 24 Sep 2026 | PAST | "No one-to-one replacement" |
| `gpt-3.5-turbo-instruct` (legacy completions) | 28 Sep 2026 | PAST | `gpt-5.6-terra` |
| Agent Builder | 30 Nov 2026 | PAST | Agents SDK or ChatGPT Workspace Agents |
| Evals API, dashboard and Datasets | 30 Nov 2026 | PAST | Promptfoo |
| `/v1/prompts` | 30 Nov 2026 | PAST | Move prompts into code |
| Self-serve fine-tuning API | 15 Dec 2026 | PAST | None for training; endpoints return HTTP 410 |
| `gpt-4o`, `gpt-4o-mini`, `gpt-4.1`, `gpt-4.1-mini` | 14 Jan 2027 | FUTURE | `gpt-6-luna` (model rename) |
| `whisper-1` and `gpt-4o-transcribe` family | 26 Feb 2027 | FUTURE | `gpt-live-transcribe` or `gpt-transcribe` |
| `/v1/audio/translations` | 26 Feb 2027 | FUTURE | `/v1/realtime/translations` |

- Existing fine-tuned OpenAI models still serve requests until their base model shuts down. — [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations)

**Microsoft**
- Azure OpenAI Assistants: PAST. The page says "The Assistants API is retired." — [Microsoft Learn](https://learn.microsoft.com/en-us/previous-versions/azure/foundry-classic/openai/concepts/assistants). The date of 26 August 2026 is NOT CONFIRMED; it came from a search summary of a [Microsoft Q&A thread](https://learn.microsoft.com/en-us/answers/questions/5790094/will-azure-openai-assistants-api-specifically-be-d).
- Azure AI Inference SDK: PAST, 26 August 2026, NOT CONFIRMED. A search summary cited a Learn page I did not open.
- Custom Vision: FUTURE, 25 September 2028, NOT CONFIRMED on a page I opened. — [message centre mirror](https://mc.merill.net/message/AZ502914)
- Document Intelligence v2.1: FUTURE, 15 September 2027, NOT CONFIRMED on a page I opened. It is a version upgrade. — [Microsoft Learn, seen in search](https://learn.microsoft.com/en-us/azure/ai-services/document-intelligence/whats-new?view=doc-intel-4.0.0)

**GitHub Models**
- PAST, retired on 30 July 2026, seen in search results but not opened. — [GitHub changelog](https://github.blog/changelog/2026-07-01-github-models-is-being-fully-retired-on-july-30-2026)

**AWS**
- The only AI-related 2027 entries I saw on the AWS sunset list are Amazon Q Developer IDE plugins (30 April 2027), DevOps Guru (29 September 2027) and SageMaker Profiler (30 June 2027). — [AWS](https://docs.aws.amazon.com/general/latest/gr/sunset_services.html)

**Startups**
- remove.bg self-serve API: PAST, 1 December 2026, NOT CONFIRMED. The official FAQ now redirects to a Canva help page that blocked my request. — [Photoroom, a competitor](https://www.photoroom.com/blog/remove-bg-shutting-down)
- The remove.bg replacement is the Leonardo.Ai API. Endpoint, auth header, request and response formats all change. — [Leonardo.Ai](https://docs.leonardo.ai/docs/migrate-from-the-removebg-api-to-leonardoai)
- Humanloop: PAST, 8 September 2025, NOT CONFIRMED. — [Hacker News post](https://hn.svelte.dev/item/44592216)
- Helicone was acquired and is reported to be in maintenance mode, with no shutdown date found. Search results disagreed on the buyer. — [DEV post naming Mintlify](https://dev.to/spanlens/helicone-was-acquired-by-mintlify-here-is-a-migration-checklist-if-you-are-moving-off-41m3); contradicted by [Dealroom naming Experiential Labs](https://app.dealroom.co/news/note/experiential-labs-acquires-llm-observability-startup-helicone)

**Outside the AI scope but strong**
- Lemon Squeezy (payments): FUTURE, CONFIRMED. It "will stop processing transactions on March 31, 2027", and "extensions will not be offered." — [Lemon Squeezy](https://docs.lemonsqueezy.com/migration)
- It recommends Stripe Managed Payments and says ineligible businesses will "need to move to another provider". It advises starting by mid-January 2027. — [Lemon Squeezy](https://docs.lemonsqueezy.com/migration)
- Leads from a tracker, NOT CONFIRMED: Pipedream Workflows (31 Mar 2027), Gadget (31 Mar 2027), Firebase Extensions (31 Mar 2027), Deno Deploy (Apr 2027), Val Town (10 Jan 2027). — [agentdeals.dev tracker](https://agentdeals.dev/shutdowns)

### Inferences
- `whisper-1` probably has very wide use, but the listed replacement `gpt-transcribe` may be close to a model-name change. I did not check its endpoint support.
- A repository with Lemon Squeezy checkout code is very likely a business that charges money. That is a stronger company signal than any AI signature here.

### Gaps
- Anthropic: tracker data showed only model retirements, such as Claude Opus 4.5 on 22 January 2027. I did not open Anthropic's page.
- LangSmith was not checked. PlayHT returned no results.
- TechCrunch's "AI graveyard" list returned a 404, so I could not mine it for more startups.
- Dialogflow ES, Watson Assistant and Vertex Agent Engine: one search found no shutdown date. That is not proof there is none.

## How large is adoption, and how many users look like companies?

### Takeaway
Package downloads are large for the Azure and Google packages, but they do not isolate the part being shut down. OpenAI speech and Google Custom Search showed the widest spread across public repositories.

### Cited Findings

Downloads in the last month, read on 27 December 2026:

| Package | Downloads | Source |
|---|---|---|
| `azure-ai-projects` (PyPI) | 7,434,689 | [PyPI Stats](https://pypistats.org/packages/azure-ai-projects) |
| `chromadb` (PyPI) | 6,762,418 | [PyPI Stats](https://pypistats.org/packages/chromadb) |
| `google-cloud-videointelligence` (PyPI) | 5,810,477 | [PyPI Stats](https://pypistats.org/packages/google-cloud-videointelligence) |
| `azure-ai-agents` (PyPI) | 4,676,647 | [PyPI Stats](https://pypistats.org/packages/azure-ai-agents) |
| `@instantdb/react` (npm) | 1,108,594 | [npm API](https://api.npmjs.org/downloads/point/last-month/@instantdb/react) |
| `@lemonsqueezy/lemonsqueezy.js` (npm) | 605,050 | [npm API](https://api.npmjs.org/downloads/point/last-month/@lemonsqueezy/lemonsqueezy.js) |
| `promptflow` (PyPI) | 40,855 | [PyPI Stats](https://pypistats.org/packages/promptflow) |
| `remove.bg` (npm) | 23,854 | [npm API](https://api.npmjs.org/downloads/point/last-month/remove.bg) |
| `azure-cognitiveservices-vision-contentmoderator` (PyPI) | 5,092 | [PyPI Stats](https://pypistats.org/packages/azure-cognitiveservices-vision-contentmoderator) |

Highest repository count seen per query on [Sourcegraph public search](https://sourcegraph.com/search):

| Query | Repositories (floor) |
|---|---|
| `customsearch/v1` | 389 (repeat runs gave 39 and 25) |
| `v1/audio/speech` | 330 |
| `audio.speech.create` | 134 (another run gave 64; 163 distinct across both) |
| `videointelligence` | 101 |
| `azure.ai.agents` | 33 |
| `api.remove.bg` | 22 |
| `.idx/dev.nix` file | 16 |
| `api.trychroma.com` | 15 |
| `flow.dag.yaml` file | 12 |
| `@lemonsqueezy/lemonsqueezy.js` | 12 |
| `chromadb.CloudClient(` | 4 |

- Owner sample for `audio.speech.create`: 30 of the 163 repositories, spread evenly by stars. 16 belonged to GitHub organizations and 14 to individual users. — [GitHub users API](https://api.github.com/users/)
- Owner sample for `customsearch/v1`: 25 repositories from a partial result. 8 belonged to organizations and 17 to users. — [GitHub users API](https://api.github.com/users/)

### Inferences
- "Organization" on GitHub is not the same as "company". The speech sample also includes vendors and open-source groups such as Hugging Face and Ollama, which are not leads.
- `v1/audio/speech` alone gives false positives, because self-hosted speech servers copy OpenAI's path. Require one of the three model names as well, and drop repositories that point `base_url` at another host.

### Gaps
- Sourcegraph counts are unreliable for ranking. Its index appears to favour starred repositories, every response reported missing backends, and the same query returned very different totals. Some queries returned zero in one run and a real count in another.
- No source gave the number of paying customers for any of these APIs.

# Source Map — AI Engineer Academy

> **Independent educational adaptation.** This project is not an official Anthropic training product, and the generated descriptions must not be presented as Anthropic-authored course material.

This file is generated from `curriculum/sources.json` and `curriculum/chapters/*.json` by `scripts/export_docs.mjs`. Every chapter points to a real inspected file in an upstream repository. The game's own scenarios, names, model profiles, numeric examples, and client records are fictional teaching material.

## Upstream repositories and licenses

- **Game-Anything** (`HKUDS/Game-Anything`) — [https://github.com/HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything) — commit `5583153eb942ab2e9d895acaa24a727dfe5f70c8` — **MIT** — local: `~/Projects/AI-Engineering-Game-Lab/game-anything (existing, not modified)`
- **cwc-workshops** (`anthropics/cwc-workshops`) — [https://github.com/anthropics/cwc-workshops](https://github.com/anthropics/cwc-workshops) — commit `2c65d16c6de16f8f24117d539a712ea706b5dee7` — **Apache-2.0** — local: `sources/cwc-workshops`
- **Agent SDK Workshop** (`anthropics/agent-sdk-workshop`) — [https://github.com/anthropics/agent-sdk-workshop](https://github.com/anthropics/agent-sdk-workshop) — commit `a273fbe2b3776d84cf29f025927d71dcc0982c9f` — **Apache-2.0** — local: `sources/agent-sdk-workshop`
  - Boundary: Claude Agent SDK experiments require the Anthropic SDK/API and are not silently reimplemented as DeepSeek calls.
- **Anthropic Courses** (`anthropics/courses`) — [https://github.com/anthropics/courses](https://github.com/anthropics/courses) — commit `f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77` — **CC-BY-NC-4.0** — local: `sources/courses`
  - License note: Attribution-NonCommercial 4.0. This course is a non-commercial educational adaptation. Original course text is not reproduced as a substitute for the course.
- **Claude Cookbooks** (`anthropics/claude-cookbooks`) — [https://github.com/anthropics/claude-cookbooks](https://github.com/anthropics/claude-cookbooks) — commit `6456e20168a6041444f863c702f8b742497b27a1` — **MIT** — local: `sources/claude-cookbooks`
- **Jane Street Agent Skills — Socratic Tutor** (`janestreet/agent_skills`) — [https://github.com/janestreet/agent_skills](https://github.com/janestreet/agent_skills) — commit `45a7e47ad18b692e0df94df5619bc38b482f3d51` — **MIT** — local: `sources/agent_skills`

All scenarios, clients, models, costs, benchmarks, school records, names, and dialogues in the game are fictional teaching material unless clearly labelled as an official source. Costs, latencies, and quality numbers are simulated teaching assumptions, not Anthropic benchmarks. Simulated lab output is never presented as a live API result.

### What is primary and what is supplementary

- `cwc-workshops` is the **primary workshop source** for agent building blocks, evals, model selection, memory/context, multi-agent architecture, tool/MCP patterns, deployment, and the product workflow. Its README states the workshop materials are not maintained by Anthropic and do not accept contributions.
- `courses` supplements beginner API fundamentals (Chapter 00) and tool use / prompt evaluation lessons. Its license is **CC-BY-NC-4.0**; treat this adaptation as non-commercial educational material.
- `agent-sdk-workshop` supplies supplementary agent-loop, tool, subagent, and memory examples. Its primitives are Claude Agent SDK-specific and are **not** reimplemented on DeepSeek.
- `claude-cookbooks` supplies supplementary orchestrator/worker, security-review, and human-in-the-loop patterns. The original security-review notebook is a Managed Agents workflow.
- `agent_skills` (Jane Street) supplies the Socratic tutoring method: 0–5 skill levels, short diagnostics, one main question at a time, earned progress, and spaced review.
- `Game-Anything` supplies the lightweight plain-ESM game stack conventions, local-serve mindset, Game-Anything manifest/CLI study, and Playwright verification approach. No Game-Anything game or art asset was copied.

## Chapter-by-chapter traceability

### 00 · Engineering Bootcamp

- Mechanism: Request Inspector
- Client (fictional): Mira Solis — Northstar Learning Co-op (fictional)
- Summary: The request-shape lesson is adapted from Anthropic's API fundamentals course and anchored in the Messages API setup used by cwc-workshops building blocks. Terminal, Git, and Python basics are teaching supplements for beginners.
- Source references:
  - **Anthropic Courses — Anthropic API fundamentals — Getting started, Messages format, Parameters**  
    Path: `anthropic_api_fundamentals/README.md`  
    Original: [GitHub](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/anthropic_api_fundamentals/README.md)  
    Used points: API key setup; Messages format; system/user roles; model parameters  
    Official content: The official course defines the API key setup and request flow used as the backbone of this chapter.  
    Game adaptation: The game re-frames the same concepts as a repair scene at a fictional learning co-op; all dialogue and mistakes are original.  
    Added teaching supplement: Terminal, Git, and basic Python onboarding are added for learners who have not yet worked with a code project.
  - **cwc-workshops — Building Blocks — a code-along**  
    Path: `building-blocks/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/building-blocks/README.md)  
    Used points: Messages API; API key from environment; one-line parameter changes  
    Official content: The workshop's setup and Python environment instructions establish the same local-first rhythm used by the labs.  
    Game adaptation: The collision of a client-side key with a role prompt is a fictional classroom incident, not an official workshop scenario.  
    Added teaching supplement: JSON, token, and client/server explanations are concise teaching notes, not verbatim workshop text.

### 01 · Agent Foundations

- Mechanism: Agent Assembly Factory
- Client (fictional): Devon Hale — Wavelength Transit (fictional)
- Summary: The loop and tool-use framing comes from cwc-workshops building blocks and the Anthropic Agent SDK Workshop guided demo. The card factory and fictional transit cases are original game adaptations.
- Source references:
  - **cwc-workshops — Building Blocks — code execution and tool loops**  
    Path: `building-blocks/01_code_execution.py`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/building-blocks/01_code_execution.py)  
    Used points: A model can use tools and observe results; Code execution as an action; Loop continues until the task is done  
    Official content: The official workshop demonstrates a model deciding to use a tool and observing the result inside the Messages API flow.  
    Game adaptation: The game simplifies the loop into card constraints and a fictional ticket desk; token accounting and tool traces are simulated.  
    Added teaching supplement: Workflow vs agent framing and the decision-observation vocabulary are concise teaching notes.
  - **Agent SDK Workshop — Agent SDK Workshop — Guided demo**  
    Path: `01-guided-demo/GUIDE.md`  
    Original: [GitHub](https://github.com/anthropics/agent-sdk-workshop/blob/a273fbe2b3776d84cf29f025927d71dcc0982c9f/01-guided-demo/GUIDE.md)  
    Used points: Agent configuration toggles tools, subagents, and memory; One agent improving across runs  
    Official content: The official workshop teaches agent behavior through one explicit switch at a time.  
    Game adaptation: The game translates switches into cards in an Agent Assembly Factory and invents a transit dispatch task.  
    Added teaching supplement: The stop-condition and cost-awareness prompts are added teaching guidance.

### 02 · Model Selection

- Mechanism: AI Model Marketplace
- Client (fictional): Priya Nandakumar — Cedar & Finch Legal Aid (fictional)
- Summary: The quality-per-dollar framing, eval audit discipline, and model/parameter sweep come from cwc-workshops rightmodel. All model names and numbers in the game are fictional simulations, not Anthropic model benchmarks.
- Source references:
  - **cwc-workshops — Picking the Right Model — audit and sweep**  
    Path: `rightmodel/.claude/skills/eval-audit-and-sweep/references/sweep.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/rightmodel/.claude/skills/eval-audit-and-sweep/references/sweep.md)  
    Used points: Sweep model/thinking/effort grid; Measure pass rate, cost, latency; Compare quality-per-dollar and quality-per-second  
    Official content: The workshop's skill describes instrumenting a real eval and producing a recommendation from measured dimensions.  
    Game adaptation: The game uses a fictional marketplace and deterministic simulated results so no paid API call is required.  
    Added teaching supplement: Context window, routing, and the 'biggest is not always best' framing are added beginner notes.
  - **cwc-workshops — Picking the Right Model — eval health audit**  
    Path: `rightmodel/.claude/skills/eval-audit-and-sweep/references/audit.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/rightmodel/.claude/skills/eval-audit-and-sweep/references/audit.md)  
    Used points: Audit task set and grader before trusting a sweep; Distinguish measurement noise from capability; Report quality alongside cost and latency  
    Official content: The audit checklist names pitfalls such as ambiguous tasks, label leakage, and metrics conflation.  
    Game adaptation: The game turns the checklist into a learner decision at the marketplace; data is illustrative.  
    Added teaching supplement: No benchmark leaderboards or real prices are copied into the game.

### 03 · Tools and MCP

- Mechanism: AI Tool Workshop
- Client (fictional): Luis Ortega — Fieldnote Property Services (fictional)
- Summary: The tool-call loop and structured arguments come from cwc-workshops building blocks and Anthropic's Tool Use course. MCP is covered as a connection standard from the workshop's agent-decomposition material; the game uses local node cards, not a live MCP server.
- Source references:
  - **cwc-workshops — Building Blocks — Programmatic tool calling and tool search**  
    Path: `building-blocks/02_programmatic_tools.py`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/building-blocks/02_programmatic_tools.py)  
    Used points: Tools are declared and called with structured inputs; Many tool calls can be orchestrated from code; Tool definitions consume context  
    Official content: The official workshop demonstrates tool declarations and tool_use/tool_result flow against the Messages API.  
    Game adaptation: The game's node rig and fictional scheduling cases illustrate the same shape without making paid calls.  
    Added teaching supplement: Schema validation, least-privilege permissions, and MCP basics are concise teaching additions.
  - **Anthropic Courses — Tool Use**  
    Path: `tool_use/README.md`  
    Original: [GitHub](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/tool_use/README.md)  
    Used points: Tool use overview; Structured outputs; Complete tool workflow; Tool choice  
    Official content: The official course walks through schemas, tool workflows, and multi-tool chat.  
    Game adaptation: Game challenges use simulated calendar and invoice tools instead of external services.  
    Added teaching supplement: The MCP explanation is high-level and does not claim the local node rig is an MCP client.
  - **cwc-workshops — StockPilot — Compose multi-agent systems with Skills and MCP**  
    Path: `agent-decomposition/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/agent-decomposition/README.md)  
    Used points: MCP as a production data-access pattern; Tools and skills as separated capabilities  
    Official content: The workshop introduces MCP as a data-access capability within a larger agent system.  
    Game adaptation: The game only explains the concept and simulates local tool schemas; no MCP server is launched.  
    Added teaching supplement: This chapter does not reproduce the Managed Agents sandbox.

### 04 · Context and Memory

- Mechanism: Memory Management Laboratory
- Client (fictional): Aiko Tanabe — Cedarline Insurance (fictional)
- Summary: The memory-tool and context-editing lab is adapted from cwc-workshops building blocks and Agents That Remember. The packaged Managed Agents store and Dreaming Service are explicitly not reimplemented locally.
- Source references:
  - **cwc-workshops — Building Blocks — Memory tool + context editing**  
    Path: `building-blocks/06_memory.py`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/building-blocks/06_memory.py)  
    Used points: Client-side memory files; Old tool results cleared from context; Memory operations excluded from clearing  
    Official content: The workshop shows session 1 writing memory and a brand-new session 2 reading it, while old tool results are cleared.  
    Game adaptation: The game reduces this to a visible context bar and deterministic incident triage with fictional insurance examples.  
    Added teaching supplement: Short-term vs long-term memory, provenance, and memory pollution are beginner teaching notes.
  - **cwc-workshops — Agents That Remember — Memory stores and Dreaming**  
    Path: `agents-that-remember/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/agents-that-remember/README.md)  
    Used points: Cross-session memory store; Dreaming consolidation; Requires Managed Agents preview access  
    Official content: The workshop demonstrates persistent memory primitives on Claude Managed Agents.  
    Game adaptation: The game uses a local deterministic simulator and does not claim to reproduce Managed Agents memory or Dreaming.  
    Added teaching supplement: No real transcripts or memory stores are included.

### 05 · Agent Evals

- Mechanism: AI Quality Control Laboratory
- Client (fictional): Wen Zhou — Anchorstone Credit Union (fictional)
- Summary: The six-variant eval-driven workshop and rightmodel's eval-audit checklist are the main sources. The game's dataset and configuration are fictional and deterministic; no Managed Agent or paid judge is run.
- Source references:
  - **cwc-workshops — Eval-Driven Agent Development**  
    Path: `eval-driven-agent-development/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/eval-driven-agent-development/README.md)  
    Used points: Ten-task eval suite; Two-layer grader: programmatic metrics + LLM judge; Iterate prompt/agent and measure each change  
    Official content: The workshop defines tasks, runs variants, and uses a layered grader to evaluate slide-generation behavior.  
    Game adaptation: The game reduces this to a fictional appointment agent with a browser-based deterministic grader.  
    Added teaching supplement: The baseline/changed configuration comparison and dataset curation steps are game-specific learning design.
  - **cwc-workshops — Picking the Right Model — eval health audit**  
    Path: `rightmodel/.claude/skills/eval-audit-and-sweep/references/audit.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/rightmodel/.claude/skills/eval-audit-and-sweep/references/audit.md)  
    Used points: Ambiguous success criteria; Ground-truth errors; Label leakage; Difficulty headroom; Both-directions coverage  
    Official content: The audit checklist describes how flawed tasks and graders make confident numbers misleading.  
    Game adaptation: The game turns a few checks into a hands-on case audit with fictional support cases.  
    Added teaching supplement: The practice's refund examples are invented; only the audit categories are adapted.
  - **Anthropic Courses — Prompt evaluations**  
    Path: `prompt_evaluations/README.md`  
    Original: [GitHub](https://github.com/anthropics/courses/blob/f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77/prompt_evaluations/README.md)  
    Used points: Human-graded and code-graded evals; Promptfoo; Model-graded evals  
    Official content: The course introduces code and model grading in nine lessons.  
    Game adaptation: The game uses its own deterministic grader and does not run Promptfoo.  
    Added teaching supplement: No Promptfoo dependency is added.

### 06 · Multi-Agent Architecture

- Mechanism: AI Mission Control
- Client (fictional): Sasha Miller — Pinecrest Emergency Network (fictional)
- Summary: The decomposition and production multi-agent patterns come from cwc-workshops agent-decomposition and production-ready-agent, supplemented by Anthropic Cookbooks orchestrator/worker patterns. The game's comparison numbers are invented simulations.
- Source references:
  - **cwc-workshops — StockPilot — Compose multi-agent systems with Skills and MCP**  
    Path: `agent-decomposition/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/agent-decomposition/README.md)  
    Used points: Decompose an overgrown agent; Skills + code execution + a well-placed subagent; Run evals after each change  
    Official content: The workshop decomposes a legacy inventory agent and measures improvements with evals.  
    Game adaptation: The game asks the learner to compare architectures before committing; numeric outcomes are simplified teaching assumptions.  
    Added teaching supplement: Coordination cost and failure propagation are explicit beginner notes.
  - **cwc-workshops — Deal Desk — Claude Managed Agents workshop**  
    Path: `production-ready-agent/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/production-ready-agent/README.md)  
    Used points: Coordinator delegates to four research sub-agents in parallel; Gated tool calls; Graded investment thesis  
    Official content: The workshop shows a real multi-agent coordinator/worker topology with MCP and approval gates.  
    Game adaptation: The game's architecture cards show the shape but do not call Managed Agents.  
    Added teaching supplement: The game adds failure propagation and 'do not use multi-agent by default' discipline.
  - **Claude Cookbooks — Building Effective Agents — orchestrator/workers and latency patterns**  
    Path: `patterns/agents/README.md`  
    Original: [GitHub](https://github.com/anthropics/claude-cookbooks/blob/6456e20168a6041444f863c702f8b742497b27a1/patterns/agents/README.md)  
    Used points: Prompt chaining and routing; Orchestrator-subagents; Multi-agent teams under latency pressure and budgets  
    Official content: The cookbook contains reference notebooks for common workflow and multi-agent patterns.  
    Game adaptation: The game uses the pattern names and tradeoff questions, not the notebooks' code.  
    Added teaching supplement: All simulated numbers and task cases are original.

### 07 · Agent Security

- Mechanism: AI Security Operations Center
- Client (fictional): Amara Osei — Brightline Home Care (fictional)
- Summary: The security-review workflow is adapted from Claude Cookbooks' Managed Agents security review and human-in-the-loop gate, plus cwc-workshops' gated tool calls in Deal Desk. All incidents and data in this game are fictional and local.
- Source references:
  - **Claude Cookbooks — Review your agents' sessions for security issues**  
    Path: `managed_agents/CMA_agent_security_review.ipynb`  
    Original: [GitHub](https://github.com/anthropics/claude-cookbooks/blob/6456e20168a6041444f863c702f8b742497b27a1/managed_agents/CMA_agent_security_review.ipynb)  
    Used points: Detect hosts outside an allowlist; Detect credentials not granted; Detect unapproved data destinations; Detect following planted instructions; Review after the fact with evidence  
    Official content: The cookbook reviews agent session transcripts for policy violations and prompt injection.  
    Game adaptation: The game turns the review categories into fictional evidence cards and remediation choices; no real logs are used.  
    Added teaching supplement: The chapter's beginner definitions of prompt injection, sandbox, and least privilege are teaching notes.
  - **Claude Cookbooks — Gate: human-in-the-loop with custom tools**  
    Path: `managed_agents/CMA_gate_human_in_the_loop.ipynb`  
    Original: [GitHub](https://github.com/anthropics/claude-cookbooks/blob/6456e20168a6041444f863c702f8b742497b27a1/managed_agents/CMA_gate_human_in_the_loop.ipynb)  
    Used points: Custom tools request a human decision; Escalate ambiguous cases; Log decisions and route approvals  
    Official content: The cookbook builds an expense approver with decide() and escalate() custom tools and a human review path.  
    Game adaptation: The game uses a fictional parent-message and HR-document approval gate instead of expense approval.  
    Added teaching supplement: The 'approval fatigue' caution is added as a design note.
  - **cwc-workshops — Deal Desk — gated tool calls and MCP**  
    Path: `production-ready-agent/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/production-ready-agent/README.md)  
    Used points: Gated tool calls in a streaming UI; MCP + Vault; Coordinator and research sub-agents  
    Official content: The workshop uses approval-gated tool calls in a managed multi-agent app.  
    Game adaptation: The local game only simulates approval and permission decisions; it does not implement Vault or MCP.  
    Added teaching supplement: No production-ready deployment or cloud infrastructure is included.

### 08 · AI Software Development Lifecycle

- Mechanism: AI Product Studio
- Client (fictional): Jonah Reyes — Moss & Mortar (fictional)
- Summary: The interview-to-spec-to-verifiable-app workflow is adapted from cwc-workshops How We Claude Code. Eval-driven and verifiable-component ideas from the same repo are used for acceptance criteria. The interview and product cases are original.
- Source references:
  - **cwc-workshops — How We Claude Code — interview to spec, design explorations, verifiable app**  
    Path: `how-we-claude-code/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/how-we-claude-code/README.md)  
    Used points: Interview-driven spec; Divergent visual directions; Verifiable component architecture; Runtime verification contract  
    Official content: The workshop's three phases take an open-ended idea through written spec and design to a runnable app with runtime checks.  
    Game adaptation: The game turns the phases into discovery and delivery boards with fictional clients; it does not call Claude Code.  
    Added teaching supplement: The SDLC vocabulary and monitoring/iteration loop are added teaching notes.
  - **cwc-workshops — Eval-Driven Agent Development**  
    Path: `eval-driven-agent-development/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/eval-driven-agent-development/README.md)  
    Used points: Iterate variants against a test suite; Use evidence to decide improvements  
    Official content: The workshop measures agent variants with a fixed suite.  
    Game adaptation: The game applies the same 'test before launch' rule to the fictional clinic pilot.  
    Added teaching supplement: The delivery review rubric and pilot monitoring lists are original.

### 09 · Final Project

- Mechanism: Project Delivery
- Client (fictional): Principal Elaine Brooks — Harborlight Afterschool Collaborative (fictional)
- Summary: The final project is an original integration scenario built on the cwc-workshops on-call/managed-agent and production-agent patterns, plus the Claude Cookbooks security-review and HITL patterns. It is not an official Anthropic product or certification.
- Source references:
  - **cwc-workshops — Ship Your First Managed Agent**  
    Path: `ship-your-first-managed-agent/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/ship-your-first-managed-agent/README.md)  
    Used points: One agent with tools; Multi-agent investigation; Memory stores; File output  
    Official content: The workshop builds an on-call agent team on Claude Managed Agents with runbooks, memory, and a postmortem.  
    Game adaptation: The game turns the architecture into a fictional afterschool operations console with local deterministic data.  
    Added teaching supplement: The seven-module curriculum and all client scenarios are original.
  - **cwc-workshops — Deal Desk — production-ready multi-agent workflow**  
    Path: `production-ready-agent/README.md`  
    Original: [GitHub](https://github.com/anthropics/cwc-workshops/blob/2c65d16c6de16f8f24117d539a712ea706b5dee7/production-ready-agent/README.md)  
    Used points: Coordinator and specialists; Gated tool calls; Streaming event UI; Outcome-graded thesis  
    Official content: The workshop presents a production-oriented agent team with explicit approvals and outcomes.  
    Game adaptation: The game's console models approvals, audit records, and evaluation gates with fabricated data.  
    Added teaching supplement: No live Managed Agents, cloud deployment, or paid database is included.
  - **Claude Cookbooks — Review your agents' sessions for security issues**  
    Path: `managed_agents/CMA_agent_security_review.ipynb`  
    Original: [GitHub](https://github.com/anthropics/claude-cookbooks/blob/6456e20168a6041444f863c702f8b742497b27a1/managed_agents/CMA_agent_security_review.ipynb)  
    Used points: After-the-fact review; Detect unapproved recipients; Detect following planted instructions  
    Official content: The cookbook reviews agent sessions for policy violations after they finish.  
    Game adaptation: The game's security module validates simplified fictional audit entries and prevents real child data use.  
    Added teaching supplement: The afterschool compliance-reminder rule and data fields are invented teaching material.

## Laboratory source mapping and native boundaries

| Ch | Lab / reference path | Native requirement | DeepSeek boundary |
|---|---|---|---|
| ch00 | `anthropic_api_fundamentals/01_getting_started.ipynb` | Python 3.10+, jupyter, anthropic package, ANTHROPIC_API_KEY in your shell | This app never proxies Anthropic requests. The original notebook is run by you, outside the game, with your own key. DeepSeek is not presented as a replacement for the Anthropic SDK lab. |
| ch01 | `building-blocks/01_code_execution.py` | Python 3.10+, anthropic-agent-sdk / Claude Agent SDK, ANTHROPIC_API_KEY | The Claude Agent SDK runs the agent with Claude-specific primitives such as AgentDefinition, hooks, and MCP servers. DeepSeek cannot be presented as a drop-in replacement for these. The loop simulation is provider-neutral and explicitly simulated. |
| ch02 | `rightmodel/.claude/skills/eval-audit-and-sweep/references/sweep.md` | Claude Code, eval-audit-and-sweep skill, Anthropic API access, A real eval suite to sweep | The original sweep measures real Claude models and inference parameters. It cannot be reproduced with DeepSeek or by the fictional marketplace numbers. This game does not claim the simulated ranking matches any real provider. |
| ch03 | `building-blocks/02_programmatic_tools.py` | Anthropic API key, anthropic SDK, Python 3.10+, Claude-specific tool_use support | The original Programmatic Tool Calling feature uses Claude-specific `allowed_callers` and code-execution tools. MCP servers can expose tools, but this app runs no MCP session. DeepSeek cannot be claimed to replace these features. This chapter's local schema validator is a portable teaching simulation, not an Anthropic tool-calling run. |
| ch04 | `building-blocks/06_memory.py` | Anthropic API key, anthropic SDK, Beta context-management access, For agents-that-remember: Managed Agents + Dreaming preview access | The Memory tool, context editing, Managed Agents memory stores, and Dreaming are Claude platform features. DeepSeek cannot replace them, and this app does not emulate their APIs. The local simulation only teaches the underlying design choices. |
| ch05 | `eval-driven-agent-development/README.md` | Node.js 22+, ant CLI 1.6+, Docker, Anthropic API key, Claude Managed Agents access | The original runs Managed Agents and a PPTX render image. This project does not install Docker or make Anthropic calls. DeepSeek cannot replace the Claude Agent's slide generator or the Managed Agents workflow. The local deterministic grader is a portable teaching simulation only. |
| ch06 | `agent-decomposition/README.md` | Managed Agents access, ant CLI, uv, Anthropic API key, Python 3.10+ | The original uses Claude Managed Agents, deployed agents, and live evals. It cannot be run by DeepSeek. The local simulation only teaches the coordination tradeoffs. |
| ch07 | `managed_agents/CMA_agent_security_review.ipynb` | Anthropic API key, Managed Agents beta, anthropic 1.13+, Python 3.11+, review budget | The official cookbook uses Managed Agents workflows and Claude models to review real session logs. It cannot be faithfully reproduced with DeepSeek, and it is a detective workflow, not a preventive gate. The game's local simulation is synthetic. |
| ch08 | `how-we-claude-code/README.md` | Claude Code, for phase 3: Bun + Vite + React | The workflow is designed around Claude Code and an agentic product workflow. The game does not run Claude Code or reproduce its React verification app. DeepSeek cannot be presented as a drop-in replacement for that workflow; the local readiness lab is a separate teaching simulation. |
| ch09 | `ship-your-first-managed-agent/README.md` | Python 3.10+, Streamlit, Claude Code, Anthropic API key, Claude Managed Agents access | The original builds an on-call agent team with Managed Agents, memory stores, and PDF output. DeepSeek cannot replace those platform features, and this project does not deploy or call them. The game's ready-check is a separate local simulation. |

The runnable simulated labs are under `labs/chXX/simulate.py`. They are local Python scripts and are clearly labeled `simulated: true`. The original Anthropic experiments are not executed by this app. Native Claude experiments require their own Anthropic environment; DeepSeek is never presented as a replacement for Claude Agent SDK or Managed Agents.

## Game-Anything verification note

The local Game-Anything checkout was inspected at commit `5583153eb942ab2e9d895acaa24a727dfe5f70c8` (MIT). This project deliberately keeps its own Node server because the learning app needs `/api/lab/run`, `/api/status`, and the optional DeepSeek tutor proxy. The Game-Anything CLI's `ga serve` and browser harness are built around a frozen Game-Anything game folder and do not mount this app's server APIs. `ga doctor` also reports local package, bundled browser, and host-skill checks that are not installed here (see `tests/evidence/ga-doctor.log`). We therefore use a real Playwright/Chrome browser suite with Open Graph-style flow coverage and evidence files, not a claim that `ga validate` passed.

## Attribution and license files

Upstream license texts are copied under `licenses/`. See `THIRD_PARTY_NOTICES.md` and the Sources screen in the game. This project does not use real children's information; every school, student, parent, staff member, model, benchmark, price, latency, and quality number in the game is fictional teaching data unless clearly described as an official source.

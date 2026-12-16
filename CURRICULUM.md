# Curriculum — AI Engineer Academy

**From Apprentice to AI Engineer.** This is a local, comic-card engineering simulator built around six mandatory stages per chapter: Story → Learn → Practice → Challenge → Lab → Review.

## At a glance

| # | Chapter | Mechanism | Practice → Challenge | Main skills |
|---|---|---|---|---|
| 00 | Engineering Bootcamp | Request Inspector | requestComposer → codePuzzle | llm_fundamentals, api_prompting |
| 01 | Agent Foundations | Agent Assembly Factory | cardBuilder → cardBuilder | agent_loops, api_prompting |
| 02 | Model Selection | AI Model Marketplace | resourceSelect → resourceSelect | model_selection, evaluation |
| 03 | Tools and MCP | AI Tool Workshop | nodeBuilder → nodeBuilder | tools_mcp, api_prompting |
| 04 | Context and Memory | Memory Management Laboratory | triage → simulator | context_memory, security |
| 05 | Agent Evals | AI Quality Control Laboratory | datasetAudit → evalWorkbench | evaluation, model_selection |
| 06 | Multi-Agent Architecture | AI Mission Control | archCompare → archCompare | multi_agent, evaluation |
| 07 | Agent Security | AI Security Operations Center | securityInvestigation → securityInvestigation | security, tools_mcp |
| 08 | AI Software Development Lifecycle | AI Product Studio | interview → projectStudio | product_lifecycle, evaluation |
| 09 | Final Project | Project Delivery | simulator → capstone | capstone, product_lifecycle, security, evaluation |

## Learning loop used in every chapter

1. **Story** — a fictional client, a concrete failure, and a mission brief. Dialogue and illustration are separated in layout; dialogue never overlays a face.
2. **Learn** — a concept-card deck from the Technical Glossary, one interactive demonstration, a deliberately wrong/right comparison, and key takeaways. Terms are explained in English with Chinese support.
3. **Practice** — guided work on the story's domain with a new exercise, explicit steps, immediate feedback, repeat attempts, and four progressive hints.
4. **Challenge** — an independent task with a different scenario and data set; the player must transfer the concept. Multiple reasonable designs are accepted where the data permits (for example optional session memory or email confirmation in card assembly).
5. **Lab** — a real local Python simulation with editable parameters, actual JSON output, expected results, common errors, validation criteria, source path, and a labeled Native Claude experiment with its own requirements.
6. **Review** — a one-question-at-a-time knowledge check from the chapter's evidence, a skill-map update, blind-spot summary, and spaced review scheduling.

## The ten chapters

### 00 · Engineering Bootcamp — The Request That Leaked

**Client:** Mira Solis — Northstar Learning Co-op (fictional)  
**Mechanism:** Request Inspector — Request anatomy, a broken-code puzzle, and a local Python request-shape lab.  
**Practice:** Build a Clean Welcome Request (`requestComposer`)  
**Challenge:** Repair the Harborlight Library Script (`codePuzzle`)  
**Lab:** Lab 00 · Request Anatomy, For Real — `labs/ch00/simulate.py`

**Objectives**
- Explain what an LLM does and what it does not automatically know.
- Identify the parts of an API request: system prompt, user message, model, and key handling.
- Read JSON and recognize why a secret must stay in a server-side environment variable.
- Use the terminal and Git safely enough to run and version a local project.
- Repair a request configuration and explain the bug.

**Learn concepts**
- `terminal`
- `python-basic`
- `git`
- `llm`
- `api`
- `client-server`
- `json`
- `token`
- `system-prompt`
- `user-message`
- `environment-variable`

**Source summary:** The request-shape lesson is adapted from Anthropic's API fundamentals course and anchored in the Messages API setup used by cwc-workshops building blocks. Terminal, Git, and Python basics are teaching supplements for beginners.

**Review check:** 2 questions; reflection prompts: 2.

### 01 · Agent Foundations — The Loop That Could Not Finish

**Client:** Devon Hale — Wavelength Transit (fictional)  
**Mechanism:** Agent Assembly Factory — Compose an agent from function cards, trace its loop, and respect its stop conditions.  
**Practice:** Assemble the Library Desk Agent (`cardBuilder`)  
**Challenge:** Water Helpline Dispatch (`cardBuilder`)  
**Lab:** Lab 01 · Bounded Loop Console — `labs/ch01/simulate.py`

**Objectives**
- Explain the difference between a one-shot LLM call and a bounded agent loop.
- Describe reasoning, action, observation, and stopping conditions.
- Choose whether a task needs a fixed workflow or an agent.
- Assemble a safe agent from technical cards and explain the role of each card.

**Learn concepts**
- `agent`
- `agent-loop`
- `reasoning`
- `action-observation`
- `workflow`
- `prompt-engineering`

**Source summary:** The loop and tool-use framing comes from cwc-workshops building blocks and the Anthropic Agent SDK Workshop guided demo. The card factory and fictional transit cases are original game adaptations.

**Review check:** 2 questions; reflection prompts: 2.

### 02 · Model Selection — The Budget That Chose the Wrong Brain

**Client:** Priya Nandakumar — Cedar & Finch Legal Aid (fictional)  
**Mechanism:** AI Model Marketplace — Trade cost, latency, quality, context, and routing against a client's measurable constraints.  
**Practice:** Choose the Grant Summarizer (`resourceSelect`)  
**Challenge:** Clinic Intake Routing (`resourceSelect`)  
**Lab:** Lab 02 · Model Sweep Sandbox — `labs/ch02/simulate.py`

**Objectives**
- Compare models by capability, cost, latency, context window, and task quality.
- Reject a 'biggest is best' shortcut and justify a choice with constraints.
- Explain why model selection must be measured on a representative eval set.
- Decide when routing requests between models is worth the added complexity.

**Learn concepts**
- `model-capability`
- `cost-latency`
- `context-window`
- `quality-evaluation`
- `model-routing`

**Source summary:** The quality-per-dollar framing, eval audit discipline, and model/parameter sweep come from cwc-workshops rightmodel. All model names and numbers in the game are fictional simulations, not Anthropic model benchmarks.

**Review check:** 2 questions; reflection prompts: 2.

### 03 · Tools and MCP — The Tool That Booked the Wrong Room

**Client:** Luis Ortega — Fieldnote Property Services (fictional)  
**Mechanism:** AI Tool Workshop — Wire input validation, an agent, a scoped tool, and a permission check into a node rig.  
**Practice:** Room Booking Lookup Rig (`nodeBuilder`)  
**Challenge:** Invoice Intake to ERP (`nodeBuilder`)  
**Lab:** Lab 03 · Tool Call Validation Bench — `labs/ch03/simulate.py`

**Objectives**
- Explain function calling and tool calling as a structured request-and-result loop.
- Read a small JSON Schema and validate tool arguments against it.
- Choose least-privilege tools and place approval before write actions.
- Describe what MCP standardizes and what it does not make safe by itself.

**Learn concepts**
- `function-calling`
- `tool-calling`
- `mcp`
- `json-schema`
- `input-validation`
- `tool-permission`

**Source summary:** The tool-call loop and structured arguments come from cwc-workshops building blocks and Anthropic's Tool Use course. MCP is covered as a connection standard from the workshop's agent-decomposition material; the game uses local node cards, not a live MCP server.

**Review check:** 2 questions; reflection prompts: 2.

### 04 · Context and Memory — The Case of the Vanishing Order ID

**Client:** Aiko Tanabe — Cedarline Insurance (fictional)  
**Mechanism:** Memory Management Laboratory — Debug real-looking traces: overflow, forgotten identifiers, stale retrieval, and polluted memory.  
**Practice:** The Cedarline Support Triage Board (`triage`)  
**Challenge:** Bluebird Claims Memory Lab (`simulator`)  
**Lab:** Lab 04 · Memory and Context Lab — `labs/ch04/simulate.py`

**Objectives**
- Explain the difference between context, a session, short-term memory, and long-term memory.
- Diagnose token overflow and missing identifiers from a trace.
- Use summarization, retrieval filters, and explicit memory-writing rules.
- Recognize memory pollution and stale-data failure modes.

**Learn concepts**
- `context-engineering`
- `context-window`
- `session`
- `memory`
- `retrieval`
- `summarization`
- `memory-pollution`

**Source summary:** The memory-tool and context-editing lab is adapted from cwc-workshops building blocks and Agents That Remember. The packaged Managed Agents store and Dreaming Service are explicitly not reimplemented locally.

**Review check:** 2 questions; reflection prompts: 2.

### 05 · Agent Evals — The Demo That Passed Once

**Client:** Wen Zhou — Anchorstone Credit Union (fictional)  
**Mechanism:** AI Quality Control Laboratory — Audit a bad test set, assemble a better dataset, and compare a baseline with a changed agent configuration.  
**Practice:** Audit the Refund Eval Set (`datasetAudit`)  
**Challenge:** Reschedule-Agent Quality Gate (`evalWorkbench`)  
**Lab:** Lab 05 · Eval Gate Runner — `labs/ch05/simulate.py`

**Objectives**
- Explain evaluation, test cases, ground truth, and regression testing.
- Identify flawed eval cases: ambiguity, label leakage, duplication, and missing coverage.
- Compare deterministic graders and LLM-as-a-judge.
- Measure a configuration change on the same dataset instead of trusting a demo.

**Learn concepts**
- `evaluation`
- `test-cases`
- `evaluation-dataset`
- `ground-truth`
- `regression-testing`
- `llm-as-a-judge`
- `deterministic-evaluation`
- `evaluation-metrics`

**Source summary:** The six-variant eval-driven workshop and rightmodel's eval-audit checklist are the main sources. The game's dataset and configuration are fictional and deterministic; no Managed Agent or paid judge is run.

**Review check:** 2 questions; reflection prompts: 2.

### 06 · Multi-Agent Architecture — Too Many Captains on the Bridge

**Client:** Sasha Miller — Pinecrest Emergency Network (fictional)  
**Mechanism:** AI Mission Control — Compare single-agent and multi-agent designs against quality, latency, cost, and dependency constraints.  
**Practice:** Pinecrest Architecture Board (`archCompare`)  
**Challenge:** Mercer Rail Mission Control (`archCompare`)  
**Lab:** Lab 06 · Mission Control Simulator — `labs/ch06/simulate.py`

**Objectives**
- Explain orchestrator, worker, parallel execution, task decomposition, coordination cost, and failure propagation.
- Choose a single agent or multi-agent design based on the task's shape and explicit limits.
- Explain why more agents can be slower, more expensive, and less reliable.
- Recognize when a fixed workflow is enough.

**Learn concepts**
- `multi-agent`
- `orchestrator`
- `worker-agent`
- `parallel-execution`
- `task-decomposition`
- `coordination-cost`
- `failure-propagation`

**Source summary:** The decomposition and production multi-agent patterns come from cwc-workshops agent-decomposition and production-ready-agent, supplemented by Anthropic Cookbooks orchestrator/worker patterns. The game's comparison numbers are invented simulations.

**Review check:** 2 questions; reflection prompts: 2.

### 07 · Agent Security — The Email That Changed the Rules

**Client:** Amara Osei — Brightline Home Care (fictional)  
**Mechanism:** AI Security Operations Center — Investigate fictional evidence, flag risky permissions and untrusted inputs, then apply concrete safeguards.  
**Practice:** Brightline Mail Triage Review (`securityInvestigation`)  
**Challenge:** Kestrel HR File Assistant (`securityInvestigation`)  
**Lab:** Lab 07 · Security Sandbox Replay — `labs/ch07/simulate.py`

**Objectives**
- Identify direct and indirect prompt injection in untrusted content.
- Recognize over-broad permissions and potential data leakage.
- Apply least privilege, input/output validation, sandboxing, audit logs, and human approval.
- Explain why an audit log is detective, not preventive, control.

**Learn concepts**
- `prompt-injection`
- `data-leakage`
- `least-privilege`
- `sandbox`
- `human-in-the-loop`
- `tool-approval`
- `data-privacy`
- `input-validation`

**Source summary:** The security-review workflow is adapted from Claude Cookbooks' Managed Agents security review and human-in-the-loop gate, plus cwc-workshops' gated tool calls in Deal Desk. All incidents and data in this game are fictional and local.

**Review check:** 2 questions; reflection prompts: 2.

### 08 · AI Software Development Lifecycle — The Client Who Asked for an AI Thing

**Client:** Jonah Reyes — Moss & Mortar (fictional)  
**Mechanism:** AI Product Studio — Run discovery, turn requirements into a testable brief, make design choices, and decide how to launch safely.  
**Practice:** Interview Tessa at Northgate Tutoring (`interview`)  
**Challenge:** Parkline Clinic Product Studio (`projectStudio`)  
**Lab:** Lab 08 · Product Readiness Auditor — `labs/ch08/simulate.py`

**Objectives**
- Run a customer interview that surfaces real needs and conflicts.
- Turn vague requests into testable requirements and acceptance criteria.
- Connect requirements to system design, prototype, evaluation, deployment, monitoring, and iteration.
- Choose a safe pilot and feedback loop instead of launching broadly.

**Learn concepts**
- `customer-discovery`
- `requirements`
- `technical-spec`
- `system-design`
- `prototype`
- `deployment`
- `monitoring`
- `iteration`

**Source summary:** The interview-to-spec-to-verifiable-app workflow is adapted from cwc-workshops How We Claude Code. Eval-driven and verifiable-component ideas from the same repo are used for acceptance criteria. The interview and product cases are original.

**Review check:** 2 questions; reflection prompts: 2.

### 09 · Final Project — Afterschool AI OS

**Client:** Principal Elaine Brooks — Harborlight Afterschool Collaborative (fictional)  
**Mechanism:** Project Delivery — Ship a working local prototype of a fictional afterschool organization's AI operating system with seven modules, safeguards, and an evaluation gate.  
**Practice:** Riverside Music School Readiness Review (`simulator`)  
**Challenge:** Build the Afterschool AI OS (`capstone`)  
**Lab:** Lab 09 · Afterschool AI OS Readiness — `labs/ch09/simulate.py`

**Objectives**
- Integrate enrollment, parent communication, schedule, compliance, documents, AI evaluation, and data security into one system.
- Use role-based access, data minimization, human approval, audit logs, and evaluation gates.
- Operate the prototype with completely fictional records.
- Deliver an exportable system design, evaluation report, and security checklist.

**Learn concepts**
- `afterschool-ai-os`
- `system-design`
- `data-privacy`
- `least-privilege`
- `human-in-the-loop`
- `evaluation`
- `monitoring`

**Source summary:** The final project is an original integration scenario built on the cwc-workshops on-call/managed-agent and production-agent patterns, plus the Claude Cookbooks security-review and HITL patterns. It is not an official Anthropic product or certification.

**Review check:** 3 questions; reflection prompts: 3.


## Skills and mastery

The game tracks 11 skill families: LLM fundamentals, API/prompting, agent loops, model selection, tools/MCP, context/memory, evaluation, multi-agent design, security, product lifecycle, and systems integration. Each starts at Level 0 and can rise to Level 5.

- Level 1 is introduced by learning/diagnostic evidence.
- Level 2 needs a passing practice check (≥70).
- Level 3 needs a strong practice check (≥80, at most one hint) and a passing challenge (≥70).
- Level 4 needs two independent checks (zero hints, ≥80) in different stages, including a challenge or lab.
- Level 5 needs three independent checks (zero hints, ≥90) in different stages, including a review and a challenge/lab.
- A failed review (<60) lowers the level by one and schedules an earlier review.

One multiple-choice answer or one hint-assisted click never grants mastery. Hints are recorded; using them reduces the independence evidence. Spaced reviews are scheduled at 1, 3, or 7 days depending on review performance.

## Technical card library

38 cards across 8 categories: Model Cards, Tool Cards, Memory Cards, Architecture Cards, Evaluation Cards, Security Cards, Problem Cards, Customer Requirement Cards. Every card includes a name, Chinese label, illustration/icon, technical definition, function, input, output, limitations, cost/complexity, and usage example.

## Glossary and language rules

65 technical terms live in `curriculum/glossary.json`. Ordinary interface controls are English (`Start`, `Continue`, `Practice`, `Challenge`, `Lab`, `Review`, `Run`, `Next`, `Back`, `Submit`, `Hint`). Technical terms first appear with English and Chinese support, and teaching explanations are mainly Chinese with English technical terms preserved.

## Data-driven structure

- Chapter content: `curriculum/chapters/chXX.json` (the actual files are in `curriculum/chapters/`).
- Cards, glossary, diagnostic, tutorial, sources: `curriculum/*.json`.
- Simulation labs: `labs/chXX/simulate.py`, registered in `labs/manifest.json`.
- Settings and progress logic: `public/js/progress.js` (pure rules), `public/js/app.js` (local persistence).
- Native Claude and DeepSeek boundaries: chapter lab metadata plus `server/server.mjs`.

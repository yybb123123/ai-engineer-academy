# Third-Party Notices and Attribution

This project is an independent educational adaptation. It is not an official Anthropic product, workshop, certification, or training. Upstream works are not maintained by Anthropic. The original repositories, commits, files, and used knowledge points are mapped in [SOURCE_MAP.md](./SOURCE_MAP.md). License texts are copied in `licenses/` so the required notices travel with the project.

## Components

| Component | Source | License | How it is used | Local license |
|---|---|---|---|---|
| Game-Anything | [HKUDS/Game-Anything](https://github.com/HKUDS/Game-Anything) @ `5583153eb942ab2e9d895acaa24a727dfe5f70c8` | MIT | Inspected stack, local game conventions, manifest/CLI behavior, and Playwright verification approach. No game code or art assets were copied into this project. | `licenses/Game-Anything-MIT.txt` |
| cwc-workshops | [anthropics/cwc-workshops](https://github.com/anthropics/cwc-workshops) @ `2c65d16c6de16f8f24117d539a712ea706b5dee7` | Apache-2.0 | Primary workshop source for building blocks, evals, model sweep, memory/context, multi-agent, tools/MCP, security-adjacent patterns, and product workflow. | `licenses/cwc-workshops-Apache-2.0.txt` |
| Agent SDK Workshop | [anthropics/agent-sdk-workshop](https://github.com/anthropics/agent-sdk-workshop) @ `a273fbe2b3776d84cf29f025927d71dcc0982c9f` | Apache-2.0 | Supplementary agent-loop, tool, subagent, and memory examples. Original primitives remain Claude Agent SDK-specific. | `licenses/agent-sdk-workshop-Apache-2.0.txt` |
| Anthropic Courses | [anthropics/courses](https://github.com/anthropics/courses) @ `f4dbb137d7b02dddaf3cc73e32e20a702d3b5e77` | CC-BY-NC-4.0 | Supplementary API fundamentals, tool use, prompt evaluation, and prompting lessons. | `licenses/courses-CC-BY-NC-4.0.txt` |
| Claude Cookbooks | [anthropics/claude-cookbooks](https://github.com/anthropics/claude-cookbooks) @ `6456e20168a6041444f863c702f8b742497b27a1` | MIT | Supplementary agent patterns, orchestrator/worker concepts, human-in-the-loop, and security review concepts. | `licenses/claude-cookbooks-MIT.txt` |
| Jane Street Agent Skills — Socratic Tutor | [janestreet/agent_skills](https://github.com/janestreet/agent_skills) @ `45a7e47ad18b692e0df94df5619bc38b482f3d51` | MIT | Socratic tutoring method: diagnostic, 0–5 skill map, one main question at a time, earned levels, spaced review. | `licenses/janestreet-agent_skills-MIT.txt` |
| Playwright (dev dependency) | [microsoft/playwright](https://github.com/microsoft/playwright) | Apache-2.0 | Real Chrome browser verification used by `tests/e2e.test.mjs`. Not required to play the game. | `licenses/Playwright-Apache-2.0.txt` |

## Attribution notes

- cwc-workshops materials are published by Anthropic under Apache-2.0 and are marked as workshop materials that are not maintained. This project attributes the official lesson titles and original file paths exactly and does not imply Anthropic endorsement.
- Anthropic Courses are licensed CC-BY-NC-4.0. This project is a non-commercial educational adaptation. The original course text is not reproduced as a substitute for the course; only concise, attributed teaching adaptations and links are provided.
- Game-Anything is MIT-licensed. The project uses its technical approach and interacts with the user's existing local checkout; it does not copy the Game-Anything game catalogue, art, or code into this project.
- All game scenarios, client names, schools, students, guardians, staff, model names, price points, latency figures, quality scores, benchmark rows, and organizational records are original fictional teaching material. Real Anthropic model names or current prices are not presented as benchmark data in the game.

## Code excerpts

The lab briefing for Chapter 04 deliberately shows a short excerpt from `cwc-workshops/building-blocks/06_memory.py` (Apache-2.0) to teach the memory-tool and context-editing concept:

```python
memory = BetaLocalFilesystemMemoryTool(base_path="./sutro_memories")
tools=[memory.to_dict()]
```

Its accompanying `context_management` shape is likewise a short, attributed teaching excerpt. The executable code in this project's `labs/` is original local simulation code, not a copy of the Anthropic SDK code.

Other lab `keyCode` entries are concise teaching summaries of the official patterns, not verbatim copies. The official links and license names are provided in every chapter's Source view and in `SOURCE_MAP.md`.

## What is not bundled

- No official Anthropic course notebooks or workshop PDFs are bundled in the delivered project. The local `sources/` checkouts are ignored by Git and are used only for inspection; the optional `scripts/fetch_sources.sh` restores them.
- No API keys, real learner records, real schools, real children's information, or real client data are included.
- No Managed Agents, Claude Agent SDK, Files API, memory-tool, or Dreaming functionality is reimplemented under a different provider's name.

## License texts

The license files in `licenses/` are copied from the upstream repositories or installed Playwright package. If any license file becomes outdated or a new upstream file is added, update this file and the mapping in `SOURCE_MAP.md`. Do not remove or bypass upstream attribution.

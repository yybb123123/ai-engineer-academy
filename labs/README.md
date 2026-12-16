# Labs

Each chapter has a local Python **simulation** lab (`labs/chXX/simulate.py`). It
reads a JSON object from stdin and prints a JSON result. The simulations use only
the Python standard library, never call a model or make a network request, and
always label their output `simulated: true`.

Run one directly:

```bash
printf '{"labId":"ch00","params":{}}' | python3 labs/ch00/simulate.py
```

Or run it from the game's **Lab** stage (`POST /api/lab/run`). The local server
runs the script without passing API key environment variables and applies a
timeout.

## Native Claude experiments

The Lab stage lists the original Anthropic workshop reference, source path, and
requirements. Those are **not** executed by this app:

- Anthropic API experiments need your own Anthropic key and packages.
- Claude Agent SDK and Claude Managed Agents experiments need Anthropic-specific
  capabilities.
- DeepSeek is used only for the optional Socratic tutor in DeepSeek Mode. It is
  not a substitute for Agent SDK or Managed Agents features.

Source attribution and licenses are recorded in `SOURCE_MAP.md`,
`THIRD_PARTY_NOTICES.md`, and each chapter's source references.

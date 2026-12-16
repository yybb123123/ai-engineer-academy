# Source Checkouts

The upstream repositories are cloned into this directory for local inspection and
for tracing every lesson back to real material. They are intentionally ignored by
Git so this project does not redistribute multi-hundred-megabyte upstream copies.
Run the fetch script to restore them:

```bash
./scripts/fetch_sources.sh
```

The exact commits and licenses used for this build are recorded in
[`SOURCE_MAP.md`](../SOURCE_MAP.md) and [`curriculum/sources.json`](../curriculum/sources.json).
The game's own code and curriculum data are original. The source repositories
retain their own licenses; see `THIRD_PARTY_NOTICES.md`.

Game-Anything is not copied into this project. It is used as the reference stack
and installed at `~/Projects/AI-Engineering-Game-Lab/game-anything` on this
machine; its commit and MIT license are recorded in `SOURCE_MAP.md`.

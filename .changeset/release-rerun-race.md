---
'ras-stack': patch
---

The release workflow no longer fails a release whose candidate CI run needed approval: it waits for the re-run attempt to start before watching it, waits up to five minutes for the candidate's validation run, and gives each attempt of a re-run release its own candidate branch.

# Usemee enhancement smoke tests

Run from the repository root with Node.js 18 or newer:

```sh
node --test tests/*.test.js
```

The tests cover topic coverage and paraphrase matching for the curated business learning notes. Live Groq and external-source retrieval require network access and configured credentials, so they are not represented as tested by this local suite.

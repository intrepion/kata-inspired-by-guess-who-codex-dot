# Lantern Lineup extra coverage

From the checkout root on Node.js 24:

```sh
npm ci --prefix tools/coverage --ignore-scripts --no-audit --no-fund
node .github/lineup-coverage/run.mjs
```

The opt-in report reuses the locked authored-source loader and its two existing suites. Additional engine cases check invalid answers, guesses, and RNG, and verify that exhausted questions cannot invent a character. It covers all three authored browser modules and rejects incompatible coverage maps. Browser and compiler verification remain separate.

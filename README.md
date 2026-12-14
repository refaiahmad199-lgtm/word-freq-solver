# Fastest Top-10 Word Frequency

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/refaiahmad199-lgtm/word-freq-solver/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/refaiahmad199-lgtm/word-freq-solver/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Top-10 word frequency for least CPU: one pass over the raw bytes,
words hashed while scanning and counted in a custom open-addressing
table over typed arrays — no string allocated per token and no giant
`split()`. Only words that can reach the top 10 are ever decoded.

Reads `/input/<id>.in` and writes `/output/<id>.out`; with no input
files it reads stdin and writes stdout. Input is ASCII lowercase words
separated by whitespace. Output is up to 10 lines of `<word> <count>`,
ordered by count descending, then word ascending.

## Run

```sh
node main.ts
```

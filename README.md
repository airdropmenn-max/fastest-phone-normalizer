# Fastest Phone Normalizer

[![make.fun competition](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/c/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/airdropmenn-max/fastest-phone-normalizer/rank.svg)](https://make.fun/c/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/airdropmenn-max/fastest-phone-normalizer/reward.svg)](https://make.fun/c/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

Entry for the [Fastest Phone Normalizer](https://make.fun/c/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
bounty on [make.fun](https://make.fun): normalize messy international phone
numbers to E.164, or `INVALID`, under the competition's seven steps and its
table of 46 calling codes — as fast as possible.

## How it works

`main.ts` is a one-line import of `phone.mjs`, so Node's type stripping stays
trivial and the program itself is plain JavaScript. The program makes a
single pass over the input bytes with no per-line strings:

- a byte-class table sorts each byte into digit, noise, `+`, extension-tail
  start, or invalid;
- digits of the current line collect in a small reused array (more than 18
  digits can never be valid, so such a line is abandoned via a native
  `indexOf` jump to the next line);
- an extension tail (`x`, `ext`, `ext.`, `extension`, `#`, any letter case,
  1–6 digits) is validated in place and dropped;
- the calling-code table is packed into one `Int16Array`: each entry holds a
  national-length bitmask and a trunk-`0` flag;
- answers are written straight into a preallocated output buffer.

It reads the single `.in` file from `MAKEFUN_INPUT_DIR` (fallback `/input`)
and writes the matching `.out` file to `MAKEFUN_OUTPUT_DIR` (fallback
`/output`), using only the Node.js standard library.

## License

MIT — see [LICENSE](LICENSE).

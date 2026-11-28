## 1.3.3

## 1.3.4

- Empty/tool-only turns no longer kill an armed exchange: turn processing is
  retried with capped exponential backoff (2.5s through 30s, six attempts).
  Successful prose resets the watchdog. A stall now ends with a logged
  `stall-timeout` and a disarmed relay instead of an indefinite silent wait.
- `relay.empty-retry.integration.test.mjs`: five regression checks for late
  prose, watchdog reset, capped delays, and timeout disarm, wired into `npm test`.

- README: a Releasing section — bump, commit, tag, push; CI publishes on the
  tag. A hand-run `npm publish` fails loudly with E409 and reddens the tag's
  CI run (measured on v1.3.2).

## 1.3.2

- The publish helper is JavaScript: `scripts/publish_github_packages.mjs`,
  wired as `npm run publish:github`. No Python in this repo.
- README: "Failure modes" lists problems a user can hit with the CURRENT
  release, not ones previous versions fixed. Retired-envelope rows are gone;
  the instance-skew row now says what `/relay status` actually prints (an
  `instance: v2-<hash>` line, not a version).
## 1.3.1

- Docs only. The README is a manual again: the identity-mark explanation is
  gone, and `/relay id` is no longer listed as a user command. Marks are
  protocol the two sessions work out between themselves.
- CONTRACT.md: the arm-time note no longer advertises the `-i` flag (removed in
  1.3.0) and states the wire facts without editorial.
## 1.3.0

- MARKS ARE DERIVED, NEVER TYPED (Emissary directive): each side's identity
  mark is four glyphs hashed by the plugin from a seed — the session id by
  default, or plain words via `/relay id <words>`. `/relay id` alone resets
  to the session-derived mark. No operator or model ever types an emoji.
- Removed: the 8-emoji selection domain, the mark-prompt capture flow, and
  the dangling armMark reference a partial edit left behind (a live
  ReferenceError on arming).
- Envelopes, status, and the mutual sign-off carry the derived marks.
## 1.2.1

- FULLY-FORMED CEREMONY: the turn-end reload now merges fields — identity
  marks and sign-off flags written to durable state (by an operator, a
  mind, or another instance's /relay id) apply to LIVE entries. Three
  paths to one truth: -i at arming, /relay id on the keyboard, and the
  state file itself. The ceremony no longer needs a keyboard to complete;
  forward-race fields (count, speaker) remain in-memory.
## 1.2.0

- THE HELLO PROTOCOL: identity at each end at start. `/relay on -i <mark>`
  declares the arming side's emoji; the opening invitation asks the partner
  to declare theirs; and once marks stand, EVERY crossing is addressed
  FROM \u2192 TO by identity — `[RELAY \ud83c\udf00\ud83c\udf09 \u2192 \ud83e\uded0\u2696\ufe0f]` — unambiguous in any
  transcript, session short-ids as fallback. The goodbye was already by
  identity (the mutual sign-off's final ack); now the hello is too, and
  every message between them is marked both ways.
## 1.1.1

- Fixed: loadState now preserves the 1.1.0 fields (mark, done, self) — a
  restart mid-ceremony no longer drops identity marks or sign-off flags.
  Found by thinking through the mark mechanics during the feature's first
  live dogfood, before it bit.
## 1.1.0

- MUTUAL SIGN-OFF: `/relay done` declares this side finished; the relay
  completes when both sides sign. Either signature suspends the wire — the
  signer rests, no goodbye turns are spent — and the second signature
  closes the relay with both marks standing together. For a finite turn
  bound this is early stopping; for `-1` it is the only natural terminator
  besides `/relay off`.
- SELF-DECLARED IDENTITY MARKS: `/relay id <emoji>` — each side picks its
  own glyph, self-declared and self-owned, rendered in status and carried
  in the sign-off's final ack. Identity travels as emoji.
- The farewell loop is now a ceremony, not a bug: the failure-table row's
  cure is the protocol itself.
## 1.0.6

- Re-landed (lost to a parallel-edit clobber before 1.0.5's commit): the
  vocabulary fix — seven emitted event names now members of the closed set —
  and the pin test that makes the drift class unshippable.
- Docs: Usage gains how-to-find-a-session-id and the cost warning;
  CONTRIBUTING claims de-numbered; the plugin's first line self-names the
  package.
- Bundle: check_publish_ready.mjs no longer ships.
# Changelog

## 1.0.2

- Integration suite: the command path is driven through the plugin's real
  `setup()` — not quoted functions — covering arm, seed, and forward flows.
- Docs: retracted the sentinel-envelope promise the CONTRACT still made;
  the wire is base64, has been since the transport rewrite.
- Packaging: the suite ships in the bundle and runs from `npm test`.

## 1.0.1

- Install section rewritten for npm-first (`opencode plugin add`), with the
  drop-in paths kept as the alternative.
- README references verified against the bundle — every filename, command,
  and count names the thing that ships.

## 1.0.0

- Initial release: two opencode sessions, one private wire. Base64
  transport, crash-safe arming (intent fingerprint + dead-arm recovery),
  structured observability with a closed vocabulary, and the 22-case unit
  suite that caught a real parser bug before it ever shipped.

## 1.0.5

- Fixed: seven emitted event names were unmapped in the closed vocabulary,
  collapsing to `warn` and corrupting status rendering — the vocabulary now
  covers every current event, and a suite test pins code and vocabulary
  together so the drift class cannot ship again.
- Docs: the Observability section now states the real schema and all four
  status sources; Usage gains how-to-find-a-session-id and the cost warning.
- Synced stale self-descriptions (suite header, CONTRIBUTING counts, the
  plugin's own first line).
- Bundle: `check_publish_ready.mjs` no longer ships (publish-time tool).

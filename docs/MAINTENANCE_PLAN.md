# Maintenance Plan — dependencies and the minor findings

> **2026-11-15:** the test suite was removed from this project. Test commands
> below are historical and do not describe the current repository.

**Date:** 2026-11-14
**Origin:** the final code review of 2026-11-14 (see the audit report)
**Scope:** the second major finding (outdated dependencies) and every minor
finding, except the testing finding, which was deliberately deferred.

## Issues 11–15 implementation — 2026-11-14

- TURN issuance now requires a live socket's private token, separate IP limits,
  per-peer quotas, and per-peer hibernation-compatible credential caching.
  Public bootstrap remains STUN-only. One-hour credentials renew through a
  sender-coordinated ICE restart with generation-specific candidates.
- Fetches, socket admission/retry waits, SDP callbacks, and transfer waits have
  explicit ownership/cancellation and bounded deadlines. Disposal is idempotent.
- Data-channel v2 uses a version handshake, per-attempt IDs, binary sequence
  headers, size/CRC verification, failure/cancel frames, inactivity timeouts,
  and receiver ACKs. Failed files have Retry/Skip controls; text has delivery
  acknowledgement and retry. Completed files retain their history.
- Text shares use bounded UTF-8 binary chunks and strict final decoding. Both
  outgoing drafts and incoming transfers enforce 1 MiB without truncation.
- Installed jest-dom 7.0.1, explicit testing-library/dom 10.4.2, and jsdom 31.0.1.
  Undici 7 overrides are scoped to 7.x consumers; jsdom resolves Undici 8.
  Node requirements match jsdom. Removed baseUrl and ignoreDeprecations.
  TypeScript stays at 6.0.3 because TypeScript-ESLint still excludes 7.
- Generated Worker binding declarations and updated protocol/API documentation,
  regression source, and E2E interception fixtures. No test suite, browser
  transfer, live check, CI workflow, or deployment was started. Static checks
  are reported separately from runtime behavior, which remains unverified.

Final static verification for issues 11–15: ESLint passed; `npm run build`
passed its full TypeScript project check and Vite production bundle; `npm ls
--depth=0` reported a consistent direct dependency tree; installation audit
reported zero vulnerabilities; `git diff --check` passed. Wrangler generated
the binding declarations and `deploy --dry-run` packaged the Worker with both
rate-limit bindings successfully. The dry run did not upload or deploy.

## Code fixes — easy-to-hard list, items 1–10

Implemented 2026-11-14:

1. Landing, comparison, FAQ, and dropzone file-size copy use the validated
   256 MiB limit through one derived label.
2. Removed the unused reduced-motion wrapper and cancel action, and the
   unreachable file-success branch. Global reduced-motion handling remains.
3. Download request deduplication is cleared between batches and sessions.
4. Backpressure waits release listeners on closing, close, or error, including
   when the channel already closed before the listeners were attached.
5. Browser and Worker share Crockford code rules and STUN defaults in `shared/`.
6. Compatible dependency updates and the security override are recorded below;
   the previously documented major-version deferrals remain.
7. Room-code conflicts return an internal 409; minting retries up to five
   times without handing an existing room to a new sender.
8. Downloads keep completion history, deselect completed files, deduplicate
   queued indices, and reject batch replacement while a download is active.
9. Sender and receiver use shared lifecycle callbacks and cleanup. Callbacks
   from replaced sessions are ignored; switching receive mode closes the old
   session. Closed managers cannot resume setup after pending fetches finish.
10. Connected data channels start a 60-second signaling heartbeat, consumed by
    the room to refresh paired leases. Closing a session stops heartbeats;
    an unpaired room still has its original fixed deadline.

Validation: lint, TypeScript checking, and the production build passed.
Existing test fixtures and assertions were adjusted for changed contracts;
no tests were executed, as requested. Later transfer/TURN/text fixes are now
recorded in the implementation section above.

## Dependency update status — 2026-11-14

Compatible direct and transitive updates are installed and recorded in
`package-lock.json`; `package.json` now names the updated direct minimums.
The install audit reports zero vulnerabilities. No tests were run, as
requested; validation uses lint, the TypeScript build, and the production build.

The scoped `@typescript-eslint/typescript-estree` override selects
`minimatch ^11.0.8` to fix
[GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249).
The parser uses the named CommonJS `minimatch` function, which remains available
in version 11. Remove this override when the upstream parser depends on a
patched version itself. Avoid `npm audit fix --force`: its proposed downgrade
of TypeScript-ESLint would change compiler compatibility.

TypeScript stays at 6.0.3 because the installed TypeScript-ESLint peer range is
`>=4.8.4 <6.1.0`. The jsdom 31 and jest-dom 7 migrations are now implemented
as recorded above; their runtime behavior has not been verified while tests
are excluded. Node types stay on major 24; major 26 is not required for
the Node 22 CI runtime or Node 24 local runtime.

Two things are **not** in this plan, on purpose:

- **The backend coverage threshold.** Deferred by choice — the backend has
  tests, they are simply not measured against a number yet.
- **TypeScript 7.** Blocked upstream, not by us. `typescript-eslint`
  supports TypeScript `>=4.8.4 <6.1.0`, and TypeScript 7.0 ships no stable
  JavaScript API (7.1 will). Our lint step would stop working. Revisit when
  `typescript-eslint` widens its range.

## Why this order

Cheap and safe first, expensive and risky last. The codebase is clean before
any dependency moves, so when a test fails after an upgrade there is exactly
one suspect.

Every pull request is a branch, a CI run, a rebase merge, and a live check —
the Worker deploys itself on every merge to `main`.

| # | Pull request | Covers | Risk |
|---|---|---|---|
| 1 | `chore: remove the dead code, share the button` | m1, m4, m5, m7, m8, m9 | none |
| 1b | `fix: the motion tokens were never applied` | m10 (new) | low |
| 2 | `fix(worker): a re-minted code must not shorten a live session` | m2, m3 | low |
| 3 | `fix: keep a received download alive long enough` | m6 | low |
| 4 | `chore(deps): patch bumps and the audit fix` | D1 | low |
| 5 | `chore(deps): React 19.3 and lucide-react 1.73` | D2 | low |
| 6 | `chore(deps): framer-motion becomes motion 14` | D3 | medium |
| 7 | `chore(deps): Vitest 5` | D4 | medium |

---

## PR 1 — `chore: remove the dead code, share the button`

No behaviour change at all. The tree gets clean before any dependency moves.

### m1 — dead exports and dead code

| What | Where | Fix |
|---|---|---|
| `progressVariants` is never used anywhere | `frontend/src/lib/motion.ts:95` | delete it |
| `EASE_OUT`, `DURATION_MICRO`, `DURATION_STANDARD`, `DURATION_ENTER` are exported but only used inside their own file | `frontend/src/lib/motion.ts:15-19` | drop `export` |
| `MAX_NAME_LENGTH` is exported but only used inside its file | `frontend/src/lib/protocol.ts:23` | drop `export` |
| `isFileDescriptor` is exported but only used inside its file | `frontend/src/lib/protocol.ts:43` | drop `export` |

Dropping `export` is the right fix rather than deleting: the code is used,
it just does not belong to the module's public surface. These are app
modules, not a published package.

### m4 — the transfer session is handed callbacks it does not own

`frontend/src/lib/webrtc.ts:239` spreads every P2P event into
`TransferSession`, which declares only `TransferEvents`. Four callbacks
(`onError`, `onConnected`, `onDisconnected`, `onRoomEnded`) are passed and
never used.

**Fix:** name the transfer events explicitly.

```ts
this.transfer = new TransferSession(dc, {
  onProgress: this.events.onProgress,
  onTransferComplete: this.events.onTransferComplete,
  onFileComplete: this.events.onFileComplete,
  onFileAcknowledged: this.events.onFileAcknowledged,
  onFileDescriptorsReceived: this.events.onFileDescriptorsReceived,
  onTextReceived: this.events.onTextReceived,
  onProtocolError: (message) => this.events.onError(message),
});
```

### m5 — a log label that lies

`frontend/src/stores/AppProvider.tsx:80` labels every P2P error
*"Signaling error"*, but the channel carries ICE failures, data-channel
errors and protocol errors too.

**Fix:** `[P2P] error:`.

### m8 — two buttons that duplicate each other

`Cancel` and `End session` in `frontend/src/components/features/SharingView.tsx`
are the same button written twice, and neither uses the shared `Button`.
They cannot simply switch to `Button variant="quiet"`: that variant is
accent-coloured, and these are deliberately muted until hovered.

**Fix:** add a `muted` variant to the shared button — muted text, accent on
hover — and use it in both places. The page looks identical; the styling
lives in one place.

### m9 — the rate limiter spends a token on requests that cannot spend anything

`backend/modules/routes.ts:55` limits every path starting with `/api/room`,
so `GET /api/room` (a 404) and a WebSocket request without an `Upgrade`
header (a 426) each burn a token of a real user's budget.

**Fix:** limit the two routes that actually touch a room — the mint, and a
socket request that is a real upgrade.

### m7 — the test report is gone

`docs/TEST_REPORT.md` was removed with the test suite on 2026-11-15. This
section is kept only as a record of the 2026-11-12 plan.

### Verification

`npm run lint`, `npm run typecheck`, and `npm run build`. The button variant
is a visual no-op.

---

## PR 1b — `fix: the motion tokens were never applied`

**A new finding, made while implementing PR 1.** It is not in the review
report; it came out of measuring the migrated button against the raw one it
replaced.

### m10 — every duration and easing token is silently ignored

Seven places use the Tailwind v3 way of pointing a utility at a CSS
variable:

```tsx
duration-[--duration-micro]   // Button, Hero, AuraDropzone, ShareModeTabs
duration-[--duration-standard] // FAQItem
ease-[--ease-standard]        // FAQItem
accent-[--color-accent]       // ReceiverFileList
```

Tailwind v4 changed the syntax: a CSS variable is now written
`duration-(--duration-micro)`, or `duration-[var(--duration-micro)]`. The v3
form is no longer converted, so Tailwind emits the token name as a literal
value:

```css
.duration-\[--duration-micro\] {
  --tw-duration: --duration-micro;
  transition-duration: --duration-micro;   /* not a <time> — dropped */
}
```

`transition-duration` falls back to `unset`, which for a transition is `0s`.
So the design system's motion tokens — 120ms, 200ms, the one easing curve —
are declared in `tokens.css` and **never applied**. Every hover colour change
snaps instead of fading, and the FAQ accordion opens without animating.

**Fix:** the v4 syntax, in all seven places. The tokens then do what
`tokens.css` says they do.

**The guard:** a new Playwright suite, `test/e2e/motion-tokens.spec.ts`, that
reads the computed `transition-duration` and `transition-timing-function` of
a button, the FAQ panel and the FAQ chevron, plus the computed
`accent-color` of the receiver's checkbox. The measurement that found this —
the computed `transition-duration` of a button, `0s` where `0.12s` was
designed — is the same measurement that has to change.

**Note for PR 1:** the two text buttons PR 1 migrates were plain text links
with Tailwind's default 150ms fade, so the shared `muted` variant carries
`duration-150` to keep them exactly as they were. This pull request replaces
that with the real token, and the variant's own duration goes away with it.

---

## PR 2 — `fix(worker): a re-minted code must not shorten a live session`

Backend correctness. Two small changes in one file, both about a room that
is asked to do two things at once.

### m2 — a second mint of the same code cuts a live session short

`backend/modules/room-do.ts:154` — `reserve()` writes the mint time and
arms the alarm with `force`, so it overwrites whatever deadline the room
had.

The scenario: room `A1B2C3` is minted, two peers join, the room gets its
30-minute lease. A later `POST /api/room` happens to mint `A1B2C3` again —
the code space is 32⁶ ≈ 1.07 billion, so it is rare, but it happens — and
`reserve()` sets the alarm back to `now + 10 minutes`. The live session's
lease is now shorter than it was, and the code's window restarts.

**Fix:** a room that is already minted is left alone. Only a new room is
written and armed.

```ts
private async reserve(): Promise<Response> {
  const existing = await this.state.storage.get<number>(MINTED_KEY);
  if (existing !== undefined) {
    // The room already exists. Its deadline is not ours to move: a second
    // mint of the same code must not shorten a live session's lease.
    return json({ reserved: true });
  }
  const now = Date.now();
  await this.state.storage.put(MINTED_KEY, now);
  await this.arm(now + CODE_VALIDITY_MS);
  return json({ reserved: true });
}
```

`arm()` loses its `force` parameter with this — no call site needs it any
more, and the `deadline <= current` guard already refuses to move a
deadline backwards.

**The guard:** a test that mints a room, pairs it, mints the same code
again, and asserts that the alarm is still the 30-minute lease and not the
10-minute code window. It must fail against the old code.

### m3 — a guess pays for storage it never had

`backend/modules/room-do.ts:66` — a join for a code nobody minted calls
`release()`, which is `deleteAll()`. But `MINTED_KEY` is the only key the
room ever writes, so `minted` being absent already means there is nothing
stored. The call does not release anything; it just makes the Durable
Object create a database and immediately delete it.

**Fix:** drop the call. The 404 stands on its own.

**The guard:** a test that joins an unminted code and asserts that no
storage was written and none was deleted — a guess now costs one Durable
Object request and nothing else. It must fail against the old code.

### Verification

`npm run test` (the worker block), plus a live check that a minted code
still opens and an unminted one is still refused. Both guards are verified
to fail when the fix is put back.

---

## PR 3 — `fix: keep a received download alive long enough`

`frontend/src/stores/AppProvider.tsx:211` revokes the object URL one second
after the download is triggered. A large file on a slow link can still be
reading the blob when the URL is revoked, and the download dies.

**Fix:** give the browser time — revoke after 60 seconds instead of one.
The blob is already in memory (the file was received), so the extra time
costs nothing that was not being spent anyway.

**The guard:** the receiver flow in the end-to-end suite already downloads
a file and compares it byte for byte. That is the guard; it must fail if
the window is shortened further.

---

## PR 4 — `chore(deps): patch bumps and the audit fix`

`npm audit` reports 12 advisories, all **moderate** — no high, no critical,
which is why the CI gate (`--audit-level=high`) passes today.

- `npm audit fix` (without `--force`) fixes the `@vitest/mocker` advisory.
  It adds three packages and changes two.
- The `minimatch` advisory was initially deferred. The dependency update
  status above supersedes that decision with a scoped override and lint/build
  validation.

Bumped alongside it, all patch-level:

| Package | From | To |
|---|---|---|
| eslint | 10.14.0 | 10.15.0 |
| wrangler | 4.160.1 | 4.162.0 |
| @playwright/test | 1.65.0 | 1.65.1 |
| @cloudflare/workers-types | 5.20261110.1 | 5.20261114.1 |
| globals | 17.5.0 | 17.6.0 |

**Why together:** they touch nothing in the source. One PR, one CI run, one
review.

---

## PR 5 — `chore(deps): React 19.3 and lucide-react 1.73`

Both are minor upgrades inside a major version.

- **React 19.3** — no API our code uses changes.
- **lucide-react 1.73** — the icons in use are `ChevronDown`, `Image`,
  `Film`, `Music`, `FileText`, `FileArchive`, `File`, `FileType`, `ArrowUp`,
  `UploadCloud`, `Copy`, `Check`, `Clock`, plus the `LucideIcon` type. If
  any of them were renamed, the build fails on the missing export — so the
  build is the guard, and the file-type icons get one visual look.

---

## PR 6 — `chore(deps): framer-motion becomes motion 14`

The package was renamed: `framer-motion` is now `motion`, and the React
API lives at `motion/react`. Official upgrade guide: **no breaking React
API changes in v12, v13 or v14** for this project. v13 only dropped an
optional dependency that mattered for CSS-in-JS libraries — this project
uses none.

**The change:** 24 import sites move from `'framer-motion'` to
`'motion/react'`:

- 21 components and modules under `frontend/src/`
- `frontend/src/lib/motion.ts` (the `Transition` type)
- `test/shared/setup.ts` (`MotionGlobalConfig`)
- `test/app/app.test.tsx` (the `vi.mock('framer-motion', …)` mock — the
  mocked module path must match the new one, or the mock silently stops
  applying and the real animations run in the test)

**Risk:** the landing page animates on scroll and on mount. The Playwright
matrix measures layout and typography, so a broken animation shows up as a
failing test rather than as a quiet difference. One manual look at the
landing page afterwards.

---

## PR 7 — `chore(deps): Vitest 5`

Vitest 5 requires Vite ≥ 6.4 (we have 8.3.8) and Node ≥ 22.12 (CI uses 22).
Both fine.

The breaking changes, checked against this repository one by one:

| Breaking change | This repository |
|---|---|
| `clearMocks` defaults to `true` | No test depends on a mock's history crossing a test boundary — every mock is created inside its own test. Verify by running the suite. |
| `vi.mock` must be at the top level, or it throws | All seven `vi.mock` / `vi.hoisted` calls are already at the top level. |
| Unawaited async assertions now fail | Every `.resolves` / `.rejects` is already awaited. |
| `test.sequential` removed | Never used. |
| `toThrow('')` matches anything | Never used. |
| `-t` patterns join with ` > ` | The CI never filters by name. |
| Coverage `include` matches more precisely | `frontend/src/**` still matches the same set of files. |
| `vite` is now a peer dependency | Already a direct dependency. |
| `bench` API rewritten | Not used. |

**Also bumped:** `@vitest/coverage-v8` to the version that matches Vitest 5.

**The guard:** the whole suite, plus the coverage thresholds CI enforces.

---

## Every PR: the same ritual

1. `git checkout -b <branch>` from `main`.
2. Change, then `npm run lint`, `npm run typecheck`, `npm run test`, and
   `npx playwright test` for anything that can move pixels.
3. Commit with a message that says *what changed and why*, not what the
   diff already says.
4. Push, open a pull request, wait for all three checks to be green.
5. Merge with `--rebase` — the history on `main` is linear.
6. Wait for `main` to be green too, then check the live site.
7. Report the pull request link.

### Commands, in plain words

| Command | What it does |
|---|---|
| `npm run lint` | Reads the code and complains about style rules it breaks. |
| `npm run typecheck` | Checks that the types line up, without running anything. |
| `npm run test` | Runs the unit and component tests. |
| `npx playwright test` | Drives real browsers through the app: two devices, a real transfer. |
| `npm run build` | Produces the `dist/` folder the Worker serves. |
| `gh pr merge <n> --rebase` | Merges the pull request by replaying its commits on top of `main`. |

### If something breaks

Every pull request here is one rebase-merged commit, so the way back is
short:

- `git revert <sha>` on `main`, push — the Worker redeploys itself.
- For a broken live deployment, the previous Worker version can be put back
  with `npx wrangler versions deploy <version-id>` without touching `main`.

### The live check after a dependency PR

The app is the product, so the live site gets a real session: two browsers,
a text payload, and the file arriving intact. The dependency upgrades touch
the client bundle, so this is the check that matters.


## Dependency holds — 2026-11-15

`typescript` remains `~6.0.3`: installed `typescript-eslint@8.72.2`
accepts `>=4.8.4 <6.1.0`, so 6.0.x is the supported compiler ceiling.
Revisit TypeScript 7 when the upstream peer range includes it, checking the
compiler configs and CI together.

`@types/node` remains on major 24 to match the supported Node 24 baseline;
the engine range also supports Node 22 and 26 (`^22.22.2 || ^24.15.0 || >=26.0.0`).
This does not mean Node 24 is the minimum supported runtime. Newer Node types
must not silently permit APIs unavailable on the supported runtimes. Review
Node types, engine ranges and CI together when revisiting these holds.

The older coverage plans above are historical. Coverage and backend thresholds
are N/A after removal of the test suite; do not recreate them.

## Audit gate exception — 2026-11-18 (resolved 2026-12-24)

Historical note: on 2026-11-18 `npm audit --audit-level=high` reported 11 high
advisories, all [GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)
(CVE-2026-112366) in `picomatch@4.0.7`, reached through `vite@8.3.8`,
`tinyglobby@0.2.17`, `fdir@6.5.0` and `typescript-eslint@8.72.2`. CI carried a
tracked exception then: production dependencies blocked, the full-tree audit
ran as advisory on push/PR and blocking only on the weekly schedule.

That exception is **removed**; see the resolved entry below.

## Audit gate resolved — 2026-12-24

`npm audit --audit-level=high` now reports **0 vulnerabilities**, and
`npm audit --omit=dev --audit-level=high` reports **0**. The full-tree audit is
blocking again on both push/PR and the weekly schedule; the `continue-on-error`
and the stale picomatch comment are gone from `.github/workflows/ci.yml`.

The fix was a lockfile-only `npm audit fix` (no `--force`, no `package.json`
change, no override added). Direct and transitive changes in
`package-lock.json`:

| Package | From | To |
|---|---|---|
| `wrangler` (dev) | 4.162.0 | 4.177.0 |
| `miniflare` (dev) | 5.20261113.0-beta | 5.20261217.1 |
| `workerd` (dev) | 1.20261113.1 | 1.20261217.1 |
| `ws` (dev) | 8.21.0 | 8.23.1 |
| `cross-spawn` (dev, eslint) | 7.0.6 | 7.1.2 |
| `minimatch` (dev, eslint / typescript-eslint) | 11.0.8 | 11.0.22 |
| `undici` (dev) | 7.30.2 | 8.13.1 |
| `@cloudflare/workers-types` (dev) | 5.20261115.1 | 5.20261217.1 |

7 packages added, 1 removed (22 lock entries changed). `picomatch@4.0.7` is
still installed through Vite's toolchain but is no longer reported by the
audit. Because the bumped packages are all dev-only, the Worker bundle and the
browser bundle are unaffected; the gates `npm run lint`, `npm run typecheck`,
`npm run build`, `npm audit --audit-level=high` and
`npm audit --omit=dev --audit-level=high` are the verification.

The workflow pins `actions/checkout` and `actions/setup-node` to commit SHAs
with `permissions: contents: read`. Bump the SHA and its version comment
together; do not replace a pin with a moving tag.

## Quality pass — 2026-12-26

`eslint.config.js` now uses the full `recommendedTypeChecked` preset on both
runtimes, plus `no-deprecated`, `no-unnecessary-condition` and
`switch-exhaustiveness-check` as errors. Enabling it surfaced 16 existing
findings, all fixed in the same change:

- `no-misused-promises`: the two clipboard click handlers
  (`SuccessView.tsx`, `TransmissionCodePanel.tsx`) now wrap the async call in a
  void-returning click handler.
- `no-deprecated`: `staggerChildren` in `motion.ts` is now
  `delayChildren: stagger(0.05, { startDelay: 0.05 })` (same timings), and
  `React.FormEvent` in `AuraTextarea.tsx` is now `React.MouseEvent`.
- `prefer-promise-reject-errors`: `direct-save.ts` rejects with `Error`
  objects via a small `toError` helper, so callers always receive an `Error`.
- `no-unnecessary-condition`: removed always-true/redundant guards in
  `AuraDropzone.tsx`, `FAQSection.tsx`, `router.ts`, `transfer.ts`,
  `direct-save.ts` (`supportsDirectSave` keeps an explicit runtime check so
  browsers without `FileSystemFileHandle` are still safe).
- `no-unsafe-assignment`: `readPartial` now passes the IndexedDB record
  through an `isPartialFile` type guard instead of typing an `any` as
  `PartialFile`.

Also removed dead code: the unused `navigate()` export from `router.ts`, and
the unused `@` path alias from `vite.config.ts` and `tsconfig.app.json`.
`webrtc.ts` now hands `TransferSession` its declared `TransferEvents`
individually instead of spreading every P2P event (m4). `validateFile` uses
the default `Result` type argument.

Gates: `npm run lint`, `npm run typecheck`, `npm run build`,
`npm audit --audit-level=high` and `npm audit --omit=dev --audit-level=high`
all pass. No test suite was added or run (project rule).

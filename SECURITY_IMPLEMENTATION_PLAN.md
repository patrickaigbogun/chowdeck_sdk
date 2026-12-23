# Consolidated security implementation plan

Date: 2026-11-13
Status: **Partially implemented; remaining items and validation gaps are listed below.**
Baseline: local `fdcfadffed13ebfc59481b99c3ee514aec118923`; locally available `origin/master` is `4c900d7` (two commits ahead). The remote-tracking ref was inspected, not fetched or merged. Production revision is unknown.

All code paths below are relative to this Git repository. In the editor workspace they have the prefix `chowdeck_sdk/chowdeck_sdk/`.

## 1. Decision and scope

Consolidate the following into one backlog rather than implementing each report independently:

1. `../SECURITY_AUDIT.md` — original audit, six top-level findings.
2. `ADVERSARIAL_REVIEW.md` — first independent pass, including its errata.
3. `ADVERSARIAL_REVIEW_2.md` — second independent pass and reachability corrections.
4. Final targeted review of SDK behavior, docs routes/UI, packaging, and CI/release, recorded here.

**Recommended sequence:** establish the intended baseline → contain unnecessary credential/data exposure → secure the public docs runtime and patch dependencies → repair release integrity → harden SDK request/signature behavior → clean integration examples and verify the package consumers actually install.

Priority means implementation order and impact reduction, not a claim that every item is a standalone vulnerability. There is no demonstrated active compromise, arbitrary HMAC forgery, cross-tenant API authorization bypass, internal-network SSRF, or currently reachable application RCE in these reviews.

### Scope boundaries

- Preserve the existing reports as historical evidence; this plan supersedes conflicting remediation advice.
- Do not pull, reset, rotate credentials, change hosting policy, publish, or modify npm/GitHub configuration without the appropriate owner authorization.
- Regression tests use fake keys, mocked fetch/provider/downloads, and disposable Git repositories. No live paid operations or exhaustion tests.
- External settings and upstream contracts are explicit verification tasks, not assumptions.
- Do not expand the work into unrelated refactoring or wholesale replacement of the SDK.

## 2. Corrections that constrain implementation

| Earlier claim/recommendation | Converged position |
|---|---|
| Chat abuse applies equally to local HEAD and the remote fix | Local HEAD inserts a system message where installed `ai@7.0.64` disallows it and fails before inference/download. `origin/master` uses `instructions`, making the unbounded proxy/download path reachable. Secure the route **before or together with** restoring functionality. |
| Caller-supplied system messages establish prompt injection | The installed SDK rejects them. Validate roles anyway; do not report an existing system-role privilege escalation. Caller-controlled assistant/tool history is not authenticated provenance, but no privileged tool action is present. |
| Use `maxTokens` | Use the API supported by the chosen installed AI SDK; reviewed generation uses `maxOutputTokens`. Recheck after upgrades. |
| Encoding alone solves references | Reject invalid/dot-only segments and encode each identifier. `encodeURIComponent('..')` is still `..`. Preserve legitimate identifiers according to the real API contract. |
| Untrusted paths can escape to any origin | With the current concatenate-then-parse implementation and a normal base URL, this was not reproduced. Same-origin operation substitution is confirmed. |
| `$VERSION` contents execute as shell source | Ordinary shell variable expansion is not recursive execution. Quote and validate it for argument safety. JavaScript interpolation of the current branch into `execSync` **is** a shell-source injection point. |
| Trailing garbage or an empty Buffer proves HMAC forgery | Both still require a matching digest. Strict syntax and consistent empty-body policy are correctness hardening; preserving raw bytes is a confirmed verifier defect. |
| `JSON.stringify(client)` emits the key | Current object graph is circular and throws. Ordinary inspection does expose the key. Prevent accidental inspection exposure without promising protection from arbitrary in-process code. |
| Uint8Array rejection violates the verifier contract | The declared contract is string or Buffer. Broader byte-array support is an optional additive improvement, not an existing type-contract violation. |
| Prototype pollution originates in this SDK | No source was found. Inherited config/header reads are a gadget requiring a separate consumer-side pollution bug. |
| Audit severities prove reachable RCE | Dependency advisories require individual reachability assessment. Some reviewed issues do not match this app. Patch promptly without claiming exploitation. |
| Pull first; use a caret to fix Next | Reconcile the intended revision explicitly, preserving local work. Exact pins are acceptable when regularly updated; changing version-range policy is not itself a security fix. |
| Generate a fresh reference on each paid retry | Do not automatically retry paid operations or invent deduplication semantics. Confirm the upstream contract and preserve a stable caller reference where supported. |
| All webhook types are public package exports | They exist in internal modules but are missing from the root package entry point. Root type exports are an additive API improvement. |

## 3. Final-pass additions

No fresh high-severity exploit was established. These concrete gaps must not get lost in consolidation:

| ID | Evidence | Assessment / implementation destination |
|---|---|---|
| F1 | `scripts/tag.ts:95–109` deletes an existing local release branch and force-pushes its replacement | Conditional loss of release-review work; fix with non-destructive preparation in PR-04. |
| F2 | `.github/workflows/release.yml:40–54` creates a tag before build/publish and cannot reconcile an existing tag on retry | Release recovery defect, extending the existing ordering finding; PR-05. |
| F3 | `.github/workflows/open-pr.yml:32–36` converts every PR-creation failure into a warning | Permissions/network/branch errors can appear successful; PR-05. |
| F4 | Source-importing tests plus `package.json:6–32` and release build→publish without packed-consumer checks | Installable ESM/CJS/declarations are unverified; no pack-time missing/stale-build guard. Normal workflow does build first; no defective published version demonstrated. PR-10. |
| F5 | `src/resources/base.ts:70–79` uses case-sensitive `includes('application/json')` | `application/problem+json` and `Application/JSON` become strings; preserve plain text while recognizing normalized JSON media types. PR-07. |
| F6 | `src/index.ts:1–13` omits payload/webhook type exports and `RequestOptions`; package exports expose only the root | Additive public-API gap; PR-10. |
| F7 | `tsconfig.json:18` includes only source; test-only type checking finds three existing errors | Tests execute but their types are not checked. Fix one unused `@ts-expect-error` in `test/client.test.ts:34` and fetch-argument narrowing at `test/merchant.test.ts:73,150`; PR-10. |
| F8 | `src/resources/base.ts:31–33` puts appended endpoints inside a configured base query/fragment | Trusted configuration routing defect, not arbitrary-origin escape. Reject base queries/fragments at construction while preserving proxy path prefixes; PR-06. |

Supporting final-pass probes were offline: mocked request targets/media types, in-memory TypeScript consumer/test checks, and static release-flow inspection. No release helper or workflow was executed.

## 4. Dependency-ordered implementation work

Each PR has a bounded scope and a concrete completion gate. Owner labels identify a role, not an assigned individual. PR numbering is suggested work packaging, not existing pull requests.

### PR-00 — Establish baseline and record external decisions

**Priority:** P0 prerequisite. **Owner:** maintainer/platform.

- Record intended source SHA and deployed docs SHA. Inspect the two remote-only changes; integrate the chat fix only with PR-02 protections or while chat remains disabled. Do not silently merge/pull.
- Record GitHub required checks/rules, whether same-repository PR code is trusted, release environment approvals, allowed publisher workflow identity, npm publish rights/2FA, and whether release PR #9 or another bot-created PR actually received CI.
- Confirm official/community package status. Correct or substantiate `author`, copyright, and ownership wording without assuming impersonation.
- Confirm Chowdeck identifier formats, webhook signing contract (header, algorithm, digest encoding, prefix, raw bytes, event shape), and paid-operation reference/deduplication semantics from authoritative upstream documentation.
- Decide public chat policy: disabled, authenticated, or intentionally anonymous with enforceable budgets. Decide default timeout/HTTP compatibility and monetary rounding policy before changing those contracts.

**Done when:** source/deployment revisions and owner decisions are written down; unresolved contracts block only their dependent changes, not removal of unused CI secrets or docs runtime containment.

### PR-01 — Remove unnecessary documentation execution and PR capabilities

**Priority:** P0 containment. **Owner:** maintainer/platform. **Depends on:** no contract decisions.

**Files:** `.github/workflows/ci.yml`, `package.json`, `bun.lock`, `scripts/tag.ts` as needed for Dokugen removal/decoupling only.

- Delete the discarded-output Dokugen PR step and its secret environment entry.
- Set PR CI token permissions to `contents: read`; checkout with `persist-credentials: false`.
- Prefer removing Dokugen from automatic release preparation too. If retained as an explicit optional authoring tool: review recipient/backend behavior, prohibit runtime self-updates, explicitly allowlist input files and environment variables, use a reviewed destination and dedicated limited-budget credential, and require human diff review before staging generated text. A denylist or backend pin alone is insufficient.
- Remove unused repository secret only after checking other authorized consumers. Review prior Dokugen use; rotate/revoke the OpenRouter key if third-party receipt was unintended or cannot be accepted. Never print it. Egress behavior is established; actual malicious use is not.

**Acceptance:** PR validation has no documentation secret or documentation-upload command; lower-trust commands have no persisted write credential; release preparation does not automatically upload source/history/key or install a global CLI. Any intentionally retained authoring flow has an explicit trust/data-sharing decision.

### PR-02 — Bound and validate docs chat before enabling it

**Priority:** P0 if deployed functional/public with a key; otherwise P1 before enablement. **Owner:** docs/backend. **Depends on:** PR-00 chat policy; coordinate PR-03 dependency versions.

**Files:** `docs/src/app/api/chat/route.ts`, `docs/src/components/ai/search.tsx`, small server-side validation/budget module and route tests.

- Add an explicit enable/disable policy; fail closed if required credentials or budget infrastructure are absent. Disabling must not fall through to provider invocation.
- Enforce a streaming request-byte cap **before** `req.json()`; checking `Content-Length` alone is insufficient. Return controlled 400/413 responses for malformed/oversized input.
- Validate bounded message count, text lengths/aggregate text, permitted roles, part types and context shape at runtime. Reject file/image/URL attachments and unknown parts before model conversion. Treat client history as untrusted; either reconstruct bounded text-only history or deliberately support only the minimal search-tool history format with bounded fields. Test the real second-turn/retry UI flow rather than breaking it with a simplistic schema.
- Keep trusted instructions separate from messages. Reject client system roles; do not rely on TypeScript generics for request validation.
- Apply authenticated or anonymous rate/concurrency limits as decided, plus a global provider-spend ceiling/kill switch. Use shared limits in multi-instance hosting; trust forwarded IPs only through documented hosting guarantees. Origin/CORS checks are supplementary, not protection against direct HTTP clients.
- Bound output tokens, tool steps, search query length, result count and aggregate result/context size. Existing five-step limit is not a download, input, or spend budget.
- Propagate request cancellation and a total runtime deadline through preparation, tools and provider streaming; stop work on disconnect and clear timers/listeners.
- Log operational identifiers, durations and limit failures, not API keys or full conversations. Show safe errors without leaking provider details.

**Suggested initial limits (policy defaults, tune before rollout):** 64 KiB request body; 20 messages; 4,000 characters per text part and 20,000 aggregate text characters; context only a bounded known docs path; 1,024 output tokens per generation; 30-second total deadline; at most 3 tool steps and 5 search results with a separate aggregate result cap. Rate/concurrency limits require expected traffic and provider-budget input. These numbers are proposals, not measured capacity.

**Acceptance:** malformed JSON, chunked oversized bodies, unknown roles/parts, hidden text-file attachments and oversize histories fail **before any provider/download call**. Valid first/second turns and retry work with a stubbed provider. Concurrent/over-limit requests receive controlled responses; abort/timeout cancels downstream work; output/context limits are asserted. No live credits consumed by tests.

### PR-03 — Patch both dependency trees reproducibly

**Priority:** P0/P1 exposure reduction. **Owner:** docs/tooling. **Depends on:** none; can run alongside PR-01 and SDK work.

**Files:** root and docs `package.json`/`bun.lock`, related compatibility config/tests only.

- Refresh audit data at implementation time. The previous review reported docs `next@16.3.0` and fixes through `16.3.8`, plus `zod@4.4.3` fixed in `4.6.6`; these are historical reviewed floors, not a promise that they address future advisories.
- Select a current compatible patched Next release and matching `eslint-config-next`; update the resolved vulnerable Zod copies and other applicable docs dependencies, not just a top-level manifest constraint.
- Update root test/build tooling as appropriate; removing Dokugen should remove its unused transitive tree. Distinguish dev-server/UI advisories from the actual `vitest run` execution path.
- Use reviewed compatible upgrades; avoid blind audit-force changes or unnecessary new dependencies. Retain exact pins if that is repository policy, with scheduled update checks.
- Track remaining advisories with affected package/version, affected feature/precondition, actual usage, disposition and follow-up. Unread/unassessed advisories must not be marked unreachable.

**Acceptance:** frozen installs reproduce both trees; SDK checks and docs type/lint/build checks pass; an updated audit/disposition record exists. Do not claim all audit findings are exploitable or that an audit-clean result proves security. Docs builds must not call paid model APIs and should use dummy/non-production configuration.

### PR-04 — Make local release preparation shell-free and non-destructive

**Priority:** P1. **Owner:** release maintainer. **Depends on:** PR-01 local authoring decision.

**File:** `scripts/tag.ts`; add isolated release-helper tests.

- Replace dynamic shell command strings with `execFileSync`/`spawnSync` argument arrays; use argument separators where supported and validate branch arguments.
- Before changing files/installing/generating: enforce allowed source branch, non-detached HEAD, clean tree, valid current/next version, unambiguous supported bump flags, and absence of conflicting local/remote release branches/tags.
- Remove unconditional local branch deletion and `--force` push. Default to refusal when a release branch already exists; make any resume behavior explicit and verify expected SHA. Never overwrite remote review fixes.
- Separate preparation/review from commit/push where practical. Clearly report partial state and safe recovery on failure; do not automatically reset user work.
- Keep lock changes limited to the intended version/dependency change and require README/CHANGELOG review if generated externally.
- Preserve supported `-p/-s/-m` and long flags; reject contradictory/unknown flags and unsupported version formats clearly. Correct stale success messages about CI auto-documentation.

**Acceptance:** disposable-repository tests cover disallowed/metacharacter branches, detached HEAD, existing local/remote branches, conflicting flags, and install/commit/push failures. No extra shell command runs; existing branches/commits remain intact; invalid input fails before side effects.

### PR-05 — Verify the exact commit and make publication recoverable

**Priority:** P1. **Owner:** platform/release. **Depends on:** PR-01; final artifact gate from PR-10.

**Files:** `.github/workflows/ci.yml`, `open-pr.yml`, `release.yml`.

- Remove the ambiguous branch-name checkout override. Choose documented default PR merge-ref validation or exact head SHA plus correct fork repository; record tested SHA and align required-check policy with that choice. Push/release validation must target the immutable release SHA.
- Preserve required check names or migrate branch rules deliberately. Verify fork branch-name collisions and same-repo branch movement cannot report validation of unrelated code.
- Explicitly query for an existing matching release PR; treat only that case as a successful no-op. Fail on auth/network/permissions errors. Quote and validate versions, match triggering branch to package version, and centralize intended default branch.
- Resolve bot-token workflow suppression with owner-approved architecture: e.g. a narrowly scoped GitHub App for PR creation, or reusable/explicitly dispatched validation with a confirmed required-check association. Do not add a broad PAT merely to make checks appear. Verify it in a controlled test PR.
- Replace commit-message-substring authorization with an explicit validated release condition. Gate publishing on full checks for the exact commit, not merely an independent workflow name or pending status. Include SDK lint/source and test type checks/tests/build/package smoke tests and required docs checks.
- Build and verify before any remote tag/publication. Serialize releases. Define a recoverable state machine for absent/existing tags and npm versions: matching existing tag may resume; mismatched tag/version fails closed; already published versions require artifact/provenance reconciliation, never silent overwrite or tag movement.
- Separate unprivileged validation/build from protected publication capabilities where practical; verify artifact identity/digest and provenance across the boundary. Grant `id-token: write` and tag-write capability only where needed. Do not execute lower-trust arbitrary code with release credentials.
- Pin reviewed action SHAs, explicit Node/Bun versions and a compatible reviewed npm version rather than `npm@latest`. Confirm npm trusted-publisher identity/environment settings externally.

**Acceptance:** a failed required check prevents publish; a bot-created release PR actually receives the intended checks; existing PR is an explicit no-op but other errors fail. Controlled tests cover pre/post-tag and post-publish failures, retries, SHA mismatch and competing same-version runs. No real release is required to test planning/validation logic; owner-authorized staging verifies external settings.

### PR-06 — Protect credentials and normalize client configuration

**Priority:** P1. **Owner:** SDK. **Depends on:** PR-00 custom-origin/HTTP policy.

**Files:** `src/client.ts`, `src/resources/base.ts`, `src/errors.ts`, focused client tests.

- Validate config shape, own `apiKey` and own optional settings; ignore/reject inherited values. Normalize once and store internal settings separately. Read request-option objects defensively without breaking normal callers.
- Parse `baseUrl` at construction, require supported protocol, reject embedded credentials/query/fragment and malformed input, preserve valid proxy path prefixes/trailing slashes. Enforce HTTPS by default; design an explicit documented insecure-development opt-in if required. Preserve intentional custom HTTPS hosts; an arbitrary vendor hostname allowlist would unnecessarily break proxy/test consumers.
- Keep request origin bound to configured origin as defense in depth, while recognizing it does not solve same-origin path mutation.
- Make the existing public `apiKey` non-enumerable as a compatible first step; ensure nested resource inspection does not reveal it. If public key access is removed/private storage introduced, treat that as a deliberate public-API change. Redaction is not an in-process security boundary.
- Normalize custom headers through `Headers`; define reserved headers case-insensitively, set auth last and reject unsupported auth/host/content-length overrides with a descriptive error. Do not forward untrusted request headers wholesale.
- Redact credentials/sensitive query values from SDK-owned diagnostic URLs and keep body/auth headers out of error metadata. Retained causes may themselves contain sensitive data; document safe logging expectations.

**Acceptance:** mocked requests verify prototype-inherited baseUrl/headers do not redirect or inject; all auth casings follow one policy; invalid config fails before fetch; legitimate custom hosts and `/proxy` prefixes work. `util.inspect` of client/resources omits the fake key. No claim is made that an attacker already executing JavaScript cannot access credentials.

### PR-07 — Fix request lifecycle and response contracts

**Priority:** P1. **Owner:** SDK. **Depends on:** PR-06 shared transport edits.

**Files:** `src/resources/base.ts`, `src/client.ts`, `src/errors.ts`, transport tests.

- Add configurable default and per-request total deadlines plus caller `AbortSignal`; validate values and define precedence/disable behavior. Keep the deadline active through body consumption, not only response headers. Implement composition compatible with the promised runtime rather than assuming newer `AbortSignal.any` availability.
- Serialize when body is not `undefined`; document `null`. Cover exported `BaseResource` primitive-body behavior without claiming existing typed endpoints need primitive bodies.
- Normalize media types and recognize `application/json` plus structured `+json` types; preserve intentional plain-text success behavior.
- Never fulfill a successful typed call with `null` merely because parsing/body read failed. Distinguish legitimate empty/204 responses from malformed/truncated bodies. For non-2xx parse failure preserve status and sanitized request metadata in an API error, with parse/read cause as appropriate.
- Use consistent configuration/transport/response error categories without erasing status, cause or cancellation reason. Avoid claiming no runtime fetch timeout exists; provide an SDK-controlled total policy.
- Add no automatic mutation retries. Document ambiguous outcome and reconciliation for paid delivery/redelivery calls; stable reference reuse is conditional on the confirmed upstream deduplication contract.

**Acceptance:** stalled headers/body, user abort, invalid timeout, truncated JSON, body-read rejection, 204, plain text, mixed-case JSON and `problem+json` error fixtures behave explicitly. `false`, `0`, `""` serialize correctly; `undefined` stays absent. A failed/aborted paid operation results in exactly one mocked request and no new reference generation.

### PR-08 — Validate identifiers centrally, then encode every dynamic segment

**Priority:** P1. **Owner:** SDK. **Depends on:** PR-00 identifier contract; coordinate PR-06/07 transport scope.

**Files:** `src/resources/merchant/{index,orders,menus,discounts}.ts`, `src/resources/relay/deliveries.ts`, small shared identifier utility and resource tests.

- Introduce one identifier validation/encoding helper and apply it consistently to every dynamic path segment. Reject non-string/empty and dot-only identifiers; use documented format constraints rather than inventing a UUID-only policy.
- Define behavior for reserved separators/backslashes/control characters and pre-encoded input. Encode once; do not decode caller input into path structure. Preserve legitimate known references.
- Assert final normalized request targets, including method/action suffix, not only the helper output. Do not rely on a base-origin assertion for endpoint safety.

**Acceptance:** all dynamic Merchant/Relay arguments are covered. Cases include `.`, `..`, `/`, `\\`, `?`, `#`, `%2e`, `%2f`, repeated encoding, Unicode/valid punctuation and empty values. `orders.accept(..., 'order-victim/reject#')` cannot target reject; Relay dot segments cannot collapse routes. Invalid inputs fail before fetch. No upstream authorization-bypass claim is required to justify this fix.

### PR-09 — Correct signatures, monetary validation and integration examples

**Priority:** P1 verifier/example; P2 money policy. **Owner:** SDK/docs. **Depends on:** PR-00 upstream and currency contracts.

**Files:** `src/utils/signature.ts`, `src/utils/currency.ts`, related tests, `docs/content/docs/workflows.mdx`, README and affected docs pages.

- Hash original Buffer bytes directly. Validate body/signature/secret runtime types before string methods/crypto, enforce exact digest syntax and the confirmed prefix convention, retain timing-safe digest comparison. Document/test empty-body policy consistently; accepting an empty signed payload is not intrinsically a bypass.
- Optionally add Uint8Array support if needed, with explicit types/tests; do not silently reinterpret ArrayBuffer or claim it is already supported. Resolve or deprecate unused verification-options type deliberately.
- Rewrite the webhook example to reject invalid signatures **before any side effect**, using raw body capture and the confirmed real event schema/header. Explain application-owned event deduplication and replay/freshness controls; do not invent an upstream timestamp scheme.
- Reject non-finite currency values and unsafe minor-unit results; decide/document integer-kobo and negative-value policy. Specify decimal rounding, including half-cent cases such as 1.005 and negative ties. Do not apply an unexplained `Number.EPSILON` patch or pretend binary floats become exact decimal money.
- Type-check representative public examples. Replace nonexistent methods/payloads and inaccurate error metadata documentation rather than adding unsupported SDK aliases just to match stale prose.

**Acceptance:** valid/tampered raw bytes including `0xff`, wrong secret, digest case/prefix policy, truncated/odd/trailing digest data and non-string inputs are tested. An invalid webhook triggers zero mocked side effects. Money tests cover infinities, NaN, safe limits, decimal ties and signed values per the chosen policy. Docs examples compile against the public package API.

### PR-10 — Validate the actual public package and broaden type coverage

**Priority:** P1 release gate; P2 additive API polish. **Owner:** SDK/tooling. **Depends on:** PR-03 toolchain; consumes final SDK changes.

**Files:** `src/index.ts`, `package.json`, `tsup.config.ts` if needed, separate test/type-test configs and fixtures, CI reusable checks.

- Add type-only root exports for supported request/payload/response/webhook types and `RequestOptions`; detect naming collisions. Keep internal implementation classes private unless already public.
- Add a no-emit test type-check configuration covering both `test/` and `tests/`, fixing the three existing test type errors. Keep source compilation and test typing separate from declaration build output; add public API negative type tests.
- Add a deterministic missing/stale-build guard at pack time (prepack build or explicit artifact assertion). Build once in the release artifact pipeline, smoke-test the tarball, then publish **that exact validated artifact**, avoiding lifecycle-triggered unnoticed rebuilds.
- Verify tarball contents against a reviewed allowlist: promised JS/declarations, README/LICENSE and intentional maps only; no env files, review-only artifacts, caches or test probes. Review source maps by content, not just extension.
- Test installed ESM import, CJS require, and both declaration resolutions in isolated consumers. Test promised Node minimum and maintained runtimes; current Node `>=18` support must be preserved or deliberately revised with release/migration notice, not silently inferred from Node 22 CI.

**Acceptance:** source and test type checks pass; importing representative payload/options/webhook types through `@chwdck/sdk` works in ESM/CJS fixtures. The packed artifact has every promised export/declaration and passes runtime smoke tests on the compatibility matrix. CI executes these checks before publication.

### PR-11 — Close docs route, browser privacy and trust gaps

**Priority:** P2, or bundle small endpoint controls with PR-02. **Owner:** docs.

**Files:** docs OG/content route handlers, `docs/src/components/{markdown,ai/search}.tsx`, `docs/src/lib/shared.ts`, remote agent file if integrated.

- Require exactly `image.png`/`content.md` terminal segments and reject missing/unknown suffixes with 404. Use `dynamicParams = false` only if build-generated routes exhaust valid pages/locales. Check root docs, locale variants, negotiation rewrites and canonical URLs before restricting fallback.
- Disable chat images unless required, or enforce an explicit origin policy in the renderer. Do not describe this as proven XSS or server-side image fetching.
- Send only a known docs path/ID, not `location.href`; strip query/fragment client-side and validate/canonicalize server-side. Disclose OpenRouter/model-provider processing and discourage submitting credentials.
- Replace the module-global unbounded Markdown cache with a bounded cache whose eviction behavior works with React Suspense, or component-scoped stable promises. Bound streaming output and release old response prefixes; Clear Chat/unmount should release conversation-retained data as designed. Review persisted draft storage/retention and document or remove unnecessary persistence.
- Replace template GitHub links, app name and assistant labels with owner-confirmed values. If integrating the remote agent file, fix YAML and use actual tool/permission controls where supported; prose-only read-only instructions are not a sandbox. Explicitly restrict agent-initiated release execution.

**Acceptance:** valid canonical/rewritten/root/locale docs routes still work; arbitrary image/content aliases and missing suffixes return 404. Rendered chat cannot automatically request disallowed image origins; submitted context contains no query/fragment. Repeated streaming/clear cycles keep cache within an asserted bound without Suspense retry loops. Links/agent metadata match intended ownership and capability policy.

## 5. Coverage ledger

This ledger prevents duplicate fixes and quiet omission of lower-severity findings.

| Review finding(s) | Implementation destination |
|---|---|
| Original 1; A3: Merchant operation mutation, Relay dot segments | PR-08 |
| Original 2; A1: public chat cost/download/availability risk | PR-00, PR-02, PR-03 |
| Original 3; round 2 §7: signature bytes/syntax/types, contract drift | PR-00, PR-09, PR-10 |
| Original 4; round 2 §4/§6/smaller items: key inspection, config/prototype/headers/diagnostics | PR-06 |
| Original 5; A4; round 2 §2/§5: CI secret/trust/checkout and release checks | PR-01, PR-04, PR-05 |
| Original 6; first-pass response defect; F5/F8 | PR-06, PR-07 |
| A2; F1: local release shell injection and destructive branches | PR-04 |
| A5: OG/content aliases | PR-11; dependency patch in PR-03 |
| A6/A7: image requests/full URL privacy | PR-02, PR-11 |
| First-pass publish gating; F2/F3: tag/retry/PR observability | PR-05 |
| First-pass fail-open webhook example and round 2 docs drift | PR-09 |
| First-pass currency/browser-cache findings | PR-09, PR-11 |
| Client-supplied tool/history provenance | PR-02; no privileged-history authentication claim |
| Round 2 §2: Dokugen egress/self-update/unreviewed generation | PR-01, PR-04 |
| Round 2 §3: dependency advisories | PR-03 |
| Round 2 §8–§10: templates, agent controls, ownership | PR-00, PR-11 |
| Round 2 paid-operation ambiguity | PR-00, PR-07, PR-09 |
| F4/F6/F7: packed API/type exports/test types | PR-10 |

## 6. Parallelism and conflict control

After PR-00 decisions begin, PR-01 and PR-03 can proceed independently of core SDK work. PR-02 and PR-11 touch shared chat UI; coordinate or land sequentially. PR-06 and PR-07 both edit the transport and should be sequential. PR-08 resource edits can proceed in parallel with transport work once the identifier contract/helper interface is agreed. PR-09 utility edits can proceed independently; avoid overlapping documentation edits with PR-11. PR-10 establishes reusable package/type gates early, then reruns after final SDK changes. PR-05 must consume those gates before publication is considered complete.

Keep fixes reviewable; do not turn this backlog into one unreviewed mega-commit. The implementation pass changed the working tree; it did not pull, create a branch, or publish a release.

## 7. Verification and release exit criteria

### Implementation status and validation

Implemented in the current working tree: PR-01 containment for the unused Dokugen CI step/dependency and PR permissions; substantial parts of PR-02 request/part/token bounds (but not distributed rate limiting or total streaming timeout/cancellation); the previously audited Next/Zod version floors in PR-03; non-destructive/shell-free release-helper changes in PR-04; partial CI/release improvements in PR-05; client/transport hardening in PR-06/07; identifier checks in PR-08; signature, currency and fail-closed example updates in PR-09; test type-check and type exports in PR-10; suffix checks and client URL minimization in PR-11.

Checks actually run:

- `bun run typecheck:test`: **passed**.
- `bun run test`: **6 files passed, 72 tests passed, 3 TODOs**.
- `bun run build`: **passed**, producing ESM, CJS and declaration bundles.
- `bun run lint`: **passed with 14 existing `noExplicitAny` warnings**.
- `bun x tsc --noEmit --incremental false`: **passed** (source scope).
- `git diff --check`: **passed**.

Not completed/verified: docs type-check and production build (docs executable restore timed out on an optional native package); refreshed advisory audit; CI workflow/schema execution; packed-consumer ESM/CJS/declaration smoke tests; chat rate limiting and total runtime cancellation; route/component integration tests; release-helper disposable-repository tests; GitHub required-check, bot-trigger, publishing and npm OIDC settings; deployed behavior; upstream webhook/identifier/idempotency contracts. No live Chowdeck/OpenRouter calls, release execution, credential rotation, deployment, or GitHub/npm settings change occurred. Existing tests passing is not coverage for all newly identified cases.

### Required before rollout/publication

1. Record source SHA, deployed SHA, compatible runtime policy and external protection settings.
2. Confirm docs chat is disabled or passes the bounded-runtime/provider-stubbed suite before exposing a configured key.
3. Pass refreshed dependency triage, frozen installs, root lint/source type checks, expanded test type checks, SDK regressions and required docs lint/type/build checks. Record remaining lint warnings/advisory exceptions rather than implying zero findings.
4. Pass packed ESM/CJS/declaration/contents checks on the supported Node matrix; publish the same validated artifact.
5. Demonstrate correct PR SHA validation, bot-created PR checks, protected publisher identity and recoverable release state behavior in an owner-authorized controlled flow.
6. Confirm webhook/identifier/idempotency documentation against upstream, and compile the corrected examples.
7. Include migration notes for new rejections, reserved headers, HTTPS policy, timeouts, parse errors, strict signatures, monetary validation, and any removed public credential access. Decide release version according to the repository's compatibility policy, not automatically as a patch.
8. Document rollback: disable chat immediately for budget incidents; retain known-good deployment/artifact; never overwrite an npm version or move an existing release tag as a rollback shortcut.

**Completion definition:** all confirmed issues have regression coverage and implemented controls, conditional risks have either the planned defense or a documented owner acceptance with prerequisites, and unverified external assumptions have evidence or an explicit remaining blocker. This plan is not a guarantee that all vulnerabilities have been found.

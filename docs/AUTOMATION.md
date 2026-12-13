# Automation — CI/CD & "ticket → PR"

This document owns executable gates, workflows and release procedures. Code-quality policy and the
Definition of Done are in [ENGINEERING.md](ENGINEERING.md).

## Workflows in this repo

| File | Trigger | What it does |
|---|---|---|
| `.github/workflows/ci.yml` | every PR + push to `main` or `develop` | version/document drift → zero-warning lint → typecheck → thresholded Vitest coverage → web build/bundle budget → Playwright desktop/mobile Chromium E2E. Failed E2E runs retain their report. |
| `release.yml` *(added in M4)* | stable tag `vX.Y.Z` | builds desktop + a release-signed Android APK into a **draft** Release; skips `-dev` tags. |
| `android-dev-release.yml` | tag `vX.Y.Z-dev.N` at `develop` HEAD | builds the separately-installable **JUGALE Dev** APK and attaches it to a private draft/prerelease. |
| `pages.yml` *(added in M4)* | stable tag `vX.Y.Z` | deploys the web build to GitHub Pages; skips `-dev` tags. |
| `tauri-check.yml` | PR touching `src-tauri/` | locked Rust compilation and desktop picker-scope test (no bundling). |
| `android-check.yml` | PR touching native updater/share wiring | builds a debug APK, verifies the merged manifest, then runs the pure Kotlin JVM tests. |

There is intentionally **no `claude.yml`** — see "ticket → PR" below for why.

## Repository secrets (the whole list)

Every secret CI relies on, in one place. All are **one-time setup** (create once, reuse for every release). Android keystore secrets are used by both `release.yml` and `android-dev-release.yml`; desktop updater secrets are stable-release-only. `ci.yml`/`pages.yml`/`tauri-check.yml`/`android-check.yml` need none. **Back up each value outside GitHub** — GitHub won't show it again, and losing the signing ones means you can't ship compatible updates. Set them at *Repo → Settings → Secrets and variables → Actions*.

| Secret | Purpose | Consumed by | Details |
|---|---|---|---|
| `ANDROID_KEYSTORE_BASE64` | base64 of the release keystore (`.jks`) | stable/Dev Android jobs → `scripts/android-sign-setup.sh` | [Android signing](#android-signing) |
| `ANDROID_KEYSTORE_PASSWORD` | keystore (store) password | ″ | ″ |
| `ANDROID_KEY_ALIAS` | key alias inside the keystore | ″ | ″ |
| `ANDROID_KEY_PASSWORD` | password for that alias | ″ | ″ |
| `TAURI_SIGNING_PRIVATE_KEY` | updater private key (`tauri signer generate`) | `release` (desktop matrix) → `tauri-action` | [Desktop auto-update](#desktop-auto-update-updater-signing) |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | its password | ″ | ″ |

Not a secret (safe to commit): the updater **public** key lives in `tauri.conf.json` → `plugins.updater.pubkey`; the macOS ad-hoc identity is the literal `"-"` in `release.yml`, no secret needed. `GITHUB_TOKEN` is provided automatically by Actions. The subsections below explain how each group is used.

## Release policy: web auto-deploys, native is gated (deliberate)

Both web and native ship on the **same trigger** (a `v*` tag), but they reach users differently, and that asymmetry is on purpose — not an oversight:

- **Web (`pages.yml`) deploys automatically, no gate.** It publishes the same `dist/` that `ci.yml` already builds on every PR, so by tag time the artifact is effectively pre-tested. It's also fully reversible: a bad deploy is undone by pushing another tag, live again in minutes. Low risk + reversible ⇒ no human in the loop.
- **Native (`release.yml`) builds a *draft* Release you publish by hand.** PRs check desktop Rust and the picker scope and build a debug APK for Android changes. The stable tag produces the installable release packages. Use the draft to verify those packages before making them available to users.

So the draft step is a feature, not friction. The right way to *remove* it later is not to drop the gate but to **earn trust in the native artifacts** — Android is now release-signed (see below); the remaining gap is macOS notarization — and only then consider flipping `releaseDraft: false`. Until every binary is properly signed, keep the manual publish.

### Android signing

`release.yml` builds a **release-signed** APK (not the debug-signed one Android auto-generates). `src-tauri/gen/android` is gitignored and scaffolded fresh each run, so signing can't live in the repo — `scripts/android-sign-setup.sh` injects a release `signingConfig` into the generated Gradle project from four repo secrets:

| Secret | What |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | base64 of the release keystore (`.jks`) |
| `ANDROID_KEYSTORE_PASSWORD` | keystore (store) password |
| `ANDROID_KEY_ALIAS` | key alias inside the keystore |
| `ANDROID_KEY_PASSWORD` | password for that alias |

Generate the keystore once (`keytool -genkeypair -v -keystore jugale-release.jks -alias jugale -keyalg RSA -keysize 2048 -validity 10000`), base64 it into the secret, and **back up the keystore + passwords outside GitHub** — lose them and you can't ship same-app updates (Android rejects an APK signed with a different key). The script exits non-zero if the secrets are missing, so a release won't silently fall back to an unsigned build. The same step also regenerates the app icons from `src-tauri/icons/icon.png` so the APK ships the JUGALE icon, not Tauri's default.

After the build, a `apksigner verify` step proves the signing actually took effect — it fails the job if the APK is unsigned, debug-signed (`CN=Android Debug`), or missing the v2 signature scheme, so a mis-applied `signingConfig` can never reach a published release.

### macOS launch (ad-hoc signing)

`release.yml` passes `APPLE_SIGNING_IDENTITY: "-"` to `tauri-action` on the macOS leg so the app is **ad-hoc signed**. Without any signature, a downloaded (quarantined) app is rejected by Apple Silicon as "damaged and can't be opened"; ad-hoc signing gives it a valid signature so it launches (a one-time "unidentified developer" prompt remains — right-click → Open). Full notarization would remove that too but needs a paid Apple Developer account ($99/yr) — deferred.

### Desktop auto-update (updater signing)

Desktop builds self-update from GitHub Releases via Tauri's `updater` plugin. `release.yml` passes two secrets to `tauri-action`; with them + `plugins.updater` configured in `tauri.conf.json`, the action signs the updater artifacts and generates + uploads `latest.json` to the release, which installed apps poll.

| Secret | What |
| --- | --- |
| `TAURI_SIGNING_PRIVATE_KEY` | contents of the updater private key (`tauri signer generate`) |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | its password |

The **public** key lives in `tauri.conf.json` → `plugins.updater.pubkey` (safe to commit). **Back up the private key + password outside GitHub** — losing them means installed apps can no longer verify updates. Two caveats: the endpoint (`.../releases/latest/download/latest.json`) only resolves once a release is **published** (not left as a draft); and auto-update only kicks in from the *next* release onward — a version that predates the updater has no client to check. **Android** can't use this (Tauri's updater is desktop-only), so it does a lightweight in-app GitHub-API version check (`src/update/`) and hands the selected asset metadata to `src-tauri/plugins/android-updater/`. That local Kotlin plugin downloads to private cache, follows GitHub's HTTPS redirects itself, verifies byte count plus the optional SHA-256 digest, then opens Package Installer through `FileProvider`. The browser and Android `DownloadManager` are deliberately not involved. Only release metadata needs `https://api.github.com` in the frontend HTTP capability/CSP; CDN domains are not exposed to the webview.

## Cutting a release

### Local checks and Git hooks

`npm install` and `npm ci` automatically configure the repository-owned hooks in `.githooks/`
(without a Husky dependency):

- **pre-commit** runs version/document alignment, the dependency-notice/SBOM freshness check, lint and typecheck, providing fast feedback;
- **pre-push** runs the full `npm run check` gate;
- when the push contains a `v*` tag, pre-push runs `npm run check:release`: first a clean `npm ci`,
  then the complete web gate, `cargo check --locked` and the desktop picker-scope test.

The clean install on release tags is deliberate: it catches undeclared or accidentally local-only
dependencies that can pass with an old `node_modules` but fail on a fresh GitHub runner. Hooks are a
local early-warning layer, while CI remains authoritative and now also runs for every push to
`develop`. Use `--no-verify` only for a diagnosed emergency; never use it when cutting a release.

`npm run check:versions` also compares the locked Tauri Rust and npm bindings. Match their
major and minor versions when updating either lockfile so the native CLI can build the app.

The same checks can be run explicitly:

```bash
npm run check:commit   # fast feedback
npm run check          # local web gate, including thresholded unit coverage
npm run check:docs     # schema markers, documented commands and local Markdown links
npm run check:bundle   # verify the already-built initial JS against minified/gzip budgets
npm run test:e2e       # Playwright desktop/mobile Chromium (browser install required once)
npm run check:ci       # local web gate + Playwright; the CI workflow's project gate
npm run check:release  # clean install + web gate + locked Rust check and desktop scope test
```

`npm run build` runs the bundle check automatically after Vite emits `dist/`; CI therefore blocks
an entry script above 500 KiB minified or 150 KiB gzip. Lazy secondary pages, CodeMirror and the
Three.js dice scene are intentionally outside that startup budget.

Vitest 4 calculates V8 coverage from the source AST. The same 394 tests on `v1.15.0`
measure 61.57% statements, 58.77% branches, 59.92% functions and 63.07% lines under the new
method. The global floors in `vite.config.ts` use that reference with the same included files and
blocking gates. The critical-area floors also reflect the new measurement. Storage branch
coverage increased from 56.96% to 60.00% with the desktop grant tests.
See the [Vitest migration guide](https://v4.vitest.dev/guide/migration#v8-code-coverage-major-changes).

`npm run check:docs` derives the schema version from `src/schema/character.ts`, verifies the
canonical document map, rejects missing documented npm commands and broken local Markdown targets,
checks the end-user agent prompts for stale schema/image rules, and confirms that CI invokes the
declared project gate. It runs in both `check:commit` and `check`.

`public/THIRD_PARTY_NOTICES.txt` and `public/third-party-sbom.spdx.json` are generated from both
lockfiles and copied by Vite into every web/native frontend build. `npm run legal:check` compares
their lockfile fingerprint and Package URL inventory without network access. Whenever
`package-lock.json` or `src-tauri/Cargo.lock` changes, run `npm run legal:generate`, inspect the new
components/licences and commit both generated files. The full build and release gates reject stale
artifacts. The readable notice preserves upstream licence/notice texts; the SPDX file is the
machine-readable software bill of materials.

For crates that omit notices present at their upstream revision, `scripts/upstream-cargo-notices.txt`
records the reviewed texts, pinned sources and exact package versions. The build reproduces that
appendix and checks it against the current lockfile. Review those entries when updating the crates.

### Dependency advisories reviewed for 1.15.1

- **npm tooling.** Vite, Vitest and compatible transitive updates resolve the reported development
  advisories. The remaining npm advisory is [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5)
  in the runtime Zod dependency. Its major upgrade and JSON input limits are tracked in
  [#43](https://github.com/SaverioAzzato/jugale/issues/43).
- **Native.** The updated Rust lockfile includes patched versions of the updater's TLS chain,
  HTTP/2 and QUIC dependencies, JSON parsing and the Windows updater's ZIP libraries. The
  desktop updater still requires signed payloads. Complete the signed update smoke test in
  [RELEASE-TESTING.md](RELEASE-TESTING.md) before publishing the native draft.
- **Deferred Rust advisories.** `quick-xml` 0.39 is held by `plist` and has no compatible patched
  version for [RUSTSEC-2026-0194](https://rustsec.org/advisories/RUSTSEC-2026-0194.html) and
  [RUSTSEC-2026-0195](https://rustsec.org/advisories/RUSTSEC-2026-0195.html). The identified paths
  read project or app bundle metadata. JUGALE opens character data as JSON. `rkyv` 0.7 is in the
  cross-platform lockfile but is absent from the resolved desktop and Android build graphs checked
  for [RUSTSEC-2026-0235](https://rustsec.org/advisories/RUSTSEC-2026-0235.html). Recheck both on
  the next native dependency update.

### Dependency-licensing check at release time

The automated check proves that the generated inventory matches the committed lockfiles; it does
**not** decide whether every newly introduced licence is acceptable. Use this small review on every
stable or Dev release:

1. Run `scripts/set-version.sh <version>`, then `npm run legal:generate`. The version command updates
   both lockfiles' root-package metadata, so regeneration is required even when no dependency was
   added or upgraded.
2. Review the diff of `public/THIRD_PARTY_NOTICES.txt` and
   `public/third-party-sbom.spdx.json`. If dependencies did not change, the component set and licence
   expressions should remain unchanged; fingerprint, document namespace and JUGALE metadata may
   change with the version.
3. If dependencies did change, review every added or upgraded component's declared licence, source
   URL, exact archive and preserved licence/NOTICE files. Stop before tagging if an entry says
   `NOASSERTION`, lacks expected licence text, uses a non-standard/proprietary licence, or introduces
   unexpected reciprocal terms such as GPL, AGPL, LGPL or MPL. Determine the actual redistribution,
   source-availability and notice obligations first. An `OR` expression means the package offers a
   choice; record and comply with the chosen permitted option where that choice matters.
4. Run `npm run legal:check`, then the mandatory `npm run check:release`. Commit both generated
   artifacts with the lockfiles and version files; never edit generated notice or SBOM content by
   hand.

For an ordinary version-only release, this is therefore a quick confirmation, not a new legal audit
of every currently inventoried component. A full dependency review is needed only for additions,
upgrades, vendored or patched third-party code, or changed upstream licence metadata.

The app version lives in **five files that don't read from each other**, and all must match the release tag:

| File | Why it has a version |
| --- | --- |
| `package.json` | baked into the web bundle at build time (`vite.config.ts` `define: __APP_VERSION__`) and shown in the welcome-screen footer |
| `package-lock.json` | records the root npm package version alongside the exact JavaScript dependency graph |
| `src-tauri/tauri.conf.json` | the version stamped into the installed desktop/Android app (the "About" / package version) |
| `src-tauri/Cargo.toml` | the Rust crate version (metadata) |
| `src-tauri/Cargo.lock` | must match `Cargo.toml`, or `tauri-check.yml`'s `cargo check --locked` fails |

Keep them in lockstep:

1. **Run `scripts/set-version.sh <x.y.z>`** (no `v` prefix, e.g. `1.4.0`) — it sets all five at once, **including both lockfiles** (skip `Cargo.lock` and `cargo check --locked` fails CI). Then run **`npm run legal:generate`** and complete the dependency-licensing check above, because the lockfile fingerprint changed even when only JUGALE's own version changed. Follow SemVer: patch for fixes, minor for features, major for breaking changes. Commit the version and generated legal artifacts together. *(Doing it by hand instead? Edit all five — forgetting `tauri.conf.json` ships installers labelled with the wrong version, stale lockfile metadata weakens release provenance, forgetting `Cargo.lock` breaks CI, and forgetting the legal regeneration makes the release gate reject the tag.)*
2. After merging to `main`, create and push the matching tag **`v<version>`** (e.g. `v1.3.0`). The tag is what triggers `pages.yml` (web deploy) and `release.yml` (native draft).
3. Publish the drafted GitHub Release once the native assets are attached.

### Android Dev draft release

Use this channel when native Android behavior must be exercised before merging/publishing a stable
release. It creates **only** an Android APK; it does not build desktop artifacts and never deploys
GitHub Pages. GitHub draft releases are visible only to repository collaborators with sufficient
access, so the APK is not public unless someone deliberately publishes the draft.

The Dev flavor is intentionally a different Android application:

| Channel | Launcher name | Application ID | Updates |
|---|---|---|---|
| Stable | `JUGALE` | `it.azzato.jugale` | Stable release updater |
| Device test | `JUGALE Dev` | `it.azzato.jugale.dev` | Side-load the next Dev APK |

Both APKs use the release keystore, but the distinct application ID lets Android install them side
by side. Their app-local settings, Recents and SAF permission grants are separate. They may both be
granted access to the same character folder, but do not leave both apps editing that folder at once:
each is a legitimate writer of the same canonical `character.json`.

#### Cut a Dev draft

1. Start from the current `develop` head and incorporate the work to test. The workflow requires the
   tag commit to equal `origin/develop` HEAD—not merely be somewhere in its history.
2. Choose the target stable version and the next monotonically increasing build counter, e.g.
   `1.13.0-dev.1`, then `1.13.0-dev.2`. Never reuse a pushed tag for a different artifact.
3. Set all version files with `scripts/set-version.sh 1.13.0-dev.1`, then refresh the changed Cargo
   lockfile fingerprint with `npm run legal:generate`.
4. Run `npm run check:ci` plus `cargo check --locked --manifest-path src-tauri/Cargo.toml`, commit,
   then push `develop`.
5. Tag the exact pushed commit and push the tag:

   ```bash
   git tag v1.13.0-dev.1
   git push origin v1.13.0-dev.1
   ```

6. Open Actions → **Android Dev Draft**. It verifies tag/version/develop alignment, builds with
   `src-tauri/tauri.dev.conf.json`, release-signs the APK, and verifies both the v2 signature and the
   `it.azzato.jugale.dev` package/`JUGALE Dev` label before creating the draft.
7. Open Releases as a repository collaborator, edit/view the `JUGALE Dev v…` draft, download
   `JUGALE-Dev-v…-android.apk`, and sideload it. A later `.N` APK upgrades the existing JUGALE Dev
   installation because application ID and signing key remain constant.
8. Record device results in `docs/RELEASE-TESTING.md` and the relevant `.tmp` plan. Delete the draft
   after testing if desired. Keeping the immutable tag is recommended for provenance; if cleanup
   requires removing it too, delete that exact tag locally and remotely only after confirming the
   draft is no longer needed.

Dev builds detect their `-dev` version and skip the production updater. The stable `release.yml` and
`pages.yml` jobs also skip every `-dev` tag, so pushing a test tag cannot publish the website or
create stable desktop/native assets.

#### Promote the tested work to stable

1. Merge the tested `develop` work into `main` through the normal reviewed/green path.
2. On the final release commit, remove the prerelease suffix with
   `scripts/set-version.sh 1.13.0`, run `npm run legal:generate`, run the full gate, commit and push
   `main`.
3. Create and push `v1.13.0`. The existing stable workflow builds desktop plus Android into one
   draft Release, while Pages deploys the web build.
4. Complete `docs/RELEASE-TESTING.md` against the stable draft, then publish it manually.
5. Merge/sync the stable release commit back to `develop` before starting the next `-dev.N` line.

Deleting a Dev draft does not uninstall an already sideloaded APK. Uninstall `JUGALE Dev` from the
phone when that test line is finished; stable JUGALE and its data are unaffected.

> **Don't confuse this with `schemaVersion`.** `package.json` `version` is the *app* release (the `v1.x` line). The `character.json` contract has its own independent `schemaVersion` (`2.2.0`), documented in [SCHEMA.md](SCHEMA.md) — the two move on separate clocks and need not agree. (The app version started at `2.0.0-dev` during the rewrite, then realigned to the `1.x` release line.)

## "ticket → PR", three ways

We deliberately use the paths where **Anthropic runs the compute** (covered by a Claude subscription), not the GitHub-Actions-runner path (which bills the Claude API per token).

### 1. Claude Code on the web (recommended, hands-off, no repo setup)
Runs in an Anthropic-managed cloud sandbox at <https://claude.ai/code>. No workflow file, no `ANTHROPIC_API_KEY` secret. Available on Pro/Max/Team (research preview).

- **Connect GitHub once:** authorize the **Claude GitHub App** during web onboarding at claude.ai/code, *or* run `/web-setup` in a terminal to sync your `gh` token to your Claude account.
- **Trigger a task:** on claude.ai/code, pick this repo and describe the ticket. The session clones the repo, reads its `CLAUDE.md` and `.claude/`, implements on a branch, and opens a PR. `ci.yml` then validates it.
- **Auto-fix PRs:** with the GitHub App installed, Claude can automatically respond to CI failures and PR review comments (the App receives the webhooks) — still on Anthropic's cloud.

### 2. Local Claude Code (zero setup, free)
Give the ticket in a Claude Code terminal session here. It implements on a branch and opens the PR with the authenticated `gh` CLI. Same result, driven from your machine.

### 3. (Not used) The GitHub Actions version
`anthropics/claude-code-action@v1` would let you type `@claude` *inside* a GitHub issue/PR, but it runs on **GitHub-hosted runners** and needs an `ANTHROPIC_API_KEY` secret (API tokens billed per use). We deliberately don't use it — it's documented at <https://code.claude.com/docs/en/github-actions> if priorities ever change.

## Branch & PR conventions
- Branches: `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- PRs must pass `ci.yml` (documentation drift, lint, typecheck, coverage, build/budget and E2E)
  before merge.
- Conventional-commit style messages keep history readable and enable future automated changelogs.

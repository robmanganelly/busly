---
name: prepare-publish
description: Prepare the 7 @busly/* npm packages for a manual publish, from preflight checks through pack, verify and `npm publish --dry-run`. Stops before the real publish and tells the user the publish order and the 2FA --otp reminder. Use when the user says prepare publish, prepare release, get packages ready for npm, or similar.
---

# prepare-publish

Get `@busly/*` ready for manual npm publish. Run up to dry run. **Never run real `npm publish`**: user does that by hand with 2FA.

Packages, in publish order (peers first):

1. `@busly/core`: `packages/core`
2. `@busly/events`: `packages/events`
3. `@busly/js`: `packages/js-adapter`
4. `@busly/react`: `packages/react`
5. `@busly/zustand`: `packages/zustand`
6. `@busly/angular`: `packages/ngx-adapter/projects/busly/ngx-adapter` (built to `packages/ngx-adapter/dist/busly/angular`)
7. `@busly/ngrx`: `packages/ngx-adapter/projects/busly/ngx-signals` (built to `packages/ngx-adapter/dist/busly/ngrx`)

Run every step from repo root. A step fails → stop, report output in full, don't go on.

## 1. Preflight

- `git status --short` is empty, and `git branch --show-current` is `master`. If dirty or on another branch, stop and ask the user.
- `git fetch origin && git status -sb`: not behind `origin/master`.
- `npm whoami` works. On a 401, tell the user to run `! npm login` and stop.
- `npm org ls busly` lists the user. If not, stop.

## 2. Version

- Read `version` from all 7 manifests. They must be equal.
- That version must not be on npm yet (check-release in step 5 verifies this). If it is, ask the user which bump they want. Below 1.0: breaking change → minor (0.1 → 0.2), anything else → patch.
- On a bump, edit all 7 manifests, plus the hand-written `@busly/*` peer ranges in both Angular manifests (`^<new>`). The other packages use `workspace:^`, which pnpm rewrites when packing. Tell the user that the bump is an uncommitted change.

## 3. Pack

```bash
pnpm release:pack
```

This cleans, builds and packs all 7 into `.release/`. The Angular packages are packed from `dist`.

## 4. Quality gates

```bash
pnpm test && pnpm typecheck && pnpm lint
```

## 5. Verify the tarballs

```bash
node .agents/skills/prepare-publish/scripts/check-release.mjs
```

It checks:

- one version across all packages, not yet published
- correct names
- `access: public`, MIT license, `repository.directory`
- no `@busly/*` in `dependencies`: they must be peers, so there is one core per page
- each tarball has package.json, README and LICENSE, plus built JS
- no tests, `.tsbuildinfo` or `node_modules` in the tarballs
- no `workspace:` ranges in the packed manifests
- `@busly/*` peer ranges accept the version
- no install scripts

Also show the user a short content listing for each tarball (`tar -tzf <tgz> | sed 's#^package/##' | head -40`) and flag anything odd.

## 6. Dry run

For each tarball, in publish order:

```bash
npm publish .release/<file>.tgz --dry-run
```

All 7 must succeed.

## 7. Hand off: stop here

Do not publish. Tell the user (fill in `<v>`):

> Ready to publish `<v>`. Quickest way: one 2FA code publishes all 7 in parallel, and any that fail are retried with a fresh code:
>
> ```bash
> bash scripts/publish.sh
> ```
>
> Or publish by hand, **in this order** (peers first). Each command needs a **fresh 2FA code in `--otp`**: codes expire after ~30s, so get a new one for every package.
>
> ```bash
> npm publish .release/busly-core-<v>.tgz --otp=XXXXXX
> npm publish .release/busly-events-<v>.tgz --otp=XXXXXX
> npm publish .release/busly-js-<v>.tgz --otp=XXXXXX
> npm publish .release/busly-react-<v>.tgz --otp=XXXXXX
> npm publish .release/busly-zustand-<v>.tgz --otp=XXXXXX
> npm publish .release/busly-angular-<v>.tgz --otp=XXXXXX
> npm publish .release/busly-ngrx-<v>.tgz --otp=XXXXXX
> ```
>
> Publish the tarballs only, never run `npm publish` inside a package folder (that would ship `workspace:` ranges). If one fails partway, fix it and continue from that package: versions that are already up can't be republished.
>
> After publishing: `npm view @busly/<pkg> version` for each, then `git tag v<v> && git push origin v<v>`. On the first release, also turn on "Require 2FA and disallow tokens" in each package's npm settings.

If step 2 bumped the version, remind the user to commit the bump before tagging.

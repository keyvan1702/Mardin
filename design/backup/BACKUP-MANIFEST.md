# Mardin — safety backup before Phase 1 (2026-12-15)

Working-state snapshot taken **before** any Phase 1 edit, per the instruction:
"Preserve all 31 existing uncommitted changes … create a recoverable backup of
the complete current working state, including modified, deleted, and untracked
files … verify that the backup is valid before editing anything."

## Repository state at snapshot

- Repo: `/home/keyvan1702/web/mardin/Mardin front`
- Branch: `main`
- HEAD: `70d8534` (fix public pages)
- Uncommitted entries at snapshot: **31** (`git status --porcelain`)

## What this backup contains

| File | Covers |
|---|---|
| `tracked-changes.patch` | All 31 tracked changes as a binary-safe patch: **22 modifications + 9 deletions**. Byte-identical to `git diff HEAD --binary` at snapshot time (verified with `cmp`). |
| `git-status.txt` | `git status --porcelain` output at snapshot time. |
| `files/public.css.bak` | Full copy of `src/assets/style/public.css` (the Phase 1 edit target). |
| `files/main.jsx.bak` | Full copy of `src/main.jsx`. |
| `files/Layout.jsx.bak` | Full copy of `src/pages/Layout.jsx`. |
| `files/index.html.bak` | Full copy of `index.html`. |
| `files/package.json.bak` | Full copy of `package.json`. |
| `untracked/` | Copies of the 7 untracked paths: `design/color-direction.html`, `design/discovery-report.md`, `postcss.config.js`, `src/component/public/DeviceArt.jsx`, `src/component/public/RequestWizard.jsx`, `src/component/public/ServiceList.jsx`, `src/pages/public/PublicTrack.jsx`. |

## Verification performed

1. `git diff HEAD --binary | cmp - design/backup/tracked-changes.patch` → **IDENTICAL**.
   The patch therefore reproduces the exact 31-file working state.
2. Patch contains **31** `diff --git` headers (22 modified + 9 deleted).
3. Every copied file verified byte-identical to its original with `cmp` (all **OK**).

## How to restore

Tracked files (modifications and deletions) — from the repo root:

```sh
git checkout -- .                       # return tracked files to HEAD
git apply design/backup/tracked-changes.patch
```

Individual file restore, e.g. the CSS:

```sh
cp design/backup/files/public.css.bak src/assets/style/public.css
```

Untracked files:

```sh
cp -r design/backup/untracked/. .
```

## Notes

- `node_modules/`, `dist/` and `.git/` were intentionally excluded (ignored build/dependency
  artifacts, reproducible from `package-lock.json`).
- No existing work was reset, discarded, overwritten or deleted to create this backup:
  the patch and copies are additive files only.

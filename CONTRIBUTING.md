# Contributing

## Flow

`main` is always deployable. **Nobody pushes to it directly**: every change goes through a branch and a pull request.

1. Branch from an up-to-date `main`: `git fetch && git switch -c feat/billing-engine origin/main`
2. Small commits, then `git push -u origin HEAD` and open a pull request early, as a draft if needed.
3. The **CI check must be green**: types, lint, tests, build.
4. Review: the other teammate has a look at anything touching `lib/types.ts`, money, security or shared styles. Otherwise the author merges once CI is green.
5. **Squash and merge**, then delete the branch. The pull request title becomes the commit on `main`.

## Going live

The live site is **https://coldflow.murte.dev**. While the repo is private, Vercel cannot follow it: after a merge, Lenny's session runs, on an up-to-date `main`:

```bash
npx vercel deploy --prod --yes
```

Once the repo is public, it can be connected to Vercel so every merge deploys by itself.

## Several sessions

Two sessions on one computer each need their own folder:
`git worktree add ../ai-native-voice -b feat/voice origin/main`

## Names

| What | Format | Example |
|---|---|---|
| Branch | `type/short-topic` | `feat/technician-screen` |
| Pull request title and commit | `type: what changes`, imperative, under 70 characters | `feat: calculate invoices from rates and contracts` |
| Types | `feat`, `fix`, `docs`, `test`, `refactor`, `chore` | |

## Rules

- One pull request, one subject, and only the folders listed in its work package.
- Conflicts are fixed on the branch: `git rebase origin/main`. Never force-push to `main`.
- **Commits, pull requests and issues carry only their author's git identity**: no co-author, no tool signature, no "generated with". AI usage is documented in `ORCHESTRATION.md`.
- English everywhere: code, comments, commits, interface, documents. French stays only in `data/` and in quotes from it.
- No secret in the repo: keys live in the host's environment variables and in `.env.local`.
- No commented-out code, no unused file, no `TODO` without an owner. A comment explains why, not what.

## Before opening a pull request

```bash
npm run check
```

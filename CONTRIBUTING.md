# Contributing

Everybody is welcome to contribute to Busly, whether it's code, docs, a bug report or an idea.

To keep the project focused, we ask for one thing: **open an issue before you open a pull request.**

## Features

If you'd like to add something nobody has asked for yet, [open an issue](https://github.com/robmanganelly/busly/issues/new) requesting it first. Tell us what you're trying to do and why the library should cover it. That way we can agree on whether it fits before you spend time on the code.

The [Scope](https://busly.obsidiancodes.com/documentation/scope-and-limitations) page explains what Busly is for and what it leaves out on purpose.

## Bugs

[Report the bug](https://github.com/robmanganelly/busly/issues/new) first, even if you already have a fix. Include:

- what you did, what you expected and what happened instead
- the versions you use
- the smallest example that shows the problem

## Pull requests

Already an [open issue](https://github.com/robmanganelly/busly/issues) for it? Leave a comment there so others know you're on it. Then:

1. Fork the repo and create a branch.
2. Keep the pull request to what the issue describes.
3. Link the issue in the description, for example `Closes #123`.
4. Make sure the checks pass:

```bash
pnpm install
pnpm build
pnpm lint
pnpm typecheck
pnpm test
```

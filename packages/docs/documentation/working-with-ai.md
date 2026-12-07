---
description: 'Three ways to help AI coding agents work with Busly: install the Busly skill, give your agent the llms.txt docs, or mention Busly in your project instructions.'
---

# Working with AI

Busly is a young library, so AI coding agents are unlikely to know much about it. There are three ways to fill that gap. Any one of them is enough, so pick the one that fits your tools:

1. [Install the Busly skill](#_1-the-busly-skill)
2. [Give your agent the docs for agents](#_2-docs-for-agents)
3. [Mention Busly in your project instructions](#_3-project-instructions)

## 1. The Busly skill

The skill covers what an agent needs to write correct Busly code: which packages to install for each framework, how to define and share events, how to dispatch and listen, and the limits Busly has. Agents that support [skills](https://skills.sh), such as Claude Code, Codex, and Cursor, pick it up on their own whenever they work on Busly code.

To install it:

::: code-group

```bash [pnpm]
pnpm dlx skills add obsidiancodes/skills --skill busly
```

```bash [npm]
npx skills add obsidiancodes/skills --skill busly
```

```bash [bun]
bunx skills add obsidiancodes/skills --skill busly
```

:::

The skill itself is short. For anything beyond the essentials, it sends the agent back to these docs, so it stays up to date as Busly changes.

## 2. Docs for agents

If your tool doesn't support skills, you can give it the docs directly. They're available in a few formats that agents read more easily than HTML:

| URL | Contents |
| --- | --- |
| [`/llms.txt`](https://busly.obsidiancodes.com/llms.txt) | A short overview of Busly, with links to every page |
| [`/llms-full.txt`](https://busly.obsidiancodes.com/llms-full.txt) | All of the documentation in a single file |
| Any page URL ending in `.md` | That page as plain markdown, for example [`/packages/js.md`](https://busly.obsidiancodes.com/packages/js.md) |

Paste one of these links into the chat, or add it to your tool's documentation sources.

## 3. Project instructions

Most agents read a project instructions file, such as `AGENTS.md` or `CLAUDE.md`, at the start of every session. A short note there sends the agent to the docs on its own, so you don't have to remind it each time:

```md
## Busly

This project uses Busly (`@busly/*`) to send events between micro-frontends and tabs.
Before changing Busly code, read https://busly.obsidiancodes.com/llms.txt and the pages it links to.
```

---
layout: home

hero:
  name: Busly
  text: An Event Bus for Real world micro-frontends.
  tagline: One typed event contract, shared by React, Angular and plain JavaScript apps, across micro-frontends, tabs and workers on the same origin.
  actions:
    - theme: brand
      text: Get started
      link: /documentation/introduction
    - theme: alt
      text: Why Busly
      link: /documentation/scope-and-limitations
    - theme: alt
      text: GitHub
      link: https://github.com/robmanganelly/busly

features:
  - title: One contract, any framework
    details: Define events once and use them from plain JavaScript, React and Angular, with store integrations for Zustand and NgRx.
    link: /documentation/usage
    linkText: Core concepts
  - title: Every context on the origin
    details: Micro-frontends on one page, iframes, other tabs and windows, and workers all share the same bus, over the browser's BroadcastChannel.
    link: /documentation/usage#reach
    linkText: How far events reach
  - title: Typed end to end
    details: Payload types follow each event from the contract to every place it's dispatched or received. No casting, no string matching by hand.
    link: /packages/events
    linkText: Defining events
  - title: State before effects
    details: <code>on</code> listeners always run before <code>lazy</code> ones, whatever order they subscribed in, so side effects see the state your reducers just wrote.
    link: /documentation/usage#on-and-lazy
    linkText: How ordering works
---

<div class="home-section">

## See it in action

<HomeTabs :labels="['Show me the diagram', 'Show me the video']">
<template #tab-0>

### In the same tab

<BuslyDiagram name="overview" />

<div class="home-steps">

1. **One contract.** Events are defined once, in a module every app imports. Matching is done on the event type, so each app can use its own framework.
2. **Dispatch from anywhere.** Any app sends an event through its own adapter: plain JavaScript, React, or Angular.
3. **Delivered to every context.** The bus carries the event to every listener: other micro-frontends on the page, workers, and the sender itself.
4. **Stops at the origin.** Pages on a different origin can neither send nor receive events.

</div>

### Across tabs

<BuslyDiagram name="tabs" />

<div class="home-steps">

1. **One tab dispatches.** The user adds an item on the product page, and that page sends a `[Cart] added` event.
2. **The browser carries it.** The event travels over `BroadcastChannel`, inside the browser. No server, socket or storage polling is involved.
3. **Every open tab updates.** Checkout and home update their cart count straight away, and so does the product page, through the same listener.

</div>

</template>
<template #tab-1>

<video class="home-video home-video-square" controls preload="none" playsinline poster="/media/busly-overview-poster.jpg">
  <source src="/media/busly-overview.mp4" type="video/mp4" />
</video>

<video class="home-video home-video-wide" controls preload="none" playsinline poster="/media/busly-overview-wide-poster.jpg">
  <source src="/media/busly-overview-wide.mp4" type="video/mp4" />
</video>

</template>
</HomeTabs>

## Pick your adapter

Install the adapter for your framework, plus `@busly/events` to define events. Each guide has the install command for pnpm, npm and bun.

| Framework | Packages | Guide |
| --- | --- | --- |
| Plain TypeScript / JavaScript | `@busly/js` `@busly/core` | [TypeScript](/documentation/usage/typescript) |
| Web Components, Lit, Vue, Svelte, workers | `@busly/js` `@busly/core` | [Web Components](/documentation/usage/web-components) |
| React | `@busly/react` `@busly/core` | [React](/documentation/usage/react) |
| React with Zustand | `@busly/zustand` `@busly/js` `@busly/core` | [Zustand](/documentation/usage/react#using-on-zustand-projects) |
| Angular | `@busly/angular` `@busly/core` | [Angular](/documentation/usage/angular) |
| Angular with NgRx SignalStore | `@busly/ngrx` `@busly/angular` `@busly/core` | [NgRx](/documentation/usage/angular#using-with-signalstore) |

## What Busly is not

Busly is a messaging channel, not a shared state solution. It works only between browsing contexts on the same origin, only in the browser, and it doesn't validate payloads at runtime. The [Scope](/documentation/scope-and-limitations) page explains why.

</div>

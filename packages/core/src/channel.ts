
const CHANNEL_NAME = "@busly/core";

let channel: BroadcastChannel | null | undefined;

const isChannelAvailable = () => typeof BroadcastChannel !== "undefined";

/**
 * Shared channel for cross-context delivery, created on first use.
 * Returns null where BroadcastChannel is unavailable (e.g. during SSR).
 */
export function getChannel(): BroadcastChannel | null {
  if (channel !== undefined) return channel;

  channel = isChannelAvailable() ? new BroadcastChannel(CHANNEL_NAME) : null;

  if (channel && "unref" in channel && typeof channel.unref === "function") {
    channel.unref(); // Node keeps the process alive while a channel is referenced.
  }

  return channel;
}

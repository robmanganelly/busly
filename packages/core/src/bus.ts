import { repeater } from "./repeater";
import { IEnvelope } from "./schema";
import { EventOptions } from "./options";
import { channel } from "./channel";

/**
 * Defines the API of the event bus.
 * Framework-agnostic.
 */
export class Bus {
  private readonly options = new EventOptions({
    eventSource: "default",
  });

  private wrap<K = unknown>(type: string, payload: K, options: EventOptions): IEnvelope<K> {
    return {
      v: 1,
      type,
      ts: Date.now(),
      payload,
      source: options.eventSource,
    };
  }

  /**
   * Emits an event
   */
  public emit<K = unknown>(type: string, payload: K, options = this.options) {
    const envelope = this.wrap(type, payload, options);
    repeater.propagateLocally(envelope);
    channel.postMessage(envelope);
  }
}

/**
 * global bus instance.
 * adapters will use this instance to emit events.
 */
export const bus = new Bus();

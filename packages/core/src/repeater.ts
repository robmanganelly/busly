import { observer } from "./observer";
import { IEnvelope } from "./schema";

/**
 * Responsible from catching local events
 * it is not a stateful state source it will not
 * replay or log events, only capture them, to make them
 * available to local handlers.
 */
export class Repeater {
  /**
   * Captures an event.
   * @param type - The type of the event.
   * @param payload - The payload of the event.
   */
  public propagateLocally<K = unknown>(envelope: IEnvelope<K>): void {
    observer.dispatch(envelope);
  }
}

/**
 * global catcher instance.
 * adapters will use this instance to hook into the local event system.
 */
export const repeater = new Repeater();

/**
 * Defines the API of the event bus.
 * Framework-agnostic.
 */
export abstract class Bus { // keep abstract until we have implementation figured out
  /**
   * Emits an event, both locally and to the channel.
   */
  public emit<K = unknown>(type: string, payload: K) {}



}

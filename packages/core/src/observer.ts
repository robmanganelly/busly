import { channel } from "./channel";
import { IEnvelope } from "./schema";

type SubscriptionId = string;
type EventType = string;
type SubscriptionHandler<K = unknown> = (type: string, payload: IEnvelope["payload"], event?: IEnvelope<K>) => void;
/**
 * This is the core class that handles the subscription
 */
export class Observer {
  private readonly fns = new Map<SubscriptionId, SubscriptionHandler<any>>();
  private readonly subs = new Map<EventType, SubscriptionId[]>();

  private getSubs(type: EventType) {
    return this.subs.get(type) || [];
  }

  private getFns(id: SubscriptionId) {
    return this.fns.get(id);
  }

  constructor() {
    channel.onmessage = (ev: MessageEvent<IEnvelope>) => {
      this.dispatch(ev.data);
    };
  }

  public dispatch(ev: IEnvelope) {
    const subs = this.getSubs(ev.type);
    subs.forEach((id) => {
      const fn = this.getFns(id);
      if (fn) {
        queueMicrotask(() => fn(ev.type, ev.payload, ev));
      }
    });
  }

  protected subscribe<K>(type: string, handler: SubscriptionHandler<K>) {
    const id = crypto.randomUUID();
    this.subs.set(type, this.getSubs(type).concat(id));
    this.fns.set(id, handler);
    return () => this.unsubscribe(type, id);
  }

  private unsubscribe(type: EventType, id: SubscriptionId) {
    const subs = this.getSubs(type);
    const i = subs.indexOf(id);
    if (i > -1) {
      subs.splice(i, 1);
    }
    this.fns.delete(id);
  }
}

export const observer = new Observer();

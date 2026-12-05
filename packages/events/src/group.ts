//  ================================================================================================
//  CREDITS: NgRx Signals
//  Adapted from NgRx Signals (`@ngrx/signals` and `@ngrx/signals/events`), MIT License.
//  https://github.com/ngrx/platform
//  `eventGroup` and `event`: modules/signals/events/src/event-creator-group.ts, event-creator.ts
//  `type` and `Prettify`: modules/signals/src/signal-store-feature.ts, ts-helpers.ts
//  ================================================================================================
//  The functions were duplicated to keep bundle size small.
//  ================================================================================================

export type EventInstance<Type extends string, Payload> = {
  type: Type;
  payload: Payload;
};

export type EventCreator<Type extends string, Payload> = ((payload: Payload) => EventInstance<Type, Payload>) & {
  type: Type;
};

type EventType<Source extends string, EventName extends string> = `[${Source}] ${EventName}`;

type EventCreatorGroup<Source extends string, Events extends Record<string, any>> = {
  readonly [EventName in keyof Events]: EventName extends string
    ? EventCreator<EventType<Source, EventName>, Events[EventName]>
    : never;
};

type Prettify<T> = { [K in keyof T]: T[K] } & {};

/**
 * Captures a payload type for an event definition.
 * The value is unused at runtime.
 */
export function type<T>(): T {
  return undefined as T;
}

function event<Type extends string>(type: Type): EventCreator<Type, void>;
function event<Type extends string, Payload>(type: Type, payload: Payload): EventCreator<Type, Payload>;
function event(type: string): EventCreator<string, any> {
  const creator = (payload?: unknown) => ({ type, payload });
  (creator as EventCreator<string, unknown>).type = type;
  return creator as EventCreator<string, unknown>;
}

/**
 * Creates event creators named `[source] eventName`.
 * Payload types come from `type()`.
 */
export function eventGroup<Source extends string, Events extends Record<string, unknown>>(config: {
  source: Source;
  events: Events;
}): Prettify<EventCreatorGroup<Source, Events>> {
  return Object.entries(config.events).reduce(
    (acc, [eventName]) => {
      const eventType = `[${config.source}] ${eventName}`;
      return { ...acc, [eventName]: event(eventType) };
    },
    {} as EventCreatorGroup<Source, Events>,
  );
}

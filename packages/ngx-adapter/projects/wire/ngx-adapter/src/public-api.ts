export * from './lib/dispatcher/dispatcher.service';
export * from './lib/dispatcher/events.service';
export * from './lib/dispatcher/provider';
export { isWireDelivered, isWireEvent } from './lib/model/delivery';
export type {
  IWireEvent,
  IWireEventCreator,
  IWireEventGroup,
  SelfDispatchingEvents,
} from './lib/model/event';

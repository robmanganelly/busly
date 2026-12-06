import { eventGroup, type } from '@busly/events';

/** '[Counter] add' — same type string in every MFE, so all of them react to it. */
export const counterEvents = eventGroup({
  source: 'Counter',
  events: {
    add: type<{ count: number }>(),
    /** Only the intra-app card listens to this one. */
    rest: type<{ count: number }>(),
  },
});

import { createContext, createElement, useMemo, type ReactNode } from "react";
import type { EventOptions } from "@busly/core";

export const DEFAULT_SOURCE = "busly-react";

/** Default value: no provider needed. */
export const BusContext = createContext<EventOptions>({ source: DEFAULT_SOURCE });

export interface BusProviderProps extends EventOptions {
  children?: ReactNode;
}

/**
 * Optional. Sets `source` for every `useBusDispatch` below it.
 * Value is memoized on `source`: consumers re-render only when it changes.
 */
export function BusProvider({ source = DEFAULT_SOURCE, children }: BusProviderProps) {
  const value = useMemo<EventOptions>(() => ({ source }), [source]);
  return createElement(BusContext.Provider, { value }, children);
}

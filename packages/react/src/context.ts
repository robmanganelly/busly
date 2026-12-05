import { createContext, createElement, useMemo, type ReactNode } from "react";
import type { EventOptions } from "@wire/core";

export const DEFAULT_SOURCE = "wire-react";

/** Default value: no provider needed. */
export const WireContext = createContext<EventOptions>({ source: DEFAULT_SOURCE });

export interface WireProviderProps extends EventOptions {
  children?: ReactNode;
}

/**
 * Optional. Sets `source` for every `useWireDispatch` below it.
 * Value is memoized on `source`: consumers re-render only when it changes.
 */
export function WireProvider({ source = DEFAULT_SOURCE, children }: WireProviderProps) {
  const value = useMemo<EventOptions>(() => ({ source }), [source]);
  return createElement(WireContext.Provider, { value }, children);
}

import { InjectionToken } from '@angular/core';
import type { NativeFederationResult } from '@angular-architects/native-federation';

/** The initFederation() result, provided at bootstrap so components can load remotes. */
export const FEDERATION = new InjectionToken<NativeFederationResult>('FEDERATION');

// Firebase Auth's React Native build (picked by Metro through the "react-native" export condition)
// exports getReactNativePersistence, but the published `firebase/auth` types are the browser ones
// and leave it out. Declare it so TypeScript matches what runs on the phone.
import type { Persistence } from 'firebase/auth';

declare module 'firebase/auth' {
  interface ReactNativeAsyncStorage {
    setItem(key: string, value: string): Promise<void>;
    getItem(key: string): Promise<string | null>;
    removeItem(key: string): Promise<void>;
  }
  export function getReactNativePersistence(storage: ReactNativeAsyncStorage): Persistence;
}

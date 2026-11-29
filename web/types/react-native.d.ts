// Build-time contract for the native engine spec. Webpack replaces its runtime.
declare module 'react-native' {
  export interface TurboModule { readonly __nativeModuleBrand?: never }
  export const TurboModuleRegistry: {
    get<T>(name: string): T | null;
  };
}

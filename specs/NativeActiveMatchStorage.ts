import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  readonly read: () => Promise<string | null>;
  readonly write: (payload: string) => Promise<void>;
}

export default TurboModuleRegistry.get<Spec>('NativeActiveMatchStorage');

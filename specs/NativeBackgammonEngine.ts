import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  readonly analyze: (requestJSON: string) => Promise<string>;
}

export default TurboModuleRegistry.get<Spec>('NativeBackgammonEngine');

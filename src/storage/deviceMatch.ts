import { TurboModuleRegistry } from 'react-native';
import type { Spec } from '../../specs/NativeActiveMatchStorage';
import {
  createActiveMatchStorage,
  type MatchSnapshotBackend,
} from './activeMatch';

function storageModule(): Spec {
  const module = TurboModuleRegistry.get<Spec>('NativeActiveMatchStorage');
  if (!module) {
    throw Object.assign(
      new Error('The local storage module is unavailable in this build.'),
      {
        code: 'MATCH_STORAGE_MODULE',
      },
    );
  }
  return module;
}

export const deviceMatchBackend: MatchSnapshotBackend = {
  async read() {
    return storageModule().read();
  },
  async write(payload) {
    await storageModule().write(payload);
  },
};

export const deviceMatchStorage = createActiveMatchStorage(deviceMatchBackend);

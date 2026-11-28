import { NativeModules } from 'react-native';

type CareerTransferModule = {
  shareBackup(payload: string): Promise<boolean>;
  pickBackup(): Promise<string | null>;
};

function transferModule(): CareerTransferModule {
  const module = NativeModules.MatchroomCareerTransfer as
    | CareerTransferModule
    | undefined;
  if (!module)
    throw new Error('Career backups are unavailable on this device.');
  return module;
}

export async function shareCareerBackup(payload: string): Promise<boolean> {
  return transferModule().shareBackup(payload);
}

export async function pickCareerBackup(): Promise<string | null> {
  return transferModule().pickBackup();
}

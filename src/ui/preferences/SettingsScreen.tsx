import React, { useRef, useState } from 'react';
import {
  Alert,
  NativeModules,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreferences } from './PreferencesProvider';
import {
  animationSpeedLabels,
  animationSpeeds,
  appearances,
  boardThemes,
  selectPalette,
  type BoardTheme,
} from './preferences';

import {
  AboutPanel,
  FeedbackPanel,
  SupportPanel,
} from './SettingsSupportPanels';
import { releaseSupport, type ReleaseSupport } from './supportConfig';

import { PlayerAvatar } from '../portraits/PlayerAvatar';
import { isProfilePhoto, playerEmblems } from '../portraits/playerPicture';

type BackupPreview = { summary: string; restore(): Promise<void> };

type DataAction = 'career' | 'practice' | 'discard-practice';
const dataActions: readonly [DataAction, string, string][] = [
  [
    'career',
    'Reset Career',
    'This removes your local Career rating, match history, achievements, tournaments and saved Career match. Practice is kept.',
  ],
  [
    'practice',
    'Reset Practice',
    'This removes your Practice history, stats and saved Practice match. Career is kept.',
  ],
  [
    'discard-practice',
    'Delete saved Practice match',
    'This removes only the unfinished Practice match and its moves.',
  ],
];

export function SettingsScreen({
  onBack,
  onDice,
  onLocal,
  onTraining,
  onDataAction,
  releaseConfig = releaseSupport,
  exportData,
  onExportBackup,
  onPickBackup,
  diagnostic,
}: {
  onBack(): void;
  onDice?(): void;
  onLocal?(): void;
  onTraining?(): void;
  onDataAction?(action: DataAction): Promise<void>;
  releaseConfig?: ReleaseSupport;
  exportData?(): string;
  onExportBackup?(): Promise<boolean>;
  onPickBackup?(): Promise<BackupPreview | null>;
  diagnostic(): string;
}) {
  const { app, preferences, update, scheme } = usePreferences();
  const [page, setPage] = useState<
    'settings' | 'profile' | 'career-data' | 'about' | 'support' | 'feedback'
  >('settings');
  const settingsOffset = useRef(0);
  const [shareError, setShareError] = useState(false);
  const title = {
    settings: 'Settings',
    profile: 'My Profile',
    'career-data': 'Career data',
    about: 'About Backgammon',
    support: 'Support development',
    feedback: 'Feedback',
  }[page];
  const txt = { color: app.text };
  const [dataMessage, setDataMessage] = useState('');
  const [pendingBackup, setPendingBackup] = useState<BackupPreview>();
  const [dataBusy, setDataBusy] = useState(false);
  const operating = useRef(false);

  async function runDataAction(
    operation: () => Promise<void>,
    failure: string,
  ) {
    if (operating.current) return;
    operating.current = true;
    setDataBusy(true);
    setDataMessage('');
    try {
      await operation();
    } catch {
      setDataMessage(failure);
    } finally {
      operating.current = false;
      setDataBusy(false);
    }
  }

  function confirmReset(kind: DataAction, label: string, explanation: string) {
    Alert.alert(label, explanation, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: label,
        style: 'destructive',
        onPress: () =>
          runDataAction(async () => {
            await onDataAction?.(kind);
            setDataMessage(
              kind === 'career' ? 'Career reset.' : 'Local data updated.',
            );
          }, 'Could not update local data.'),
      },
    ]);
  }

  function restoreFromFile() {
    return runDataAction(async () => {
      const backup = await onPickBackup?.();
      if (backup) setPendingBackup(backup);
    }, 'Could not open this Backgammon backup. Your local progress was kept.');
  }
  function confirmRestore(backup: BackupPreview) {
    return runDataAction(async () => {
      await backup.restore();
      setPendingBackup(undefined);
      setDataMessage('Backup restored.');
    }, 'Could not restore the backup. Your local progress was kept.');
  }
  function action(
    label: string,
    onPress: () => void,
    selected?: boolean,
    disabled?: boolean,
  ) {
    return (
      <Pressable
        key={label}
        accessibilityRole="button"
        accessibilityState={{ selected, disabled }}
        disabled={disabled}
        onPress={onPress}
        style={[
          s.action,
          {
            borderColor: selected ? app.accent : app.line,
            backgroundColor: selected ? app.highlight : app.panel,
          },
        ]}
      >
        <Text style={txt}>{label}</Text>
      </Pressable>
    );
  }
  function toggle(label: string, value: boolean, set: (next: boolean) => void) {
    return (
      <View key={label} style={s.toggle}>
        <Text style={[s.toggleText, txt]}>{label}</Text>
        <Switch
          accessibilityLabel={label}
          value={value}
          onValueChange={set}
          trackColor={{ true: app.accent }}
        />
      </View>
    );
  }
  function section(label: string) {
    return (
      <Text accessibilityRole="header" style={[s.section, txt]}>
        {label}
      </Text>
    );
  }
  function send(message: string) {
    setShareError(false);
    Share.share({ message }).catch(() => setShareError(true));
  }

  return (
    <SafeAreaView style={[s.safe, { backgroundColor: app.background }]}>
      <View style={s.header}>
        {action(
          'Back',
          page === 'settings'
            ? onBack
            : () => {
                setDataMessage('');
                setPendingBackup(undefined);
                setPage('settings');
              },
          undefined,
          dataBusy,
        )}
        <Text accessibilityRole="header" style={[s.title, txt]}>
          {title}
        </Text>
      </View>
      <ScrollView
        key={page}
        testID={page === 'settings' ? 'settings-list' : undefined}
        contentContainerStyle={s.content}
        contentOffset={
          page === 'settings' ? { x: 0, y: settingsOffset.current } : undefined
        }
        scrollEventThrottle={16}
        onScroll={
          page === 'settings'
            ? ({ nativeEvent }) => {
                settingsOffset.current = Math.max(
                  0,
                  nativeEvent.contentOffset.y,
                );
              }
            : undefined
        }
      >
        {page === 'settings' && (
          <>
            {action('My Profile', () => setPage('profile'))}
            {section('Career')}
            {toggle(
              'Show all opponents',
              preferences.showAllOpponents,
              showAllOpponents => update({ showAllOpponents }),
            )}
            <Text style={{ color: app.muted }}>
              Opens the full 100-player roster by default. Every opponent is
              available from Opponents.
            </Text>
            {section('Appearance')}
            <View style={s.choices}>
              {appearances.map(value =>
                action(
                  value === 'system'
                    ? 'Follow system'
                    : value === 'light'
                    ? 'Light'
                    : 'Dark',
                  () => update({ appearance: value }),
                  preferences.appearance === value,
                ),
              )}
            </View>
            {section('Board theme')}
            <View style={s.choices}>
              {(Object.keys(boardThemes) as BoardTheme[]).map(value => {
                const { board } = selectPalette(scheme, value);
                const selected = preferences.boardTheme === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityLabel={boardThemes[value]}
                    accessibilityState={{ selected }}
                    onPress={() => update({ boardTheme: value })}
                    style={[
                      s.theme,
                      {
                        backgroundColor: app.panel,
                        borderColor: selected ? app.accent : app.line,
                      },
                    ]}
                  >
                    <View
                      style={[
                        s.preview,
                        {
                          backgroundColor: board.panel,
                          borderColor: board.line,
                          experimental_backgroundImage: board.wood?.grain,
                        },
                      ]}
                    >
                      {[
                        board.pointDark,
                        board.pointLight,
                        board.pointDark,
                        board.pointLight,
                      ].map((color, index) => (
                        <View
                          key={index}
                          style={[s.previewPoint, { borderTopColor: color }]}
                        />
                      ))}
                      <View
                        style={[s.checker, { backgroundColor: board.player }]}
                      />
                      <View
                        style={[s.checker, { backgroundColor: board.opponent }]}
                      />
                    </View>
                    <Text style={txt}>{boardThemes[value]}</Text>
                  </Pressable>
                );
              })}
            </View>
            {section('AI pace')}
            <View style={s.choices}>
              {animationSpeeds.map(value =>
                action(
                  animationSpeedLabels[value],
                  () => update({ animation: value }),
                  preferences.animation === value,
                ),
              )}
            </View>
            {toggle('Reduce motion', preferences.reducedMotion, reducedMotion =>
              update({ reducedMotion }),
            )}
            {section('Gameplay')}
            {toggle('Roll dice automatically', preferences.autoRoll, autoRoll =>
              update({ autoRoll }),
            )}
            <Text style={{ color: app.muted }}>
              Auto-roll waits when you can double or are using physical dice.
            </Text>
            {toggle(
              'Play forced moves automatically',
              preferences.autoForced,
              autoForced => update({ autoForced }),
            )}
            {toggle(
              'Confirm forced turns automatically',
              preferences.autoConfirm,
              autoConfirm => update({ autoConfirm }),
            )}
            {toggle('Show legal moves', preferences.legalMoves, legalMoves =>
              update({ legalMoves }),
            )}
            {toggle('Show pip counts', preferences.pipCount, pipCount =>
              update({ pipCount }),
            )}
            {toggle(
              'Show point numbers',
              preferences.pointNumbers,
              pointNumbers => update({ pointNumbers }),
            )}
            {toggle(
              'Highlight the last AI move',
              preferences.lastMove,
              lastMove => update({ lastMove }),
            )}
            {toggle(
              'Mirror the board',
              preferences.reverseBoard,
              reverseBoard => update({ reverseBoard }),
            )}
            {toggle(
              'Physical dice for new Practice matches',
              preferences.practiceManualDice,
              practiceManualDice => update({ practiceManualDice }),
            )}
            {toggle('Drag checkers', preferences.dragMoves, dragMoves =>
              update({ dragMoves }),
            )}
            {section('Audio and haptics')}
            {toggle('Dice sounds', preferences.diceSound, diceSound =>
              update({ diceSound }),
            )}
            {toggle('Checker sounds', preferences.checkerSound, checkerSound =>
              update({ checkerSound }),
            )}
            {toggle(
              'Game completion sounds',
              preferences.completionSound,
              completionSound => update({ completionSound }),
            )}
            {toggle('Haptic feedback', preferences.haptics, haptics =>
              update({ haptics }),
            )}
            {onTraining && action('Training', onTraining)}
            {section('Backgammon')}
            {onDice && action('Dice statistics', onDice)}
            {onLocal && action('Local multiplayer', onLocal)}
            {action('About and privacy', () => setPage('about'))}
            {action('Feedback', () => setPage('feedback'))}
            {action('Support development', () => setPage('support'))}
            {section('Local data')}
            {exportData &&
              action('Export local career and practice data', () =>
                send(exportData()),
              )}
            {onDataAction &&
              dataActions
                .filter(([kind]) => kind !== 'career')
                .map(([kind, label, explanation]) =>
                  action(
                    label,
                    () => confirmReset(kind, label, explanation),
                    undefined,
                    dataBusy,
                  ),
                )}
            {(onExportBackup || onPickBackup || onDataAction) &&
              action(
                'Transfer or reset Career',
                () => {
                  setDataMessage('');
                  setPage('career-data');
                },
                undefined,
                dataBusy,
              )}
            {!!dataMessage && (
              <Text accessibilityRole="alert" style={txt}>
                {dataMessage}
              </Text>
            )}
          </>
        )}
        {page === 'profile' && (
          <>
            <View style={s.profilePreview}>
              <PlayerAvatar picture={preferences.playerPicture} size={84} />
            </View>
            {action(
              'Choose photo',
              () =>
                runDataAction(async () => {
                  const picker = NativeModules.MatchroomProfilePhoto as
                    | { choose(): Promise<unknown> }
                    | undefined;
                  if (!picker) throw new Error();
                  const photo = await picker.choose();
                  if (photo === null) return;
                  if (!isProfilePhoto(photo)) throw new Error();
                  update({ playerPicture: { kind: 'photo', jpeg: photo } });
                }, 'Could not open that photo. Choose another picture.'),
              undefined,
              dataBusy,
            )}
            {preferences.playerPicture.kind === 'photo' &&
              action(
                'Remove photo',
                () =>
                  update({
                    playerPicture: { kind: 'emblem', name: 'Default' },
                  }),
                undefined,
                dataBusy,
              )}
            {section('Built-in avatars')}
            <View style={s.choices}>
              {(
                Object.keys(playerEmblems) as (keyof typeof playerEmblems)[]
              ).map(name => {
                const selected =
                  preferences.playerPicture.kind === 'emblem' &&
                  preferences.playerPicture.name === name;
                return (
                  <Pressable
                    key={name}
                    accessibilityLabel={`${name} avatar`}
                    accessibilityRole="button"
                    accessibilityState={{ selected, disabled: dataBusy }}
                    disabled={dataBusy}
                    onPress={() => {
                      setDataMessage('');
                      update({ playerPicture: { kind: 'emblem', name } });
                    }}
                    style={[
                      s.avatarChoice,
                      {
                        borderColor: selected ? app.accent : app.line,
                        backgroundColor: selected ? app.highlight : app.panel,
                      },
                    ]}
                  >
                    <PlayerAvatar
                      picture={{ kind: 'emblem', name }}
                      size={38}
                    />
                    <Text style={txt}>{name}</Text>
                  </Pressable>
                );
              })}
            </View>
            {!!dataMessage && (
              <Text accessibilityRole="alert" style={txt}>
                {dataMessage}
              </Text>
            )}
          </>
        )}
        {page === 'career-data' && (
          <>
            {pendingBackup ? (
              <>
                {section('Review backup')}
                <Text style={txt}>{pendingBackup.summary}</Text>
                <Text style={txt}>
                  Restoring replaces Career and Practice progress on this
                  iPhone. Your app settings stay as they are.
                </Text>
                {action(
                  'Replace local progress',
                  () => confirmRestore(pendingBackup),
                  undefined,
                  dataBusy,
                )}
                {action(
                  'Cancel restore',
                  () => {
                    setPendingBackup(undefined);
                    setDataMessage('');
                  },
                  undefined,
                  dataBusy,
                )}
              </>
            ) : (
              <>
                {section('Transfer between iPhones')}
                <Text style={txt}>
                  Use AirDrop or save a backup to Files on your old iPhone. On
                  the new iPhone, open this screen and choose Restore backup
                  file.
                </Text>
                {onExportBackup &&
                  action(
                    'Share backup file',
                    () =>
                      runDataAction(async () => {
                        if (await onExportBackup())
                          setDataMessage('Backup shared.');
                      }, 'Could not share the backup.'),
                    undefined,
                    dataBusy,
                  )}
                {onPickBackup &&
                  action(
                    'Restore backup file',
                    restoreFromFile,
                    undefined,
                    dataBusy,
                  )}
                {onDataAction && section('Start over')}
                {onDataAction &&
                  action(
                    dataActions[0][1],
                    () => confirmReset(...dataActions[0]),
                    undefined,
                    dataBusy,
                  )}
              </>
            )}
            {!!dataMessage && (
              <Text accessibilityRole="alert" style={txt}>
                {dataMessage}
              </Text>
            )}
          </>
        )}
        {page === 'about' && (
          <AboutPanel
            config={releaseConfig}
            action={action}
            section={section}
            onSupport={() => setPage('support')}
          />
        )}
        {page === 'support' && (
          <SupportPanel
            config={releaseConfig}
            action={action}
            section={section}
          />
        )}
        {page === 'feedback' && (
          <FeedbackPanel
            config={releaseConfig}
            action={action}
            section={section}
            toggle={toggle}
            diagnostic={diagnostic}
          />
        )}
        {shareError && (
          <Text accessibilityRole="alert" style={txt}>
            Could not open the share sheet.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  title: { fontSize: 26, fontWeight: '800', flexShrink: 1 },
  content: { padding: 16, gap: 12 },
  section: { fontSize: 18, fontWeight: '700', marginTop: 10 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  profilePreview: { alignItems: 'center', paddingVertical: 8 },
  avatarChoice: {
    borderWidth: 1,
    borderRadius: 10,
    minWidth: 89,
    minHeight: 74,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    padding: 8,
  },
  action: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    justifyContent: 'center',
  },
  theme: {
    minWidth: 110,
    borderWidth: 1,
    borderRadius: 10,
    padding: 8,
    gap: 6,
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 5,
    padding: 3,
  },
  previewPoint: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 20,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  checker: { width: 11, height: 11, borderRadius: 6 },
  toggle: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  toggleText: { fontSize: 15, flexShrink: 1 },
});

import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type Palette } from '../preferences/preferences';
import { Action, useUi } from './components';

export function PrivacyNotice() {
  const ui = useUi();
  const styles = useStyles();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Privacy"
        style={styles.link}
        onPress={() => setOpen(true)}
      >
        <Text style={ui.muted}>Privacy</Text>
      </Pressable>
      <Modal
        visible={open}
        animationType="none"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView style={styles.page}>
          <ScrollView contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={ui.heading}>
              Privacy
            </Text>
            <Text style={ui.body}>
              Saves, ratings, and match reviews stay on your device. The app
              uses them to resume play and show your results.
            </Text>
            <Text style={ui.body}>
              Backgammon has no account, advertising, tracking, or developer
              analytics. External links in the credits open the publisher’s
              site.
            </Text>
            <Text style={ui.body}>
              Deleting the app removes its local data. Device backups follow
              your iOS backup settings.
            </Text>
            <Action label="Done" onPress={() => setOpen(false)} />
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

function useStyles() {
  const { app } = usePreferences();
  return useMemo(() => createStyles(app), [app]);
}
const createStyles = (matchroom: Palette) =>
  StyleSheet.create({
    link: {
      minHeight: 44,
      minWidth: 44,
      justifyContent: 'center',
      paddingHorizontal: 6,
    },
    page: { flex: 1, backgroundColor: matchroom.background },
    content: { padding: 20, gap: 18 },
  });

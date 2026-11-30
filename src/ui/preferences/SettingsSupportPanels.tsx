import React, { useState } from 'react';
import {
  Clipboard,
  Image,
  Linking,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { developerProfile } from './developerProfile';
import { usePreferences } from './PreferencesProvider';
import {
  appStoreLink,
  bitcoinPayment,
  feedbackRecipient,
  mailDraft,
  releaseLinks,
  releaseVersion,
  type ReleaseSupport,
} from './supportConfig';

type Action = (
  label: string,
  onPress: () => void,
  selected?: boolean,
  disabled?: boolean,
) => React.ReactElement;
type Section = (label: string) => React.ReactElement;
type Toggle = (
  label: string,
  value: boolean,
  set: (next: boolean) => void,
) => React.ReactElement;

type PanelProps = {
  config: ReleaseSupport;
  action: Action;
  section: Section;
};

export function AboutPanel({
  config,
  action,
  section,
  onSupport,
}: PanelProps & { onSupport: () => void }) {
  const { app } = usePreferences();
  const text = { color: app.text };
  const [error, setError] = useState(false);
  function open(url: string) {
    setError(false);
    Linking.openURL(url).catch(() => setError(true));
  }

  return (
    <>
      {section('Backgammon')}
      <Text style={{ color: app.muted }}>
        {`Version ${releaseVersion.version} · Build ${releaseVersion.build}`}
      </Text>
      {!!config.developer && <Text style={text}>{config.developer}</Text>}
      {section('About the developer')}
      <Text style={text}>
        I’m {developerProfile.name}, the developer behind Backgammon. I’m open
        to software engineering roles. If you have a project in mind, reach out
        on LinkedIn to discuss it with Cyclebyte.
      </Text>
      {action('Connect with Baseem on LinkedIn', () =>
        open(developerProfile.linkedin),
      )}
      {action('See how Cyclebyte built Matchroom', () =>
        open(releaseLinks.engineering),
      )}
      {section('What’s new')}
      <Text style={text}>
        Version 1.0 brings offline Career and Practice, fictional opponents with
        individual portraits, match analysis, and customizable boards.
      </Text>
      {section('Privacy')}
      <Text style={text}>
        Backgammon stores your preferences, career and match records locally. It
        has no account, ads, tracking or analytics. When you share feedback or
        export data, you choose what to share and where to send it.
      </Text>
      {action('Privacy Policy', () => open(releaseLinks.privacy))}
      {action('Matchroom Support', () => open(releaseLinks.support))}
      {section('Fair dice')}
      <Text style={text}>
        In automatic play, you and the computer use the same dice source.
        Opponent difficulty affects decisions. Short samples can vary from the
        expected frequencies. Practice games played with physical dice are
        excluded from competitive ratings and automatic dice statistics.
      </Text>
      {section('Opponents, rating and analysis')}
      <Text style={text}>
        The computer opponents are fictional. Their styles are fitted to
        patterns in human play. Your local Backgammon rating comes from rated
        match results. Open Sage estimates checker and doubling decisions
        separately.
      </Text>
      {section('Third-party licenses and acknowledgments')}
      <Text style={text}>
        Backgammon’s portraits use original local illustrations. The app uses
        React Native and Hermes under MIT licenses. Fictional styles adapt
        aggregate choices from the Arkadium Backgammon Dataset by Arkadium Inc.
        under CC BY 4.0. The published profiles contain fitted behavior
        parameters. Open Sage by Mark Higgins is distributed under MPL 2.0.
      </Text>
      {action('Open Sage source and notices', () =>
        open('https://pypi.org/project/bgsage/2.1.20261122/#files'),
      )}
      {action('Arkadium dataset and attribution', () =>
        open('https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon'),
      )}
      {action('Arkadium dataset license', () =>
        open('https://creativecommons.org/licenses/by/4.0/'),
      )}
      {action('React Native license', () =>
        open('https://github.com/facebook/react-native/blob/v0.88.1/LICENSE'),
      )}
      {action('Hermes license', () =>
        open('https://github.com/facebook/hermes/blob/main/LICENSE'),
      )}
      {error && (
        <Text accessibilityRole="alert" style={text}>
          Could not open the link.
        </Text>
      )}
      {action('Support development', onSupport)}
    </>
  );
}

export function SupportPanel({ config, action, section }: PanelProps) {
  const { app } = usePreferences();
  const [notice, setNotice] = useState('');
  const listing = appStoreLink(config.appStoreUrl);
  const review = appStoreLink(config.appStoreReviewUrl);
  const bitcoin = bitcoinPayment(config.bitcoin);
  const text = { color: app.text };

  return (
    <>
      {section('Independent and free')}
      <Text style={text}>
        Backgammon is independently developed. Every opponent, theme and
        gameplay feature is free. There are no ads, subscriptions or accounts.
      </Text>
      <Text style={text}>
        Share the game with someone who plays backgammon.
      </Text>
      {action('Share Backgammon', () => {
        setNotice('');
        Share.share({
          message: 'Backgammon · Free offline backgammon.',
          ...(listing ? { url: listing } : {}),
        }).catch(() => setNotice('Could not open the share sheet.'));
      })}
      {review &&
        action('Rate on the App Store', () => {
          setNotice('');
          Linking.openURL(review).catch(() =>
            setNotice('Could not open the App Store.'),
          );
        })}
      {bitcoin && (
        <>
          {section('Optional Bitcoin support')}
          <Text style={text}>
            Contributing gives you the same game as everyone else.
          </Text>
          <Image
            accessible
            accessibilityLabel="QR code for Bitcoin receiving address"
            source={{ uri: bitcoin.qr }}
            style={styles.qr}
          />
          <Text selectable style={text}>
            {bitcoin.address}
          </Text>
          {action('Copy Bitcoin address', () => {
            Clipboard.setString(bitcoin.address);
            setNotice('Bitcoin address copied.');
          })}
        </>
      )}
      {!!notice && (
        <Text accessibilityRole="alert" style={text}>
          {notice}
        </Text>
      )}
    </>
  );
}

const feedbackTypes = ['Report a bug', 'Request a feature', 'General feedback'];

export function FeedbackPanel({
  config,
  action,
  section,
  toggle,
  diagnostic,
}: PanelProps & {
  toggle: Toggle;
  diagnostic?: () => string;
}) {
  const { app } = usePreferences();
  const [category, setCategory] = useState('');
  const [message, setMessage] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(false);
  const [preview, setPreview] = useState<{ subject: string; body: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const text = { color: app.text };
  const email = feedbackRecipient(config.supportEmail);
  const canPreview = message.trim().length > 0 || includeDiagnostics;

  function createPreview() {
    if (!canPreview) return;
    setError(false);
    const diagnostics = includeDiagnostics
      ? `Local diagnostics\nBackgammon ${releaseVersion.version} (build ${
          releaseVersion.build
        })${diagnostic ? '\n' + diagnostic() : ''}`
      : '';
    setPreview({
      subject: `${category} · Backgammon`,
      body: [message.trim(), diagnostics].filter(Boolean).join('\n\n'),
    });
  }

  async function send() {
    if (!preview || busy) return;
    setBusy(true);
    setError(false);
    try {
      if (email) {
        try {
          await Linking.openURL(
            mailDraft(email, preview.subject, preview.body),
          );
          return;
        } catch {
          // Preserve the preview when an email composer is unavailable.
        }
      }
      await Share.share({ message: `${preview.subject}\n\n${preview.body}` });
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  if (preview) {
    return (
      <>
        {section('Share preview')}
        <Text style={text}>{preview.subject}</Text>
        <Text
          selectable
          style={[
            styles.message,
            text,
            { borderColor: app.line, backgroundColor: app.panel },
          ]}
        >
          {preview.body}
        </Text>
        {action(
          email ? 'Open email draft' : 'Open share sheet',
          send,
          undefined,
          busy,
        )}
        {action('Edit feedback', () => setPreview(undefined), undefined, busy)}
        {error && (
          <Text accessibilityRole="alert" style={text}>
            Could not open the share sheet.
          </Text>
        )}
      </>
    );
  }

  return (
    <>
      <View style={styles.choices}>
        {feedbackTypes.map(label =>
          action(
            label,
            () => {
              if (label !== category) setIncludeDiagnostics(false);
              setCategory(label);
            },
            category === label,
          ),
        )}
      </View>
      {!!category && (
        <>
          <TextInput
            accessibilityLabel="Feedback message"
            placeholder="Describe what happened or what you’d like to see."
            placeholderTextColor={app.muted}
            multiline
            maxLength={2000}
            value={message}
            onChangeText={setMessage}
            style={[
              styles.message,
              text,
              { borderColor: app.line, backgroundColor: app.panel },
            ]}
          />
          {toggle(
            'Include local diagnostics',
            includeDiagnostics,
            setIncludeDiagnostics,
          )}
          {action('Preview feedback', createPreview, undefined, !canPreview)}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  message: {
    minHeight: 96,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
    padding: 12,
    textAlignVertical: 'top',
    fontSize: 16,
  },
  qr: {
    width: 160,
    height: 160,
    resizeMode: 'contain',
    backgroundColor: '#fff',
  },
});

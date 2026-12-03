import React from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Icon } from '../components/Icon';
import { colors, font } from '../theme';
import { BackButton, Card, Eyebrow, H1, Lede, Screen } from '../components/ui';
import { sourcesFor, topicsFirst } from '../lib/sources';
import type { RootStackParamList } from '../nav';

type Props = NativeStackScreenProps<RootStackParamList, 'Sources'>;

function open(url: string) {
  Linking.openURL(url).catch(() => Alert.alert("Couldn't open the link", url));
}

/** Every source behind Keep's health guidance; a tip that linked here has its topic shown first. */
export function SourcesScreen({ navigation, route }: Props) {
  const first = route.params?.topic;
  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Health sources</Eyebrow>
      <H1 style={{ fontSize: 28, lineHeight: 34 }}>Where our guidance comes from</H1>
      <Lede>Keep's tips and numbers come from medicine labels, clinical guidance and published trials. Tap a source to read it.</Lede>
      {topicsFirst(first).map((t) => (
        <Card key={t.id} style={[s.topic, first === t.id && s.topicOn]}>
          {first === t.id ? <Text style={s.forTip}>For the tip you came from</Text> : null}
          <Text style={s.topicTitle}>{t.title}</Text>
          <Text style={s.covers}>{t.covers}</Text>
          {sourcesFor(t).map((src, i) => (
            <Pressable
              key={src.id}
              onPress={() => open(src.url)}
              accessibilityRole="link"
              accessibilityLabel={`${src.title}, ${src.by}, ${src.year}`}
              style={({ pressed }) => [s.source, i === 0 && s.sourceFirst, pressed && { opacity: 0.7 }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.sourceTitle}>{src.title}</Text>
                <Text style={s.sourceBy}>
                  {src.by} · {src.year}
                </Text>
              </View>
              <Icon name="open-outline" size={15} color={colors.blueText} />
            </Pressable>
          ))}
        </Card>
      ))}
      <Text style={s.fine}>
        Keep gives general information to support your treatment. It isn't medical advice. Always follow your prescriber and your medicine's guide.
      </Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  topic: { marginTop: 14, paddingBottom: 6 },
  topicOn: { borderColor: colors.blue, borderWidth: 1.5 },
  forTip: { color: colors.blueText, fontSize: 12.5, fontFamily: font.bold, marginBottom: 4 },
  topicTitle: { color: colors.text, fontSize: 17, fontFamily: font.bold },
  covers: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular, lineHeight: 19, marginTop: 3, marginBottom: 6 },
  source: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  sourceFirst: { marginTop: 4 },
  sourceTitle: { color: colors.text, fontSize: 14.5, fontFamily: font.semibold, lineHeight: 20 },
  sourceBy: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, marginTop: 2, lineHeight: 17 },
  fine: { color: colors.text3, fontSize: 12.5, fontFamily: font.regular, lineHeight: 18, marginTop: 18, textAlign: 'center' },
});

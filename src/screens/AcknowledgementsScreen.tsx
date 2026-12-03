import React, { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../components/Icon';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, font } from '../theme';
import { BackButton, Card, Eyebrow, H1, Lede, Screen } from '../components/ui';
import { NOTICES, REPDB_URL, licenseText } from '../lib/licenses';
import type { RootStackParamList } from '../nav';

type Props = NativeStackScreenProps<RootStackParamList, 'Acknowledgements'>;

function open(url: string) {
  Linking.openURL(url).catch(() => Alert.alert("Couldn't open the link", url));
}

/** Credits for the exercise images and body map, and the open-source licenses Keep ships with. */
export function AcknowledgementsScreen({ navigation }: Props) {
  const [openName, setOpenName] = useState<string | null>(null);
  return (
    <Screen scroll>
      <BackButton onPress={() => navigation.goBack()} style={{ marginBottom: 14 }} />
      <Eyebrow>Settings · Legal</Eyebrow>
      <H1 style={{ fontSize: 28, lineHeight: 34 }}>Acknowledgements</H1>
      <Lede>Keep is built with help from these projects.</Lede>

      <Card style={s.credit}>
        <View style={s.tile}>
          <Icon name="barbell" size={20} color={colors.blueText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.creditTitle}>Exercise images</Text>
          <Text style={s.creditBody}>
            Exercise data by{' '}
            <Text style={s.link} accessibilityRole="link" onPress={() => open(REPDB_URL)}>
              RepDB (repdb.co)
            </Text>
          </Text>
        </View>
      </Card>
      <Card style={s.credit}>
        <View style={s.tile}>
          <Icon name="body-outline" size={20} color={colors.blueText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.creditTitle}>Body map</Text>
          <Text style={s.creditBody}>Figure artwork from react-native-body-highlighter, MIT License.</Text>
        </View>
      </Card>
      <Card style={s.credit}>
        <View style={s.tile}>
          <Icon name="sparkles-outline" size={20} color={colors.blueText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.creditTitle}>3D artwork and icons</Text>
          <Text style={s.creditBody}>3D art from Microsoft Fluent Emoji and icons from Phosphor Icons, both MIT License.</Text>
        </View>
      </Card>

      <Text style={s.group}>Open-source software</Text>
      <View style={s.list}>
        {NOTICES.map((n, i) => {
          const expanded = openName === n.name;
          return (
            <View key={n.name} style={i > 0 && s.sep}>
              <Pressable
                onPress={() => setOpenName(expanded ? null : n.name)}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                accessibilityHint="Shows the license text"
                style={s.row}
              >
                <Text style={s.rowName}>{n.name}</Text>
                <Text style={s.rowLicense}>{n.license}</Text>
                <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={colors.text3} />
              </Pressable>
              {expanded ? (
                <View style={s.license}>
                  <Text style={s.copyright}>{n.copyright}</Text>
                  <Text style={s.licenseText}>{licenseText(n)}</Text>
                  <Text style={[s.link, { marginTop: 10, fontSize: 13.5 }]} accessibilityRole="link" onPress={() => open(n.url)}>
                    Project page
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      <Text style={s.fine}>Tap a project to read its license.</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  credit: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', marginTop: 12 },
  tile: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.blueSoft, alignItems: 'center', justifyContent: 'center' },
  creditTitle: { color: colors.text, fontSize: 16, fontFamily: font.bold },
  creditBody: { color: colors.text2, fontSize: 14, fontFamily: font.regular, lineHeight: 20, marginTop: 3 },
  link: { color: colors.blueText, fontFamily: font.bold },
  group: { color: colors.text2, fontSize: 14, fontFamily: font.bold, marginTop: 24, marginBottom: 8 },
  list: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 16, paddingVertical: 12 },
  rowName: { flex: 1, color: colors.text, fontSize: 15, fontFamily: font.semibold },
  rowLicense: { color: colors.text2, fontSize: 13.5, fontFamily: font.regular },
  license: { paddingHorizontal: 16, paddingBottom: 14 },
  copyright: { color: colors.text, fontSize: 13, fontFamily: font.semibold, lineHeight: 18 },
  licenseText: { color: colors.text2, fontSize: 12, fontFamily: font.regular, lineHeight: 17, marginTop: 6 },
  fine: { color: colors.text3, fontSize: 13, fontFamily: font.regular, marginTop: 12, marginLeft: 4 },
});

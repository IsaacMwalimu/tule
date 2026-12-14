import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ArrowLeft, ExternalLink } from 'lucide-react-native';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton } from '@/components/Button';
import { Section } from '@/components/Layout';
import { Text } from '@/components/Text';
import { COLORS, FONTS } from '@/data/constants';
import { MEAL_PHOTOS } from '@/data/photos';
import { t } from '@/lib/i18n';

const SOURCES = [
  {
    title: 'National Guidelines for Healthy Diets and Physical Activity (Ministry of Health, 2017)',
    use: 'Weekly food group targets',
    url: 'https://www.fao.org/nutrition/education/food-dietary-guidelines/regions/kenya/en/',
  },
  {
    title: 'Kenya Food Composition Tables (Ministry of Health and FAO, 2018)',
    use: 'Background for food groups',
    url: 'https://nutrition.health.go.ke/?p=844',
  },
  {
    title: 'KNBS consumer price reports, via Kenyan press (2025)',
    use: 'Typical staple prices',
    url: 'https://peopledaily.digital/business/knbs-basic-commodities-whose-prices-increased-in-january/amp',
  },
  {
    title: 'Horticultural Crops Directorate and Kenyan exporters (avocado, mango)',
    use: 'In season now',
    url: 'https://www.freshplaza.com/africa/article/9506201/kenya-s-peak-avocado-export-season-is-about-to-start',
  },
  {
    title: 'Wikimedia Commons',
    use: 'Meal photos (each credited on its meal page)',
    url: 'https://commons.wikimedia.org',
  },
];

export default function About() {
  const photos = Object.keys(MEAL_PHOTOS).length;
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topbar}>
        <IconButton onPress={() => router.back()} accessibilityLabel={t('Back')}>
          <ArrowLeft size={20} color={COLORS.ink} />
        </IconButton>
      </View>
      <ScrollView contentContainerStyle={styles.pad}>
        <Text variant="title" accessibilityRole="header">
          {t('About Tule')}
        </Text>
        <Text variant="lead" style={{ marginTop: 8 }}>
          {t('Tule helps you decide what to eat, plan the week on your budget and keep meals balanced.')}
        </Text>

        <Section title={t('Your privacy')}>
          <Text variant="body">
            {t('Everything you enter is saved on this phone. If you choose to sign in, Tule also keeps a private backup of your settings, saved meals, plans, logs and recipes in your account so you can restore them. Recipe photos are never uploaded. Tule has no ads and no tracking.')}
          </Text>
        </Section>

        <Section title={t('Nutrition')}>
          <Text variant="body">
            {t('Food group targets follow how often Kenya’s 2017 dietary guidelines say to eat each group. Tule gives general guidance only. For medical or special diets, talk to a nutritionist.')}
          </Text>
        </Section>

        <Section title={t('Sources')}>
          {SOURCES.map((s) => (
            <Pressable
              key={s.url}
              onPress={() => Linking.openURL(s.url)}
              accessibilityRole="link"
              style={({ pressed }) => [styles.src, pressed && { opacity: 0.7 }]}
            >
              <View style={{ flex: 1 }}>
                <Text variant="label">{t(s.title)}</Text>
                <Text variant="caption" style={{ marginTop: 2 }}>
                  {t('Used for: {what}', { what: t(s.use) })}
                </Text>
              </View>
              <ExternalLink size={16} color={COLORS.brand} />
            </Pressable>
          ))}
          <Text variant="caption" style={{ marginTop: 10 }}>
            {t('{n} meal photos are openly licensed from Wikimedia Commons. Meals without a matching photo show a drawn plate.', { n: photos })}
          </Text>
        </Section>

        <Text style={styles.version}>Tule {Constants.expoConfig?.version ?? ''}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.cream },
  topbar: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 },
  pad: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40 },
  src: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  version: { marginTop: 28, fontFamily: FONTS.body, fontSize: 12, color: COLORS.grey, textAlign: 'center' },
});

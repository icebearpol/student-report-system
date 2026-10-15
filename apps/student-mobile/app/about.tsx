import { View, Text, StyleSheet } from 'react-native';
import Constants from 'expo-constants';
import { theme } from '@/constants/theme';

export default function AboutScreen() {
  const version = Constants.expoConfig?.version || '1.0.0';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>CampusFix</Text>
      <Text style={styles.tagline}>Report. Connect. See change.</Text>
      <Text style={styles.text}>
        CampusFix lets students and staff of St. Mary's College of Tagum report campus maintenance, safety, and IT
        problems, track their progress, and help prioritize fixes through community upvotes. AI helps screen reports
        and spot duplicates, and administrators make the final decisions.
      </Text>
      <Text style={styles.meta}>Version {version}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background, padding: 24 },
  title: { fontSize: 26, fontWeight: '800', color: theme.colors.primary },
  tagline: { fontSize: 13, color: theme.colors.textSecondary, marginTop: 2, marginBottom: 16 },
  text: { fontSize: 14, color: theme.colors.textSecondary, lineHeight: 22 },
  meta: { fontSize: 12, color: theme.colors.textSecondary, marginTop: 24 },
});
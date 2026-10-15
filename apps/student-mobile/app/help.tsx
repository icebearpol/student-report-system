import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { theme } from '@/constants/theme';

const FAQS = [
  {
    q: 'How do I report an issue?',
    a: 'Tap "Report an Issue" on the Home screen, add a photo, fill in the details, and submit. You can pin the exact spot on the campus map.',
  },
  {
    q: 'Do I need an account to report?',
    a: 'No. You can report as a guest, but guest reports have no account attached and Urgent priority is unavailable.',
  },
  {
    q: 'Who can create an account?',
    a: 'CampusFix is only for St. Mary\'s College of Tagum. Sign up and log in with your school email (@smctagum.edu.ph).',
  },
  {
    q: 'Why was my report flagged?',
    a: 'Photos and text are checked by an AI to make sure they show a real campus issue. If it looks unrelated, you will be warned before submitting, and an administrator reviews it before other students see it.',
  },
  {
    q: 'What does Urgent mean?',
    a: 'Urgent is only for immediate danger to people. It needs a signed-in school account, and administrators confirm every urgent report.',
  },
  {
    q: 'Is my anonymous report really anonymous?',
    a: 'Other students cannot see who sent it. Administrators can still see which account submitted it so false or abusive reports can be addressed.',
  },
  {
    q: 'How do I track or message about my report?',
    a: 'Open the History tab to see progress, and use "Chat with Admin" to message an administrator. You can edit a message for 20 minutes after sending it, or unsend it.',
  },
  {
    q: 'Can I delete a report?',
    a: 'Yes, from the report details screen, if you submitted it while signed in.',
  },
  {
    q: 'Why does the Emergency screen need me to sign in?',
    a: 'Calls to campus staff need a signed-in school account and are logged to prevent false alarms. The 911 button always works.',
  },
];

export default function HelpScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {FAQS.map((item) => (
        <View key={item.q} style={styles.card}>
          <Text style={styles.q}>{item.q}</Text>
          <Text style={styles.a}>{item.a}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: '#dcebef' },
  q: { fontSize: 14.5, fontWeight: '700', color: theme.colors.text, marginBottom: 6 },
  a: { fontSize: 13, color: theme.colors.textSecondary, lineHeight: 20 },
});
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { getCurrentUser, signup, completeProfile } from '@/lib/auth';
import { getSignupDraft, clearSignupDraft } from '@/lib/signupDraft';
import { theme } from '@/constants/theme';

const ROLES = [
  { value: 'STUDENT', label: 'Student' },
  { value: 'PROFESSOR', label: 'Professor' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
];

export default function CompleteProfileScreen() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [studentId, setStudentId] = useState('');
  const [role, setRole] = useState('STUDENT');
  const [submitting, setSubmitting] = useState(false);
  const [creating, setCreating] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        if (getSignupDraft()) {
          if (active) setCreating(true);
          return;
        }
        const user = await getCurrentUser();
        if (!active) return;
        if (user) {
          setCreating(false);
          if (user.username) setUsername(user.username);
        } else {
          router.replace('/signup' as any);
        }
      })();
      return () => {
        active = false;
      };
    }, [router])
  );

  const submit = async () => {
    const name = username.trim();
    if (!/^[A-Za-z0-9_.-]{3,24}$/.test(name)) {
      Alert.alert('Check your username', 'Use 3 to 24 letters, numbers, dots, dashes or underscores.');
      return;
    }

    const draft = getSignupDraft();
    setSubmitting(true);
    try {
      if (draft) {
        await signup({
          email: draft.email,
          password: draft.password,
          username: name,
          studentId: studentId.trim(),
          role,
        });
        clearSignupDraft();
      } else {
        await completeProfile({ username: name, studentId: studentId.trim(), role });
      }
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert(draft ? 'Could not create account' : 'Could not save profile', e?.message || 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {creating && (
          <TouchableOpacity onPress={() => router.back()} hitSlop={10} style={styles.backLink}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.title}>Complete your profile</Text>
        <Text style={styles.subtitle}>
          {creating ? 'Almost there. Your account is created when you tap Continue.' : 'Choose how you appear in CampusFix.'}
        </Text>

        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="Username"
          placeholderTextColor={theme.colors.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={24}
        />
        <TextInput
          style={styles.input}
          value={studentId}
          onChangeText={setStudentId}
          placeholder="Student ID (optional)"
          placeholderTextColor={theme.colors.textSecondary}
          autoCapitalize="none"
          maxLength={20}
        />

        <Text style={styles.label}>Role</Text>
        {ROLES.map((r) => (
          <TouchableOpacity
            key={r.value}
            activeOpacity={0.8}
            onPress={() => setRole(r.value)}
            style={[styles.roleRow, role === r.value && styles.roleRowActive]}
          >
            <Text style={[styles.roleText, role === r.value && styles.roleTextActive]}>{r.label}</Text>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          activeOpacity={0.9}
          onPress={submit}
          disabled={submitting}
          style={[styles.primaryBtn, submitting && { opacity: 0.6 }]}
        >
          <Text style={styles.primaryText}>{submitting ? 'Please wait...' : 'Continue'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 24, paddingTop: 64, paddingBottom: 48 },
  backLink: { marginBottom: 18 },
  backText: { fontSize: 15, fontWeight: '600', color: theme.colors.primaryCyan },
  title: { fontSize: 28, fontWeight: '800', color: theme.colors.text },
  subtitle: { fontSize: 13.5, color: theme.colors.textSecondary, marginTop: 6, marginBottom: 22, lineHeight: 19 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 15,
    color: theme.colors.text,
    marginBottom: 12,
  },
  label: { fontSize: 13.5, fontWeight: '600', color: theme.colors.textSecondary, marginTop: 8, marginBottom: 8 },
  roleRow: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 10,
  },
  roleRowActive: { borderColor: theme.colors.primaryCyan, borderWidth: 2, backgroundColor: '#f0fafc' },
  roleText: { fontSize: 15, color: theme.colors.text },
  roleTextActive: { fontWeight: '700', color: theme.colors.primary },
  primaryBtn: { backgroundColor: theme.colors.primary, borderRadius: 18, paddingVertical: 18, alignItems: 'center', marginTop: 20 },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
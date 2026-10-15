import { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, ActivityIndicator, TouchableOpacity, Alert, Image } from 'react-native';
import { useLocalSearchParams, useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  getReportById,
  ReportDetail,
  hasUpvoted,
  markUpvoted,
  deleteReport,
  getAnonymousReportIds,
  photoUrl,
} from '@/lib/reports';
import { upvoteReport, getCurrentUser, AuthUser } from '@/lib/auth';
import { REPORT_CATEGORY_LABELS } from '@campus/shared-types';
import { formatDateTime } from '@campus/ui-components';
import { StatusBadge, PriorityBadge } from '@/components/Badge';
import { PinnedMap } from '@/components/PinnedMap';
import { MessageAdminCard } from '@/components/MessageAdminCard';
import { theme } from '@/constants/theme';

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [alreadyUpvoted, setAlreadyUpvoted] = useState(false);
  const [isMyAnonymousReport, setIsMyAnonymousReport] = useState(false);
  const [upvoting, setUpvoting] = useState(false);
  const [localUpvotes, setLocalUpvotes] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      setLoading(true);
      setError(null);
      getCurrentUser().then((u) => {
        if (!cancelled) setCurrentUser(u);
      });
      hasUpvoted(id).then((v) => {
        if (!cancelled) setAlreadyUpvoted(v);
      });
      getAnonymousReportIds().then((ids) => {
        if (!cancelled) setIsMyAnonymousReport(ids.includes(id));
      });
      getReportById(id)
        .then((r) => {
          if (!cancelled) setReport(r);
        })
        .catch((e) => {
          if (!cancelled) setError(e?.message || 'Could not load this report.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [id])
  );

  const handleUpvote = async () => {
    if (!report) return;
    setUpvoting(true);
    try {
      await upvoteReport(report.id);
      await markUpvoted(report.id);
      setAlreadyUpvoted(true);
      setLocalUpvotes((report.upvotes || 0) + 1);
      } catch (e: any) {
      if (String(e?.message).includes('already upvoted')) {
        await markUpvoted(report.id);
        setAlreadyUpvoted(true);
      } else {
        Alert.alert('Could not upvote', e?.message || 'Please try again.');
      }
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete this report?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          try {
            await deleteReport(report!.id);
            router.replace('/(tabs)');
          } catch (e: any) {
            Alert.alert('Could not delete', e?.message || 'Please try again.');
          } finally {
            setDeleting(false);
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  if (error || !report) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{error || 'Report not found'}</Text>
      </View>
    );
  }

  const categoryLabel =
    report.category && REPORT_CATEGORY_LABELS[report.category as keyof typeof REPORT_CATEGORY_LABELS]
      ? REPORT_CATEGORY_LABELS[report.category as keyof typeof REPORT_CATEGORY_LABELS]
      : report.category || 'General';

  const isAuthor = !!currentUser && report.authorId === currentUser.id;
  const isOwner = isAuthor || isMyAnonymousReport;
  const upvoteDisabled = upvoting || alreadyUpvoted || isOwner;
  const upvoteCount = localUpvotes ?? report.upvotes ?? 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.badgeRow}>
        <StatusBadge status={report.status} />
        {report.priority && <PriorityBadge priority={report.priority as any} />}
      </View>

      <Text style={styles.title}>{report.title}</Text>

      <View style={styles.descCard}>
        <LinearGradient
          colors={[theme.colors.gradientStart, theme.colors.gradientEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.descAccent}
        />
        <View style={styles.descBody}>
          <View style={styles.descHeader}>
            <View style={styles.descIcon}>
              <Ionicons name="alert-circle" size={16} color="#fff" />
            </View>
            <Text style={styles.descLabel}>WHAT'S THE PROBLEM</Text>
          </View>
          <Text style={styles.descText}>{report.description}</Text>
        </View>
      </View>

      {isAuthor && <MessageAdminCard reportId={report.id} />}

      {report.imageUrl && (
        <Image source={{ uri: photoUrl(report.imageUrl) as string }} style={styles.photo} />
      )}

      <View style={styles.metaCard}>
        <View style={styles.metaRow}>
          <Ionicons name="location-outline" size={18} color={theme.colors.textSecondary} />
          <Text style={styles.metaText}>{report.location || 'No location given'}</Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="grid-outline" size={18} color={theme.colors.textSecondary} />
          <Text style={styles.metaText}>{categoryLabel}</Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="calendar-outline" size={18} color={theme.colors.textSecondary} />
          <Text style={styles.metaText}>{formatDateTime(report.createdAt)}</Text>
        </View>
        {!report.anonymous && report.author && (
          <View style={styles.metaRow}>
            <Ionicons name="person-outline" size={18} color={theme.colors.textSecondary} />
            <Text style={styles.metaText}>{(report.author as any).username || report.author.fullName}</Text>
          </View>
        )}
        {report.anonymous && (
          <View style={styles.metaRow}>
            <Ionicons name="eye-off-outline" size={18} color={theme.colors.textSecondary} />
            <Text style={styles.metaText}>Submitted anonymously</Text>
          </View>
        )}
      </View>

      {report.mapX != null && report.mapY != null && (
        <View style={{ marginBottom: theme.spacing.lg }}>
          <Text style={styles.sectionTitle}>Location on Map</Text>
          <PinnedMap x={report.mapX} y={report.mapY} />
        </View>
      )}

      <TouchableOpacity
        onPress={handleUpvote}
        disabled={upvoteDisabled}
        activeOpacity={0.85}
        style={[styles.upvoteBtn, upvoteDisabled && styles.upvoteBtnDisabled]}
      >
        <View style={[styles.upvoteIconWrap, upvoteDisabled && styles.upvoteIconWrapDisabled]}>
          <Ionicons
            name={alreadyUpvoted ? 'thumbs-up' : 'thumbs-up-outline'}
            size={20}
            color={upvoteDisabled ? theme.colors.textSecondary : '#fff'}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.upvoteText, upvoteDisabled && styles.upvoteTextDisabled]}>
            {isOwner ? 'You submitted this report' : upvoting ? 'Upvoting...' : alreadyUpvoted ? 'You upvoted this' : 'Upvote this issue'}
          </Text>
          <Text style={styles.upvoteCount}>
            {upvoteCount} {upvoteCount === 1 ? 'upvote' : 'upvotes'}
          </Text>
        </View>
      </TouchableOpacity>

      {isAuthor && (
        <TouchableOpacity onPress={handleDelete} disabled={deleting} style={styles.deleteBtn}>
          <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
          <Text style={styles.deleteText}>{deleting ? 'Deleting...' : 'Delete this report'}</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xl },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  errorText: { fontSize: theme.fontSize.base, color: theme.colors.textSecondary },
  badgeRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
  },
  descCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#bfe6f0',
    marginBottom: 16,
    shadowColor: '#0A3C58',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 6,
  },
  descAccent: { width: 7 },
  descBody: { flex: 1, padding: 18 },
  descHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  descIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.primaryCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  descLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, color: theme.colors.primary },
  descText: { fontSize: 18, lineHeight: 27, fontWeight: '600', color: theme.colors.text },
  photo: { width: '100%', height: 220, borderRadius: 16, marginBottom: 12, backgroundColor: '#e7f6fa' },
  metaCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  metaText: { fontSize: theme.fontSize.sm, color: theme.colors.text },
  sectionTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  upvoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: theme.borderRadius.lg,
    padding: 14,
    marginBottom: theme.spacing.sm,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  upvoteBtnDisabled: { borderColor: theme.colors.border, shadowOpacity: 0, elevation: 0 },
  upvoteIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upvoteIconWrapDisabled: { backgroundColor: theme.colors.surface },
  upvoteText: { fontSize: theme.fontSize.sm, fontWeight: '700', color: theme.colors.primary },
  upvoteCount: { fontSize: theme.fontSize.xs, color: theme.colors.textSecondary, marginTop: 2 },
  upvoteTextDisabled: { color: theme.colors.textSecondary },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: theme.spacing.lg,
  },
  deleteText: { fontSize: theme.fontSize.sm, fontWeight: '600', color: theme.colors.danger },
});
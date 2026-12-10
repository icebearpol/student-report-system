import { useState } from 'react';
import {
  View,
  Image,
  ScrollView,
  Modal,
  TouchableOpacity,
  StyleSheet,
  NativeSyntheticEvent,
  NativeScrollEvent,
  LayoutChangeEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { photoUrl } from '@/lib/reports';

export function photosOf(report: any): string[] {
  if (Array.isArray(report?.photos) && report.photos.length > 0) return report.photos;
  return report?.imageUrl ? [report.imageUrl] : [];
}

export function PhotoGallery({ photos }: { photos: string[] }) {
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState<number | null>(null);

  if (photos.length === 0) return null;

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (width > 0) setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View style={styles.wrap} onLayout={onLayout}>
      {width > 0 && (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={onScrollEnd}
        >
          {photos.map((p, i) => (
            <TouchableOpacity key={p} activeOpacity={0.9} onPress={() => setOpen(i)}>
              <Image source={{ uri: photoUrl(p) as string }} style={{ width, height: 240 }} resizeMode="cover" />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {photos.length > 1 && (
        <View style={styles.dots}>
          {photos.map((p, i) => (
            <View key={p} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      )}

      <Modal visible={open !== null} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <View style={styles.viewer}>
          <TouchableOpacity style={styles.close} onPress={() => setOpen(null)} hitSlop={12}>
            <Ionicons name="close" size={30} color="#fff" />
          </TouchableOpacity>
          {open !== null && (
            <Image source={{ uri: photoUrl(photos[open]) as string }} style={styles.full} resizeMode="contain" />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: 'stretch', borderRadius: 16, overflow: 'hidden', backgroundColor: '#e7f6fa', marginBottom: 12 },
  dots: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { backgroundColor: '#fff', width: 18 },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)', justifyContent: 'center' },
  close: { position: 'absolute', top: 56, right: 20, zIndex: 5 },
  full: { width: '100%', height: '80%' },
});
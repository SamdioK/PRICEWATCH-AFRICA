import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, Region } from 'react-native-maps';
import { theme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

type Share = { user_id: string; latitude: number; longitude: number; accuracy_m: number | null; captured_at: string; display_name: string };
const DEFAULT_REGION: Region = { latitude: 9.082, longitude: 8.6753, latitudeDelta: 7, longitudeDelta: 7 };

export default function AdminLocationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState<Share[]>([]);
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [denied, setDenied] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) { setError('Secure account connection is unavailable.'); setBusy(false); return; }
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) { setDenied(true); setBusy(false); return; }
    const { data: roles, error: roleError } = await supabase
      .from('user_role_assignments')
      .select('role')
      .eq('user_id', user.id)
      .in('role', ['admin', 'platform_admin']);
    if (roleError || !roles?.length) { setDenied(true); setBusy(false); return; }
    const { data, error: locationsError } = await supabase
      .from('user_location_shares')
      .select('user_id,latitude,longitude,accuracy_m,captured_at')
      .order('captured_at', { ascending: false });
    if (locationsError) { setError(locationsError.message); setBusy(false); return; }
    const ids = (data ?? []).map(item => item.user_id);
    const { data: profiles, error: profileError } = ids.length
      ? await supabase.from('user_profiles').select('user_id,display_name').in('user_id', ids)
      : { data: [], error: null };
    if (profileError) setError('Locations loaded, but member names could not be loaded.');
    const names = new Map((profiles ?? []).map(item => [item.user_id, item.display_name || 'PRICEWATCH member']));
    const next = (data ?? []).map(item => ({
      ...item,
      display_name: names.get(item.user_id) || 'PRICEWATCH member',
    })) as Share[];
    setRows(next);
    if (next.length) setRegion({ latitude: next[0].latitude, longitude: next[0].longitude, latitudeDelta: 0.5, longitudeDelta: 0.5 });
    setBusy(false);
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => { void load(); }, 15000);
    return () => clearInterval(timer);
  }, [load]);

  return (
    <View style={[styles.page, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}><Ionicons name="arrow-back" size={22} color="#fff" /></Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.brand}>PRICEWATCH AFRICA</Text>
          <Text style={styles.heading}>Consented live locations</Text>
        </View>
        <Ionicons name="shield-checkmark" size={30} color={theme.colors.gold} />
      </View>
      <View style={styles.notice}>
        <Ionicons name="information-circle" size={20} color={theme.colors.purple} />
        <Text style={styles.noticeText}>Only members who have enabled location sharing appear here. The map refreshes every 15 seconds. Sharing ends when the member leaves the GPS screen or the app goes into the background.</Text>
      </View>
      {denied ? (
        <View style={styles.empty}><Ionicons name="lock-closed" size={34} color={theme.colors.purple} /><Text style={styles.emptyTitle}>Administrator access required</Text><Text style={styles.meta}>This screen is restricted to active PRICEWATCH administrators.</Text></View>
      ) : (
        <>
          <View style={styles.summary}><Text style={styles.summaryNumber}>{rows.length}</Text><Text style={styles.summaryLabel}>members currently sharing a location</Text></View>
          <View style={styles.mapWrap}>
            <MapView style={styles.map} region={region} onRegionChangeComplete={setRegion}>
              {rows.map(item => <Marker key={item.user_id} coordinate={{ latitude: item.latitude, longitude: item.longitude }} title={item.display_name} description={'Updated ' + new Date(item.captured_at).toLocaleString('en-GB')} />)}
            </MapView>
          </View>
          <ScrollView contentContainerStyle={styles.list}>
            {busy && <ActivityIndicator color={theme.colors.green} />}
            {!busy && !rows.length && <Text style={styles.meta}>No members are currently sharing their location.</Text>}
            {rows.map(item => (
              <View key={item.user_id} style={styles.row}>
                <Ionicons name="person-circle-outline" size={30} color={theme.colors.green} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.display_name}</Text>
                  <Text style={styles.meta}>{item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}</Text>
                  <Text style={styles.meta}>Updated {new Date(item.captured_at).toLocaleString('en-GB')}</Text>
                </View>
                <View style={styles.live}><Text style={styles.liveText}>OPTED IN</Text></View>
              </View>
            ))}
            {!!error && <Text style={styles.error}>{error}</Text>}
          </ScrollView>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.greenDark, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 3, borderBottomColor: theme.colors.gold },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#D8EBDD', fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  heading: { color: '#fff', fontSize: 18, fontWeight: '900', marginTop: 3 },
  notice: { flexDirection: 'row', gap: 8, margin: 12, padding: 12, borderRadius: 12, backgroundColor: '#F0EAF8' },
  noticeText: { flex: 1, color: theme.colors.ink, fontSize: 11, lineHeight: 17 },
  summary: { paddingHorizontal: 16, paddingBottom: 10, flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  summaryNumber: { fontSize: 25, fontWeight: '900', color: theme.colors.green },
  summaryLabel: { color: theme.colors.muted, fontSize: 12 },
  mapWrap: { height: 290, marginHorizontal: 12, overflow: 'hidden', borderRadius: 14, backgroundColor: '#E8EEE9' },
  map: { flex: 1 },
  list: { padding: 14, gap: 10 },
  row: { backgroundColor: '#fff', borderRadius: 12, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: theme.colors.border },
  name: { color: theme.colors.ink, fontWeight: '900', fontSize: 13 },
  meta: { color: theme.colors.muted, fontSize: 10, lineHeight: 15 },
  live: { backgroundColor: '#E2F4E8', borderRadius: 12, paddingHorizontal: 8, paddingVertical: 5 },
  liveText: { color: '#087C3B', fontSize: 9, fontWeight: '900' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30, gap: 12 },
  emptyTitle: { color: theme.colors.ink, fontSize: 18, fontWeight: '900' },
  error: { color: '#B42318', fontSize: 11, padding: 8 },
});

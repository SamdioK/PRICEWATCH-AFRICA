import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import MapView, { Marker, Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { theme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

type SavedLocation = {
  latitude: number;
  longitude: number;
  accuracy_m: number | null;
  captured_at: string;
};
type MarketPin = { id: string; name: string; latitude: number; longitude: number };
const MAPS_ENABLED = Boolean(Constants.expoConfig?.extra?.googleMapsEnabled);
const DEFAULT_REGION: Region = { latitude: 9.082, longitude: 8.6753, latitudeDelta: 7, longitudeDelta: 7 };

export default function MyLocationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const watcher = useRef<Location.LocationSubscription | null>(null);
  const saving = useRef(false);
  const mounted = useRef(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedLocation | null>(null);
  const [marketPins, setMarketPins] = useState<MarketPin[]>([]);
  const [region, setRegion] = useState<Region>(DEFAULT_REGION);
  const [sharing, setSharing] = useState(false);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');

  const stopWatcher = useCallback(async (removeRecord: boolean) => {
    watcher.current?.remove();
    watcher.current = null;
    setSharing(false);
    if (removeRecord && supabase && userId) {
      const { error } = await supabase.from('user_location_shares').delete().eq('user_id', userId);
      if (error) setMessage('Location sharing stopped on this device, but the last saved location could not be removed. Please retry.');
      else if (mounted.current) setSaved(null);
    }
  }, [userId]);

  useEffect(() => {
    mounted.current = true;
    let active = true;
    async function load() {
      if (!supabase) {
        setMessage('Location services are unavailable because the secure account connection is not configured.');
        setBusy(false);
        return;
      }
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setMessage('Sign in to use location services.');
        setBusy(false);
        return;
      }
      if (!active) return;
      setUserId(user.id);
      const { data, error } = await supabase
        .from('user_location_shares')
        .select('latitude,longitude,accuracy_m,captured_at')
        .eq('user_id', user.id)
        .maybeSingle();
      if (error) setMessage('Your saved location status could not be loaded. ' + error.message);
      else if (data && active) {
        setSaved(data as SavedLocation);
        setRegion({ latitude: data.latitude, longitude: data.longitude, latitudeDelta: 0.08, longitudeDelta: 0.08 });
      }
      const { data: markets } = await supabase
        .from('markets')
        .select('id,name,latitude,longitude')
        .eq('is_active', true)
        .not('latitude', 'is', null)
        .not('longitude', 'is', null)
        .limit(500);
      if (active && markets) {
        setMarketPins(markets.map((item: any) => ({
          id: item.id,
          name: item.name,
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
        })).filter((item: MarketPin) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude)));
      }
      setBusy(false);
    }
    void load();
    return () => {
      active = false;
      mounted.current = false;
      watcher.current?.remove();
      watcher.current = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      watcher.current?.remove();
      watcher.current = null;
      if (supabase && userId) {
        void supabase.from('user_location_shares').delete().eq('user_id', userId);
      }
    };
  }, [userId]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active' && watcher.current) {
        watcher.current.remove();
        watcher.current = null;
        setSharing(false);
        if (supabase && userId) {
          void supabase.from('user_location_shares').delete().eq('user_id', userId);
          setSaved(null);
        }
      }
    });
    return () => sub.remove();
  }, [userId]);

  async function enableSharing() {
    if (!supabase || !userId || busy || sharing) return;
    setMessage('');
    setBusy(true);
    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        Alert.alert('Device location is off', 'Turn on Location in your Android settings, then return here and try again.');
        return;
      }
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setMessage('Location permission was not granted. PRICEWATCH cannot access your GPS until you allow it in device settings.');
        return;
      }
      const initial = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const save = async (position: Location.LocationObject): Promise<boolean> => {
        if (!supabase || saving.current) return false;
        saving.current = true;
        const row = {
          user_id: userId,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy_m: position.coords.accuracy,
          captured_at: new Date(position.timestamp).toISOString(),
        };
        const { error } = await supabase.from('user_location_shares').upsert(row, { onConflict: 'user_id' });
        saving.current = false;
        if (error) {
          if (mounted.current) setMessage('The GPS fix was received, but Supabase did not confirm saving it: ' + error.message);
          return false;
        }
        if (mounted.current) {
          setSaved({
            latitude: row.latitude,
            longitude: row.longitude,
            accuracy_m: row.accuracy_m,
            captured_at: row.captured_at,
          });
          setRegion({ latitude: row.latitude, longitude: row.longitude, latitudeDelta: 0.08, longitudeDelta: 0.08 });
          setMessage('Your latest location is saved securely to your PRICEWATCH account.');
        }
        return true;
      };
      const initialSaved = await save(initial);
      if (!initialSaved) return;
      watcher.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, timeInterval: 30000, distanceInterval: 100 },
        position => { void save(position); },
      );
      if (mounted.current) setSharing(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'We could not access your device location. Please try again.');
    } finally {
      if (mounted.current) setBusy(false);
    }
  }

  async function disableSharing() {
    setBusy(true);
    await stopWatcher(true);
    setMessage('Location sharing is off. Your saved location record has been removed where Supabase confirmed the deletion.');
    setBusy(false);
  }

  return (
    <View style={[styles.page, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} accessibilityLabel="Go back">
          <Ionicons name="arrow-back" size={23} color="#fff" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.brand}>PRICEWATCH AFRICA</Text>
          <Text style={styles.heading}>My live location</Text>
        </View>
        <Ionicons name="navigate-circle" size={34} color={theme.colors.gold} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.iconCircle}><Ionicons name="location" size={30} color={theme.colors.green} /></View>
          <Text style={styles.title}>Location-based market services</Text>
          <Text style={styles.copy}>
            Allow PRICEWATCH to use your device GPS while this screen is open. This can support nearby-market discovery and location-based price information.
          </Text>
          {MAPS_ENABLED ? (
            <View style={styles.mapFrame}>
              <MapView style={styles.map} region={region} onRegionChangeComplete={setRegion} showsUserLocation={sharing} showsMyLocationButton>
                {saved && <Marker coordinate={{ latitude: saved.latitude, longitude: saved.longitude }} title="Your device" description="Your latest shared GPS location" pinColor={theme.colors.purple} />}
                {marketPins.map(market => (
                  <Marker key={market.id} coordinate={{ latitude: market.latitude, longitude: market.longitude }} title={market.name} description="PRICEWATCH market directory" />
                ))}
              </MapView>
              <Text style={styles.mapCaption}>{marketPins.length} markets shown where coordinates are available.</Text>
            </View>
          ) : (
            <View style={styles.mapUnavailable}>
              <Ionicons name="map-outline" size={27} color={theme.colors.purple} />
              <Text style={styles.mapUnavailableTitle}>Map provider setup required</Text>
              <Text style={styles.meta}>Add a restricted Google Maps Android API key as GOOGLE_MAPS_API_KEY in the EAS preview environment, then create a new Android build to activate the map.</Text>
            </View>
          )}
          <View style={styles.statusRow}>
            <View style={[styles.dot, sharing && styles.dotOn]} />
            <Text style={styles.status}>{sharing ? 'Live location sharing is active' : 'Location sharing is off'}</Text>
          </View>
          {saved ? (
            <View style={styles.locationBox}>
              <Text style={styles.locationLabel}>Last location saved to your account</Text>
              <Text style={styles.coordinates}>{saved.latitude.toFixed(5)}, {saved.longitude.toFixed(5)}</Text>
              <Text style={styles.meta}>Accuracy: {saved.accuracy_m == null ? 'Not reported' : '±' + Math.round(saved.accuracy_m) + ' metres'}</Text>
              <Text style={styles.meta}>Updated: {new Date(saved.captured_at).toLocaleString('en-GB')}</Text>
            </View>
          ) : (
            <View style={styles.locationBox}>
              <Text style={styles.locationLabel}>No location is currently saved</Text>
              <Text style={styles.meta}>Your email address alone is never used to determine your location.</Text>
            </View>
          )}
          <Pressable disabled={busy || !userId} onPress={() => void (sharing ? disableSharing() : enableSharing())} style={[styles.action, (busy || !userId) && styles.disabled]}>
            {busy ? <ActivityIndicator color="#fff" /> : <Ionicons name={sharing ? 'pause-circle' : 'navigate'} size={20} color="#fff" />}
            <Text style={styles.actionText}>{busy ? 'Please wait…' : sharing ? 'Stop sharing location' : 'Enable live location'}</Text>
          </Pressable>
          <Text style={styles.privacy}>
            Privacy: while sharing is enabled, your location is visible to you and authorised PRICEWATCH administrators. It is not public or visible to ordinary members. Sharing stops when you leave this screen or the app goes into the background. You can remove the saved location using the stop button.
          </Text>
        </View>
        {!!message && <Text style={styles.message}>{message}</Text>}
        <View style={styles.note}>
          <Ionicons name="information-circle-outline" size={20} color={theme.colors.purple} />
          <Text style={styles.noteText}>This first release uses foreground GPS only. It does not track you in the background, read device email accounts, or continue tracking after you leave this screen.</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.colors.background },
  header: { backgroundColor: theme.colors.greenDark, paddingHorizontal: 18, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 3, borderBottomColor: theme.colors.gold },
  back: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  brand: { color: '#D8EBDD', fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  heading: { color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 3 },
  content: { padding: 18, gap: 14 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: theme.colors.border, gap: 13 },
  iconCircle: { width: 58, height: 58, borderRadius: 18, backgroundColor: '#E6F4EA', alignItems: 'center', justifyContent: 'center' },
  title: { color: theme.colors.ink, fontSize: 20, fontWeight: '900' },
  copy: { color: theme.colors.muted, fontSize: 13, lineHeight: 20 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#A4AAA6' },
  dotOn: { backgroundColor: '#128343' },
  status: { color: theme.colors.ink, fontSize: 13, fontWeight: '800' },
  mapFrame: { height: 270, borderRadius: 14, overflow: 'hidden', backgroundColor: '#E8EEE9' },
  map: { flex: 1 },
  mapCaption: { color: theme.colors.muted, backgroundColor: '#F4F7F4', padding: 8, fontSize: 10 },
  mapUnavailable: { backgroundColor: '#F0EAF8', borderRadius: 14, padding: 16, gap: 7 },
  mapUnavailableTitle: { color: theme.colors.ink, fontWeight: '900', fontSize: 13 },
  locationBox: { backgroundColor: '#F4F7F4', borderRadius: 13, padding: 14, gap: 5 },
  locationLabel: { color: theme.colors.muted, fontSize: 11, fontWeight: '800' },
  coordinates: { color: theme.colors.ink, fontSize: 19, fontWeight: '900', fontVariant: ['tabular-nums'] },
  meta: { color: theme.colors.muted, fontSize: 11, lineHeight: 16 },
  action: { minHeight: 50, borderRadius: 13, backgroundColor: theme.colors.greenDark, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, padding: 13 },
  disabled: { opacity: 0.55 },
  actionText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  privacy: { color: theme.colors.muted, fontSize: 11, lineHeight: 17 },
  message: { color: theme.colors.ink, backgroundColor: '#fff', borderRadius: 12, padding: 13, fontSize: 12, lineHeight: 18 },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, padding: 13, borderRadius: 13, backgroundColor: '#F0EAF8' },
  noteText: { flex: 1, color: theme.colors.ink, fontSize: 11, lineHeight: 17 },
});

import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { theme } from '@/constants/theme';
import BootExperience from '@/components/BootExperience';

export default function RootLayout() {
  const [showBoot, setShowBoot] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => setShowBoot(false), 18000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar style={showBoot ? 'light' : 'dark'} backgroundColor={showBoot ? '#03452A' : theme.colors.background} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
            animation: 'none',
          }}
        />
        {showBoot ? <View style={styles.bootOverlay}><BootExperience /></View> : null}
      </View>
    </SafeAreaProvider>
  );
}

/**
 * Expo Router renders this boundary when a route throws during rendering.
 * It prevents a route-level exception from presenting as an unexplained
 * blank screen and gives the user a way to retry.
 */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <View style={styles.errorScreen}>
      <View style={styles.brandMark}>
        <Text style={styles.brandMarkText}>P</Text>
      </View>
      <Text style={styles.title}>PRICEWATCH AFRICA</Text>
      <Text style={styles.heading}>We couldn't open this screen</Text>
      <Text style={styles.body}>
        An unexpected application error occurred. Your account and saved server data have not been deleted.
      </Text>
      <Pressable accessibilityRole="button" onPress={retry} style={styles.retryButton}>
        <Text style={styles.retryText}>Try again</Text>
      </Pressable>
      <ScrollView style={styles.details} contentContainerStyle={styles.detailsContent}>
        <Text selectable style={styles.detailsTitle}>Diagnostic error</Text>
        <Text selectable style={styles.errorText}>{error?.message || 'Unknown startup error'}</Text>
        {!!error?.stack && <Text selectable style={styles.stackText}>{error.stack}</Text>}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bootOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 1000 },
  errorScreen: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingHorizontal: 24,
    paddingTop: 64,
    paddingBottom: 24,
    alignItems: 'center',
  },
  brandMark: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: theme.colors.greenDark,
    borderBottomWidth: 4,
    borderBottomColor: theme.colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: { color: '#FFFFFF', fontSize: 30, fontWeight: '900' },
  title: { color: theme.colors.ink, fontSize: 16, fontWeight: '900', marginTop: 12 },
  heading: { color: theme.colors.ink, fontSize: 22, fontWeight: '900', marginTop: 36, textAlign: 'center' },
  body: { color: theme.colors.muted, fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10 },
  retryButton: { backgroundColor: theme.colors.greenDark, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 12, marginTop: 22 },
  retryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
  details: { width: '100%', marginTop: 28, flex: 1, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 12, backgroundColor: '#FFFFFF' },
  detailsContent: { padding: 14 },
  detailsTitle: { color: theme.colors.ink, fontWeight: '900', marginBottom: 8 },
  errorText: { color: '#A12626', fontSize: 12, lineHeight: 18 },
  stackText: { color: theme.colors.muted, fontSize: 10, lineHeight: 15, marginTop: 8 },
});

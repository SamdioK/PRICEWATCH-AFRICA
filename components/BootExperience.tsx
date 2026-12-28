// Branded startup sequence for PRICEWATCH AFRICA.
import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';

export default function BootExperience() {
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 850, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 7, tension: 48, useNativeDriver: true }),
      Animated.timing(progress, { toValue: 1, duration: 4800, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      Animated.loop(Animated.timing(spin, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: true })),
    ]).start();
  }, [fade, scale, progress, spin]);

  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['3%', '100%'] });
  const rotation = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={styles.screen}>
      <View pointerEvents="none" style={styles.topPurple} />
      <View pointerEvents="none" style={styles.goldSweep} />
      <View pointerEvents="none" style={styles.mapGlow}>
        <Text style={styles.mapDots}>•  •  •  •  •  •  •  •  •</Text>
        <Text style={styles.mapGlyph}>🌍</Text>
      </View>

      <Animated.View style={[styles.content, { opacity: fade, transform: [{ scale }] }]}>
        <View style={styles.logoFrame}>
          <Image source={require('../assets/pricewatch-icon.png')} style={styles.logo} resizeMode="contain" />
        </View>

        <Text style={styles.brand}>PRICEWATCH <Text style={styles.brandGold}>AFRICA 🌍</Text></Text>
        <View style={styles.descriptorRow}>
          <View style={styles.rule} />
          <Text style={styles.descriptor}>MARKET PRICE INTELLIGENCE</Text>
          <View style={styles.rule} />
        </View>
        <View style={styles.taglinePill}>
          <Text style={styles.tagline}>Know the price before you buy</Text>
        </View>

        <View style={styles.marketVisual}>
          <Text style={styles.produce}>🥬  🧺  🍅  🧅  🌽</Text>
          <Text style={styles.produceSecond}>🍚  🫙  🫘  📈</Text>
        </View>

        <Animated.View style={[styles.scanRing, { transform: [{ rotate: rotation }] }]}>
          <View style={styles.scanDot} />
        </Animated.View>
        <Text style={styles.loadingTitle}>Preparing your market intelligence…</Text>
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
        </View>
        <Text style={styles.loadingCaption}>Getting your PRICEWATCH experience ready</Text>

        <View style={styles.statusRow}>
          <View style={styles.statusItem}><Text style={styles.check}>✓</Text><Text style={styles.statusText}>Secure startup</Text></View>
          <View style={styles.statusDivider} />
          <View style={styles.statusItem}><Text style={styles.check}>✓</Text><Text style={styles.statusText}>Market intelligence</Text></View>
          <View style={styles.statusDivider} />
          <View style={styles.statusItem}><Text style={styles.check}>✓</Text><Text style={styles.statusText}>Ready to explore</Text></View>
        </View>
      </Animated.View>
      <View pointerEvents="none" style={styles.bottomWave} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#03452A', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', paddingHorizontal: 20 },
  topPurple: { position: 'absolute', top: -100, left: -110, width: 300, height: 210, borderRadius: 120, backgroundColor: '#6416A8', transform: [{ rotate: '-24deg' }] },
  goldSweep: { position: 'absolute', top: 70, left: -80, width: 330, height: 5, borderRadius: 5, backgroundColor: '#F4C52D', transform: [{ rotate: '-31deg' }] },
  mapGlow: { position: 'absolute', top: '17%', alignItems: 'center', opacity: 0.13 },
  mapDots: { color: '#B6E56A', fontSize: 24, letterSpacing: 5 },
  mapGlyph: { color: '#B6E56A', fontSize: 120, marginTop: -24 },
  content: { width: '100%', alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  logoFrame: { width: 158, height: 158, borderRadius: 38, borderWidth: 3, borderColor: '#F4C52D', backgroundColor: '#07532F', padding: 5, alignItems: 'center', justifyContent: 'center', shadowColor: '#F4C52D', shadowOpacity: 0.38, shadowRadius: 20, shadowOffset: { width: 0, height: 0 }, elevation: 12 },
  logo: { width: '100%', height: '100%', borderRadius: 30 },
  brand: { color: '#FFFFFF', fontSize: 25, fontWeight: '900', letterSpacing: -0.7, textAlign: 'center', marginTop: 19 },
  brandGold: { color: '#FFD23F' },
  descriptorRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 9, width: '100%', justifyContent: 'center' },
  rule: { width: 24, height: 2, backgroundColor: '#F4C52D', borderRadius: 2 },
  descriptor: { color: '#FFFFFF', fontSize: 10, fontWeight: '800', letterSpacing: 2.1, textAlign: 'center' },
  taglinePill: { borderWidth: 1.7, borderColor: '#F4C52D', borderRadius: 30, paddingHorizontal: 19, paddingVertical: 10, marginTop: 17, backgroundColor: 'rgba(0,35,20,0.45)' },
  tagline: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', fontStyle: 'italic', textAlign: 'center' },
  marketVisual: { alignItems: 'center', marginTop: 25, marginBottom: 13 },
  produce: { fontSize: 34, letterSpacing: 1 },
  produceSecond: { fontSize: 26, marginTop: 2 },
  scanRing: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: 'rgba(255,210,63,0.35)', borderTopColor: '#FFD23F', alignItems: 'center', justifyContent: 'flex-start' },
  scanDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#FFD23F', marginTop: -3 },
  loadingTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', marginTop: 12, textAlign: 'center' },
  progressTrack: { width: '88%', height: 8, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.28)', overflow: 'hidden', marginTop: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.22)' },
  progressFill: { height: '100%', backgroundColor: '#FFC928', borderRadius: 8 },
  loadingCaption: { color: '#D5E8DC', fontSize: 10, marginTop: 8 },
  statusRow: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 24 },
  statusItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  check: { color: '#8EE35A', fontSize: 13, fontWeight: '900' },
  statusText: { color: '#FFFFFF', fontSize: 8, fontWeight: '700' },
  statusDivider: { width: 1, height: 18, backgroundColor: 'rgba(255,255,255,0.35)' },
  bottomWave: { position: 'absolute', bottom: -78, left: -40, right: -40, height: 145, borderTopWidth: 5, borderTopColor: '#F4C52D', backgroundColor: '#6416A8', borderTopLeftRadius: 100, borderTopRightRadius: 100, transform: [{ rotate: '-2deg' }] },
});

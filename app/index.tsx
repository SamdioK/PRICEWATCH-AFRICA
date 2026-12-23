import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/constants/theme';

const features = [
  { icon: '🔎', title: 'Compare prices', detail: 'Explore prices by product and location', route: '/search', tone: 'green' },
  { icon: '📈', title: 'Price trends', detail: 'Follow how market prices change', route: '/search', tone: 'purple' },
  { icon: '📝', title: 'Report a price', detail: 'Share an observation from your market', route: '/report', tone: 'gold' },
  { icon: '🛡️', title: 'Verified information', detail: 'Learn how reports are reviewed', route: '/verification', tone: 'green' },
  { icon: '🏪', title: 'Find merchants', detail: 'Discover participating local businesses', route: '/search', tone: 'purple' },
  { icon: '🔔', title: 'Price alerts', detail: 'Stay informed as this feature develops', route: '/profile', tone: 'gold' },
] as const;

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 8 }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.brandLockup}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>₦</Text></View>
            <View style={styles.brandCopy}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={styles.brand}>PRICEWATCH <Text style={styles.brandAccent}>AFRICA</Text></Text>
              <Text style={styles.tagline}>MARKET PRICE INTELLIGENCE</Text>
            </View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Open account" style={styles.accountButton} onPress={() => router.push('/profile')}>
            <Text style={styles.accountIcon}>◎</Text>
          </Pressable>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View style={styles.livePill}><View style={styles.pillDot} /><Text style={styles.pillText}>PRICE TRANSPARENCY FOR ALL</Text></View>
            <Text style={styles.heroEyebrow}>SMARTER BUYING STARTS HERE</Text>
          </View>
          <Text style={styles.heroTitle}>Know the price{ '\n' }before you buy.</Text>
          <Text style={styles.heroBody}>Compare essential-goods prices across markets, track changes and make better-informed decisions.</Text>
          <Pressable accessibilityRole="button" style={styles.heroButton} onPress={() => router.push('/search')}>
            <Text style={styles.heroButtonText}>Explore market prices  →</Text>
          </Pressable>
          <View style={styles.heroArt} pointerEvents="none">
            <View style={styles.orbitOne} />
            <View style={styles.orbitTwo} />
            <View style={styles.basket}><Text style={styles.basketEmoji}>🛒</Text></View>
            <View style={styles.artTag}><Text style={styles.artTagText}>PRICE CLARITY</Text></View>
          </View>
          <View style={styles.heroGoldLine} />
        </View>

        <View style={styles.sectionHeading}>
          <View><Text style={styles.sectionTitle}>Explore PRICEWATCH</Text><Text style={styles.sectionSub}>Tools for smarter market decisions</Text></View>
          <View style={styles.sectionAccent} />
        </View>

        <View style={styles.featureGrid}>
          {features.map((item) => (
            <Pressable key={item.title} accessibilityRole="button" style={styles.featureCard} onPress={() => router.push(item.route as never)}>
              <View style={[styles.featureIcon, item.tone === 'green' ? styles.iconGreen : item.tone === 'purple' ? styles.iconPurple : styles.iconGold]}>
                <Text style={styles.featureEmoji}>{item.icon}</Text>
              </View>
              <Text style={styles.featureTitle}>{item.title}</Text>
              <Text style={styles.featureDetail}>{item.detail}</Text>
              <Text style={styles.featureArrow}>Explore  →</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.regionPanel}>
          <View style={styles.regionCopy}>
            <Text style={styles.regionEyebrow}>OUR PILOT REGION</Text>
            <Text style={styles.regionTitle}>Starting with Benue</Text>
            <Text style={styles.regionBody}>Building a clearer picture of market prices, one community at a time.</Text>
            <Pressable onPress={() => router.push('/search')}><Text style={styles.regionLink}>Explore markets  →</Text></Pressable>
          </View>
          <View style={styles.regionGraphic}><Text style={styles.regionMap}>⌖</Text><Text style={styles.regionLabel}>BENUE{ '\n' }STATE</Text></View>
          <View style={styles.regionRule} />
        </View>

        <View style={styles.trustNote}>
          <Text style={styles.trustIcon}>✓</Text>
          <View style={styles.trustCopy}><Text style={styles.trustTitle}>Evidence before estimates</Text><Text style={styles.trustBody}>Market prices will only appear when supported by submitted observations, with their source, location and date.</Text></View>
        </View>

        <Text style={styles.footer}>PRICEWATCH AFRICA  ·  KNOW THE PRICE BEFORE YOU BUY</Text>
      </ScrollView>

      <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 5) }]}>
        <View style={styles.navItem}><Text style={styles.navActiveIcon}>⌂</Text><Text style={styles.navActiveLabel}>Home</Text></View>
        <Pressable style={styles.navItem} onPress={() => router.push('/search')}><Text style={styles.navIcon}>⌕</Text><Text style={styles.navLabel}>Markets</Text></Pressable>
        <Pressable style={styles.navItem} onPress={() => router.push('/report')}><Text style={styles.navIcon}>＋</Text><Text style={styles.navLabel}>Report</Text></Pressable>
        <Pressable style={styles.navItem} onPress={() => router.push('/verification')}><Text style={styles.navIcon}>◷</Text><Text style={styles.navLabel}>Updates</Text></Pressable>
        <Pressable style={styles.navItem} onPress={() => router.push('/profile')}><Text style={styles.navIcon}>○</Text><Text style={styles.navLabel}>Account</Text></Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingHorizontal: 18, paddingBottom: 24, gap: 20 },
  header: { minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  brandLockup: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandCopy: { flex: 1, minWidth: 0 },
  brandMark: { width: 39, height: 39, borderRadius: 13, backgroundColor: theme.colors.greenDark, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: theme.colors.gold },
  brandMarkText: { color: '#FFFFFF', fontSize: 23, fontWeight: '900' },
  brand: { color: theme.colors.ink, fontSize: 16, fontWeight: '900', letterSpacing: 0.2 },
  brandAccent: { color: theme.colors.green },
  tagline: { color: theme.colors.muted, fontSize: 8, fontWeight: '800', letterSpacing: 1.35, marginTop: 3 },
  accountButton: { width: 40, height: 40, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center' },
  accountIcon: { color: theme.colors.greenDark, fontSize: 25, fontWeight: '700' },
  hero: { minHeight: 300, borderRadius: 24, backgroundColor: theme.colors.greenDark, padding: 21, overflow: 'hidden', justifyContent: 'flex-start' },
  heroTop: { zIndex: 2, gap: 15, alignItems: 'flex-start' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,0.13)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7 },
  pillDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: '#E9BD59' },
  pillText: { color: '#F5E7C7', fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  heroEyebrow: { color: '#D9E9DE', fontSize: 9, fontWeight: '800', letterSpacing: 1.6, marginTop: 3 },
  heroTitle: { color: '#FFFFFF', fontSize: 34, lineHeight: 38, fontWeight: '900', marginTop: 12, maxWidth: '82%', zIndex: 2 },
  heroBody: { color: '#DCEBE1', fontSize: 12, lineHeight: 18, marginTop: 9, maxWidth: '78%', zIndex: 2 },
  heroButton: { backgroundColor: '#FFFFFF', borderRadius: 11, paddingHorizontal: 14, paddingVertical: 12, alignSelf: 'flex-start', marginTop: 17, zIndex: 3 },
  heroButtonText: { color: theme.colors.greenDark, fontSize: 11, fontWeight: '900' },
  heroArt: { position: 'absolute', right: -21, bottom: 8, width: 155, height: 155, alignItems: 'center', justifyContent: 'center' },
  orbitOne: { position: 'absolute', width: 150, height: 150, borderRadius: 80, borderWidth: 1, borderColor: 'rgba(255,255,255,0.17)' },
  orbitTwo: { position: 'absolute', width: 112, height: 112, borderRadius: 60, borderWidth: 1, borderColor: 'rgba(214,155,45,0.55)' },
  basket: { width: 73, height: 73, borderRadius: 24, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  basketEmoji: { fontSize: 37 },
  artTag: { position: 'absolute', bottom: 13, right: 28, backgroundColor: theme.colors.gold, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6, transform: [{ rotate: '-5deg' }] },
  artTagText: { color: '#30230B', fontSize: 7, fontWeight: '900', letterSpacing: 0.7 },
  heroGoldLine: { position: 'absolute', left: 0, bottom: 0, height: 4, width: '42%', backgroundColor: theme.colors.gold },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: theme.colors.ink, fontSize: 18, fontWeight: '900' },
  sectionSub: { color: theme.colors.muted, fontSize: 11, marginTop: 4 },
  sectionAccent: { width: 34, height: 4, borderRadius: 4, backgroundColor: theme.colors.purple },
  featureGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  featureCard: { width: '48.5%', minHeight: 150, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: theme.colors.border, borderRadius: 17, padding: 13, justifyContent: 'flex-start' },
  featureIcon: { width: 37, height: 37, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  iconGreen: { backgroundColor: theme.colors.greenSoft },
  iconPurple: { backgroundColor: theme.colors.purpleSoft },
  iconGold: { backgroundColor: '#FBF2DF' },
  featureEmoji: { fontSize: 19 },
  featureTitle: { color: theme.colors.ink, fontSize: 12, fontWeight: '900' },
  featureDetail: { color: theme.colors.muted, fontSize: 10, lineHeight: 15, marginTop: 5, minHeight: 30 },
  featureArrow: { color: theme.colors.purple, fontSize: 9, fontWeight: '900', marginTop: 8 },
  regionPanel: { backgroundColor: theme.colors.purple, borderRadius: 19, padding: 17, minHeight: 156, overflow: 'hidden', flexDirection: 'row', justifyContent: 'space-between' },
  regionCopy: { flex: 1, zIndex: 2, paddingRight: 5 },
  regionEyebrow: { color: '#E5D5F2', fontSize: 8, fontWeight: '900', letterSpacing: 1.4 },
  regionTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', marginTop: 8 },
  regionBody: { color: '#EDE3F5', fontSize: 10, lineHeight: 15, marginTop: 6, maxWidth: 205 },
  regionLink: { color: '#F5D58D', fontSize: 10, fontWeight: '900', marginTop: 11 },
  regionGraphic: { width: 92, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.10)', borderRadius: 16, marginLeft: 6 },
  regionMap: { color: '#F5D58D', fontSize: 57, lineHeight: 64 },
  regionLabel: { color: '#FFFFFF', textAlign: 'center', fontSize: 8, lineHeight: 11, fontWeight: '900', letterSpacing: 1.2 },
  regionRule: { position: 'absolute', left: 0, bottom: 0, height: 4, width: '35%', backgroundColor: theme.colors.gold },
  trustNote: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, padding: 14, backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: theme.colors.border },
  trustIcon: { width: 25, height: 25, overflow: 'hidden', textAlign: 'center', textAlignVertical: 'center', borderRadius: 13, color: theme.colors.greenDark, backgroundColor: theme.colors.greenSoft, fontWeight: '900' },
  trustCopy: { flex: 1 },
  trustTitle: { color: theme.colors.ink, fontSize: 11, fontWeight: '900' },
  trustBody: { color: theme.colors.muted, fontSize: 10, lineHeight: 15, marginTop: 4 },
  footer: { color: theme.colors.muted, textAlign: 'center', fontSize: 8, fontWeight: '800', letterSpacing: 0.8, marginTop: 1 },
  bottomNav: { minHeight: 64, paddingTop: 7, paddingHorizontal: 8, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: theme.colors.border },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navIcon: { color: theme.colors.muted, fontSize: 23, lineHeight: 25 },
  navActiveIcon: { color: theme.colors.green, fontSize: 24, lineHeight: 25, fontWeight: '900' },
  navLabel: { color: theme.colors.muted, fontSize: 8, fontWeight: '700' },
  navActiveLabel: { color: theme.colors.green, fontSize: 8, fontWeight: '900' },
});

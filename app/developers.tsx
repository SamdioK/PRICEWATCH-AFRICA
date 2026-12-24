import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Set each photoUrl to that member's Supabase Storage image URL when portraits are uploaded.
const team = [
  { id: 'saint-hyande-dio-samuel', name: 'Comr. Saint Hyande Dio Samuel', initials: 'HS', photoUrl: null as string | null },
  { id: 'iornenge-senater-keturah', name: 'Miss. Iornenge Senater Keturah', initials: 'IK', photoUrl: null as string | null },
  { id: 'ortserga-igbadoo-godwin', name: 'Ortserga Igbadoo Godwin', initials: 'OG', photoUrl: null as string | null },
];

export default function DevelopersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 18, paddingBottom: Math.max(insets.bottom, 24) + 20 }]}
      showsVerticalScrollIndicator={false}
    >
      <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.back}>
        <Text style={styles.backText}>‹  Back</Text>
      </Pressable>

      <View style={styles.brandLine}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>P</Text></View>
        <Text style={styles.brandName}>PRICEWATCH <Text style={styles.brandAccent}>AFRICA</Text></Text>
      </View>

      <Text style={styles.eyebrow}>THE PEOPLE BEHIND THE PLATFORM</Text>
      <Text style={styles.title}>Development team</Text>
      <Text style={styles.intro}>
        Built with a shared commitment to market transparency, useful information and better-informed decisions across Africa.
      </Text>

      <View style={styles.teamPanel}>
        <View style={styles.panelHeader}>
          <Text style={styles.panelLabel}>DEVELOPMENT & CONTRIBUTION</Text>
          <View style={styles.panelRule} />
        </View>
        {team.map((member, index) => (
          <View key={member.id} style={[styles.member, index > 0 && styles.memberBorder]}>
            <View style={styles.portraitFrame}>
              {member.photoUrl ? (
                <Image source={{ uri: member.photoUrl }} style={styles.portraitImage} accessibilityLabel={`${member.name} portrait`} />
              ) : (
                <View style={styles.portraitPlaceholder}>
                  <Text style={styles.avatarText}>{member.initials}</Text>
                  <Text style={styles.photoPending}>PHOTO</Text>
                </View>
              )}
            </View>
            <View style={styles.memberCopy}>
              <Text style={styles.memberName}>{member.name}</Text>
              <Text style={styles.memberRole}>Development team</Text>
              <Text style={styles.photoHint}>{member.photoUrl ? 'Portrait' : 'Portrait to be added'}</Text>
            </View>
            <Text style={styles.memberIndex}>0{index + 1}</Text>
          </View>
        ))}
      </View>

      <View style={styles.note}>
        <Text style={styles.noteMark}>✦</Text>
        <View style={styles.noteCopy}>
          <Text style={styles.noteTitle}>Built for clarity. Guided by evidence.</Text>
          <Text style={styles.noteBody}>
            PRICEWATCH AFRICA is committed to making market information more accessible while treating every published price with care, context and traceability.
          </Text>
        </View>
      </View>

      <Text style={styles.footer}>PRICEWATCH AFRICA  ·  KNOW THE PRICE BEFORE YOU BUY</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F6F3' },
  content: { paddingHorizontal: 22, gap: 19 },
  back: { alignSelf: 'flex-start', paddingVertical: 5, paddingRight: 16 },
  backText: { color: '#145C3B', fontSize: 14, fontWeight: '800' },
  brandLine: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 5 },
  brandMark: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#105B38', borderBottomWidth: 3, borderBottomColor: '#D69B2D', alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: '#FFFFFF', fontSize: 25, fontWeight: '900' },
  brandName: { color: '#17251D', fontSize: 16, fontWeight: '900', letterSpacing: -0.35 },
  brandAccent: { color: '#16784A' },
  eyebrow: { color: '#8B6B31', fontSize: 9, fontWeight: '900', letterSpacing: 1.6, marginTop: 15 },
  title: { color: '#17251D', fontSize: 31, lineHeight: 37, fontWeight: '900', letterSpacing: -1 },
  intro: { color: '#68766D', fontSize: 13, lineHeight: 21, marginTop: -9 },
  teamPanel: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#E1E7E1', paddingHorizontal: 16, paddingTop: 17, paddingBottom: 4 },
  panelHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 5 },
  panelLabel: { color: '#8A6AB0', fontSize: 8, fontWeight: '900', letterSpacing: 1.1 },
  panelRule: { flex: 1, height: 1, backgroundColor: '#ECE7F1' },
  member: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  memberBorder: { borderTopWidth: 1, borderTopColor: '#EDF0ED' },
  portraitFrame: { width: 62, height: 68, borderRadius: 13, overflow: 'hidden', borderWidth: 1, borderColor: '#D8E8DC', backgroundColor: '#E8F3EC' },
  portraitImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  portraitPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  avatarText: { color: '#105B38', fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
  photoPending: { color: '#789083', fontSize: 7, fontWeight: '900', letterSpacing: 0.8 },
  photoHint: { color: '#A18A60', fontSize: 9, fontWeight: '700' },
  memberCopy: { flex: 1, gap: 4 },
  memberName: { color: '#1D2B22', fontSize: 13, lineHeight: 18, fontWeight: '800' },
  memberRole: { color: '#849087', fontSize: 10, fontWeight: '600' },
  memberIndex: { color: '#C5A35C', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  note: { flexDirection: 'row', gap: 12, backgroundColor: '#F0E9F7', borderRadius: 16, padding: 15, borderLeftWidth: 3, borderLeftColor: '#6416A8' },
  noteMark: { color: '#6416A8', fontSize: 21, fontWeight: '900' },
  noteCopy: { flex: 1, gap: 5 },
  noteTitle: { color: '#3D1B5C', fontSize: 12, fontWeight: '900' },
  noteBody: { color: '#675475', fontSize: 11, lineHeight: 17 },
  footer: { color: '#87938B', textAlign: 'center', fontSize: 8, fontWeight: '800', letterSpacing: 0.7, marginTop: 8 },
});

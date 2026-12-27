import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { theme } from '@/constants/theme';
import { isSpecificCatalogueVariant } from '@/lib/catalogue';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type Variant = { id: string; variant_name: string; pack_quantity: number; pack_unit: string; attributes: Record<string, unknown> | null };
type Product = { id: string; name: string; product_variants: Variant[] };
type Market = { id: string; name: string; settlements: { name: string; local_governments: { name: string; states: { name: string } } } };
type Choice = { id: string; label: string; detail: string };

export default function ReportScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ stateId?: string; lgaId?: string }>();
  const [products, setProducts] = useState<Product[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [variantId, setVariantId] = useState('');
  const [marketId, setMarketId] = useState('');
  const [price, setPrice] = useState('');
  const [priceType, setPriceType] = useState<'asking' | 'transaction'>('asking');
  const [seller, setSeller] = useState('');
  const [notes, setNotes] = useState('');
  const [evidence, setEvidence] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [picker, setPicker] = useState<'product' | 'brand' | 'variant' | 'market' | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadOptions() {
      if (!supabase) { setLoading(false); return; }
      const [{ data: authData }, variantsResult, marketsResult] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from('products').select('id,name,product_variants!inner(id,variant_name,pack_quantity,pack_unit,attributes,is_active)').eq('is_active', true).eq('product_variants.is_active', true).order('name'),
        (() => { let q = supabase.from('markets').select('id,name,settlements!inner(name,local_governments!inner(id,name,state_id,states!inner(name)))').eq('is_active', true).order('name'); if (params.stateId) q = q.eq('settlements.local_governments.state_id', params.stateId); if (params.lgaId) q = q.eq('settlements.local_governments.id', params.lgaId); return q; })(),
      ]);
      if (!active) return;
      setUserId(authData.user?.id ?? null);
      if (variantsResult.error) setError(variantsResult.error.message);
      else setProducts((variantsResult.data ?? []) as unknown as Product[]);
      if (marketsResult.error) setError((current) => current ? current + '\n' + marketsResult.error!.message : marketsResult.error!.message);
      else setMarkets((marketsResult.data ?? []) as unknown as Market[]);
      setLoading(false);
    }
    loadOptions();
    return () => { active = false; };
  }, []);

  const selectedProduct = products.find((item) => item.id === selectedProductId);
  const productVariants = (selectedProduct?.product_variants ?? []).filter(isSpecificCatalogueVariant);
  const brandOptions = [...new Set(productVariants.map(v => v.attributes?.brand ?? v.attributes?.variety).filter((v): v is string => typeof v === 'string' && !!v))].sort();
  const getBrandLabel = (brand: string) => String(productVariants.find(v => (v.attributes?.brand ?? v.attributes?.variety) === brand)?.attributes?.brand_label ?? brand);
  const selectedBrandLabel = selectedBrand ? getBrandLabel(selectedBrand) : '';
  const sizeOptions = brandOptions.length ? productVariants.filter(v => (v.attributes?.brand ?? v.attributes?.variety) === selectedBrand) : productVariants;
  const selectedVariant = productVariants.find((item) => item.id === variantId);
  const selectedMarket = markets.find((item) => item.id === marketId);
  const choices: Choice[] = picker === 'product'
    ? products.map(item => ({ id: item.id, label: item.name, detail: `${item.product_variants.filter(isSpecificCatalogueVariant).length} verified pack options` }))
    : picker === 'brand'
      ? brandOptions.map(brand => ({ id: brand, label: getBrandLabel(brand), detail: `Choose ${getBrandLabel(brand)}` }))
      : picker === 'variant'
        ? sizeOptions.map(item => ({ id: item.id, label: brandOptions.length ? item.variant_name.replace(String(item.attributes?.brand ?? item.attributes?.variety) + ' — ', '') : item.variant_name, detail: `${item.pack_quantity} ${item.pack_unit}` }))
        : markets.map((item) => ({ id: item.id, label: item.name, detail: `${item.settlements.name}, ${item.settlements.local_governments.name}, ${item.settlements.local_governments.states.name}` }));

  async function chooseEvidence() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo permission needed', 'Allow photo-library access to attach evidence to your price report.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.75 });
    if (!result.canceled && result.assets[0]) setEvidence(result.assets[0]);
  }

  async function submit() {
    if (!supabase || !isSupabaseConfigured) {
      Alert.alert('Connection not configured', 'This app build needs the PRICEWATCH Supabase URL and publishable key before reports can be submitted.');
      return;
    }
    if (!userId) {
      Alert.alert('Sign in required', 'Please sign in before submitting a market price report.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign in', onPress: () => router.push('/auth') },
      ]);
      return;
    }
    const amount = Number(price.replace(/,/g, '').trim());
    if (!selectedProductId || !variantId || !marketId) {
      Alert.alert('Select product and market', 'Choose the primary product, its brand/variety when available, its exact size/pack, and the market where you observed the price.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Check the price', 'Enter a valid price greater than zero.');
      return;
    }

    setSaving(true);
    setError('');
    let evidencePath: string | null = null;
    try {
      if (evidence) {
        const fileResponse = await fetch(evidence.uri);
        if (!fileResponse.ok) throw new Error('The selected evidence photo could not be read from this device.');
        const fileBuffer = await fileResponse.arrayBuffer();
        const extension = (evidence.mimeType?.split('/')[1] || evidence.fileName?.split('.').pop() || 'jpg').toLowerCase().replace('jpeg', 'jpg');
        evidencePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
        const { error: uploadError } = await supabase.storage.from('price-report-evidence').upload(evidencePath, fileBuffer, {
          contentType: evidence.mimeType || 'image/jpeg',
          upsert: false,
        });
        if (uploadError) throw uploadError;
      }

      const { error: insertError } = await supabase.from('price_reports').insert({
        submitted_by: userId,
        market_id: marketId,
        product_variant_id: variantId,
        price_amount: amount,
        currency_code: 'NGN',
        price_type: priceType,
        observed_at: new Date().toISOString(),
        seller_label: seller.trim() || null,
        notes: notes.trim() || null,
        evidence_path: evidencePath,
        status: 'pending',
      });
      if (insertError) throw insertError;

      Alert.alert('Report submitted', 'Your report has been saved to PRICEWATCH and is awaiting review. It will not appear as a published market price until approved.');
      setPrice('');
      setSeller('');
      setNotes('');
      setEvidence(null);
    } catch (caught) {
      if (evidencePath) {
        await supabase.storage.from('price-report-evidence').remove([evidencePath]);
      }
      const message = caught instanceof Error ? caught.message : 'An unexpected error occurred.';
      setError(message);
      Alert.alert('Submission not completed', `Your report was not confirmed as saved. ${message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={s.page}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={s.title}>Report a market price</Text>
        <Text style={s.copy}>Submit a price you personally observed. Reports are stored securely and remain unpublished until reviewed.</Text>

        {!isSupabaseConfigured ? <View style={s.notice}><Text style={s.noticeTitle}>Supabase connection required</Text><Text style={s.copy}>Set the project URL and publishable key in the build environment before using report submission.</Text></View>
        : loading ? <View style={s.loading}><ActivityIndicator color={theme.colors.green} /><Text style={s.copy}>Loading products and markets from PRICEWATCH…</Text></View>
        : <>
          {!userId && <View style={s.notice}><Text style={s.noticeTitle}>Sign in to submit a report</Text><Text style={s.copy}>Your report must be associated with your PRICEWATCH account.</Text><Pressable style={s.secondaryButton} onPress={() => router.push('/auth')}><Text style={s.secondaryText}>Sign in or create account</Text></Pressable></View>}
          <View style={s.field}>
            <Text style={s.label}>Primary product</Text>
            <Pressable style={s.select} onPress={() => setPicker('product')} disabled={!products.length}>
              <Text style={selectedProduct ? s.selectValue : s.placeholder}>{selectedProduct?.name ?? (products.length ? 'Choose a product' : 'Product catalogue is not populated yet')}</Text><Text style={s.chevron}>⌄</Text>
            </Pressable>
          </View>
          {!!selectedProduct && !!brandOptions.length && <View style={s.field}>
            <Text style={s.label}>Brand or variety</Text>
            <Pressable style={s.select} onPress={() => setPicker('brand')}><Text style={selectedBrand ? s.selectValue : s.placeholder}>{selectedBrandLabel || 'Choose a brand or variety'}</Text><Text style={s.chevron}>⌄</Text></Pressable>
          </View>}
          {!!selectedProduct && <View style={s.field}>
            <Text style={s.label}>Size / pack</Text>
            <Pressable style={s.select} onPress={() => setPicker('variant')} disabled={brandOptions.length > 0 && !selectedBrand}>
              <Text style={selectedVariant ? s.selectValue : s.placeholder}>{selectedVariant ? selectedVariant.variant_name.replace((String(selectedVariant.attributes?.brand ?? selectedVariant.attributes?.variety ?? '') + ' — '), '') : 'Choose the exact size or pack'}</Text><Text style={s.chevron}>⌄</Text>
            </Pressable>
          </View>}
          <View style={s.field}>
            <Text style={s.label}>Market where observed</Text>
            <Pressable style={s.select} onPress={() => setPicker('market')} disabled={!markets.length}>
              <Text style={selectedMarket ? s.selectValue : s.placeholder}>{selectedMarket ? `${selectedMarket.name}, ${selectedMarket.settlements.name}` : markets.length ? 'Choose a market' : 'No active markets have been configured yet'}</Text><Text style={s.chevron}>⌄</Text>
            </Pressable>
          </View>
          {(!products.length || !markets.length) && <View style={s.notice}><Text style={s.noticeTitle}>Reporting setup is incomplete</Text><Text style={s.copy}>The database currently has no active catalogue products or market locations. An administrator must configure these records before reports can be submitted. We have not inserted sample prices or invented market names.</Text></View>}
          <View style={s.field}>
            <Text style={s.label}>Observed price (₦)</Text>
            <TextInput value={price} onChangeText={setPrice} placeholder="Enter the amount" placeholderTextColor={theme.colors.muted} keyboardType="decimal-pad" style={s.input} />
          </View>
          <View style={s.field}>
            <Text style={s.label}>Price type</Text>
            <View style={s.segment}>
              <Pressable onPress={() => setPriceType('asking')} style={[s.segmentItem, priceType === 'asking' && s.segmentActive]}><Text style={[s.segmentText, priceType === 'asking' && s.segmentTextActive]}>Asking price</Text></Pressable>
              <Pressable onPress={() => setPriceType('transaction')} style={[s.segmentItem, priceType === 'transaction' && s.segmentActive]}><Text style={[s.segmentText, priceType === 'transaction' && s.segmentTextActive]}>Paid price</Text></Pressable>
            </View>
          </View>
          <View style={s.field}>
            <Text style={s.label}>Seller or shop name (optional)</Text>
            <TextInput value={seller} onChangeText={setSeller} placeholder="Name shown by the seller" placeholderTextColor={theme.colors.muted} style={s.input} />
          </View>
          <View style={s.field}>
            <Text style={s.label}>Additional details (optional)</Text>
            <TextInput value={notes} onChangeText={setNotes} placeholder="Condition, quality, quantity details…" placeholderTextColor={theme.colors.muted} style={[s.input, s.notes]} multiline />
          </View>
          <View style={s.evidence}>
            <Text style={s.label}>Supporting photo evidence (optional)</Text>
            {evidence ? <View style={s.photoRow}><Image source={{ uri: evidence.uri }} style={s.photo} /><View style={{ flex: 1 }}><Text style={s.photoName} numberOfLines={2}>{evidence.fileName || 'Selected evidence photo'}</Text><Pressable onPress={() => setEvidence(null)}><Text style={s.removePhoto}>Remove photo</Text></Pressable></View></View>
            : <Pressable style={s.secondaryButton} onPress={chooseEvidence}><Text style={s.secondaryText}>＋ Attach a photo</Text></Pressable>}
            <Text style={s.copy}>Images are uploaded to private PRICEWATCH storage, not kept as the source of truth on this device.</Text>
          </View>
          {!!error && <Text style={s.error}>{error}</Text>}
          <Pressable disabled={saving || !products.length || !markets.length} style={[s.button, (saving || !products.length || !markets.length) && s.buttonDisabled]} onPress={submit}>
            {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.buttonText}>Submit price report</Text>}
          </Pressable>
        </>}
      </ScrollView>

      <Modal visible={picker !== null} transparent animationType="slide" onRequestClose={() => setPicker(null)}>
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}><Text style={s.modalTitle}>{picker === 'product' ? 'Choose primary product' : picker === 'brand' ? 'Choose brand or variety' : picker === 'variant' ? 'Choose size / pack' : 'Choose market'}</Text><Pressable onPress={() => setPicker(null)}><Text style={s.close}>Close</Text></Pressable></View>
            <ScrollView>
              {choices.map((choice) => <Pressable key={choice.id} style={s.choice} onPress={() => {
                if (picker === 'product') {
                  const product = products.find(item => item.id === choice.id);
                  setSelectedProductId(choice.id); setSelectedBrand(''); setVariantId('');
                  const brands = [...new Set((product?.product_variants ?? []).map(v => (v.attributes?.brand ?? v.attributes?.variety)).filter((v): v is string => typeof v === 'string' && !!v))];
                  setPicker(brands.length ? 'brand' : 'variant');
                } else if (picker === 'brand') { setSelectedBrand(choice.id); setVariantId(''); setPicker('variant'); }
                else if (picker === 'variant') { setVariantId(choice.id); setPicker(null); }
                else { setMarketId(choice.id); setPicker(null); }
              }}><Text style={s.choiceTitle}>{choice.label}</Text><Text style={s.choiceDetail}>{choice.detail}</Text></Pressable>)}
              {!choices.length && <Text style={s.copy}>No options are available yet.</Text>}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: 20, paddingTop: 22, paddingBottom: 34, gap: 16 },
  title: { fontSize: 26, fontWeight: '900', color: theme.colors.ink },
  copy: { fontSize: 13, lineHeight: 20, color: theme.colors.muted },
  field: { gap: 7 },
  label: { fontSize: 13, fontWeight: '800', color: theme.colors.ink },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: theme.colors.border, borderRadius: 13, padding: 14, color: theme.colors.ink },
  notes: { minHeight: 84, textAlignVertical: 'top' },
  select: { minHeight: 50, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: theme.colors.border, borderRadius: 13, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  selectValue: { flex: 1, color: theme.colors.ink, fontSize: 13 },
  placeholder: { flex: 1, color: theme.colors.muted, fontSize: 13 },
  chevron: { color: theme.colors.greenDark, fontSize: 19 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 12, backgroundColor: '#E9EEE9', gap: 4 },
  segmentItem: { flex: 1, padding: 11, borderRadius: 9, alignItems: 'center' },
  segmentActive: { backgroundColor: theme.colors.greenDark },
  segmentText: { color: theme.colors.muted, fontWeight: '800', fontSize: 12 },
  segmentTextActive: { color: '#FFFFFF' },
  evidence: { backgroundColor: theme.colors.greenSoft, padding: 15, borderRadius: 14, gap: 9 },
  secondaryButton: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: 15, paddingVertical: 11, borderRadius: 10 },
  secondaryText: { color: theme.colors.greenDark, fontWeight: '900', fontSize: 12 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { width: 70, height: 70, borderRadius: 10, backgroundColor: '#FFFFFF' },
  photoName: { color: theme.colors.ink, fontSize: 12, fontWeight: '700' },
  removePhoto: { color: '#A12626', fontSize: 11, fontWeight: '800', marginTop: 7 },
  notice: { backgroundColor: '#FFF7E8', borderColor: '#E9D6A8', borderWidth: 1, padding: 14, borderRadius: 13, gap: 7 },
  noticeTitle: { color: theme.colors.ink, fontWeight: '900', fontSize: 13 },
  loading: { padding: 22, alignItems: 'center', gap: 10 },
  button: { backgroundColor: theme.colors.greenDark, padding: 16, borderRadius: 14, alignItems: 'center' },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: '#FFFFFF', fontWeight: '900' },
  error: { color: '#B42318', fontSize: 12, lineHeight: 18 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: { maxHeight: '75%', backgroundColor: theme.colors.background, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18, paddingBottom: 28 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 14 },
  modalTitle: { color: theme.colors.ink, fontSize: 17, fontWeight: '900' },
  close: { color: theme.colors.purple, fontWeight: '800' },
  choice: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: theme.colors.border, gap: 4 },
  choiceTitle: { color: theme.colors.ink, fontWeight: '800', fontSize: 14 },
  choiceDetail: { color: theme.colors.muted, fontSize: 12 },
});

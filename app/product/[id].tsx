import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { supabase } from '@/lib/supabase';
import { theme } from '@/constants/theme';
import { isSpecificCatalogueVariant } from '@/lib/catalogue';

type Variant = {
  id: string;
  variant_name: string;
  pack_quantity: number;
  pack_unit: string;
  attributes: Record<string, unknown> | null;
  image_url: string | null;
};
type Product = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  product_categories: { name: string; image_url: string | null };
  product_variants: Variant[];
};
type Offer = {
  id: string;
  price_amount: number;
  currency_code: string;
  availability_status: string;
  merchant_profiles: { business_name: string; contact_phone: string | null; address: string | null; verification_status: string } | null;
};

function money(amount: number, currency: string) {
  try { return new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount); }
  catch { return currency + ' ' + Number(amount).toLocaleString('en-NG'); }
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [brandKey, setBrandKey] = useState('');
  const [variantId, setVariantId] = useState('');
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [offersLoading, setOffersLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    void (async () => {
      if (!supabase || !id) { setError('The live catalogue connection is unavailable.'); setLoading(false); return; }
      const { data, error: loadError } = await supabase.from('products')
        .select('id,name,description,image_url,product_categories(name,image_url),product_variants(id,variant_name,pack_quantity,pack_unit,attributes,image_url)')
        .eq('id', id).eq('is_active', true).single();
      if (!alive) return;
      if (loadError) setError(loadError.message);
      else setProduct(data as unknown as Product);
      setLoading(false);
    })();
    return () => { alive = false; };
  }, [id]);

  const variants = useMemo(() => (product?.product_variants ?? []).filter(isSpecificCatalogueVariant), [product]);
  const brands = useMemo(() => {
    const map = new Map<string, { key: string; label: string; image: string | null }>();
    variants.forEach(v => {
      const key = String(v.attributes?.brand ?? v.attributes?.variety ?? '');
      if (!key) return;
      if (!map.has(key)) map.set(key, { key, label: String(v.attributes?.brand_label ?? key), image: v.image_url });
    });
    return [...map.values()].sort((a,b) => a.label.localeCompare(b.label));
  }, [variants]);
  const sizeOptions = useMemo(() => brands.length
    ? variants.filter(v => String(v.attributes?.brand ?? v.attributes?.variety ?? '') === brandKey)
    : variants, [variants, brands.length, brandKey]);
  const selectedVariant = variants.find(v => v.id === variantId) ?? null;
  const selectedBrand = brands.find(b => b.key === brandKey) ?? null;
  const heroImage = selectedVariant?.image_url || selectedBrand?.image || product?.image_url || null;

  const chooseVariant = async (variant: Variant) => {
    setVariantId(variant.id);
    setOffers([]);
    if (!supabase) return;
    setOffersLoading(true);
    const { data, error: offerError } = await supabase.from('merchant_listings')
      .select('id,price_amount,currency_code,availability_status,merchant_profiles!inner(business_name,contact_phone,address,verification_status)')
      .eq('product_variant_id', variant.id)
      .eq('listing_status', 'published')
      .eq('availability_status', 'available')
      .order('price_amount', { ascending: true });
    if (offerError) setError(offerError.message);
    else setOffers((data ?? []) as unknown as Offer[]);
    setOffersLoading(false);
  };

  if (loading) return <View style={s.state}><ActivityIndicator color={theme.colors.green} /><Text style={s.copy}>Loading product details…</Text></View>;
  if (!product) return <View style={s.page}><Pressable onPress={() => router.back()}><Text style={s.back}>← Back</Text></Pressable><Text style={s.error}>{error || 'This product is not available.'}</Text></View>;

  return (
    <View style={s.page}>
      <ScrollView contentContainerStyle={s.content}>
        <Pressable onPress={() => router.back()} style={s.backRow}><Feather name="arrow-left" size={18} color="#105B38" /><Text style={s.back}>Back to catalogue</Text></Pressable>
        <View style={s.hero}>
          {heroImage ? <Image source={{ uri: heroImage }} style={s.heroImage} resizeMode="contain" /> : <View style={s.imageFallback}><Feather name="shopping-bag" size={42} color="#16784A" /></View>}
        </View>
        <Text style={s.category}>{product.product_categories?.name}</Text>
        <Text style={s.title}>{product.name}</Text>
        {!!product.description && <Text style={s.copy}>{product.description}</Text>}

        {!!brands.length && <>
          <View style={s.sectionHead}><Text style={s.sectionTitle}>Choose a brand or variety</Text><Text style={s.step}>STEP 1</Text></View>
          <View style={s.brandGrid}>
            {brands.map(brand => <Pressable key={brand.key} onPress={() => { setBrandKey(brand.key); setVariantId(''); setOffers([]); }} style={[s.brandCard, brandKey === brand.key && s.brandCardActive]}>
              {brand.image ? <Image source={{ uri: brand.image }} style={s.brandImage} resizeMode="contain" /> : <View style={s.brandImageFallback}><Feather name="tag" size={20} color="#6416A8" /></View>}
              <Text style={[s.brandName, brandKey === brand.key && s.activeText]}>{brand.label}</Text>
              {brandKey === brand.key && <Feather name="check-circle" size={15} color="#16784A" />}
            </Pressable>)}
          </View>
        </>}

        <View style={s.sectionHead}><Text style={s.sectionTitle}>Choose size / pack</Text><Text style={s.step}>{brands.length ? 'STEP 2' : 'STEP 1'}</Text></View>
        {brands.length > 0 && !brandKey
          ? <Text style={s.hint}>Select a brand above to see its available sizes.</Text>
          : sizeOptions.length ? <View style={s.sizeList}>
            {sizeOptions.map(variant => {
              const sizeLabel = variant.variant_name.replace(String(variant.attributes?.brand ?? variant.attributes?.variety ?? '') + ' — ', '');
              return <Pressable key={variant.id} onPress={() => void chooseVariant(variant)} style={[s.sizeOption, variantId === variant.id && s.sizeOptionActive]}>
                <View><Text style={[s.sizeName, variantId === variant.id && s.activeText]}>{sizeLabel}</Text><Text style={s.sizeMeta}>{variant.pack_quantity} {variant.pack_unit}</Text></View>
                <Feather name={variantId === variant.id ? 'check-circle' : 'circle'} size={18} color={variantId === variant.id ? '#16784A' : '#AAB5AC'} />
              </Pressable>;
            })}
          </View> : <View style={s.empty}><Feather name="info" size={22} color="#8B6B31" /><Text style={s.emptyTitle}>Exact brand and pack details are being verified</Text><Text style={s.hint}>We are not showing generic size labels as real products. This item will become selectable for price reporting and seller listings when its physical pack details are confirmed.</Text></View>}

        {!!selectedVariant && <>
          <View style={s.sectionHead}><Text style={s.sectionTitle}>Available sellers</Text><Text style={s.step}>STEP 3</Text></View>
          {offersLoading ? <View style={s.loadingRow}><ActivityIndicator color="#16784A" /><Text style={s.hint}>Checking registered shop listings…</Text></View>
          : offers.length ? offers.map(offer => <View key={offer.id} style={s.offerCard}>
            <View style={s.offerTop}><View style={{ flex: 1 }}><Text style={s.seller}>{offer.merchant_profiles?.business_name || 'Registered merchant'}</Text><Text style={s.sellerMeta}>{offer.merchant_profiles?.verification_status === 'verified' ? 'Verified merchant' : 'Merchant listing'}{offer.merchant_profiles?.address ? ' · ' + offer.merchant_profiles.address : ''}</Text></View><Text style={s.price}>{money(Number(offer.price_amount), offer.currency_code)}</Text></View>
            {offer.merchant_profiles?.contact_phone ? <Pressable style={s.buyButton} onPress={() => void Linking.openURL('tel:' + offer.merchant_profiles?.contact_phone)}><Feather name="phone" size={15} color="#FFFFFF" /><Text style={s.buyText}>Contact seller to purchase</Text></Pressable> : <Text style={s.hint}>Seller contact details have not been provided.</Text>}
          </View>)
          : <View style={s.empty}><Feather name="shopping-bag" size={22} color="#8B6B31" /><Text style={s.emptyTitle}>No live seller offers for this size yet</Text><Text style={s.hint}>This exact size is in the catalogue, but no merchant has published an available listing. PRICEWATCH will not invent a price or stock status.</Text></View>}
        </>}
        {!!error && <Text style={s.error}>{error}</Text>}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F4F6F3' },
  content: { padding: 18, paddingBottom: 34, gap: 12 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  back: { color: '#105B38', fontSize: 12, fontWeight: '800' },
  hero: { height: 220, backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: '#E1E7E1', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  heroImage: { width: '100%', height: '100%' },
  imageFallback: { width: 78, height: 78, borderRadius: 24, backgroundColor: '#E8F3EC', alignItems: 'center', justifyContent: 'center' },
  category: { color: '#8B6B31', fontSize: 10, fontWeight: '900', letterSpacing: 0.8 },
  title: { color: '#17251D', fontSize: 25, fontWeight: '900' },
  copy: { color: '#78847B', fontSize: 12, lineHeight: 18 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  sectionTitle: { color: '#17251D', fontSize: 15, fontWeight: '900' },
  step: { color: '#6416A8', fontSize: 9, fontWeight: '900', letterSpacing: 0.8 },
  brandGrid: { gap: 8 },
  brandCard: { minHeight: 66, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E7E1', borderRadius: 13, padding: 9, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandCardActive: { borderColor: '#16784A', backgroundColor: '#EAF4ED' },
  brandImage: { width: 54, height: 46, backgroundColor: '#FFFFFF', borderRadius: 8 },
  brandImageFallback: { width: 46, height: 46, borderRadius: 10, backgroundColor: '#F1EAF7', alignItems: 'center', justifyContent: 'center' },
  brandName: { flex: 1, color: '#26362C', fontSize: 12, fontWeight: '900' },
  activeText: { color: '#105B38' },
  sizeList: { gap: 7 },
  sizeOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 13, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E7E1' },
  sizeOptionActive: { borderColor: '#16784A', backgroundColor: '#EAF4ED' },
  sizeName: { color: '#26362C', fontSize: 12, fontWeight: '800' },
  sizeMeta: { color: '#78847B', fontSize: 10, marginTop: 3 },
  hint: { color: '#78847B', fontSize: 11, lineHeight: 17 },
  offerCard: { padding: 13, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E7E1', gap: 11 },
  offerTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  seller: { color: '#17251D', fontSize: 13, fontWeight: '900' },
  sellerMeta: { color: '#78847B', fontSize: 10, marginTop: 4, lineHeight: 15 },
  price: { color: '#105B38', fontSize: 15, fontWeight: '900' },
  buyButton: { minHeight: 42, borderRadius: 11, backgroundColor: '#105B38', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buyText: { color: '#FFFFFF', fontSize: 11, fontWeight: '900' },
  empty: { padding: 16, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E7E1', alignItems: 'center', gap: 8 },
  emptyTitle: { color: '#17251D', fontSize: 13, fontWeight: '900', textAlign: 'center' },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  state: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: '#F4F6F3' },
  error: { color: '#B42318', fontSize: 11, lineHeight: 16 },
});

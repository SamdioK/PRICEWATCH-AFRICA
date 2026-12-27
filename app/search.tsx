import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { theme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { isSpecificCatalogueVariant } from '@/lib/catalogue';

type Tab = 'prices' | 'products' | 'markets';
type Observation = {
  id: string; price_amount: number; currency_code: string; price_type: 'asking' | 'transaction';
  observed_at: string; verification_status: string;
  product_variants: { variant_name: string; pack_quantity: number; pack_unit: string; products: { name: string } };
  markets: { name: string; settlements: { name: string; local_governments: { name: string; states: { name: string } } } };
  price_reports?: { seller_label: string | null } | null;
};
type Product = {
  id: string; name: string; description: string | null; image_url: string | null;
  product_categories: { name: string; slug: string; image_url: string | null };
  product_variants: { id: string; variant_name: string; pack_quantity: number; pack_unit: string; attributes: Record<string, unknown> | null }[];
};
type Market = {
  id: string; name: string; address: string | null;
  settlements: { name: string; local_governments: { name: string; states: { name: string } } };
};

const verificationLabels: Record<string, string> = {
  community_corroborated: 'Community corroborated',
  reporter_verified: 'Reporter verified',
  merchant_confirmed: 'Merchant confirmed',
};

function formatPrice(amount: number, currency: string) {
  try { return new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount); }
  catch { return `${currency} ${Number(amount).toLocaleString()}`; }
}

export default function SearchScreen() {
  const params = useLocalSearchParams<{ category?: string; stateId?: string; lgaId?: string }>();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(params.category ? 'products' : 'prices');
  const [categorySlug, setCategorySlug] = useState(params.category || '');
  const [query, setQuery] = useState('');
  const [observations, setObservations] = useState<Observation[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [brandSelections, setBrandSelections] = useState<Record<string, string>>({});
  const [variantSelections, setVariantSelections] = useState<Record<string, string>>({});
  const [markets, setMarkets] = useState<Market[]>([]);
  const [productOffset, setProductOffset] = useState(0);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);
  const [loadingMoreProducts, setLoadingMoreProducts] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (refresh = false) => {
    if (!supabase) {
      setError('Supabase is not configured on this build. Connect the project URL and publishable key to load the live catalogue.');
      setLoading(false); setRefreshing(false); return;
    }
    if (refresh) setRefreshing(true); else setLoading(true);
    setError('');
    const [priceResult, productResult, marketResult] = await Promise.all([
      (() => { let q = supabase.from('price_observations').select('id,price_amount,currency_code,price_type,observed_at,verification_status,product_variants!inner(variant_name,pack_quantity,pack_unit,products!inner(name)),markets!inner(name,settlements!inner(name,local_governments!inner(id,name,state_id,states!inner(name)))),price_reports(seller_label)').eq('is_current', true).order('observed_at', { ascending: false }).limit(100); if (params.stateId) q = q.eq('markets.settlements.local_governments.state_id', params.stateId); if (params.lgaId) q = q.eq('markets.settlements.local_governments.id', params.lgaId); return q; })(),
      supabase.from('products')
        .select('id,name,description,image_url,product_categories!inner(name,slug,image_url),product_variants(id,variant_name,pack_quantity,pack_unit,attributes,image_url)', { count: 'exact' })
        .eq('is_active', true).order('name').range(0, 999),
      (() => { let q = supabase.from('markets').select('id,name,address,settlements!inner(name,local_governments!inner(id,name,state_id,states!inner(name)))').eq('is_active', true).order('name').limit(200); if (params.stateId) q = q.eq('settlements.local_governments.state_id', params.stateId); if (params.lgaId) q = q.eq('settlements.local_governments.id', params.lgaId); return q; })(),
    ]);
    const firstError = priceResult.error || productResult.error || marketResult.error;
    if (firstError) {
      setError(firstError.message);
      setObservations([]); setProducts([]); setMarkets([]);
    } else {
      setObservations((priceResult.data ?? []) as unknown as Observation[]);
      setProducts((productResult.data ?? []) as unknown as Product[]);
      setProductOffset(1000);
      setHasMoreProducts((productResult.count ?? 0) > 1000);
      setMarkets((marketResult.data ?? []) as unknown as Market[]);
    }
    setLoading(false); setRefreshing(false);
  }, [params.stateId, params.lgaId]);

  useEffect(() => { void load(); }, [load]);

  const loadMoreProducts = async () => {
    if (!supabase || loadingMoreProducts || !hasMoreProducts) return;
    setLoadingMoreProducts(true);
    const { data, count, error: pageError } = await supabase.from('products')
      .select('id,name,description,image_url,product_categories!inner(name,slug,image_url),product_variants(id,variant_name,pack_quantity,pack_unit,attributes,image_url)', { count: 'exact' })
      .eq('is_active', true).order('name').range(productOffset, productOffset + 199);
    if (pageError) setError(pageError.message);
    else {
      setProducts(previous => [...previous, ...((data ?? []) as unknown as Product[])]);
      setProductOffset(previous => previous + 200);
      setHasMoreProducts((count ?? 0) > productOffset + 200);
    }
    setLoadingMoreProducts(false);
  };

  const needle = query.trim().toLocaleLowerCase();
  const filteredPrices = useMemo(() => observations.filter((row) => {
    const m = row.markets?.settlements;
    return !needle || [row.product_variants?.products?.name,row.product_variants?.variant_name,row.markets?.name,m?.name,m?.local_governments?.name,m?.local_governments?.states?.name].filter(Boolean).join(' ').toLocaleLowerCase().includes(needle);
  }), [observations, needle]);
  const filteredProducts = useMemo(() => products.filter((p) => (!categorySlug || p.product_categories?.slug === categorySlug) && (!needle || [p.name,p.description,p.product_categories?.name,...(p.product_variants ?? []).flatMap(v => [v.variant_name,String(v.attributes?.brand_label ?? v.attributes?.brand ?? v.attributes?.variety ?? '')])].filter(Boolean).join(' ').toLocaleLowerCase().includes(needle))), [products, needle, categorySlug]);
  const filteredMarkets = useMemo(() => markets.filter((m) => !needle || [m.name,m.address,m.settlements?.name,m.settlements?.local_governments?.name,m.settlements?.local_governments?.states?.name].filter(Boolean).join(' ').toLocaleLowerCase().includes(needle)), [markets, needle]);

  return (
    <View style={s.page}>
      <Text style={s.kicker}>PRICEWATCH AFRICA · {params.lgaId ? 'LOCAL MARKET VIEW' : params.stateId ? 'STATE MARKET VIEW' : 'NATIONAL DIRECTORY'}</Text>
      <Text style={s.title}>Explore the market</Text>
      <Text style={s.copy}>Search the product catalogue, discover market locations or compare published price observations{params.lgaId ? ' in your selected local government' : params.stateId ? ' in your selected state' : ' nationwide'}.</Text>
      <View style={s.searchBox}><Text style={s.searchIcon}>⌕</Text><TextInput value={query} onChangeText={setQuery} placeholder="Search rice, beans, market, town…" placeholderTextColor="#89948C" style={s.input} returnKeyType="search" /></View>
      <View style={s.tabs}>
        {(['prices','products','markets'] as Tab[]).map((item) => (
          <Pressable key={item} onPress={() => setTab(item)} style={[s.tab, tab === item && s.tabActive]}>
            <Text style={[s.tabText, tab === item && s.tabTextActive]}>{item === 'prices' ? 'Price reports' : item === 'products' ? 'Products' : 'Markets'}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'products' && !!categorySlug && <Pressable onPress={() => setCategorySlug('')} style={s.categoryFilter}><Text style={s.categoryFilterText}>Category filter active · Clear filter ×</Text></Pressable>}
      <View style={s.resultHeading}>
        <View><Text style={s.sectionTitle}>{tab === 'prices' ? 'Published observations' : tab === 'products' ? 'Product catalogue' : 'Market directory'}</Text>
        <Text style={s.resultCount}>{tab === 'prices' ? filteredPrices.length : tab === 'products' ? filteredProducts.length : filteredMarkets.length} records</Text></View>
        <Pressable onPress={() => void load(true)}><Text style={s.refresh}>Refresh ↻</Text></Pressable>
      </View>
      {loading ? <View style={s.state}><ActivityIndicator color={theme.colors.green} /><Text style={s.copy}>Loading live PRICEWATCH data…</Text></View>
      : !!error ? <View style={s.state}><Text style={s.stateTitle}>Could not load the catalogue</Text><Text style={s.copy}>{error}</Text><Pressable onPress={() => void load()} style={s.retry}><Text style={s.retryText}>Try again</Text></Pressable></View>
      : <ScrollView style={s.list} contentContainerStyle={s.listContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={theme.colors.green} />}>
        {tab === 'prices' && (filteredPrices.length === 0 ? <View style={s.empty}>
          <View style={s.emptyIcon}><Text style={s.emptyGlyph}>₦</Text></View>
          <Text style={s.stateTitle}>{observations.length === 0 ? 'Price intelligence starts with evidence' : 'No matching observations'}</Text>
          <Text style={s.copy}>{observations.length === 0 ? 'The catalogue and market directory are ready, but no current price reports have been reviewed and published yet. We will not display estimates as market facts.' : 'Try another product, market or location.'}</Text>
          <Pressable onPress={() => setTab('products')} style={s.secondaryButton}><Text style={s.secondaryText}>Browse products</Text></Pressable>
        </View> : filteredPrices.map((row) => {
          const settlement = row.markets.settlements; const lga = settlement.local_governments; const variant = row.product_variants;
          const date = new Date(row.observed_at);
          return <View key={row.id} style={s.card}>
            <View style={s.cardTop}><Text style={s.product}>{variant.products.name}</Text><Text style={s.price}>{formatPrice(Number(row.price_amount),row.currency_code)}</Text></View>
            <Text style={s.variant}>{variant.variant_name} · {variant.pack_quantity} {variant.pack_unit}</Text>
            <Text style={s.location}>{row.markets.name} · {settlement.name}, {lga.name}, {lga.states.name}</Text>
            <View style={s.metaRow}><Text style={s.status}>{verificationLabels[row.verification_status] ?? row.verification_status.replaceAll('_',' ')}</Text><Text style={s.date}>{Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleDateString('en-GB')}</Text></View>
            <Text style={s.source}>Source: {row.price_reports?.seller_label || 'Community price report'} · {row.price_type === 'transaction' ? 'Transaction price' : 'Asking price'}</Text>
          </View>;
        }))}
        {tab === 'products' && (filteredProducts.length === 0 ? <View style={s.empty}><Text style={s.stateTitle}>No matching products</Text><Text style={s.copy}>Try a different product name or category.</Text></View> : filteredProducts.map((p) =>
          <View key={p.id} style={s.card}>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/product/[id]', params: { id: p.id } })} style={s.productHeader}>{p.image_url ? <Image source={{ uri: p.image_url }} style={s.productPhoto} resizeMode="contain" /> : <View style={s.productMark}><Text style={s.productMarkText}>◈</Text></View>}<View style={s.productHeading}><Text style={s.product}>{p.name}</Text><Text style={s.category}>{p.product_categories.name} · View brands and sizes ↗</Text></View></Pressable>
            {!!p.description && <Text style={s.description}>{p.description}</Text>}
            {(() => {
              const allVariants = (p.product_variants ?? []).filter(isSpecificCatalogueVariant);
              const branded = allVariants.filter(v => typeof (v.attributes?.brand ?? v.attributes?.variety) === 'string' && !!(v.attributes?.brand ?? v.attributes?.variety));
              const brands = [...new Set(branded.map(v => String(v.attributes?.brand ?? v.attributes?.variety)))].sort();
              const selectedBrand = brandSelections[p.id] ?? '';
              const sizeOptions = brands.length ? (selectedBrand ? branded.filter(v => String(v.attributes?.brand ?? v.attributes?.variety) === selectedBrand) : []) : allVariants;
              const selectedVariant = variantSelections[p.id] ?? '';
              return <>
                {!!brands.length && <View style={s.selectionGroup}>
                  <Text style={s.selectionLabel}>Choose brand or variety</Text>
                  <View style={s.variantWrap}>{brands.map(brand => { const sample = branded.find(v => String(v.attributes?.brand ?? v.attributes?.variety) === brand); const label = String(sample?.attributes?.brand_label ?? brand); return <Pressable key={brand} onPress={() => { setBrandSelections(old => ({...old,[p.id]:brand})); setVariantSelections(old => ({...old,[p.id]:''})); }} style={[s.variantChip, selectedBrand === brand && s.variantChipActive]}><Text style={[s.variantChipText, selectedBrand === brand && s.variantChipTextActive]}>{label}</Text></Pressable>; })}</View>
                </View>}
                {!!sizeOptions.length && <View style={s.selectionGroup}>
                  <Text style={s.selectionLabel}>Choose size / pack</Text>
                  <View style={s.variantWrap}>{sizeOptions.map(v => {
                    const label = brands.length ? v.variant_name.replace(String(v.attributes?.brand ?? v.attributes?.variety) + ' — ', '') : v.variant_name;
                    return <Pressable key={v.id} onPress={() => setVariantSelections(old => ({...old,[p.id]:v.id}))} style={[s.variantChip, selectedVariant === v.id && s.variantChipActive]}><Text style={[s.variantChipText, selectedVariant === v.id && s.variantChipTextActive]}>{label}</Text></Pressable>;
                  })}</View>
                </View>}
                {!sizeOptions.length && <Text style={s.description}>Exact brand and pack details are being verified. Generic size labels are hidden until confirmed.</Text>}
              </>;
            })()}
            <Text style={s.noPrice}>No published price yet</Text>
          </View>
        ))}
        {tab === 'products' && hasMoreProducts && <Pressable onPress={() => void loadMoreProducts()} style={s.loadMore}><Text style={s.loadMoreText}>{loadingMoreProducts ? 'Loading more products…' : 'Load more products'}</Text></Pressable>}
        {tab === 'markets' && (filteredMarkets.length === 0 ? <View style={s.empty}><Text style={s.stateTitle}>No matching markets</Text><Text style={s.copy}>Try a market name, town or local government.</Text></View> : filteredMarkets.map((m) =>
          <View key={m.id} style={s.marketCard}>
            <View style={s.marketMark}><Text style={s.marketMarkText}>⌖</Text></View>
            <View style={s.marketCopy}><Text style={s.marketName}>{m.name}</Text><Text style={s.location}>{m.settlements.name}, {m.settlements.local_governments.name} LGA</Text><Text style={s.category}>{m.settlements.local_governments.states.name}, Nigeria</Text>{!!m.address && <Text style={s.description}>{m.address}</Text>}</View>
            <View style={s.marketDot} />
          </View>
        ))}
      </ScrollView>}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 18, paddingTop: 22, paddingBottom: 12, gap: 12, backgroundColor: '#F4F6F3' },
  loadMore: { backgroundColor: '#E8F3EC', borderRadius: 12, padding: 13, alignItems: 'center', marginVertical: 8 },
  categoryFilter: { alignSelf: 'flex-start', backgroundColor: '#F1E8FA', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7 },
  categoryFilterText: { color: '#6416A8', fontSize: 9, fontWeight: '900' },
  loadMoreText: { color: '#105B38', fontSize: 11, fontWeight: '900' },
  kicker: { color: '#8B6B31', fontSize: 9, fontWeight: '900', letterSpacing: 1.3 },
  title: { fontSize: 26, fontWeight: '900', color: '#17251D', letterSpacing: -0.7 },
  copy: { fontSize: 12, lineHeight: 18, color: '#78847B', textAlign: 'center' },
  searchBox: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E7E1', borderRadius: 13, paddingHorizontal: 12 },
  searchIcon: { color: '#16784A', fontSize: 23 },
  input: { flex: 1, paddingVertical: 10, color: '#17251D', fontSize: 12 },
  tabs: { flexDirection: 'row', padding: 4, borderRadius: 12, backgroundColor: '#E9EEE9', gap: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 9 },
  tabActive: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DFE7E0' },
  tabText: { color: '#77847B', fontSize: 10, fontWeight: '800' },
  tabTextActive: { color: '#105B38' },
  resultHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '900', color: '#17251D' },
  resultCount: { fontSize: 9, color: '#859188', marginTop: 3 },
  refresh: { color: '#6416A8', fontWeight: '900', fontSize: 10 },
  list: { flex: 1 },
  listContent: { gap: 10, paddingBottom: 28 },
  state: { marginTop: 18, backgroundColor: '#FFFFFF', padding: 22, borderRadius: 17, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: '#E1E7E1' },
  empty: { marginTop: 12, backgroundColor: '#FFFFFF', padding: 22, borderRadius: 17, alignItems: 'center', gap: 11, borderWidth: 1, borderColor: '#E1E7E1' },
  emptyIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: '#E8F3EC', alignItems: 'center', justifyContent: 'center' },
  emptyGlyph: { color: '#105B38', fontSize: 24, fontWeight: '900' },
  stateTitle: { fontSize: 15, fontWeight: '900', color: '#17251D', textAlign: 'center' },
  retry: { backgroundColor: '#105B38', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, marginTop: 4 },
  retryText: { color: '#FFFFFF', fontWeight: '800' },
  secondaryButton: { backgroundColor: '#F1EAF7', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, marginTop: 3 },
  secondaryText: { color: '#6416A8', fontWeight: '900', fontSize: 11 },
  card: { backgroundColor: '#FFFFFF', padding: 14, borderRadius: 15, borderWidth: 1, borderColor: '#E1E7E1', gap: 6 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  product: { flex: 1, color: '#17251D', fontSize: 14, fontWeight: '900' },
  price: { color: '#105B38', fontSize: 15, fontWeight: '900' },
  variant: { color: '#78847B', fontSize: 11 },
  location: { color: '#34443A', fontSize: 11, lineHeight: 17 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 },
  status: { color: '#105B38', backgroundColor: '#E8F3EC', overflow: 'hidden', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5, fontSize: 9, fontWeight: '800' },
  date: { color: '#78847B', fontSize: 9 },
  source: { color: '#78847B', fontSize: 9, marginTop: 2 },
  productHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  productPhoto: { width: 62, height: 62, borderRadius: 12, backgroundColor: '#F8FAF8', borderWidth: 1, borderColor: '#E6ECE7' },
  productMark: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#E8F3EC', alignItems: 'center', justifyContent: 'center' },
  productMarkText: { color: '#105B38', fontSize: 22, fontWeight: '900' },
  productHeading: { flex: 1, gap: 3 },
  category: { color: '#8B6B31', fontSize: 9, fontWeight: '800', letterSpacing: 0.3 },
  description: { color: '#78847B', fontSize: 10, lineHeight: 15 },
  variantWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  variantChip: { borderRadius: 8, backgroundColor: '#F1EAF7', paddingHorizontal: 8, paddingVertical: 5 },
  variantChipText: { color: '#6416A8', fontSize: 9, fontWeight: '800' },
  selectionGroup: { gap: 5, marginTop: 4 },
  selectionLabel: { color: '#78847B', fontSize: 9, fontWeight: '900' },
  variantChipActive: { backgroundColor: '#105B38' },
  variantChipTextActive: { color: '#FFFFFF' },
  noPrice: { color: '#89948C', fontSize: 9, fontStyle: 'italic', marginTop: 3 },
  marketCard: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#E1E7E1', padding: 13 },
  marketMark: { width: 39, height: 39, borderRadius: 12, backgroundColor: '#F1EAF7', alignItems: 'center', justifyContent: 'center' },
  marketMarkText: { color: '#6416A8', fontSize: 24, fontWeight: '900' },
  marketCopy: { flex: 1, gap: 3 },
  marketName: { color: '#17251D', fontSize: 12, fontWeight: '900' },
  marketDot: { width: 7, height: 7, borderRadius: 5, backgroundColor: '#D69B2D' },
});

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from '@/constants/theme';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

type Observation = {
  id: string;
  price_amount: number;
  currency_code: string;
  price_type: 'asking' | 'transaction';
  observed_at: string;
  verification_status: string;
  product_variants: {
    variant_name: string;
    pack_quantity: number;
    pack_unit: string;
    products: { name: string };
  };
  markets: {
    name: string;
    settlements: {
      name: string;
      local_governments: {
        name: string;
        states: { name: string };
      };
    };
  };
  price_reports?: { seller_label: string | null } | null;
};

const verificationLabels: Record<string, string> = {
  community_corroborated: 'Community corroborated',
  reporter_verified: 'Reporter verified',
  merchant_confirmed: 'Merchant confirmed',
};

function formatPrice(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount);
  } catch {
    return `${currency} ${Number(amount).toLocaleString()}`;
  }
}

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Observation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (refresh = false) => {
    if (!supabase) {
      setError('Supabase is not configured on this build. Connect the project URL and publishable key to load live market data.');
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (refresh) setRefreshing(true); else setLoading(true);
    setError('');
    const { data, error: requestError } = await supabase
      .from('price_observations')
      .select('id,price_amount,currency_code,price_type,observed_at,verification_status,product_variants!inner(variant_name,pack_quantity,pack_unit,products!inner(name)),markets!inner(name,settlements!inner(name,local_governments!inner(name,states!inner(name)))),price_reports(seller_label)')
      .eq('is_current', true)
      .order('observed_at', { ascending: false })
      .limit(100);
    if (requestError) {
      setError(requestError.message);
      setRows([]);
    } else {
      setRows((data ?? []) as unknown as Observation[]);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return rows;
    return rows.filter((row) => {
      const location = row.markets?.settlements;
      const haystack = [
        row.product_variants?.products?.name,
        row.product_variants?.variant_name,
        row.markets?.name,
        location?.name,
        location?.local_governments?.name,
        location?.local_governments?.states?.name,
      ].filter(Boolean).join(' ').toLocaleLowerCase();
      return haystack.includes(needle);
    });
  }, [query, rows]);

  return (
    <View style={s.page}>
      <Text style={s.title}>Find market prices</Text>
      <Text style={s.copy}>Search current observations recorded in PRICEWATCH. Each result carries its market, observation date and verification status.</Text>
      <TextInput value={query} onChangeText={setQuery} placeholder="Search rice, beans, market, town…" placeholderTextColor={theme.colors.muted} style={s.input} returnKeyType="search" />
      <View style={s.resultHeading}>
        <Text style={s.sectionTitle}>Current observations</Text>
        <Pressable onPress={() => load(true)}><Text style={s.refresh}>Refresh</Text></Pressable>
      </View>
      {loading ? <View style={s.state}><ActivityIndicator color={theme.colors.green} /><Text style={s.copy}>Loading verified market observations…</Text></View>
      : !!error ? <View style={s.state}><Text style={s.stateTitle}>Could not load market data</Text><Text style={s.copy}>{error}</Text><Pressable onPress={() => load()} style={s.retry}><Text style={s.retryText}>Try again</Text></Pressable></View>
      : <ScrollView style={s.list} contentContainerStyle={s.listContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={theme.colors.green} />}>
          {filtered.length === 0 ? <View style={s.state}>
            <Text style={{ fontSize: 32 }}>🔎</Text>
            <Text style={s.stateTitle}>{rows.length === 0 ? 'No verified market observations yet' : 'No matching observations'}</Text>
            <Text style={s.copy}>{rows.length === 0 ? 'The live database currently has no published price observations. Prices will appear here only after genuine reports have been reviewed and published.' : 'Try another product name, market or location.'}</Text>
          </View> : filtered.map((row) => {
            const settlement = row.markets.settlements;
            const lga = settlement.local_governments;
            const variant = row.product_variants;
            const observedDate = new Date(row.observed_at);
            return <View key={row.id} style={s.card}>
              <View style={s.cardTop}>
                <Text style={s.product}>{variant.products.name}</Text>
                <Text style={s.price}>{formatPrice(Number(row.price_amount), row.currency_code)}</Text>
              </View>
              <Text style={s.variant}>{variant.variant_name} · {variant.pack_quantity} {variant.pack_unit}</Text>
              <Text style={s.location}>{row.markets.name} · {settlement.name}, {lga.name}, {lga.states.name}</Text>
              <View style={s.metaRow}>
                <Text style={s.status}>{verificationLabels[row.verification_status] ?? row.verification_status.replaceAll('_', ' ')}</Text>
                <Text style={s.date}>{Number.isNaN(observedDate.getTime()) ? 'Date unavailable' : observedDate.toLocaleDateString('en-GB')}</Text>
              </View>
              <Text style={s.source}>Source: {row.price_reports?.seller_label || 'Community price report'} · {row.price_type === 'transaction' ? 'Transaction price' : 'Asking price'}</Text>
            </View>;
          })}
        </ScrollView>}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: 20, paddingTop: 22, paddingBottom: 16, gap: 14, backgroundColor: theme.colors.background },
  title: { fontSize: 26, fontWeight: '900', color: theme.colors.ink },
  copy: { fontSize: 13, lineHeight: 20, color: theme.colors.muted },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: theme.colors.border, borderRadius: 14, padding: 15, color: theme.colors.ink },
  resultHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: theme.colors.ink },
  refresh: { color: theme.colors.purple, fontWeight: '800', fontSize: 12 },
  list: { flex: 1 },
  listContent: { gap: 11, paddingBottom: 24 },
  state: { marginTop: 18, backgroundColor: '#FFFFFF', padding: 22, borderRadius: 18, alignItems: 'center', gap: 10, borderWidth: 1, borderColor: theme.colors.border },
  stateTitle: { fontSize: 16, fontWeight: '900', color: theme.colors.ink, textAlign: 'center' },
  retry: { backgroundColor: theme.colors.greenDark, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10, marginTop: 4 },
  retryText: { color: '#FFFFFF', fontWeight: '800' },
  card: { backgroundColor: '#FFFFFF', padding: 15, borderRadius: 15, borderWidth: 1, borderColor: theme.colors.border, gap: 6 },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  product: { flex: 1, color: theme.colors.ink, fontSize: 15, fontWeight: '900' },
  price: { color: theme.colors.greenDark, fontSize: 16, fontWeight: '900' },
  variant: { color: theme.colors.muted, fontSize: 12 },
  location: { color: theme.colors.ink, fontSize: 12, lineHeight: 18 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 },
  status: { color: theme.colors.greenDark, backgroundColor: theme.colors.greenSoft, overflow: 'hidden', borderRadius: 20, paddingHorizontal: 9, paddingVertical: 5, fontSize: 10, fontWeight: '800' },
  date: { color: theme.colors.muted, fontSize: 10 },
  source: { color: theme.colors.muted, fontSize: 10, marginTop: 2 },
});

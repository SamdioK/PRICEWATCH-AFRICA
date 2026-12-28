import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ImageBackground, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import NavigationDrawer from '@/components/NavigationDrawer';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { theme } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

type Category = { id: string; name: string; slug: string; description: string | null; image_url: string | null };
type HomeStats = { products: number; markets: number; observations: number; states: number; localGovernments: number };
type GeoOption = { id: string; name: string; flag_emoji?: string | null; calling_code?: string | null };
type CountryOption = { id: string; iso2: string; name: string; flag_emoji: string | null; calling_code: string | null };

const categoryPhotos: Record<string, string> = {
  'food-staples': 'https://images.unsplash.com/photo-1547592180-85f173990554?w=640&auto=format&fit=crop',
  'grains-cereals': 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?w=640&auto=format&fit=crop',
  'cooking-oils-fats': 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=640&auto=format&fit=crop',
  'protein-animal-products': 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=640&auto=format&fit=crop',
  'fruits-vegetables': 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=640&auto=format&fit=crop',
  'household-essentials': 'https://images.unsplash.com/photo-1583947581924-860bda6a26df?w=640&auto=format&fit=crop',
  'fuel-energy': 'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=640&auto=format&fit=crop',
  'personal-care': 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=640&auto=format&fit=crop',
  'building-materials': 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=640&auto=format&fit=crop',
};

const categoryMarks: Record<string, string> = {
  'food-staples': '◈',
  'grains-cereals': '▤',
  'cooking-oils-fats': '◉',
  'protein-animal-products': '◇',
  'fruits-vegetables': '✳',
  'household-essentials': '⌂',
  'fuel-energy': 'ϟ',
  'personal-care': '✦',
  'building-materials': '▥',
};

const actions = [
  { mark: '⌕', title: 'Compare prices', detail: 'Search goods and markets', route: '/search', tone: 'green' },
  { mark: '▣', title: 'Order services', detail: 'Find local shops and request delivery', route: '/order-services', tone: 'purple' },
  { mark: '＋', title: 'Report a price', detail: 'Contribute a market observation', route: '/report', tone: 'gold' },
  { mark: '↗', title: 'Price trends', detail: 'Understand market movements', route: '/trends', tone: 'purple' },
  { mark: '◉', title: 'How verification works', detail: 'See how evidence is reviewed', route: '/verification', tone: 'green' },
] as const;

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState<Category[]>([]);
  const [failedCategoryImages, setFailedCategoryImages] = useState<string[]>([]);
  const [stats, setStats] = useState<HomeStats>({ products: 0, markets: 0, observations: 0, states: 0, localGovernments: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dataMessage, setDataMessage] = useState('');
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [selectedCountryCode, setSelectedCountryCode] = useState('NG');
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [states, setStates] = useState<GeoOption[]>([]);
  const [lgas, setLgas] = useState<GeoOption[]>([]);
  const [selectedState, setSelectedState] = useState<string | null>(null);
  const [selectedLga, setSelectedLga] = useState<string | null>(null);
  const [locationPicker, setLocationPicker] = useState<'country' | 'state' | 'lga' | null>(null);
  const [locationSearch, setLocationSearch] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadDashboard = useCallback(async (refresh = false) => {
    if (!supabase) {
      setDataMessage('Connect the PRICEWATCH Supabase project to load the live catalogue.');
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (refresh) setRefreshing(true);
    try {
      const [categoryResult, productResult, marketResult, observationResult, stateResult, lgaCountResult] = await Promise.all([
        supabase.from('product_categories').select('id,name,slug,description,image_url').eq('is_active', true).order('sort_order'),
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
        (() => { let q = supabase.from('markets').select('id,settlements!inner(local_governments!inner(state_id,states!inner(country_id)))', { count: 'exact', head: true }).eq('is_active', true); if (selectedCountryId) q = q.eq('settlements.local_governments.states.country_id', selectedCountryId); if (selectedState) q = q.eq('settlements.local_governments.state_id', selectedState); if (selectedLga) q = q.eq('settlements.local_governments.id', selectedLga); return q; })(),
        (() => { let q = supabase.from('price_observations').select('id,markets!inner(settlements!inner(local_governments!inner(state_id,states!inner(country_id))))', { count: 'exact', head: true }).eq('is_current', true); if (selectedCountryId) q = q.eq('markets.settlements.local_governments.states.country_id', selectedCountryId); if (selectedState) q = q.eq('markets.settlements.local_governments.state_id', selectedState); if (selectedLga) q = q.eq('markets.settlements.local_governments.id', selectedLga); return q; })(),
        (() => { let q = supabase.from('states').select('id,name').eq('is_active', true).order('name'); if (selectedCountryId) q = q.eq('country_id', selectedCountryId); return q; })(),
        (() => { let q = supabase.from('local_governments').select('id,states!inner(country_id)', { count: 'exact', head: true }).eq('is_active', true); if (selectedCountryId) q = q.eq('states.country_id', selectedCountryId); return q; })(),
      ]);
      if (categoryResult.error) throw categoryResult.error;
      if (productResult.error) throw productResult.error;
      if (marketResult.error) throw marketResult.error;
      if (observationResult.error) throw observationResult.error;
      if (stateResult.error) throw stateResult.error;
      if (lgaCountResult.error) throw lgaCountResult.error;
      setCategories(categoryResult.data ?? []);
      setStates(stateResult.data ?? []);
      setSelectedState(previous => previous || stateResult.data?.find(item => item.name === 'Benue')?.id || stateResult.data?.[0]?.id || null);
      setStats({
        products: productResult.count ?? 0,
        markets: marketResult.count ?? 0,
        observations: observationResult.count ?? 0,
        states: stateResult.data?.length ?? 0,
        localGovernments: lgaCountResult.count ?? 0,
      });
      setDataMessage('');
    } catch (error) {
      setDataMessage(error instanceof Error ? error.message : 'Live catalogue data could not be loaded.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedState, selectedLga, selectedCountryId]);

  useEffect(() => { void loadDashboard(); }, [loadDashboard]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.from('countries').select('id,iso2,name,flag_emoji,calling_code').eq('is_active',true).order('name').then(({data,error}) => {
      if (!active) return;
      if (error) { setDataMessage('Country directory could not be loaded: '+error.message); return; }
      const rows=(data??[]) as CountryOption[];setCountries(rows);
      const preferred=rows.find(x=>x.iso2==='NG')||rows[0];
      if(preferred){setSelectedCountryCode(preferred.iso2);setSelectedCountryId(preferred.id);}
    });
    return ()=>{active=false;};
  }, []);

  useEffect(() => {
    if (!supabase || !selectedState) { setLgas([]); return; }
    let active = true;
    void supabase.from('local_governments').select('id,name').eq('state_id', selectedState).eq('is_active', true).order('name')
      .then(({ data }) => { if (active) setLgas(data ?? []); });
    return () => { active = false; };
  }, [selectedState]);

  useEffect(() => {
    const selected = countries.find(item=>item.iso2===selectedCountryCode);
    if(selected && selected.id!==selectedCountryId)setSelectedCountryId(selected.id);
  }, [countries,selectedCountryCode,selectedCountryId]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void (async () => {
      const { data: { user } } = await supabase!.auth.getUser();
      if (!user || !active) return;
      const { data } = await supabase!.from('user_profiles').select('preferred_country_code,preferred_state_id,preferred_local_government_id').eq('user_id', user.id).maybeSingle();
      if (active && data) {
        if(data.preferred_country_code)setSelectedCountryCode(data.preferred_country_code);
        setSelectedState(data.preferred_state_id||null);
        setSelectedLga(data.preferred_local_government_id);
      }
    })();
    return () => { active = false; };
  }, [countries]);

  const saveLocation = async (countryCode: string, stateId: string | null, lgaId: string | null) => {
    if (!supabase) {
      setDataMessage('Your location selection is available for this session, but account saving is unavailable.');
      return false;
    }

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        setDataMessage('Sign in to save your preferred location to your account.');
        return false;
      }

      // Upsert handles accounts whose profile row has not yet been created.
      // Selecting the saved row also prevents a zero-row update from appearing successful.
      const { data, error } = await supabase
        .from('user_profiles')
        .upsert({
          user_id: user.id,
          preferred_country_code: countryCode,
          preferred_state_id: stateId,
          preferred_local_government_id: lgaId,
        }, { onConflict: 'user_id' })
        .select('user_id,preferred_state_id,preferred_local_government_id')
        .single();

      if (error) throw error;
      if (!data?.user_id) throw new Error('The profile update was not confirmed by Supabase.');

      setDataMessage('');
      return true;
    } catch {
      // Keep the selected geography usable in this session, but report that
      // Supabase did not confirm persistence to the signed-in account.
      setDataMessage('Your location could not be saved to your account. Please check your connection and try again.');
      return false;
    }
  };

  const open = (route: string) => { const scoped = ['/search', '/order-services', '/report', '/trends'].includes(route); router.push((scoped ? { pathname: route, params: { ...(selectedState ? { stateId: selectedState } : {}), ...(selectedLga ? { lgaId: selectedLga } : {}) } } : route) as never); };
  const openSearch = (extra: Record<string, string> = {}) => router.push({ pathname: '/search', params: { ...extra, ...(selectedState ? { stateId: selectedState } : {}), ...(selectedLga ? { lgaId: selectedLga } : {}) } } as never);
  const selectedCountry = countries.find(item => item.iso2 === selectedCountryCode);
  const locationOptions: GeoOption[] = (locationPicker === 'country' ? countries.map(item=>({id:item.id,name:item.name,flag_emoji:item.flag_emoji,calling_code:item.calling_code})) : locationPicker === 'state' ? states : lgas).filter(item => item.name.toLocaleLowerCase().includes(locationSearch.trim().toLocaleLowerCase()) || (item.calling_code||'').includes(locationSearch.trim()));

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 8, paddingBottom: 28 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadDashboard(true)} tintColor={theme.colors.green} />}
      >
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>P</Text></View>
            <View>
              <Text style={styles.brandName}>PRICEWATCH <Text style={styles.brandAccent}>AFRICA</Text></Text>
              <Text style={styles.brandSub}>MARKET PRICE INTELLIGENCE</Text>
            </View>
          </View>
          <View style={styles.topActions}><Pressable accessibilityRole="button" accessibilityLabel="Open navigation menu" onPress={() => setDrawerOpen(true)} style={styles.avatarButton}><Feather name="menu" size={22} color="#105B38" /></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Open account" onPress={() => open('/profile')} style={styles.avatarButton}><Ionicons name="person-circle-outline" size={24} color="#105B38" /></Pressable></View>
        </View>

        <View style={styles.locationRow}>
          <View>
            <Text style={styles.kicker}>NIGERIA MARKET DIRECTORY</Text>
            <Text style={styles.locationTitle}>The market made clearer</Text>
          </View>
          <Pressable onPress={()=>{setLocationSearch('');setLocationPicker('country');}} style={styles.locationPill}><Text style={styles.pin}>{selectedCountry?.flag_emoji||'🌍'}</Text><Text style={styles.locationText}>{selectedCountry?.name||'Choose country'} ▾</Text></Pressable>
        </View>

        <Pressable accessibilityRole="button" onPress={() => openSearch()} style={styles.searchBar}>
          <Text style={styles.searchGlyph}>⌕</Text>
          <Text style={styles.searchPlaceholder}>What are you looking to buy?</Text>
          <View style={styles.searchEnd}><Text style={styles.searchEndText}>SEARCH</Text></View>
        </Pressable>

        <View style={styles.locationFilters}>
          <Pressable accessibilityRole="button" accessibilityLabel="Select state or FCT" onPress={() => { setLocationSearch(''); setLocationPicker('state'); }} style={styles.locationSelect}><View style={styles.locationSelectHeading}><Feather name="map-pin" size={15} color="#6416A8" /><Text style={styles.locationSelectLabel}>STATE / FCT</Text></View><View style={styles.locationSelectBottom}><Text numberOfLines={1} style={styles.locationSelectValue}>{states.find(item => item.id === selectedState)?.name || 'Choose state'}</Text><View style={styles.locationChevron}><Feather name="chevron-down" size={17} color="#FFFFFF" /></View></View></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Select local government" onPress={() => { setLocationSearch(''); setLocationPicker(selectedState ? 'lga' : 'state'); }} style={styles.locationSelect}><View style={styles.locationSelectHeading}><Feather name="map" size={15} color="#6416A8" /><Text style={styles.locationSelectLabel}>LOCAL GOVERNMENT</Text></View><View style={styles.locationSelectBottom}><Text numberOfLines={1} style={styles.locationSelectValue}>{lgas.find(item => item.id === selectedLga)?.name || 'Choose LGA'}</Text><View style={styles.locationChevron}><Feather name="chevron-down" size={17} color="#FFFFFF" /></View></View></Pressable>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroCopy}>
            <View style={styles.heroLabel}><View style={styles.goldDot} /><Text style={styles.heroLabelText}>PRICE TRANSPARENCY FOR ALL</Text></View>
            <Text style={styles.heroEyebrow}>SMARTER BUYING STARTS HERE</Text>
            <Text style={styles.heroTitle}>Know the price{ '\n' }before you buy.</Text>
            <Text style={styles.heroBody}>Compare essential goods across markets. Follow changes. Make decisions with better information.</Text>
            <Pressable accessibilityRole="button" onPress={() => openSearch()} style={styles.heroButton}>
              <Text style={styles.heroButtonText}>Explore market prices</Text><Text style={styles.heroArrow}>↗</Text>
            </Pressable>
          </View>
          <View pointerEvents="none" style={styles.heroArtwork}>
            <View style={styles.artRingOuter} /><View style={styles.artRingInner} />
            <View style={styles.artTile}><Text style={styles.artBasket}>▱</Text><View style={styles.artBars}><View style={styles.barOne}/><View style={styles.barTwo}/><View style={styles.barThree}/></View></View>
            <View style={styles.artCaption}><Text style={styles.artCaptionText}>BUILT ON EVIDENCE</Text></View>
          </View>
          <View style={styles.heroRule} />
        </View>

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionTitle}>Market intelligence</Text><Text style={styles.sectionSub}>A clearer view of everyday essentials</Text></View>
          <Text style={styles.sectionAccent}>01 / 04</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCell}><Text style={styles.statValue}>{loading ? '—' : stats.products.toLocaleString('en-NG')}</Text><Text style={styles.statLabel}>PRODUCTS</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}><Text style={styles.statValue}>{loading ? '—' : stats.markets.toLocaleString('en-NG')}</Text><Text style={styles.statLabel}>MARKETS</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.statCell}><Text style={styles.statValue}>{loading ? '—' : stats.observations.toLocaleString('en-NG')}</Text><Text style={styles.statLabel}>LIVE OBSERVATIONS</Text></View>
        </View>

        <View style={styles.coveragePanel}>
          <View style={styles.coverageHeader}><Text style={styles.coverageTitle}>Nigeria administrative coverage</Text><Text style={styles.coverageTag}>DIRECTORY</Text></View>
          <View style={styles.coverageStats}><View style={styles.coverageCell}><Text style={styles.coverageValue}>{loading ? '—' : stats.states}</Text><Text style={styles.coverageLabel}>STATES + FCT</Text></View><View style={styles.coverageDivider}/><View style={styles.coverageCell}><Text style={styles.coverageValue}>{loading ? '—' : stats.localGovernments}</Text><Text style={styles.coverageLabel}>LOCAL GOVERNMENTS</Text></View></View>
          <Text style={styles.coverageNote}>Administrative directory coverage, not a claim that every market or delivery route is active.</Text>
        </View>

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionTitle}>Browse categories</Text><Text style={styles.sectionSub}>Explore the goods people buy every day</Text><Text style={styles.sectionSub}>Category photos are illustrative; sellers provide photographs of the actual products they carry.</Text></View>
          <Pressable onPress={() => openSearch()}><Text style={styles.textLink}>VIEW ALL  ↗</Text></Pressable>
        </View>
        {loading && categories.length === 0 ? (
          <View style={styles.loadingPanel}><ActivityIndicator color={theme.colors.green} /><Text style={styles.loadingText}>Loading the product catalogue</Text></View>
        ) : categories.length > 0 ? (
          <View style={styles.categoryGrid}>
            {categories.map((category, index) => (
              <Pressable key={category.id} accessibilityRole="button" onPress={() => openSearch({ category: category.slug })} style={styles.categoryCard}>
                <ImageBackground source={{ uri: failedCategoryImages.includes(category.id) ? (categoryPhotos[category.slug] || categoryPhotos['food-staples']) : (category.image_url || categoryPhotos[category.slug] || categoryPhotos['food-staples']) }} onError={() => setFailedCategoryImages(previous => previous.includes(category.id) ? previous : [...previous, category.id])} style={styles.categoryPhoto} imageStyle={styles.categoryPhotoImage}>
                  <View style={styles.categoryPhotoBadge}><Text style={styles.categorySymbol}>{categoryMarks[category.slug] ?? '◈'}</Text></View>
                </ImageBackground>
                <Text style={styles.categoryName} numberOfLines={2}>{category.name}</Text>
                <Text style={styles.categoryArrow}>↗</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.emptyPanel}><Text style={styles.emptyTitle}>Catalogue is being prepared</Text><Text style={styles.emptyBody}>Product categories will appear here as soon as the catalogue is available.</Text></View>
        )}

        <Pressable accessibilityRole="button" onPress={() => open('/order-services')} style={styles.orderServicesBanner}>
          <View style={styles.orderServicesIcon}><Text style={styles.orderServicesGlyph}>▣</Text></View>
          <View style={styles.orderServicesCopy}><Text style={styles.orderServicesTitle}>Order Services</Text><Text style={styles.orderServicesText}>Locate shops, explore clothing and technology services, find bookshops and request delivery to your door.</Text><Text style={styles.orderServicesLink}>EXPLORE SHOPS & SERVICES  →</Text></View>
        </Pressable>

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionTitle}>Your tools</Text><Text style={styles.sectionSub}>Everything you need to participate</Text></View>
        </View>
        <View style={styles.actionGrid}>
          {actions.map((item) => (
            <Pressable key={item.title} accessibilityRole="button" onPress={() => open(item.route)} style={styles.actionCard}>
              <View style={[styles.actionMark, item.tone === 'purple' ? styles.categoryPurple : item.tone === 'gold' ? styles.categoryGold : styles.categoryGreen]}><Text style={styles.actionGlyph}>{item.mark}</Text></View>
              <View style={styles.actionCopy}><Text style={styles.actionTitle}>{item.title}</Text><Text style={styles.actionDetail}>{item.detail}</Text></View>
              <Text style={styles.actionArrow}>↗</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.insightPanel}>
          <View style={styles.insightTop}><Text style={styles.insightEyebrow}>NIGERIA MARKET NETWORK</Text><Text style={styles.insightIndex}>NIGERIA · 01</Text></View>
          <Text style={styles.insightTitle}>Local markets, shared understanding</Text>
          <Text style={styles.insightBody}>We are building a dependable picture of essential-goods prices, connecting communities, shops and market participants across Nigeria.</Text>
          <Pressable onPress={() => open('/search')} style={styles.insightLink}><Text style={styles.insightLinkText}>Explore the market directory  →</Text></Pressable>
          <View style={styles.insightOrb}><Text style={styles.insightOrbText}>N</Text></View>
        </View>

        <View style={styles.trustPanel}>
          <View style={styles.trustSeal}><Text style={styles.trustCheck}>✓</Text></View>
          <View style={styles.trustCopy}><Text style={styles.trustTitle}>Evidence before estimates</Text><Text style={styles.trustBody}>Every published price must carry a product specification, market, observation date and verification status.</Text></View>
        </View>
        {!!dataMessage && <Text style={styles.dataMessage}>{dataMessage}</Text>}
        <Pressable accessibilityRole="link" onPress={() => open('/developers')} style={styles.footerLink}><Text style={styles.footer}>DEVELOPMENT TEAM  ·  PRICEWATCH AFRICA</Text></Pressable>
      </ScrollView>

      <Modal visible={!!locationPicker} transparent animationType="slide" onRequestClose={() => setLocationPicker(null)}>
        <View style={styles.locationModalShade}><View style={styles.locationModal}><View style={styles.locationModalHead}><View><Text style={styles.sectionTitle}>{locationPicker === 'country' ? 'Choose a country' : locationPicker === 'state' ? 'Choose a state or province' : 'Choose a local government or district'}</Text><Text style={styles.sectionSub}>{locationPicker === 'country' ? 'Select a country to set your market directory' : locationPicker === 'state' ? 'Showing states and provinces available for this country' : 'Showing local government areas or districts in the selected state'}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Close location selector" onPress={() => setLocationPicker(null)} style={styles.modalCloseButton}><Feather name="x" size={18} color="#6416A8" /></Pressable></View><View style={styles.locationSearchBox}><Feather name="search" size={17} color="#16784A" /><TextInput value={locationSearch} onChangeText={setLocationSearch} placeholder={locationPicker === 'country' ? 'Search country or calling code' : locationPicker === 'state' ? 'Search state or province' : 'Search local government'} placeholderTextColor="#89948C" style={styles.locationSearchInput} /></View><ScrollView style={{ maxHeight: 430 }} keyboardShouldPersistTaps="handled">{locationOptions.map(item => <Pressable key={item.id} style={styles.locationOption} onPress={() => { if (locationPicker === 'country') { const chosen=countries.find(country=>country.id===item.id); if(chosen){setSelectedCountryCode(chosen.iso2);setSelectedCountryId(chosen.id);setSelectedState(null);setSelectedLga(null);void saveLocation(chosen.iso2,null,null);} } else if (locationPicker === 'state') { setSelectedState(item.id); setSelectedLga(null); void saveLocation(selectedCountryCode,item.id,null); } else { setSelectedLga(item.id); void saveLocation(selectedCountryCode,selectedState,item.id); } setLocationSearch(''); setLocationPicker(null); }}><Text style={styles.locationOptionText}>{item.flag_emoji ? item.flag_emoji+'  ' : ''}{item.name}{item.calling_code ? '  '+item.calling_code : ''}</Text>{((locationPicker === 'country' && item.id === selectedCountryId) || (locationPicker === 'state' && item.id === selectedState) || (locationPicker === 'lga' && item.id === selectedLga)) ? <Feather name="check-circle" size={18} color="#16784A" /> : <Feather name="chevron-right" size={18} color="#8B6B31" />}</Pressable>)}{locationOptions.length === 0 && <Text style={styles.emptyBody}>{locationPicker==='lga'&&selectedCountryCode!=='NG'?'A verified local-government or district directory is not yet available for this country. No locations have been invented.':'No matching locations found.'}</Text>}</ScrollView></View></View>
      </Modal>

      <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 8) + 9 }]}>
        <View style={styles.navItem}><Ionicons name="home" size={22} color={theme.colors.gold}/><Text style={styles.navActiveLabel}>Home</Text></View>
        <Pressable style={styles.navItem} onPress={() => open('/search')}><Ionicons name="storefront-outline" size={22} color="#FFFFFF"/><Text style={styles.navLabel}>Markets</Text></Pressable>
        <Pressable style={styles.navItem} onPress={() => open('/order-services')}><Ionicons name="cube-outline" size={22} color="#FFFFFF"/><Text style={styles.navLabel}>Order</Text></Pressable>
        <Pressable style={styles.navItem} onPress={() => open('/search')}><Ionicons name="search-outline" size={22} color="#FFFFFF"/><Text style={styles.navLabel}>Search</Text></Pressable>
        <Pressable style={styles.navItem} onPress={() => open('/trends')}><Ionicons name="pulse-outline" size={22} color="#FFFFFF"/><Text style={styles.navLabel}>Alerts</Text></Pressable>
        <Pressable style={styles.navItem} onPress={() => open('/profile')}><Ionicons name="person-outline" size={22} color="#FFFFFF"/><Text style={styles.navLabel}>Account</Text></Pressable>
      </View>
      <NavigationDrawer visible={drawerOpen} onClose={() => setDrawerOpen(false)} onNavigate={(route) => { setDrawerOpen(false); open(route); }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F6F3' },
  content: { paddingHorizontal: 18, gap: 20 },
  topBar: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: { width: 42, height: 42, borderRadius: 13, backgroundColor: '#105B38', borderBottomWidth: 3, borderBottomColor: '#D69B2D', alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: '#FFFFFF', fontSize: 25, fontWeight: '900' },
  brandName: { color: '#17251D', fontSize: 16, fontWeight: '900', letterSpacing: -0.35 },
  brandAccent: { color: '#16784A' },
  brandSub: { color: '#78847B', fontSize: 8, fontWeight: '800', letterSpacing: 1.65, marginTop: 4 },
  avatarButton: { width: 42, height: 42, borderRadius: 15, borderWidth: 1, borderColor: '#E1E7E1', backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  avatarMark: { color: '#105B38', fontSize: 25, fontWeight: '800' },
  locationRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8 },
  kicker: { color: '#8B6B31', fontSize: 9, fontWeight: '900', letterSpacing: 1.5 },
  locationTitle: { color: '#17251D', fontSize: 22, fontWeight: '900', letterSpacing: -0.65, marginTop: 4 },
  locationPill: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFFFFF', borderColor: '#E1E7E1', borderWidth: 1, borderRadius: 18, paddingHorizontal: 10, paddingVertical: 7 },
  pin: { color: '#6416A8', fontSize: 14, fontWeight: '900' },
  locationText: { color: '#33443A', fontSize: 10, fontWeight: '800' },
  searchBar: { height: 48, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E7E1', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 9 },
  searchGlyph: { color: '#16784A', fontSize: 23 },
  searchPlaceholder: { flex: 1, color: '#89938C', fontSize: 12 },
  searchEnd: { backgroundColor: '#EAF3ED', borderRadius: 8, paddingHorizontal: 9, paddingVertical: 6 },
  searchEndText: { color: '#105B38', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  locationFilters: { flexDirection: 'row', gap: 8 },
  locationSelect: { flex: 1, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCE7DE', borderBottomWidth: 3, borderBottomColor: '#6416A8', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 11 },
  locationSelectHeading: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  locationSelectLabel: { color: '#78847B', fontSize: 8, fontWeight: '900', letterSpacing: 0.8 },
  locationSelectValue: { color: '#26362C', fontSize: 12, fontWeight: '900', flex: 1, marginRight: 7 },
  locationSelectBottom: { flexDirection: 'row', alignItems: 'center', marginTop: 9, backgroundColor: '#EFF7F0', borderRadius: 11, paddingHorizontal: 9, paddingVertical: 7 },
  locationChevron: { width: 27, height: 27, borderRadius: 9, backgroundColor: '#105B38', alignItems: 'center', justifyContent: 'center' },
  locationModalShade: { flex: 1, backgroundColor: 'rgba(10,20,14,0.55)', justifyContent: 'flex-end' },
  locationModal: { backgroundColor: '#F8FAF8', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 18 },
  locationModalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 14 },
  modalCloseButton: { width: 34, height: 34, borderRadius: 12, backgroundColor: '#F1EAF7', alignItems: 'center', justifyContent: 'center' },
  locationSearchBox: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 9, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0E7E1', borderRadius: 12, paddingHorizontal: 12, marginBottom: 8 },
  locationSearchInput: { flex: 1, color: '#17251D', fontSize: 12, paddingVertical: 9 },
  locationOption: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#E5EBE5', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  locationOptionText: { color: '#26362C', fontSize: 12, fontWeight: '700' },
  hero: { minHeight: 302, borderRadius: 23, backgroundColor: '#105B38', overflow: 'hidden', padding: 21, justifyContent: 'flex-start' },
  heroCopy: { zIndex: 2, maxWidth: '88%' },
  heroLabel: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,0.13)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 7 },
  goldDot: { width: 6, height: 6, borderRadius: 4, backgroundColor: '#E6B74C' },
  heroLabelText: { color: '#F4E7C9', fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  heroEyebrow: { color: '#C7DFD0', fontSize: 9, fontWeight: '800', letterSpacing: 1.6, marginTop: 19 },
  heroTitle: { color: '#FFFFFF', fontSize: 35, lineHeight: 39, fontWeight: '900', letterSpacing: -1.25, marginTop: 12 },
  heroBody: { color: '#D6E8DD', fontSize: 12, lineHeight: 19, marginTop: 10, maxWidth: '82%' },
  heroButton: { flexDirection: 'row', alignItems: 'center', gap: 13, backgroundColor: '#FFFFFF', borderRadius: 11, paddingHorizontal: 15, paddingVertical: 12, alignSelf: 'flex-start', marginTop: 17 },
  heroButtonText: { color: '#105B38', fontSize: 11, fontWeight: '900' },
  heroArrow: { color: '#6416A8', fontSize: 15, fontWeight: '900' },
  heroArtwork: { position: 'absolute', right: -22, bottom: 10, width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  artRingOuter: { position: 'absolute', width: 146, height: 146, borderRadius: 75, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  artRingInner: { position: 'absolute', width: 112, height: 112, borderRadius: 60, borderWidth: 1, borderColor: 'rgba(230,183,76,0.55)' },
  artTile: { width: 75, height: 75, borderRadius: 23, backgroundColor: '#F7FAF7', alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  artBasket: { color: '#8AA9B0', fontSize: 42, lineHeight: 45, fontWeight: '800' },
  artBars: { position: 'absolute', bottom: 17, flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  barOne: { width: 5, height: 7, backgroundColor: '#D69B2D', borderRadius: 2 },
  barTwo: { width: 5, height: 11, backgroundColor: '#D69B2D', borderRadius: 2 },
  barThree: { width: 5, height: 15, backgroundColor: '#D69B2D', borderRadius: 2 },
  artCaption: { position: 'absolute', right: 21, bottom: 7, backgroundColor: '#E6B74C', borderRadius: 5, paddingHorizontal: 8, paddingVertical: 5, transform: [{ rotate: '-5deg' }] },
  artCaptionText: { color: '#382B10', fontSize: 7, fontWeight: '900', letterSpacing: 0.7 },
  heroRule: { position: 'absolute', bottom: 0, left: 0, width: '38%', height: 4, backgroundColor: '#D69B2D' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 1 },
  sectionTitle: { color: '#17251D', fontSize: 18, fontWeight: '900', letterSpacing: -0.45 },
  sectionSub: { color: '#7A867E', fontSize: 11, marginTop: 4 },
  sectionAccent: { color: '#8A6AB0', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  statsRow: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E2E8E2', borderRadius: 15, paddingVertical: 14, flexDirection: 'row', alignItems: 'center' },
  statCell: { flex: 1, alignItems: 'center', gap: 4 },
  statValue: { color: '#105B38', fontSize: 21, fontWeight: '900', letterSpacing: -0.5 },
  statLabel: { color: '#829087', fontSize: 7, fontWeight: '900', letterSpacing: 0.75, textAlign: 'center' },
  statDivider: { width: 1, height: 29, backgroundColor: '#E7ECE7' },
  textLink: { color: '#6416A8', fontSize: 9, fontWeight: '900', letterSpacing: 0.3 },
  coveragePanel: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DDE7DF', borderRadius: 15, padding: 13, gap: 9 },
  coverageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  coverageTitle: { color: '#17251D', fontSize: 11, fontWeight: '900' },
  coverageTag: { color: '#6416A8', fontSize: 7, fontWeight: '900', letterSpacing: 0.9 },
  coverageStats: { flexDirection: 'row', alignItems: 'center' },
  coverageCell: { flex: 1, alignItems: 'center', gap: 3 },
  coverageValue: { color: '#105B38', fontSize: 20, fontWeight: '900' },
  coverageLabel: { color: '#829087', fontSize: 7, fontWeight: '900', letterSpacing: 0.6 },
  coverageDivider: { width: 1, height: 30, backgroundColor: '#E7ECE7' },
  coverageNote: { color: '#829087', fontSize: 8, lineHeight: 12 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 9 },
  categoryCard: { width: '31.7%', minHeight: 126, borderRadius: 15, borderWidth: 1, borderColor: '#E1E7E1', backgroundColor: '#FFFFFF', padding: 5, justifyContent: 'flex-start', overflow: 'hidden' },
  categoryPhoto: { width: '100%', height: 78, borderRadius: 11, overflow: 'hidden', justifyContent: 'flex-start', backgroundColor: '#E8EEE9' },
  categoryPhotoImage: { borderRadius: 11 },
  categoryPhotoBadge: { margin: 6, width: 28, height: 28, borderRadius: 9, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' },
  categoryMark: { width: 35, height: 35, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  categoryGreen: { backgroundColor: '#E8F3EC' },
  categoryPurple: { backgroundColor: '#F1EAF7' },
  categoryGold: { backgroundColor: '#FBF2E2' },
  categorySymbol: { color: '#145C3B', fontSize: 21, fontWeight: '800' },
  categoryName: { color: '#26362C', fontSize: 10, fontWeight: '800', lineHeight: 14, marginTop: 7, paddingHorizontal: 5 },
  categoryArrow: { color: '#6416A8', fontSize: 12, fontWeight: '900', position: 'absolute', right: 10, top: 11 },
  orderServicesBanner: { flexDirection: 'row', gap: 12, padding: 15, borderRadius: 17, backgroundColor: '#F1E8FA', borderWidth: 1, borderColor: '#E0D0EF' },
  orderServicesIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: '#6416A8', alignItems: 'center', justifyContent: 'center' },
  orderServicesGlyph: { color: '#FFFFFF', fontSize: 25, fontWeight: '900' },
  orderServicesCopy: { flex: 1 },
  orderServicesTitle: { color: '#32104F', fontSize: 15, fontWeight: '900' },
  orderServicesText: { color: '#62516F', fontSize: 10, lineHeight: 15, marginTop: 4 },
  orderServicesLink: { color: '#6416A8', fontSize: 9, fontWeight: '900', letterSpacing: 0.45, marginTop: 9 },
  loadingPanel: { minHeight: 95, borderRadius: 15, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', gap: 8 },
  loadingText: { color: '#7A867E', fontSize: 11 },
  emptyPanel: { padding: 18, backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#E1E7E1' },
  emptyTitle: { color: '#26362C', fontSize: 13, fontWeight: '900' },
  emptyBody: { color: '#7A867E', fontSize: 11, lineHeight: 17, marginTop: 5 },
  actionGrid: { gap: 9 },
  actionCard: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E1E7E1', borderRadius: 14, padding: 11 },
  actionMark: { width: 39, height: 39, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  actionGlyph: { color: '#145C3B', fontSize: 22, fontWeight: '800' },
  actionCopy: { flex: 1 },
  actionTitle: { color: '#26362C', fontSize: 12, fontWeight: '900' },
  actionDetail: { color: '#7A867E', fontSize: 10, marginTop: 3 },
  actionArrow: { color: '#6416A8', fontSize: 17, fontWeight: '900', paddingHorizontal: 5 },
  insightPanel: { backgroundColor: '#54148D', borderRadius: 19, padding: 18, minHeight: 177, overflow: 'hidden' },
  insightTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  insightEyebrow: { color: '#E7D6F2', fontSize: 8, fontWeight: '900', letterSpacing: 1.5 },
  insightIndex: { color: '#E7D6F2', fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  insightTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', letterSpacing: -0.5, marginTop: 12, maxWidth: '78%' },
  insightBody: { color: '#E9DDF1', fontSize: 11, lineHeight: 17, marginTop: 7, maxWidth: '78%' },
  insightLink: { alignSelf: 'flex-start', marginTop: 12 },
  insightLinkText: { color: '#F2D58F', fontSize: 10, fontWeight: '900' },
  insightOrb: { position: 'absolute', right: 18, top: 48, width: 75, height: 75, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  insightOrbText: { color: '#F2D58F', fontSize: 43, fontWeight: '900' },
  trustPanel: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, padding: 14, backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#E1E7E1' },
  trustSeal: { width: 29, height: 29, borderRadius: 15, backgroundColor: '#E8F3EC', alignItems: 'center', justifyContent: 'center' },
  trustCheck: { color: '#105B38', fontSize: 16, fontWeight: '900' },
  trustCopy: { flex: 1 },
  trustTitle: { color: '#26362C', fontSize: 11, fontWeight: '900' },
  trustBody: { color: '#7A867E', fontSize: 10, lineHeight: 15, marginTop: 4 },
  dataMessage: { color: '#A15C21', fontSize: 10, lineHeight: 15 },
  footerLink: { alignSelf: 'center', paddingVertical: 8 },
  footer: { color: '#87938B', textAlign: 'center', fontSize: 8, fontWeight: '800', letterSpacing: 0.8, marginTop: 1 },
  bottomNav: { minHeight: 68, paddingTop: 9, paddingHorizontal: 7, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', backgroundColor: '#07532F', borderTopWidth: 3, borderTopColor: '#D69B2D' },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  navIcon: { color: '#FFFFFF', fontSize: 23, lineHeight: 25 },
  navActiveIcon: { color: '#FFC928', fontSize: 24, lineHeight: 25, fontWeight: '900' },
  navPlus: { color: '#FFC928', fontSize: 27, lineHeight: 25, fontWeight: '700' },
  navLabel: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  navActiveLabel: { color: '#FFC928', fontSize: 9, fontWeight: '900' },
});

import CountryPhoneInput from '@/components/CountryPhoneInput';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { Feather, Ionicons } from '@expo/vector-icons';

type ServiceCategory = { id: string; name: string; slug: string; description: string | null; icon_key: string | null };
type StateRow = { id: string; name: string };
type LgaRow = { id: string; name: string };
type CountryRow = { id: string; iso2: string; name: string; flag_emoji: string | null };
type Listing = {
  id: string; title: string; description: string | null; listing_type: 'product' | 'service';
  price_amount: number | null; currency_code: string; price_type: 'fixed' | 'starting_from' | 'quote';
  unit_label: string | null; availability_status: string;
  service_categories: { name: string; slug: string };
  service_provider_profiles: {
    id: string; business_name: string; description: string | null; phone_e164: string | null;
    street_address: string | null; state_id: string | null; local_government_id: string | null;
    states: { name: string } | null; local_governments: { name: string } | null;
  };
};

const serviceIcons: Record<string,string> = {
  shirt: '👕', scissors: '✂️', laptop: '💻', smartphone: '📱', 'book-open': '📚',
  printer: '🖨️', briefcase: '💼', house: '🏠', sparkles: '✨', utensils: '🍲',
  truck: '🚚', sprout: '🌱', camera: '📷', 'heart-pulse': '💚',
};
const iconFor = (key: string | null) => serviceIcons[key || ''] || '🛍️';

function money(value: number, currency: string) {
  try { return new Intl.NumberFormat('en-NG', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value); }
  catch { return currency + ' ' + value.toLocaleString('en-NG'); }
}

export default function OrderServicesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ stateId?: string; lgaId?: string }>();
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [countries, setCountries] = useState<CountryRow[]>([]);
  const [selectedCountryId, setSelectedCountryId] = useState<string | null>(null);
  const [states, setStates] = useState<StateRow[]>([]);
  const [lgas, setLgas] = useState<LgaRow[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedState, setSelectedState] = useState<string | null>(params.stateId || null);
  const [selectedLga, setSelectedLga] = useState<string | null>(params.lgaId || null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [locationModal, setLocationModal] = useState<'country' | 'state' | 'lga' | null>(null);
  const [orderListing, setOrderListing] = useState<Listing | null>(null);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) { setError('The PRICEWATCH service directory is not connected on this build.'); setLoading(false); return; }
    setLoading(true); setError('');
    const [categoryResult, listingResult, stateResult] = await Promise.all([
      supabase.from('service_categories').select('id,name,slug,description,icon_key').eq('is_active', true).order('sort_order'),
      (() => { let q = supabase.from('service_listings').select('id,title,description,listing_type,price_amount,currency_code,price_type,unit_label,availability_status,service_categories(name,slug),service_provider_profiles!inner(id,business_name,description,phone_e164,street_address,state_id,local_government_id,states:states(name),local_governments:local_governments(name))').eq('is_active', true).in('availability_status', ['available','limited']).order('created_at', { ascending: false }).limit(150); if (selectedCountryId) q = q.eq('service_provider_profiles.country_id', selectedCountryId); if (selectedState) q = q.eq('service_provider_profiles.state_id', selectedState); if (selectedLga) q = q.eq('service_provider_profiles.local_government_id', selectedLga); return q; })(),
      (() => { let q = supabase.from('states').select('id,name').eq('is_active', true).order('name'); if (selectedCountryId) q = q.eq('country_id', selectedCountryId); return q; })(),
    ]);
    const issue = categoryResult.error || listingResult.error || stateResult.error;
    if (issue) setError(issue.message);
    else {
      setCategories(categoryResult.data ?? []);
      setListings((listingResult.data ?? []) as unknown as Listing[]);
      setStates(stateResult.data ?? []);
    }
    setLoading(false);
  }, [selectedCountryId, selectedState, selectedLga]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    void (async () => {
      const { data, error: countryError } = await supabase.from('countries').select('id,iso2,name,flag_emoji').eq('is_active', true).order('name');
      if (!alive) return;
      if (countryError) { setError(countryError.message); return; }
      const rows = (data ?? []) as CountryRow[];
      setCountries(rows);
      const nigeria = rows.find(item => item.iso2 === 'NG');
      if (selectedState) {
        const { data: state } = await supabase.from('states').select('country_id').eq('id', selectedState).maybeSingle();
        if (alive && state?.country_id) setSelectedCountryId(state.country_id);
        else if (alive) setSelectedCountryId(nigeria?.id ?? rows[0]?.id ?? null);
      } else if (alive) {
        setSelectedCountryId(nigeria?.id ?? rows[0]?.id ?? null);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!supabase || !selectedState) { setLgas([]); setSelectedLga(null); return; }
    let alive = true;
    void supabase.from('local_governments').select('id,name').eq('state_id', selectedState).eq('is_active', true).order('name')
      .then(({ data, error: lgaError }) => { if (alive && !lgaError) setLgas(data ?? []); });
    return () => { alive = false; };
  }, [selectedState]);

  const visibleListings = useMemo(() => listings.filter((item) => {
    const provider = item.service_provider_profiles;
    const matchesCategory = !selectedCategory || categories.find(c => c.id === selectedCategory)?.slug === item.service_categories?.slug;
    const matchesState = !selectedState || provider?.state_id === selectedState;
    const matchesLga = !selectedLga || provider?.local_government_id === selectedLga;
    const searchText = [item.title, item.description, item.service_categories?.name, provider?.business_name, provider?.street_address].filter(Boolean).join(' ').toLowerCase();
    return matchesCategory && matchesState && matchesLga && (!query.trim() || searchText.includes(query.trim().toLowerCase()));
  }), [listings, categories, selectedCategory, selectedState, selectedLga, query]);

  const startOrder = async (item: Listing) => {
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) { Alert.alert('Sign in required', 'Please sign in to place an order or request a service.'); router.push('/auth'); return; }
    setOrderListing(item);
  };

  const placeOrder = async () => {
    if (!supabase || !orderListing) return;
    const amount = Number(quantity);
    if (!selectedState || !selectedLga) { Alert.alert('Choose your delivery location', 'Select your state and local government before placing an order.'); return; }
    if (!recipientName.trim() || !recipientPhone.trim() || !deliveryAddress.trim() || !Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Complete the delivery details', 'Enter the recipient, phone number, delivery address and a valid quantity.'); return;
    }
    setSubmitting(true);
    const isQuote = orderListing.price_type !== 'fixed' || orderListing.price_amount == null;
    const { data, error: orderError } = isQuote
      ? await supabase.rpc('request_service_quote', {
          p_listing_id: orderListing.id,
          p_delivery_state_id: selectedState,
          p_delivery_local_government_id: selectedLga,
          p_delivery_address: deliveryAddress.trim(),
          p_recipient_name: recipientName.trim(),
          p_recipient_phone: recipientPhone.trim(),
          p_customer_notes: notes.trim() || null,
        })
      : await supabase.rpc('place_service_order', {
          p_listing_id: orderListing.id,
          p_quantity: amount,
          p_delivery_state_id: selectedState,
          p_delivery_local_government_id: selectedLga,
          p_delivery_settlement_id: null,
          p_delivery_address: deliveryAddress.trim(),
          p_recipient_name: recipientName.trim(),
          p_recipient_phone: recipientPhone.trim(),
          p_customer_notes: notes.trim() || null,
        });
    setSubmitting(false);
    if (orderError) { Alert.alert(isQuote ? 'Enquiry not submitted' : 'Order not placed', orderError.message); return; }
    const result = Array.isArray(data) ? data[0] : data;
    setOrderListing(null); setRecipientName(''); setRecipientPhone(''); setDeliveryAddress(''); setQuantity('1'); setNotes('');
    Alert.alert(isQuote ? 'Quote request submitted' : 'Order request received', isQuote
      ? 'Your enquiry reference is ' + (result?.enquiry_number || 'created') + '. The provider can review your requirements and respond with a quote.'
      : 'Your order reference is ' + (result?.order_number || 'created') + '. The shop and PRICEWATCH delivery team can now coordinate fulfilment. Delivery fee and payment instructions will be confirmed before dispatch.');
  };

  const selectedCountry = countries.find(country => country.id === selectedCountryId);
  const selectedCountryName = selectedCountry?.name || 'Choose country';
  const selectedStateName = states.find(s => s.id === selectedState)?.name || 'All states / provinces';
  const selectedLgaName = lgas.find(l => l.id === selectedLga)?.name || 'All LGAs / districts';

  return (
    <View style={s.page}>
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.top}>
          <Pressable onPress={() => router.back()}><Text style={s.back}>‹ Back</Text></Pressable>
          <Text style={s.brand}>PRICEWATCH <Text style={s.brandGreen}>AFRICA</Text></Text>
        </View>
        <View style={s.hero}>
          <Text style={s.eyebrow}>LOCAL COMMERCE & DELIVERY</Text>
          <Text style={s.title}>Order Services</Text>
          <Text style={s.heroCopy}>Find trusted local shops and professionals, request what you need and let our delivery team bring eligible orders to you.</Text>
          <View style={s.promise}><Text style={s.promiseIcon}>🚚</Text><Text style={s.promiseText}>Shop locally · Request delivery · Track fulfilment</Text></View>
        </View>
        <View style={s.serviceActions}><Pressable onPress={() => router.push('/register-shop')} style={s.registerLink}><Text style={s.registerLinkText}>Own a shop or offer a service? Register your business  →</Text></Pressable><Pressable onPress={() => router.push('/orders')} style={s.ordersLink}><Text style={s.ordersLinkText}>My Orders & Delivery Tracking  →</Text></Pressable></View>

        <Text style={s.sectionTitle}>What are you looking for?</Text>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search shops, books, clothing, repairs…" placeholderTextColor="#87938B" style={s.search} />
        <View style={s.filters}>
          <Pressable style={s.filter} onPress={() => setLocationModal('country')}><Text style={s.filterCaption}>COUNTRY</Text><View style={s.filterValueRow}>{!!selectedCountry?.flag_emoji && <Text style={s.countryFlag}>{selectedCountry.flag_emoji}</Text>}<Text numberOfLines={1} style={s.filterValue}>{selectedCountryName}</Text><Feather name="chevron-down" size={18} color="#6416A8"/></View></Pressable>
          <Pressable style={s.filter} onPress={() => selectedCountryId ? setLocationModal('state') : Alert.alert('Choose a country first','Select a country before choosing a state or province.')}><Text style={s.filterCaption}>STATE / PROVINCE</Text><View style={s.filterValueRow}><Text style={s.filterValue}>{selectedStateName}</Text><Feather name="chevron-down" size={18} color="#6416A8"/></View></Pressable>
        </View>
        <Pressable style={s.filterFull} onPress={() => selectedState ? setLocationModal('lga') : Alert.alert('Choose a state first','Select a state or province to view its local governments or districts.')}><Text style={s.filterCaption}>LOCAL GOVERNMENT / DISTRICT</Text><View style={s.filterValueRow}><Text style={s.filterValue}>{selectedLgaName}</Text><Feather name="chevron-down" size={18} color="#6416A8"/></View></Pressable>

        <Text style={s.sectionTitle}>Explore services</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categoryRow}>
          <Pressable onPress={() => setSelectedCategory(null)} style={[s.categoryChip,!selectedCategory && s.categoryChipActive]}><Text style={[s.categoryChipText,!selectedCategory && s.categoryChipTextActive]}>All</Text></Pressable>
          {categories.map(c => <Pressable key={c.id} onPress={() => setSelectedCategory(c.id)} style={[s.categoryChip,selectedCategory===c.id && s.categoryChipActive]}><Text style={[s.categoryChipText,selectedCategory===c.id && s.categoryChipTextActive]}>{iconFor(c.icon_key)}  {c.name}</Text></Pressable>)}
        </ScrollView>

        <View style={s.headingRow}><View><Text style={s.sectionTitle}>Shops & professionals</Text><Text style={s.sub}>{visibleListings.length} available listings</Text></View><Pressable onPress={() => void load()}><Text style={s.refresh}>Refresh ↻</Text></Pressable></View>
        {loading ? <View style={s.state}><ActivityIndicator color="#105B38"/><Text style={s.sub}>Loading verified local listings…</Text></View>
        : error ? <View style={s.empty}><Text style={s.emptyTitle}>Directory unavailable</Text><Text style={s.sub}>{error}</Text></View>
        : visibleListings.length === 0 ? <View style={s.empty}>
          <Text style={s.emptyIcon}>🛍️</Text>
          <Text style={s.emptyTitle}>No verified listings in this selection yet</Text>
          <Text style={s.sub}>We will show shops and service providers here as they complete registration and verification. No sample shops or invented prices are displayed.</Text>
          <Pressable onPress={() => router.push('/register-shop')} style={s.reset}><Text style={s.resetText}>Register your shop or service business</Text></Pressable>
          <Pressable onPress={() => { setSelectedCategory(null); setSelectedState(null); setSelectedLga(null); setQuery(''); }} style={s.reset}><Text style={s.resetText}>Clear filters</Text></Pressable>
        </View>
        : visibleListings.map(item => <View key={item.id} style={s.listing}>
          <View style={s.listingTop}><View style={s.listingIcon}><Text style={s.listingEmoji}>{iconFor(categories.find(c=>c.slug===item.service_categories?.slug)?.icon_key || null)}</Text></View><View style={s.listingInfo}><Text style={s.listingName}>{item.title}</Text><Text style={s.listingCategory}>{item.service_categories?.name}</Text></View><View style={s.verified}><Text style={s.verifiedText}>✓ Verified</Text></View></View>
          <Text style={s.shop}>{item.service_provider_profiles?.business_name}</Text>
          <Text style={s.location}>{[item.service_provider_profiles?.street_address,item.service_provider_profiles?.local_governments?.name,item.service_provider_profiles?.states?.name].filter(Boolean).join(' · ')}</Text>
          {!!item.description && <Text style={s.description}>{item.description}</Text>}
          <View style={s.listingBottom}><Text style={s.price}>{item.price_type==='quote' || item.price_amount==null ? 'Request a quote' : (item.price_type==='starting_from'?'From ':'')+money(Number(item.price_amount),item.currency_code)}{item.unit_label ? ' / '+item.unit_label : ''}</Text><Pressable onPress={() => void startOrder(item)} style={s.orderButton}><Text style={s.orderButtonText}>{item.price_type==='quote'?'Request service':'Order now'}</Text></Pressable></View>
        </View>)}

        <View style={s.note}><Text style={s.noteTitle}>How delivery works</Text><Text style={s.noteText}>1. Choose a verified shop or service provider.  2. Submit your order and delivery address.  3. Our operations team confirms availability, delivery fee and payment instructions.  4. An assigned delivery agent fulfils the order.</Text></View>
        <Text style={s.footer}>PRICEWATCH AFRICA · Know the price before you buy.</Text>
      </ScrollView>

      <Modal visible={!!locationModal} transparent animationType="slide" onRequestClose={() => setLocationModal(null)}>
        <View style={s.modalShade}><View style={s.modalCard}><View style={s.headingRow}><Text style={s.sectionTitle}>{locationModal==='country'?'Choose a country':locationModal==='state'?'Choose a state / province':'Choose a local government / district'}</Text><Pressable onPress={() => setLocationModal(null)}><Ionicons name="close" size={22} color="#6416A8"/></Pressable></View><ScrollView style={{maxHeight:420}}>
          {(locationModal==='country'?countries:locationModal==='state'?states:lgas).map((item:any)=><Pressable key={item.id} style={s.option} onPress={() => { if(locationModal==='country'){setSelectedCountryId(item.id);setSelectedState(null);setSelectedLga(null);}else if(locationModal==='state'){setSelectedState(item.id);setSelectedLga(null);}else{setSelectedLga(item.id);}setLocationModal(null); }}><View style={s.optionNameRow}>{locationModal==='country'&&!!item.flag_emoji&&<Text style={s.countryFlag}>{item.flag_emoji}</Text>}<Text style={s.optionText}>{item.name}</Text></View><Feather name="chevron-right" size={18} color="#6416A8"/></Pressable>)}
        </ScrollView></View></View>
      </Modal>

      <Modal visible={!!orderListing} transparent animationType="slide" onRequestClose={() => setOrderListing(null)}>
        <View style={s.modalShade}><View style={s.modalCard}><View style={s.headingRow}><Text style={s.sectionTitle}>Delivery details</Text><Pressable onPress={() => setOrderListing(null)}><Text style={s.close}>✕</Text></Pressable></View><Text style={s.sub}>{orderListing?.title} · {orderListing?.service_provider_profiles?.business_name}</Text>
          <TextInput value={recipientName} onChangeText={setRecipientName} placeholder="Recipient's full name" style={s.field}/>
          <CountryPhoneInput value={recipientPhone} onChange={setRecipientPhone}/>
          <TextInput value={quantity} onChangeText={setQuantity} placeholder="Quantity" keyboardType="decimal-pad" style={s.field}/>
          <TextInput value={deliveryAddress} onChangeText={setDeliveryAddress} placeholder="Full delivery address, town and landmark" multiline style={[s.field,s.multiline]}/>
          <TextInput value={notes} onChangeText={setNotes} placeholder="Additional instructions (optional)" multiline style={[s.field,s.multiline]}/>
          <Text style={s.sub}>Delivery charges and payment instructions will be confirmed by the operations team before dispatch.</Text>
          <Pressable disabled={submitting} onPress={() => void placeOrder()} style={[s.submit,submitting&&{opacity:0.6}]}><Text style={s.submitText}>{submitting?'Submitting…':'Place order request'}</Text></Pressable>
        </View></View>
      </Modal>
    </View>
  );
}

const s=StyleSheet.create({
  page:{flex:1,backgroundColor:'#F4F6F3'},content:{padding:18,paddingBottom:34,gap:14},
  top:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:4},back:{color:'#16784A',fontSize:14,fontWeight:'800'},brand:{color:'#17251D',fontSize:14,fontWeight:'900'},brandGreen:{color:'#16784A'},serviceActions:{gap:7},registerLink:{backgroundColor:'#F1E8FA',borderWidth:1,borderColor:'#E0D0EF',borderRadius:12,padding:12,alignItems:'center'},registerLinkText:{color:'#6416A8',fontSize:10,fontWeight:'900'},ordersLink:{backgroundColor:'#E8F3EC',borderWidth:1,borderColor:'#CDE3D3',borderRadius:12,padding:11,alignItems:'center'},ordersLinkText:{color:'#105B38',fontSize:10,fontWeight:'900'},
  hero:{backgroundColor:'#105B38',borderRadius:20,padding:19,gap:9},eyebrow:{color:'#E7C76F',fontSize:9,fontWeight:'900',letterSpacing:1.4},title:{color:'#FFFFFF',fontSize:27,fontWeight:'900'},heroCopy:{color:'#E0EEE5',fontSize:12,lineHeight:18},promise:{flexDirection:'row',alignItems:'center',gap:8,marginTop:4},promiseIcon:{fontSize:17},promiseText:{color:'#F6E8C8',fontSize:10,fontWeight:'800'},
  sectionTitle:{color:'#17251D',fontSize:16,fontWeight:'900'},search:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E0E7E1',borderRadius:13,paddingHorizontal:13,paddingVertical:12,color:'#17251D',fontSize:12},
  filters:{flexDirection:'row',gap:9},filter:{flex:1,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E0E7E1',borderRadius:12,padding:11},filterFull:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E0E7E1',borderRadius:12,padding:11},countryFlag:{fontSize:16},optionNameRow:{flexDirection:'row',alignItems:'center',gap:9,flex:1},filterCaption:{color:'#849087',fontSize:8,fontWeight:'900',letterSpacing:0.8},filterValueRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6,marginTop:5},filterValue:{color:'#26362C',fontSize:11,fontWeight:'800',flex:1},
  categoryRow:{gap:8,paddingVertical:2},categoryChip:{paddingHorizontal:12,paddingVertical:9,borderRadius:18,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E1E7E1'},categoryChipActive:{backgroundColor:'#6416A8',borderColor:'#6416A8'},categoryChipText:{fontSize:10,color:'#4E5D53',fontWeight:'800'},categoryChipTextActive:{color:'#FFFFFF'},
  headingRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},sub:{color:'#7A867E',fontSize:10,lineHeight:16,marginTop:4},refresh:{color:'#6416A8',fontSize:10,fontWeight:'900'},
  state:{minHeight:120,alignItems:'center',justifyContent:'center',gap:9,backgroundColor:'#FFFFFF',borderRadius:16,padding:18},empty:{alignItems:'center',padding:20,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E1E7E1',borderRadius:16,gap:8},emptyIcon:{fontSize:32},emptyTitle:{fontSize:14,fontWeight:'900',color:'#26362C',textAlign:'center'},reset:{padding:10},resetText:{color:'#6416A8',fontSize:11,fontWeight:'900'},
  listing:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#E1E7E1',borderRadius:16,padding:13,gap:8},listingTop:{flexDirection:'row',alignItems:'center',gap:10},listingIcon:{width:43,height:43,borderRadius:13,backgroundColor:'#F1E8FA',alignItems:'center',justifyContent:'center'},listingEmoji:{fontSize:22},listingInfo:{flex:1},listingName:{fontSize:13,fontWeight:'900',color:'#17251D'},listingCategory:{fontSize:9,color:'#7A867E',marginTop:3},verified:{backgroundColor:'#E8F3EC',paddingHorizontal:8,paddingVertical:5,borderRadius:12},verifiedText:{fontSize:8,color:'#105B38',fontWeight:'900'},shop:{fontSize:11,fontWeight:'800',color:'#33443A'},location:{fontSize:9,color:'#7A867E'},description:{fontSize:10,color:'#68766D',lineHeight:15},listingBottom:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:3},price:{fontSize:12,fontWeight:'900',color:'#105B38',flex:1},orderButton:{backgroundColor:'#6416A8',paddingHorizontal:13,paddingVertical:10,borderRadius:10},orderButtonText:{fontSize:10,color:'#FFFFFF',fontWeight:'900'},
  note:{backgroundColor:'#E8F3EC',borderRadius:14,padding:14,gap:6},noteTitle:{color:'#105B38',fontSize:12,fontWeight:'900'},noteText:{color:'#52675A',fontSize:10,lineHeight:16},footer:{color:'#8A968D',fontSize:8,textAlign:'center',fontWeight:'800',letterSpacing:0.7,marginTop:8},
  modalShade:{flex:1,backgroundColor:'rgba(12,20,15,0.55)',justifyContent:'flex-end'},modalCard:{backgroundColor:'#F8FAF8',borderTopLeftRadius:22,borderTopRightRadius:22,padding:18,gap:11},close:{color:'#6416A8',fontSize:18,fontWeight:'900',padding:4},option:{paddingVertical:13,borderBottomWidth:1,borderBottomColor:'#E6EBE6',flexDirection:'row',justifyContent:'space-between'},optionText:{fontSize:12,color:'#26362C',fontWeight:'700'},optionArrow:{color:'#6416A8',fontSize:18},field:{backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#DCE5DD',borderRadius:11,paddingHorizontal:12,paddingVertical:11,color:'#17251D',fontSize:12},multiline:{minHeight:66,textAlignVertical:'top'},submit:{backgroundColor:'#105B38',borderRadius:12,padding:14,alignItems:'center'},submitText:{color:'#FFFFFF',fontSize:12,fontWeight:'900'}
});

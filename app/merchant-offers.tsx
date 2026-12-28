import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,Alert,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {supabase} from '@/lib/supabase';

type ProductChoice={variantId:string;label:string};
type OfferRow={id:string;price_amount:number;availability_status:string;listing_status:string;created_at:string;product_variants:{variant_name:string;products:{name:string}|null}|null};
export default function MerchantOffersScreen(){
 const router=useRouter();
 const [choices,setChoices]=useState<ProductChoice[]>([]);
 const [selected,setSelected]=useState('');
 const [price,setPrice]=useState('');
 const [availability,setAvailability]=useState('available');
 const [offers,setOffers]=useState<OfferRow[]>([]);
 const [verified,setVerified]=useState(false);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 const load=useCallback(async()=>{
  const client=supabase;
  if(!client){setError('PRICEWATCH connection unavailable.');setLoading(false);return;}
  setLoading(true);setError('');
  const {data:{user}}=await client.auth.getUser();
  if(!user){setError('Sign in to manage shop offers.');setLoading(false);return;}
  const {data:provider,error:pError}=await client.from('service_provider_profiles')
   .select('id,verification_status,is_active,merchant_profile_id').eq('user_id',user.id).eq('provider_type','shop').maybeSingle();
  if(pError||!provider){setError(pError?.message||'Register your shop before submitting offers.');setLoading(false);return;}
  const isVerified=provider.verification_status==='verified'&&provider.is_active===true&&!!provider.merchant_profile_id;
  setVerified(isVerified);
  const {data:confirmations,error:cError}=await client.from('seller_product_confirmations')
   .select('product_variant_id,product_variants(variant_name,products(name))')
   .eq('provider_id',provider.id).eq('status','verified').order('created_at',{ascending:false});
  if(cError){setError(cError.message);setLoading(false);return;}
  const seen=new Set<string>();
  const options=(confirmations||[]).filter((x:any)=>{if(seen.has(x.product_variant_id))return false;seen.add(x.product_variant_id);return true;})
   .map((x:any)=>({variantId:x.product_variant_id,label:[x.product_variants?.products?.name,x.product_variants?.variant_name].filter(Boolean).join(' — ')||'Verified catalogue variant'}));
  setChoices(options);
  if(!selected&&options.length)setSelected(options[0].variantId);
  if(provider.merchant_profile_id){
   const {data:listingRows,error:lError}=await client.from('merchant_listings')
    .select('id,price_amount,availability_status,listing_status,created_at,product_variants(variant_name,products(name))')
    .eq('merchant_id',provider.merchant_profile_id).order('created_at',{ascending:false}).limit(50);
   if(lError)setError(lError.message);else setOffers((listingRows||[]) as unknown as OfferRow[]);
  }
  setLoading(false);
 },[selected]);
 useEffect(()=>{void load();},[load]);
 async function submit(){
  const client=supabase;if(!client)return;
  const amount=Number(price.replace(/,/g,''));
  if(!selected){Alert.alert('Choose a verified product','Confirm and obtain approval for the exact product variant first.');return;}
  if(!Number.isFinite(amount)||amount<=0){Alert.alert('Enter a valid price','The selling price must be greater than zero.');return;}
  setSaving(true);setError('');
  const {error:saveError}=await client.rpc('submit_merchant_offer',{p_product_variant_id:selected,p_price_amount:amount,p_availability_status:availability});
  setSaving(false);
  if(saveError){setError(saveError.message);return;}
  setPrice('');
  Alert.alert('Offer submitted','Your actual price and availability have been saved in Supabase and are awaiting review.');
  await load();
 }
 if(loading)return <View style={s.center}><ActivityIndicator color="#105B38"/><Text style={s.muted}>Loading verified shop products…</Text></View>;
 return <View style={s.page}><ScrollView contentContainerStyle={s.content}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back</Text></Pressable>
  <View style={s.hero}><Text style={s.eyebrow}>MERCHANT DASHBOARD</Text><Text style={s.title}>Product prices and offers</Text><Text style={s.heroText}>Submit the real selling price and current availability for products your shop carries.</Text></View>
  {!!error&&<Text style={s.error}>{error}</Text>}
  {!verified?<View style={s.card}><Text style={s.cardTitle}>Shop verification required</Text><Text style={s.muted}>Your shop must be approved and active before it can publish price offers. Product confirmation alone does not activate a shop.</Text></View>:<>
   <View style={s.card}><Text style={s.cardTitle}>Submit a product offer</Text>
    <Text style={s.label}>Verified product and exact variant</Text>
    {choices.length?choices.map(x=><Pressable key={x.variantId} onPress={()=>setSelected(x.variantId)} style={[s.choice,selected===x.variantId&&s.choiceActive]}><Text style={[s.choiceText,selected===x.variantId&&{color:'#105B38'}]}>{x.label}</Text><Text>{selected===x.variantId?'✓':'○'}</Text></Pressable>):<Text style={s.muted}>No product confirmations have been approved for this shop yet. Use “Confirm products I carry” first.</Text>}
    <Text style={s.label}>Actual shop selling price (NGN) *</Text><TextInput value={price} onChangeText={setPrice} placeholder="Enter current selling price" keyboardType="decimal-pad" style={s.input}/>
    <Text style={s.label}>Availability</Text><View style={s.row}>{[{v:'available',t:'Available'},{v:'limited',t:'Limited'},{v:'out_of_stock',t:'Out of stock'}].map(x=><Pressable key={x.v} onPress={()=>setAvailability(x.v)} style={[s.chip,availability===x.v&&s.chipActive]}><Text style={[s.chipText,availability===x.v&&s.chipTextActive]}>{x.t}</Text></Pressable>)}</View>
    <Pressable disabled={saving} onPress={()=>void submit()} style={s.submit}><Text style={s.submitText}>{saving?'Submitting…':'Submit offer for review'}</Text></Pressable>
    <Text style={s.muted}>Offers remain private until reviewed and published. Enter only prices your shop currently charges.</Text>
   </View>
  </>}
  <View style={s.rowHead}><Text style={s.section}>Your submitted offers</Text><Pressable onPress={()=>void load()}><Text style={s.refresh}>Refresh</Text></Pressable></View>
  {offers.length?offers.map(x=><View key={x.id} style={s.offer}><Text style={s.offerTitle}>{x.product_variants?.products?.name||'Catalogue product'}</Text><Text style={s.muted}>{x.product_variants?.variant_name||'Exact variant'}</Text><Text style={s.amount}>₦{Number(x.price_amount).toLocaleString('en-NG')}</Text><Text style={s.status}>Status: {x.listing_status} · {x.availability_status.replaceAll('_',' ')}</Text></View>):<View style={s.card}><Text style={s.muted}>No offers have been submitted by this shop yet.</Text></View>}
  </ScrollView></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4F6F3'},content:{padding:17,paddingBottom:35,gap:12},center:{flex:1,alignItems:'center',justifyContent:'center',gap:10},back:{color:'#105B38',fontWeight:'900',paddingVertical:5},hero:{backgroundColor:'#105B38',borderRadius:17,padding:18,gap:7},eyebrow:{fontSize:9,color:'#E7C76F',fontWeight:'900',letterSpacing:1},title:{fontSize:23,color:'#fff',fontWeight:'900'},heroText:{fontSize:11,color:'#E0EEE5',lineHeight:17},card:{backgroundColor:'#fff',borderRadius:14,padding:14,gap:9,borderWidth:1,borderColor:'#E1E8E1'},cardTitle:{fontSize:14,fontWeight:'900',color:'#17251D'},label:{fontSize:10,fontWeight:'900',color:'#34463A',marginTop:5},choice:{padding:11,borderWidth:1,borderColor:'#E0E7E1',borderRadius:9,flexDirection:'row',justifyContent:'space-between',gap:8},choiceActive:{borderColor:'#16784A',backgroundColor:'#EAF4ED'},choiceText:{flex:1,fontSize:11,color:'#33443A'},input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DDE6DF',borderRadius:10,padding:12,fontSize:13,color:'#17251D'},row:{flexDirection:'row',flexWrap:'wrap',gap:7},chip:{borderWidth:1,borderColor:'#DDE6DF',borderRadius:18,paddingHorizontal:11,paddingVertical:9},chipActive:{backgroundColor:'#6416A8',borderColor:'#6416A8'},chipText:{fontSize:10,color:'#4C5B51',fontWeight:'800'},chipTextActive:{color:'#fff'},submit:{backgroundColor:'#105B38',padding:14,borderRadius:10,alignItems:'center'},submitText:{color:'#fff',fontWeight:'900',fontSize:12},muted:{fontSize:10,color:'#738078',lineHeight:16},error:{color:'#B42318',backgroundColor:'#FCE9E9',padding:10,borderRadius:8,fontSize:11},rowHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},section:{fontSize:15,fontWeight:'900',color:'#17251D'},refresh:{fontSize:10,color:'#6416A8',fontWeight:'900'},offer:{backgroundColor:'#fff',padding:13,borderRadius:12,gap:4,borderWidth:1,borderColor:'#E1E8E1'},offerTitle:{fontSize:12,fontWeight:'900',color:'#17251D'},amount:{fontSize:16,fontWeight:'900',color:'#105B38'},status:{fontSize:10,color:'#6416A8',fontWeight:'900'}});

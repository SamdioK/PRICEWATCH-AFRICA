import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,Alert,Image,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {supabase} from '@/lib/supabase';

type ReviewRow={id:string;provider_id:string;seller_user_id:string;product_variant_id:string;seller_photo_path:string;seller_confirmed_brand:string|null;seller_confirmed_pack:string|null;seller_attestation:string;status:string;created_at:string;review_note:string|null;product_variants:{variant_name:string;products:{name:string}|null}|null};
type DisplayRow=ReviewRow&{photoUrl:string|null;shopName:string};
export default function SellerProductReviewScreen(){
 const router=useRouter();const [rows,setRows]=useState<DisplayRow[]>([]);const [notes,setNotes]=useState<Record<string,string>>({});
 const [loading,setLoading]=useState(true);const [busyId,setBusyId]=useState('');const [error,setError]=useState('');const [authorised,setAuthorised]=useState(false);
 const load=useCallback(async()=>{
  const client=supabase;
  if(!client){setError('PRICEWATCH connection unavailable.');setLoading(false);return;}
  setLoading(true);setError('');
  const {data:{user},error:authError}=await client.auth.getUser();
  if(authError||!user){setError('Sign in with an authorised catalogue administrator account.');setLoading(false);return;}
  const {data:roles,error:roleError}=await client.from('user_role_assignments').select('role,expires_at').eq('user_id',user.id).in('role',['catalogue_admin','admin','platform_admin']);
  if(roleError||!roles?.some(r=>(!r.expires_at||new Date(r.expires_at)>new Date()))){setError('This account is not authorised to review seller products.');setLoading(false);return;}
  setAuthorised(true);
  const {data,error:loadError}=await client.from('seller_product_confirmations')
   .select('id,provider_id,seller_user_id,product_variant_id,seller_photo_path,seller_confirmed_brand,seller_confirmed_pack,seller_attestation,status,created_at,review_note,product_variants(variant_name,products(name))')
   .eq('status','pending').order('created_at',{ascending:true}).limit(100);
  if(loadError){setError(loadError.message);setRows([]);setLoading(false);return;}
  const pending=(data||[]) as unknown as ReviewRow[];
  const providerIds=[...new Set(pending.map(x=>x.provider_id))];
  const shops=providerIds.length?await client.from('service_provider_profiles').select('id,business_name').in('id',providerIds):{data:[],error:null};
  const shopRows=(shops.data||[]) as unknown as Array<{id:string;business_name:string|null}>;
  const shopMap=new Map<string,string>(shopRows.map(x=>[x.id,x.business_name||'Registered shop']));
  const display=await Promise.all(pending.map(async row=>{
   const {data:photo}=await client.storage.from('seller-product-evidence').createSignedUrl(row.seller_photo_path,900);
   return {...row,photoUrl:photo?.signedUrl||null,shopName:shopMap.get(row.provider_id)||'Registered shop'};
  }));
  setRows(display);if(shops.error)setError(shops.error.message);setLoading(false);
 },[]);
 useEffect(()=>{void load();},[load]);
 async function decide(row:DisplayRow,decision:'verified'|'rejected'){
  const client=supabase;
  if(!client)return;
  const note=notes[row.id]?.trim()||'';
  if(decision==='rejected'&&!note){Alert.alert('Review note required','Explain briefly why this product confirmation is being rejected.');return;}
  setBusyId(row.id);setError('');
  const {error:reviewError}=await client.rpc('review_seller_product_confirmation',{p_confirmation_id:row.id,p_decision:decision,p_review_note:note||null});
  setBusyId('');
  if(reviewError){setError(reviewError.message);return;}
  setRows(old=>old.filter(x=>x.id!==row.id));
  Alert.alert(decision==='verified'?'Product confirmation approved':'Product confirmation rejected',decision==='verified'?'The seller confirmation is verified. This does not create a price, listing or stock offer.':'The seller has been notified through the review status.');
 }
 if(loading)return <View style={s.center}><ActivityIndicator color="#07532F"/><Text style={s.muted}>Checking review permissions…</Text></View>;
 return <View style={s.page}><View style={s.header}><Pressable onPress={()=>router.back()}><Ionicons name="arrow-back" size={23} color="#fff"/></Pressable><View style={{flex:1}}><Text style={s.heading}>Seller product review</Text><Text style={s.sub}>Verify photographs and exact variants</Text></View><Ionicons name="shield-checkmark" size={23} color="#F4C52D"/></View>
 <ScrollView contentContainerStyle={s.content}>
 {!!error&&<Text style={s.error}>{error}</Text>}
 {!authorised?<View style={s.empty}><Text style={s.emptyTitle}>Restricted administration</Text><Text style={s.muted}>Only authorised catalogue administrators can review seller submissions.</Text></View>:<>
 <View style={s.banner}><Text style={s.bannerTitle}>Pending seller confirmations</Text><Text style={s.bannerText}>Check the actual product photograph, exact catalogue variant and seller's confirmation. Approval verifies the seller's product claim only; it does not publish a price or guarantee current stock.</Text></View>
 <View style={s.rowHead}><Text style={s.section}>Review queue</Text><Text style={s.count}>{rows.length} pending</Text><Pressable onPress={()=>void load()}><Ionicons name="refresh" size={20} color="#6416A8"/></Pressable></View>
 {rows.length===0?<View style={s.empty}><Ionicons name="checkmark-done-circle-outline" size={36} color="#087C3B"/><Text style={s.emptyTitle}>No pending submissions</Text><Text style={s.muted}>New seller product confirmations will appear here.</Text></View>:rows.map(row=><View key={row.id} style={s.card}>
  {row.photoUrl?<Image source={{uri:row.photoUrl}} style={s.photo} resizeMode="contain"/>:<View style={s.noPhoto}><Ionicons name="image-outline" size={28} color="#8A7A9C"/><Text style={s.muted}>Photo unavailable</Text></View>}
  <Text style={s.product}>{row.product_variants?.products?.name||'Catalogue product'}</Text>
  <Text style={s.variant}>{row.product_variants?.variant_name||'Variant unavailable'}</Text>
  <Text style={s.shop}>Shop: {row.shopName}</Text>
  {!!row.seller_confirmed_brand&&<Text style={s.detail}>Seller brand: {row.seller_confirmed_brand}</Text>}
  {!!row.seller_confirmed_pack&&<Text style={s.detail}>Seller pack: {row.seller_confirmed_pack}</Text>}
  <Text style={s.attest}>{row.seller_attestation}</Text>
  <Text style={s.date}>Submitted {new Date(row.created_at).toLocaleString('en-GB')}</Text>
  <TextInput value={notes[row.id]||''} onChangeText={value=>setNotes(old=>({...old,[row.id]:value}))} placeholder="Review note (required when rejecting)" multiline style={s.input}/>
  <View style={s.actions}><Pressable disabled={!!busyId} onPress={()=>void decide(row,'rejected')} style={s.reject}><Text style={s.rejectText}>{busyId===row.id?'Saving…':'Reject'}</Text></Pressable><Pressable disabled={!!busyId} onPress={()=>void decide(row,'verified')} style={s.approve}><Text style={s.approveText}>Verify product</Text></Pressable></View>
 </View>)}
 </>}
 </ScrollView></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4F6F3'},center:{flex:1,alignItems:'center',justifyContent:'center',gap:10},header:{backgroundColor:'#07532F',paddingTop:48,paddingBottom:17,paddingHorizontal:17,flexDirection:'row',alignItems:'center',gap:13,borderBottomWidth:4,borderBottomColor:'#F4C52D'},heading:{fontSize:18,fontWeight:'900',color:'#fff'},sub:{fontSize:10,color:'#E1F0E6',marginTop:3},content:{padding:15,paddingBottom:35,gap:12},banner:{backgroundColor:'#E4F3E8',borderRadius:13,padding:14,gap:6},bannerTitle:{fontSize:14,fontWeight:'900',color:'#07532F'},bannerText:{fontSize:11,lineHeight:17,color:'#355341'},rowHead:{flexDirection:'row',alignItems:'center',gap:10},section:{flex:1,fontSize:16,fontWeight:'900',color:'#17251D'},count:{fontSize:10,fontWeight:'900',color:'#6416A8'},card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E1E8E1',borderRadius:14,padding:13,gap:7},photo:{width:'100%',height:220,backgroundColor:'#F6F7F6',borderRadius:10},noPhoto:{height:120,backgroundColor:'#F0ECF3',alignItems:'center',justifyContent:'center',gap:6},product:{fontSize:15,fontWeight:'900',color:'#17251D'},variant:{fontSize:12,fontWeight:'800',color:'#6416A8'},shop:{fontSize:11,fontWeight:'900',color:'#176B3E'},detail:{fontSize:11,color:'#44544A'},attest:{fontSize:10,lineHeight:15,color:'#5B685F',backgroundColor:'#F4F6F4',padding:9,borderRadius:8},date:{fontSize:9,color:'#7A867E'},input:{minHeight:54,textAlignVertical:'top',backgroundColor:'#fff',borderWidth:1,borderColor:'#DDE6DF',borderRadius:10,padding:10,fontSize:11,color:'#17251D'},actions:{flexDirection:'row',gap:9},reject:{flex:1,borderWidth:1,borderColor:'#C94B4B',borderRadius:10,padding:12,alignItems:'center'},rejectText:{fontSize:11,fontWeight:'900',color:'#B42318'},approve:{flex:1,backgroundColor:'#087C3B',borderRadius:10,padding:12,alignItems:'center'},approveText:{fontSize:11,fontWeight:'900',color:'#fff'},empty:{backgroundColor:'#fff',padding:24,borderRadius:14,alignItems:'center',gap:8},emptyTitle:{fontSize:14,fontWeight:'900',color:'#17251D'},muted:{fontSize:11,color:'#738078',lineHeight:16,textAlign:'center'},error:{fontSize:11,color:'#B42318',backgroundColor:'#FCE9E9',padding:10,borderRadius:9}});

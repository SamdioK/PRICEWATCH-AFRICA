import {useEffect,useState} from 'react';
import {ActivityIndicator,Alert,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {supabase} from '@/lib/supabase';
type Category={id:string;name:string};
type Provider={id:string;business_name:string;verification_status:string};
export default function ManageListingsScreen(){
 const router=useRouter();
 const [provider,setProvider]=useState<Provider|null>(null);
 const [categories,setCategories]=useState<Category[]>([]);
 const [selectedCategory,setSelectedCategory]=useState<Category|null>(null);
 const [title,setTitle]=useState('');
 const [description,setDescription]=useState('');
 const [price,setPrice]=useState('');
 const [unit,setUnit]=useState('');
 const [listingType,setListingType]=useState<'product'|'service'>('product');
 const [priceType,setPriceType]=useState<'fixed'|'starting_from'|'quote'>('fixed');
 const [categoryModal,setCategoryModal]=useState(false);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 useEffect(()=>{let active=true;void(async()=>{
  if(!supabase){setError('The service directory is not connected.');setLoading(false);return;}
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setError('Sign in to manage a business listing.');setLoading(false);return;}
  const [{data:p,error:pError},{data:c,error:cError}]=await Promise.all([
   supabase.from('service_provider_profiles').select('id,business_name,verification_status').eq('user_id',user.id).maybeSingle(),
   supabase.from('service_categories').select('id,name').eq('is_active',true).order('sort_order')
  ]);
  if(!active)return;
  if(pError||cError)setError(pError?.message||cError?.message||'Could not load business information.');
  setProvider(p);setCategories(c??[]);setLoading(false);
 })();return()=>{active=false;};},[]);
 async function save(){
  if(!supabase||!provider)return;
  if(!title.trim()||!selectedCategory){Alert.alert('Complete the listing','Enter a title and choose a category.');return;}
  const amount=price.trim()?Number(price):null;
  if(priceType!=='quote'&&(amount===null||!Number.isFinite(amount)||amount<0)){Alert.alert('Enter a valid price','Provide a price or choose Request a quote.');return;}
  setSaving(true);setError('');
  const {error:saveError}=await supabase.from('service_listings').insert({
   provider_id:provider.id,category_id:selectedCategory.id,listing_type:listingType,title:title.trim(),
   description:description.trim()||null,price_amount:priceType==='quote'?null:amount,
   price_type:priceType,unit_label:unit.trim()||null,currency_code:'NGN',is_active:false
  });
  setSaving(false);
  if(saveError){setError(saveError.message);return;}
  setTitle('');setDescription('');setPrice('');setUnit('');
  Alert.alert('Listing submitted','Your listing has been saved and is awaiting PRICEWATCH AFRICA review. It will become visible only after approval.');
 }
 if(loading)return <View style={s.loading}><ActivityIndicator color="#105B38"/><Text style={s.muted}>Loading your business…</Text></View>;
 return <View style={s.page}><ScrollView contentContainerStyle={s.content}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back</Text></Pressable>
  <View style={s.hero}><Text style={s.eyebrow}>SHOP & PROFESSIONAL DASHBOARD</Text><Text style={s.title}>Manage listings</Text><Text style={s.heroText}>Add products or services that customers can discover and order.</Text></View>
  {!provider?<View style={s.card}><Text style={s.cardTitle}>Business profile required</Text><Text style={s.muted}>Register your shop or professional business before adding listings.</Text><Pressable onPress={()=>router.push('/register-shop')} style={s.submit}><Text style={s.submitText}>Register business</Text></Pressable></View>
  :<>
   <View style={s.card}><Text style={s.cardTitle}>Catalogue products you carry</Text><Text style={s.muted}>Confirm the exact catalogue variants available in your shop and upload your own photographs of the actual products. Submissions remain pending review and do not create prices or stock offers.</Text><Pressable onPress={()=>router.push('/seller-products')} style={s.submit}><Text style={s.submitText}>Confirm products I carry</Text></Pressable><Pressable onPress={()=>router.push('/merchant-offers')} style={[s.submit,{backgroundColor:'#6416A8'}]}><Text style={s.submitText}>Submit product prices and availability</Text></Pressable></View>
   <View style={s.card}><Text style={s.cardTitle}>{provider.business_name}</Text><Text style={s.status}>Verification: {provider.verification_status.replaceAll('_',' ')}</Text><Text style={s.muted}>New listings are reviewed before publication. Your business must be verified before customers can see or order them.</Text></View>
   <Text style={s.label}>Listing type</Text><View style={s.row}>{(['product','service'] as const).map(x=><Pressable key={x} onPress={()=>setListingType(x)} style={[s.chip,listingType===x&&s.chipActive]}><Text style={[s.chipText,listingType===x&&s.chipTextActive]}>{x==='product'?'Product':'Service'}</Text></Pressable>)}</View>
   <Text style={s.label}>Category *</Text><Pressable onPress={()=>setCategoryModal(true)} style={s.fieldButton}><Text style={s.fieldButtonText}>{selectedCategory?.name||'Choose category'}</Text><Text style={s.purple}>⌄</Text></Pressable>
   <Text style={s.label}>Title *</Text><TextInput value={title} onChangeText={setTitle} placeholder="e.g. Men's native outfit sewing" style={s.input}/>
   <Text style={s.label}>Description</Text><TextInput value={description} onChangeText={setDescription} placeholder="Describe the product or service" multiline style={[s.input,s.multiline]}/>
   <Text style={s.label}>Pricing</Text><View style={s.row}>{([{v:'fixed',t:'Fixed price'},{v:'starting_from',t:'Starting from'},{v:'quote',t:'Request quote'}] as const).map(x=><Pressable key={x.v} onPress={()=>setPriceType(x.v)} style={[s.chip,priceType===x.v&&s.chipActive]}><Text style={[s.chipText,priceType===x.v&&s.chipTextActive]}>{x.t}</Text></Pressable>)}</View>
   {priceType!=='quote'&&<TextInput value={price} onChangeText={setPrice} placeholder="Price in NGN" keyboardType="decimal-pad" style={s.input}/>}
   <TextInput value={unit} onChangeText={setUnit} placeholder="Unit, e.g. per item, per hour, per outfit" style={s.input}/>
   {!!error&&<Text style={s.error}>{error}</Text>}
   <Pressable disabled={saving} onPress={()=>void save()} style={[s.submit,saving&&{opacity:.6}]}><Text style={s.submitText}>{saving?'Submitting…':'Submit listing for review'}</Text></Pressable>
  </>}
 </ScrollView>
 <Modal visible={categoryModal} transparent animationType="slide" onRequestClose={()=>setCategoryModal(false)}><View style={s.shade}><View style={s.modal}><Text style={s.cardTitle}>Choose a service category</Text><ScrollView style={{maxHeight:420}}>{categories.map(x=><Pressable key={x.id} onPress={()=>{setSelectedCategory(x);setCategoryModal(false);}} style={s.option}><Text style={s.chipText}>{x.name}</Text></Pressable>)}</ScrollView></View></View></Modal>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#F4F6F3'},content:{padding:18,paddingBottom:36,gap:11},loading:{flex:1,alignItems:'center',justifyContent:'center',gap:10},muted:{fontSize:11,color:'#718077',lineHeight:17},back:{fontSize:12,color:'#16784A',fontWeight:'900'},
 hero:{backgroundColor:'#105B38',borderRadius:18,padding:18,gap:8,marginBottom:5},eyebrow:{fontSize:9,color:'#E7C76F',fontWeight:'900',letterSpacing:1.1},title:{fontSize:24,color:'#fff',fontWeight:'900'},heroText:{fontSize:11,color:'#E0EEE5',lineHeight:17},
 card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E1E7E1',borderRadius:14,padding:14,gap:6},cardTitle:{fontSize:14,color:'#17251D',fontWeight:'900'},status:{fontSize:10,color:'#A16A1A',fontWeight:'900'},label:{fontSize:10,color:'#33443A',fontWeight:'900',marginTop:5},
 row:{flexDirection:'row',flexWrap:'wrap',gap:7},chip:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:17,paddingHorizontal:12,paddingVertical:9},chipActive:{backgroundColor:'#6416A8',borderColor:'#6416A8'},chipText:{fontSize:10,color:'#526158',fontWeight:'800'},chipTextActive:{color:'#fff'},
 input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:11,padding:12,color:'#17251D',fontSize:12},multiline:{minHeight:75,textAlignVertical:'top'},fieldButton:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:11,padding:13,flexDirection:'row',justifyContent:'space-between'},fieldButtonText:{fontSize:12,color:'#26362C',fontWeight:'700'},purple:{color:'#6416A8',fontWeight:'900'},
 submit:{backgroundColor:'#105B38',borderRadius:12,padding:14,alignItems:'center',marginTop:7},submitText:{color:'#fff',fontSize:12,fontWeight:'900'},error:{color:'#B42318',fontSize:11},
 shade:{flex:1,backgroundColor:'rgba(10,20,14,.55)',justifyContent:'flex-end'},modal:{backgroundColor:'#F8FAF8',borderTopLeftRadius:22,borderTopRightRadius:22,padding:18},option:{paddingVertical:13,borderBottomWidth:1,borderBottomColor:'#E5EBE5'}
});

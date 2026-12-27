import CountryPhoneInput from '@/components/CountryPhoneInput';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';

type Row={id:string;name:string};
export default function RegisterShopScreen(){
 const router=useRouter();
 const [userId,setUserId]=useState<string|null>(null);
 const [existing,setExisting]=useState<any>(null);
 const [states,setStates]=useState<Row[]>([]);
 const [lgas,setLgas]=useState<Row[]>([]);
 const [stateId,setStateId]=useState('');
 const [lgaId,setLgaId]=useState('');
 const [businessName,setBusinessName]=useState('');
 const [description,setDescription]=useState('');
 const [phone,setPhone]=useState('');
 const [address,setAddress]=useState('');
 const [providerType,setProviderType]=useState<'shop'|'individual'|'company'|'market_agent'>('shop');
 const [picker,setPicker]=useState<'state'|'lga'|null>(null);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');

 useEffect(()=>{let alive=true;void(async()=>{
  if(!supabase){if(alive){setError('Account services are not connected.');setLoading(false);}return;}
  const [{data:{user},error:authError},{data:stateRows,error:stateError}]=await Promise.all([
   supabase.auth.getUser(),
   supabase.from('states').select('id,name').eq('is_active',true).order('name')
  ]);
  if(!alive)return;
  if(authError||!user){setError('Sign in before registering a shop or service business.');setLoading(false);return;}
  setUserId(user.id);setStates(stateRows??[]);
  if(stateError)setError(stateError.message);
  const {data:provider}=await supabase.from('service_provider_profiles').select('id,business_name,verification_status,is_active').eq('user_id',user.id).maybeSingle();
  if(alive){setExisting(provider);setLoading(false);}
 })();return()=>{alive=false;};},[]);

 useEffect(()=>{if(!supabase||!stateId){setLgas([]);return;}let alive=true;void supabase.from('local_governments').select('id,name').eq('state_id',stateId).eq('is_active',true).order('name').then(({data})=>{if(alive)setLgas(data??[]);});return()=>{alive=false;};},[stateId]);

 async function submit(){
  if(!supabase||!userId)return;
  if(!businessName.trim()||!phone.trim()||!stateId||!lgaId||!address.trim()){Alert.alert('Complete the required fields','Enter your business name, phone, state, local government and full address.');return;}
  setSaving(true);setError('');
  const {data,error:saveError}=await supabase.from('service_provider_profiles').insert({
   user_id:userId,business_name:businessName.trim(),description:description.trim()||null,phone_e164:phone.trim(),
   state_id:stateId,local_government_id:lgaId,street_address:address.trim(),provider_type:providerType
  }).select('id,business_name,verification_status,is_active').single();
  setSaving(false);
  if(saveError){setError(saveError.message);return;}
  setExisting(data);
  Alert.alert('Registration submitted','Your business profile has been saved and is awaiting PRICEWATCH AFRICA verification. It will not appear publicly until approved.');
 }
 const stateName=states.find(x=>x.id===stateId)?.name||'Choose a state';
 const lgaName=lgas.find(x=>x.id===lgaId)?.name||'Choose a local government';

 if(loading)return <View style={s.loading}><ActivityIndicator color="#105B38"/><Text style={s.muted}>Loading business registration…</Text></View>;
 return <View style={s.page}><ScrollView contentContainerStyle={s.content}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back to Order Services</Text></Pressable>
  <View style={s.hero}><Text style={s.eyebrow}>JOIN THE LOCAL COMMERCE NETWORK</Text><Text style={s.title}>Register your business</Text><Text style={s.heroText}>Bring your shop, products or professional services to customers in your community.</Text></View>
  {existing?<View style={s.statusCard}><Text style={s.statusTitle}>Business profile already registered</Text><Text style={s.business}>{existing.business_name}</Text><Text style={s.status}>Verification status: {existing.verification_status.replaceAll('_',' ')}</Text><Text style={s.muted}>Your public listings remain hidden until PRICEWATCH AFRICA completes its review.</Text><Pressable onPress={()=>router.push('/manage-listings')} style={s.submit}><Text style={s.submitText}>Manage products and services</Text></Pressable></View>
  :<>
   <Text style={s.label}>Business or service name *</Text><TextInput value={businessName} onChangeText={setBusinessName} placeholder="Enter your shop or business name" style={s.field}/>
   <Text style={s.label}>Business type *</Text><View style={s.typeRow}>{([{v:'shop',t:'Shop'},{v:'individual',t:'Individual'},{v:'company',t:'Company'},{v:'market_agent',t:'Market agent'}] as const).map(x=><Pressable key={x.v} onPress={()=>setProviderType(x.v)} style={[s.typeChip,providerType===x.v&&s.typeActive]}><Text style={[s.typeText,providerType===x.v&&s.typeTextActive]}>{x.t}</Text></Pressable>)}</View>
   <Text style={s.label}>Business phone *</Text><CountryPhoneInput value={phone} onChange={setPhone}/>
   <Text style={s.label}>State *</Text><Pressable onPress={()=>setPicker('state')} style={s.select}><Text style={s.selectText}>{stateName}</Text><Text style={s.chevron}>⌄</Text></Pressable>
   <Text style={s.label}>Local government / FCT area council *</Text><Pressable onPress={()=>stateId?setPicker('lga'):Alert.alert('Choose a state first','Select a state before choosing a local government.')} style={s.select}><Text style={s.selectText}>{lgaName}</Text><Text style={s.chevron}>⌄</Text></Pressable>
   <Text style={s.label}>Shop or service address *</Text><TextInput value={address} onChangeText={setAddress} placeholder="Street, market, town and nearby landmark" style={[s.field,s.multiline]} multiline/>
   <Text style={s.label}>Business description</Text><TextInput value={description} onChangeText={setDescription} placeholder="Describe the products or services you provide" style={[s.field,s.multiline]} multiline/>
   {!!error&&<Text style={s.error}>{error}</Text>}
   <Pressable disabled={saving} onPress={()=>void submit()} style={[s.submit,saving&&{opacity:.6}]}><Text style={s.submitText}>{saving?'Submitting…':'Submit for verification'}</Text></Pressable>
   <Text style={s.disclaimer}>Verification is required before your shop or listings become visible to customers. Do not submit false business information.</Text>
  </>}
 </ScrollView>
 <Modal visible={!!picker} transparent animationType="slide" onRequestClose={()=>setPicker(null)}><View style={s.shade}><View style={s.modal}><View style={s.modalHead}><Text style={s.modalTitle}>{picker==='state'?'Choose a state':'Choose a local government'}</Text><Pressable onPress={()=>setPicker(null)}><Text style={s.chevron}>✕</Text></Pressable></View><ScrollView style={{maxHeight:440}}>{(picker==='state'?states:lgas).map(x=><Pressable key={x.id} onPress={()=>{if(picker==='state'){setStateId(x.id);setLgaId('');}else setLgaId(x.id);setPicker(null);}} style={s.option}><Text style={s.optionText}>{x.name}</Text><Text style={s.chevron}>›</Text></Pressable>)}</ScrollView></View></View></Modal>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#F4F6F3'},content:{padding:19,paddingBottom:35,gap:11},loading:{flex:1,alignItems:'center',justifyContent:'center',gap:10},muted:{color:'#718077',fontSize:11,lineHeight:17},back:{color:'#16784A',fontSize:12,fontWeight:'900',paddingVertical:5},
 hero:{backgroundColor:'#105B38',borderRadius:18,padding:18,marginBottom:7,gap:8},eyebrow:{color:'#E7C76F',fontSize:9,fontWeight:'900',letterSpacing:1.2},title:{color:'#fff',fontSize:24,fontWeight:'900'},heroText:{color:'#E0EEE5',fontSize:12,lineHeight:18},
 label:{color:'#33443A',fontSize:10,fontWeight:'900',marginTop:5},field:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:11,padding:12,color:'#17251D',fontSize:12},multiline:{minHeight:75,textAlignVertical:'top'},
 typeRow:{flexDirection:'row',flexWrap:'wrap',gap:7},typeChip:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:17,paddingHorizontal:12,paddingVertical:9},typeActive:{backgroundColor:'#6416A8',borderColor:'#6416A8'},typeText:{fontSize:10,color:'#536158',fontWeight:'800'},typeTextActive:{color:'#fff'},
 select:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:11,padding:13,flexDirection:'row',justifyContent:'space-between'},selectText:{fontSize:12,color:'#26362C',fontWeight:'700'},chevron:{fontSize:17,color:'#6416A8',fontWeight:'900'},
 submit:{backgroundColor:'#105B38',borderRadius:12,padding:15,alignItems:'center',marginTop:8},submitText:{color:'#fff',fontSize:12,fontWeight:'900'},disclaimer:{fontSize:9,color:'#7A867E',lineHeight:14,textAlign:'center',marginTop:5},error:{color:'#B42318',fontSize:11},
 statusCard:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DDE7DF',borderRadius:16,padding:17,gap:9},statusTitle:{fontSize:15,fontWeight:'900',color:'#17251D'},business:{fontSize:13,fontWeight:'800',color:'#6416A8'},status:{fontSize:11,color:'#A16A1A',fontWeight:'900'},
 shade:{flex:1,backgroundColor:'rgba(10,20,14,.55)',justifyContent:'flex-end'},modal:{backgroundColor:'#F8FAF8',borderTopLeftRadius:22,borderTopRightRadius:22,padding:18},modalHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingBottom:10},modalTitle:{fontSize:15,fontWeight:'900',color:'#17251D'},option:{paddingVertical:13,borderBottomWidth:1,borderBottomColor:'#E5EBE5',flexDirection:'row',justifyContent:'space-between'},optionText:{fontSize:12,color:'#26362C',fontWeight:'700'}
});

import CountryPhoneInput from '@/components/CountryPhoneInput';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather, Ionicons } from '@expo/vector-icons';
import type { Region } from 'react-native-maps';
import { supabase } from '@/lib/supabase';

type Row={id:string;name:string};
type Country={id:string;iso2:string;name:string;flag_emoji:string|null;calling_code:string|null;currency_code:string};
const DESCRIPTION_OPTIONS=['Retail shop and general merchandise','Supermarket, mini-mart and convenience store','Open-market trader','Wholesale, distributor and bulk supplier','Groceries and foodstuffs','Grains, cereals and agricultural produce','Fruits, vegetables and fresh produce','Livestock, meat, fish and poultry','Farm produce buying and aggregation','Farm inputs, seeds, fertiliser and agrochemicals','Food processing and packaging','Bakery, confectionery and snacks','Restaurant, eatery and food vendor','Catering and event food services','Drinks, water and beverages','Cooking gas and household energy','Pharmacy and health products','Medical supplies and laboratory products','Personal care, cosmetics and beauty products','Hair salon, barbering and grooming','Laundry, dry-cleaning and cleaning services','Clothing, footwear, bags and fashion accessories','Fashion design, tailoring and garment making','Electronics, phones and mobile accessories','Computer sales, repairs and IT support','Software, web design and digital services','Books, stationery and educational materials','Printing, photocopying and publishing','Building materials, plumbing and hardware','Electrical, solar and renewable-energy products','Furniture, household goods and appliances','Automobile sales, spare parts and repairs','Transportation, delivery and logistics','Travel, hospitality and accommodation','Real estate, property and facility services','Professional, consulting and business services','Financial, insurance and payment services','Education, training and tutoring','Photography, media and event services','Artisan, construction and home-maintenance services','Security and safety services','Other'];
const DEFAULT_REGION:Region={latitude:9.082,longitude:8.6753,latitudeDelta:7,longitudeDelta:7};
export default function RegisterShopScreen(){
 const router=useRouter();
 const [userId,setUserId]=useState<string|null>(null);
 const [existing,setExisting]=useState<any>(null);
 const [countries,setCountries]=useState<Country[]>([]);
 const [countryId,setCountryId]=useState('');
 const [countrySearch,setCountrySearch]=useState('');
 const [states,setStates]=useState<Row[]>([]);
 const [lgas,setLgas]=useState<Row[]>([]);
 const [stateId,setStateId]=useState('');
 const [lgaId,setLgaId]=useState('');
 const [businessName,setBusinessName]=useState('');
 const [description,setDescription]=useState('');
 const [customDescription,setCustomDescription]=useState('');
 const [phone,setPhone]=useState('');
 const [otpCode,setOtpCode]=useState('');
 const [otpId,setOtpId]=useState('');
 const [otpSent,setOtpSent]=useState(false);
 const [phoneVerified,setPhoneVerified]=useState(false);
 const [verifiedPhone,setVerifiedPhone]=useState('');
 const [otpBusy,setOtpBusy]=useState(false);
 const [editingPhone,setEditingPhone]=useState(false);
 const [address,setAddress]=useState('');
 const [providerType,setProviderType]=useState<'shop'|'individual'|'company'|'market_agent'>('shop');
 const [picker,setPicker]=useState<'country'|'state'|'lga'|null>(null);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 const [mapOpen,setMapOpen]=useState(false);
 const [mapComponents,setMapComponents]=useState<{MapView:any;Marker:any;UrlTile:any}|null>(null);
 const [mapError,setMapError]=useState('');
 const [mapBusy,setMapBusy]=useState(false);
 const [mapRegion,setMapRegion]=useState<Region>(DEFAULT_REGION);
 const [pin,setPin]=useState<{latitude:number;longitude:number}|null>(null);
 const selectedCountry=countries.find(x=>x.id===countryId)||null;
 const ActiveMapView=mapComponents?.MapView;
 const ActiveMarker=mapComponents?.Marker;
 const ActiveUrlTile=mapComponents?.UrlTile;
 const filteredCountries=useMemo(()=>countries.filter(x=>x.name.toLowerCase().includes(countrySearch.trim().toLowerCase())||x.iso2.toLowerCase().includes(countrySearch.trim().toLowerCase())),[countries,countrySearch]);

 useEffect(()=>{let alive=true;void(async()=>{
  try{
   if(!supabase){if(alive)setError('Account services are not connected.');return;}
   const [{data:{user},error:authError},{data:countryRows,error:countryError}]=await Promise.all([
    supabase.auth.getUser(),
    supabase.from('countries').select('id,iso2,name,flag_emoji,calling_code,currency_code').eq('is_active',true).order('name')
   ]);
   if(!alive)return;
   if(authError||!user){setError('Sign in before registering a shop or service business.');return;}
   setUserId(user.id);
   const rows=(countryRows??[]) as Country[];setCountries(rows);
   if(countryError)setError(countryError.message);
   const nigeria=rows.find(x=>x.iso2==='NG');if(nigeria)setCountryId(nigeria.id);
   const {data:provider,error:providerError}=await supabase.from('service_provider_profiles').select('id,business_name,verification_status,is_active,phone_e164,country_id').eq('user_id',user.id).maybeSingle();
   if(!alive)return;
   if(providerError)setError(providerError.message);
   setExisting(provider);if(provider?.country_id)setCountryId(provider.country_id);if(provider?.phone_e164)setPhone(provider.phone_e164);
  }catch(e){if(alive)setError(e instanceof Error?e.message:'Business registration could not be loaded.');}
  finally{if(alive)setLoading(false);}
 })();return()=>{alive=false;};},[]);

 useEffect(()=>{if(!supabase||!countryId){setStates([]);setLgas([]);setStateId('');setLgaId('');return;}let alive=true;void supabase.from('states').select('id,name').eq('country_id',countryId).eq('is_active',true).order('name').then(({data,error:queryError})=>{if(!alive)return;setStates(data??[]);setStateId('');setLgaId('');if(queryError)setError(queryError.message);});return()=>{alive=false;};},[countryId]);
 useEffect(()=>{if(!supabase||!stateId){setLgas([]);setLgaId('');return;}let alive=true;void supabase.from('local_governments').select('id,name').eq('state_id',stateId).eq('is_active',true).order('name').then(({data,error:queryError})=>{if(!alive)return;setLgas(data??[]);if(queryError)setError(queryError.message);});return()=>{alive=false;};},[stateId]);

 function handlePhoneChange(next:string){
  if(next!==phone){setPhoneVerified(false);setVerifiedPhone('');setOtpSent(false);setOtpCode('');setOtpId('');}
  setPhone(next);
 }
 async function sendPhoneOtp(){
  if(!supabase||!countryId||!/^\\+[1-9]\\d{7,14}$/.test(phone.trim())){Alert.alert('Check phone number','Select a country and enter a valid phone number with its country code.');return;}
  setOtpBusy(true);setError('');
  const {data,error:otpError}=await supabase.functions.invoke('business-phone-verification',{body:{action:'send',phone:phone.trim(),country_id:countryId}});
  setOtpBusy(false);
  if(otpError||data?.error){setError(data?.error||otpError?.message||'Could not send verification code.');return;}
  setOtpSent(true);setOtpCode('');setOtpId(String(data?.otp_id||''));
  Alert.alert('OTP sent','A six-digit verification code has been sent by SMS. Check your messages.');
 }
 async function verifyPhoneOtp(){
  if(!supabase||!otpSent||!otpId)return;
  setOtpBusy(true);setError('');
  const {data,error:otpError}=await supabase.functions.invoke('business-phone-verification',{body:{action:'verify',phone:phone.trim(),country_id:countryId,otp_id:otpId,code:otpCode.trim()}});
  setOtpBusy(false);
  if(otpError||data?.error){setError(data?.error||otpError?.message||'Could not verify this phone number.');return;}
  setPhoneVerified(true);setVerifiedPhone(phone.trim());setOtpSent(false);setOtpId('');
  Alert.alert('Phone verified','This business contact number has been verified successfully.');
 }
 async function saveChangedPhone(){
  if(!supabase||!existing?.id||!phone.trim()){Alert.alert('Enter a phone number','Enter the new business contact number before saving.');return;}
  setSaving(true);setError('');
  const {error:changeError}=await supabase.from('service_provider_profiles').update({phone_e164:phone.trim(),country_id:countryId}).eq('id',existing.id);
  setSaving(false);
  if(changeError){setError(changeError.message);return;}
  setExisting({...existing,phone_e164:phone.trim(),country_id:countryId});setEditingPhone(false);
  Alert.alert('Business phone updated','Your new business contact number is saved. Phone OTP verification will be available when SMS service is activated.');
 }
 async function openMap(){
  setMapOpen(true);setMapError('');
  if(!mapComponents){try{const maps=await import('react-native-maps');setMapComponents({MapView:maps.default,Marker:maps.Marker,UrlTile:maps.UrlTile});}catch{setMapError('Interactive maps are not available in this installed app version. You can still enter your address manually.');}}
  if(!pin&&selectedCountry){
   try{const Location=await import('expo-location');const selectedStateName=states.find(x=>x.id===stateId)?.name;const query=[selectedStateName,selectedCountry.name].filter(Boolean).join(', ');const matches=await Location.geocodeAsync(query);if(matches[0])setMapRegion({latitude:matches[0].latitude,longitude:matches[0].longitude,latitudeDelta:0.12,longitudeDelta:0.12});}catch{/* Keep the current map region when geocoding is unavailable. */}
  }
 }
 async function useGps(){
  setMapBusy(true);setError('');
  try{
   const Location=await import('expo-location');
   const permission=await Location.requestForegroundPermissionsAsync();
   if(!permission.granted)throw new Error('Allow location access to use your current GPS position.');
   const current=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.High});
   const next={latitude:current.coords.latitude,longitude:current.coords.longitude};
   setPin(next);setMapRegion({...next,latitudeDelta:0.008,longitudeDelta:0.008});
  }catch(e){Alert.alert('GPS location unavailable',e instanceof Error?e.message:'Could not read your current location.');}
  finally{setMapBusy(false);}
 }
 async function confirmMapLocation(){
  if(!pin)return;
  setMapBusy(true);
  try{
   const Location=await import('expo-location');
   const results=await Location.reverseGeocodeAsync(pin);
   const place=results[0];
   const parts=[place?.name,place?.street,place?.district,place?.city,place?.region].filter(Boolean);
   const suggested=parts.join(', ');
   if(suggested)setAddress(current=>current.trim()?current.trim():suggested);
   setMapOpen(false);
  }catch{Alert.alert('Address lookup unavailable','Your map pin is selected. You can still enter the street and landmark manually.');setMapOpen(false);}
  finally{setMapBusy(false);}
 }

 async function submit(){
  if(!supabase||!userId)return;
  const finalDescription=description==='Other'?customDescription.trim():description;
  
  if(!businessName.trim()||!phone.trim()||!countryId||!stateId||!lgaId||(!address.trim()&&!pin)){Alert.alert('Complete the required fields','Enter your business name, phone, country, state and local government. Add a street address or select a GPS/map location.');return;}
  if(!description){Alert.alert('Choose a business description','Select the closest matching business category or choose Other.');return;}
  if(description==='Other'&&!customDescription.trim()){Alert.alert('Describe your business','Please enter your business description.');return;}
  setSaving(true);setError('');
  const {data,error:saveError}=await supabase.from('service_provider_profiles').insert({
   user_id:userId,business_name:businessName.trim(),description:finalDescription||null,phone_e164:phone.trim(),
   country_id:countryId,state_id:stateId,local_government_id:lgaId,street_address:address.trim()||(pin?`GPS location (${pin.latitude.toFixed(6)}, ${pin.longitude.toFixed(6)})`:null),
   latitude:pin?.latitude??null,longitude:pin?.longitude??null,provider_type:providerType
  }).select('id,business_name,verification_status,is_active').single();
  setSaving(false);
  if(saveError){setError(saveError.message);return;}
  setExisting({...data,phone_e164:phone.trim(),country_id:countryId});
  Alert.alert('Registration submitted','Your business profile has been saved and is awaiting PRICEWATCH AFRICA verification. It will not appear publicly until approved.');
 }
 const countryName=selectedCountry?.name||'Choose country';
 const stateName=states.find(x=>x.id===stateId)?.name||'Choose a state / province';
 const lgaName=lgas.find(x=>x.id===lgaId)?.name||'Choose a local government / district';
 function SelectRow({label,value,onPress,flag}:{label:string;value:string;onPress:()=>void;flag?:string|null}){
  return <><Text style={s.label}>{label} *</Text><Pressable onPress={onPress} style={s.select}><View style={s.selectValueRow}>{!!flag&&<Text style={s.flag}>{flag}</Text>}<Text numberOfLines={1} style={s.selectText}>{value}</Text></View><View style={s.chevron}><Feather name="chevron-down" size={15} color="#FFFFFF"/></View></Pressable></>;
 }
 if(loading)return <View style={s.loading}><ActivityIndicator color="#105B38"/><Text style={s.muted}>Loading business registration…</Text></View>;
 if(!userId)return <View style={s.page}><View style={s.accessCard}><Text style={s.titleDark}>Sign in to register your business</Text><Text style={s.muted}>{error||'Your account session could not be loaded. Please sign in and try again.'}</Text><Pressable onPress={()=>router.push('/auth')} style={s.submit}><Text style={s.submitText}>Sign in</Text></Pressable><Pressable onPress={()=>router.back()}><Text style={s.cancel}>Go back</Text></Pressable></View></View>;
 return <View style={s.page}><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back</Text></Pressable>
  <View style={s.hero}><Text style={s.eyebrow}>JOIN THE SMARTEST COMMERCE NETWORK</Text><Text style={s.title}>Register your business</Text><Text style={s.heroText}>Connect your shop, company or professional services with customers and market opportunities.</Text></View>
  {!!error&&<View style={s.errorCard}><Feather name="alert-circle" size={16} color="#B42318"/><Text style={s.error}>{error}</Text></View>}
  {existing?<View style={s.statusCard}><Text style={s.statusTitle}>Business profile already registered</Text><Text style={s.business}>{existing.business_name}</Text><Text style={s.status}>Verification status: {existing.verification_status.replaceAll('_',' ')}</Text><Text style={s.muted}>Business phone: {existing.phone_e164||'Not recorded'}</Text>{!editingPhone?<Pressable onPress={()=>{setEditingPhone(true);setPhone(existing.phone_e164||'');setPhoneVerified(false);setOtpSent(false);setOtpCode('');}} style={s.mapButton}><Feather name="phone" size={17} color="#6416A8"/><Text style={s.mapButtonText}>Change business phone number</Text></Pressable>:<><SelectRow label="Country" value={countryName} flag={selectedCountry?.flag_emoji} onPress={()=>{setCountrySearch('');setPicker('country');}}/><Text style={s.label}>New business phone *</Text><CountryPhoneInput value={phone} onChange={handlePhoneChange} countryIso2={selectedCountry?.iso2} onCountryChange={iso=>{const match=countries.find(x=>x.iso2===iso);if(match){setCountryId(match.id);setPhoneVerified(false);setVerifiedPhone('');setOtpSent(false);setOtpCode('');}}}/><View style={s.otpPanel}><Text style={s.helper}>Phone OTP verification will be available here once SMS service is activated. You can update your contact number now; it will remain unverified until then.</Text></View><Pressable disabled={saving} onPress={()=>void saveChangedPhone()} style={s.submit}><Text style={s.submitText}>{saving?'Saving…':'Save new business phone'}</Text></Pressable><Pressable onPress={()=>setEditingPhone(false)}><Text style={s.cancel}>Cancel phone change</Text></Pressable></>}<Text style={s.muted}>Your public listings remain hidden until PRICEWATCH AFRICA completes its review.</Text><Pressable onPress={()=>router.push('/manage-listings')} style={s.submit}><Text style={s.submitText}>Manage products and services</Text></Pressable></View>
  :<>
   <Text style={s.label}>Business or service name *</Text><TextInput value={businessName} onChangeText={setBusinessName} placeholder="Enter your shop or business name" style={s.field}/>
   <Text style={s.label}>Business type *</Text><View style={s.typeRow}>{([{v:'shop',t:'Shop'},{v:'individual',t:'Individual'},{v:'company',t:'Company'},{v:'market_agent',t:'Market agent'}] as const).map(x=><Pressable key={x.v} onPress={()=>setProviderType(x.v)} style={[s.typeChip,providerType===x.v&&s.typeActive]}><Text style={[s.typeText,providerType===x.v&&s.typeTextActive]}>{x.t}</Text></Pressable>)}</View>
   <SelectRow label="Country" value={countryName} flag={selectedCountry?.flag_emoji} onPress={()=>{setCountrySearch('');setPicker('country');}}/>
   <Text style={s.label}>Business phone *</Text><CountryPhoneInput value={phone} onChange={handlePhoneChange} countryIso2={selectedCountry?.iso2} onCountryChange={iso=>{const match=countries.find(x=>x.iso2===iso);if(match){setCountryId(match.id);setPhoneVerified(false);setVerifiedPhone('');setOtpSent(false);setOtpCode('');}}}/>
   <View style={s.otpPanel}><Text style={s.helper}>Phone OTP verification is planned and will be activated when the SMS service is ready. It is not required to register at this stage. Please provide a valid contact number.</Text></View>
   <SelectRow label="State / province" value={stateName} onPress={()=>countryId?setPicker('state'):Alert.alert('Choose a country first','Select a country before choosing a state or province.')}/>
   <SelectRow label="Local government / district" value={lgaName} onPress={()=>stateId?setPicker('lga'):Alert.alert('Choose a state first','Select a state or province before choosing a local government or district.')}/>
   <Text style={s.label}>Shop or service address</Text><Text style={s.helper}>Enter the address manually, or select a map pin/GPS location below. At least one location method is required.</Text><TextInput value={address} onChangeText={setAddress} placeholder="Enter street, market, town and nearby landmark" style={[s.field,s.multiline]} multiline/>
   <Pressable onPress={()=>{if(pin)setMapRegion({...pin,latitudeDelta:0.008,longitudeDelta:0.008});void openMap();}} style={s.mapButton}><Ionicons name="map-outline" size={18} color="#6416A8"/><Text style={s.mapButtonText}>Select address on map / use GPS</Text><Feather name="chevron-right" size={17} color="#6416A8"/></Pressable>
   {!!pin&&<Text style={s.pinNote}>GPS/map pin selected: {pin.latitude.toFixed(5)}, {pin.longitude.toFixed(5)}</Text>}
   <Text style={s.label}>Business description *</Text><Text style={s.helper}>Choose the closest description. Select Other if your business is not listed.</Text>
   <View style={s.descriptionGrid}>{DESCRIPTION_OPTIONS.map(item=><Pressable key={item} onPress={()=>{setDescription(item);if(item!=='Other')setCustomDescription('');}} style={[s.descriptionChip,description===item&&s.descriptionActive]}><Text style={[s.descriptionText,description===item&&s.descriptionTextActive]}>{item}</Text></Pressable>)}</View>
   {description==='Other'&&<TextInput value={customDescription} onChangeText={setCustomDescription} placeholder="Describe your business or services" style={[s.field,s.multiline]} multiline/>}
   {!!error&&<Text style={s.error}>{error}</Text>}
   <Pressable disabled={saving} onPress={()=>void submit()} style={[s.submit,saving&&{opacity:.6}]}><Text style={s.submitText}>{saving?'Submitting…':'Submit for verification'}</Text></Pressable>
   <Text style={s.disclaimer}>Phone verification is temporarily bypassed. Your business profile and listings will still require PRICEWATCH AFRICA review before becoming visible.</Text>
  </>}
 </ScrollView>
 <Modal visible={!!picker} transparent animationType="slide" onRequestClose={()=>setPicker(null)}><View style={s.shade}><View style={s.modal}><View style={s.modalHead}><Text style={s.modalTitle}>{picker==='country'?'Choose a country':picker==='state'?'Choose a state / province':'Choose a local government / district'}</Text><Pressable onPress={()=>setPicker(null)}><Ionicons name="close" size={23} color="#6416A8"/></Pressable></View>{picker==='country'&&<TextInput value={countrySearch} onChangeText={setCountrySearch} placeholder="Search countries" style={s.search}/>}<ScrollView style={{maxHeight:460}} keyboardShouldPersistTaps="handled">
  {picker==='country'?filteredCountries.map(x=><Pressable key={x.id} onPress={()=>{setCountryId(x.id);setPicker(null);}} style={s.option}><Text style={s.flag}>{x.flag_emoji||'🌍'}</Text><Text style={s.optionText}>{x.name}</Text><Text style={s.currency}>{x.currency_code}</Text></Pressable>)
  :(picker==='state'?states:lgas).map(x=><Pressable key={x.id} onPress={()=>{if(picker==='state'){setStateId(x.id);setLgaId('');}else setLgaId(x.id);setPicker(null);}} style={s.option}><Text style={s.optionText}>{x.name}</Text><Feather name="chevron-right" size={17} color="#105B38"/></Pressable>)}
  {picker==='country'&&!filteredCountries.length&&<Text style={s.empty}>No matching countries.</Text>}
  {picker==='state'&&!states.length&&<Text style={s.empty}>No states or provinces are listed for this country yet.</Text>}
  {picker==='lga'&&!lgas.length&&<Text style={s.empty}>No local governments or districts are listed for this state yet.</Text>}
 </ScrollView></View></View></Modal>
 <Modal visible={mapOpen} animationType="slide" onRequestClose={()=>setMapOpen(false)}><View style={s.mapScreen}><View style={s.mapStage}>{ActiveMapView?<ActiveMapView style={StyleSheet.absoluteFillObject} mapType="none" initialRegion={mapRegion} region={mapRegion} onRegionChangeComplete={setMapRegion} onPress={(e:any)=>setPin(e.nativeEvent.coordinate)} showsUserLocation={false} showsMyLocationButton={false}><ActiveUrlTile urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maximumZ={19} tileSize={256}/><ActiveMarker coordinate={pin||{latitude:mapRegion.latitude,longitude:mapRegion.longitude}} draggable onDragEnd={(e:any)=>setPin(e.nativeEvent.coordinate)}/></ActiveMapView>:<View style={s.mapFallback}><Feather name="map-pin" size={30} color="#6416A8"/><Text style={s.mapFallbackText}>{mapError||'Loading interactive map…'}</Text><Text style={s.muted}>You can still use GPS or enter the full address manually.</Text></View>}<View style={s.mapHead}><View style={{flex:1}}><Text style={s.modalTitle}>Pin your business location</Text><Text style={s.muted}>Move the map and tap your exact shop or service location.</Text></View><Pressable onPress={()=>setMapOpen(false)}><Ionicons name="close" size={24} color="#6416A8"/></Pressable></View><View style={s.mapActions}><Pressable onPress={()=>void useGps()} disabled={mapBusy} style={s.gpsButton}><Ionicons name="locate" size={18} color="#6416A8"/><Text style={s.gpsText}>{mapBusy?'Please wait…':'Use my current GPS location'}</Text></Pressable><Text style={s.mapAttribution}>Map data © OpenStreetMap contributors</Text><Pressable onPress={()=>void confirmMapLocation()} disabled={!pin||mapBusy} style={[s.submit,{marginTop:0,opacity:!pin||mapBusy?0.55:1}]}><Text style={s.submitText}>Confirm map location</Text></Pressable></View></View></View></Modal>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:'#F4F6F3'},content:{padding:19,paddingBottom:35,gap:11},loading:{flex:1,alignItems:'center',justifyContent:'center',gap:10},muted:{color:'#718077',fontSize:11,lineHeight:17},back:{color:'#16784A',fontSize:12,fontWeight:'900',paddingVertical:5},
 hero:{backgroundColor:'#105B38',borderRadius:18,padding:18,marginBottom:7,gap:8},eyebrow:{color:'#E7C76F',fontSize:9,fontWeight:'900',letterSpacing:1.2},title:{color:'#fff',fontSize:24,fontWeight:'900'},heroText:{color:'#E0EEE5',fontSize:12,lineHeight:18},
 label:{color:'#33443A',fontSize:10,fontWeight:'900',marginTop:5},helper:{color:'#718077',fontSize:10,lineHeight:15},field:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:11,padding:12,color:'#17251D',fontSize:12},multiline:{minHeight:75,textAlignVertical:'top'},
 typeRow:{flexDirection:'row',flexWrap:'wrap',gap:7},typeChip:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:17,paddingHorizontal:12,paddingVertical:9},typeActive:{backgroundColor:'#6416A8',borderColor:'#6416A8'},typeText:{fontSize:10,color:'#536158',fontWeight:'800'},typeTextActive:{color:'#fff'},
 select:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:11,padding:11,flexDirection:'row',alignItems:'center',justifyContent:'space-between',minHeight:54},selectValueRow:{flexDirection:'row',alignItems:'center',gap:9,flex:1},selectText:{fontSize:12,color:'#26362C',fontWeight:'800',flex:1},flag:{fontSize:19},chevron:{width:27,height:27,borderRadius:9,backgroundColor:'#105B38',alignItems:'center',justifyContent:'center'},
 mapButton:{backgroundColor:'#F0EAF8',borderRadius:11,padding:13,flexDirection:'row',alignItems:'center',gap:9},mapButtonText:{color:'#6416A8',fontSize:11,fontWeight:'900',flex:1},pinNote:{fontSize:9,color:'#16784A'},
 descriptionGrid:{flexDirection:'row',flexWrap:'wrap',gap:7},descriptionChip:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DFE7E0',borderRadius:17,paddingHorizontal:11,paddingVertical:9},descriptionActive:{backgroundColor:'#6416A8',borderColor:'#6416A8'},descriptionText:{fontSize:10,color:'#536158',fontWeight:'700'},descriptionTextActive:{color:'#fff'},
 submit:{backgroundColor:'#105B38',borderRadius:12,padding:15,alignItems:'center',marginTop:8},submitText:{color:'#fff',fontSize:12,fontWeight:'900'},otpPanel:{backgroundColor:'#F0EAF8',borderRadius:12,padding:12,gap:9},otpButton:{backgroundColor:'#6416A8',padding:12,borderRadius:9,alignItems:'center'},otpButtonText:{color:'#fff',fontSize:11,fontWeight:'900'},verified:{color:'#16784A',fontSize:11,fontWeight:'900',padding:8,backgroundColor:'#E6F4EA',borderRadius:8},cancel:{color:'#6416A8',fontSize:11,fontWeight:'800',textAlign:'center',padding:8},disclaimer:{fontSize:9,color:'#7A867E',lineHeight:14,textAlign:'center',marginTop:5},error:{color:'#B42318',fontSize:11,flex:1},errorCard:{backgroundColor:'#FDECEC',borderWidth:1,borderColor:'#F2C6C6',borderRadius:11,padding:11,flexDirection:'row',alignItems:'center',gap:8},
 accessCard:{margin:20,marginTop:70,backgroundColor:'#fff',borderRadius:16,padding:20,gap:12},titleDark:{fontSize:18,fontWeight:'900',color:'#17251D'},statusCard:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DDE7DF',borderRadius:16,padding:17,gap:9},statusTitle:{fontSize:15,fontWeight:'900',color:'#17251D'},business:{fontSize:13,fontWeight:'800',color:'#6416A8'},status:{fontSize:11,color:'#A16A1A',fontWeight:'900'},
 shade:{flex:1,backgroundColor:'rgba(10,20,14,.55)',justifyContent:'flex-end'},modal:{backgroundColor:'#F8FAF8',borderTopLeftRadius:22,borderTopRightRadius:22,padding:18},modalHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',paddingBottom:10},modalTitle:{fontSize:15,fontWeight:'900',color:'#17251D'},option:{paddingVertical:13,borderBottomWidth:1,borderBottomColor:'#E5EBE5',flexDirection:'row',alignItems:'center',gap:10},optionText:{fontSize:12,color:'#26362C',fontWeight:'700',flex:1},currency:{fontSize:10,color:'#718077',fontWeight:'800'},search:{borderWidth:1,borderColor:'#DFE7E0',borderRadius:10,padding:10,marginBottom:9,backgroundColor:'#fff'},empty:{padding:20,textAlign:'center',color:'#718077'},
 mapScreen:{flex:1,backgroundColor:'#F4F6F3'},mapStage:{flex:1,position:'relative'},mapFallback:{flex:1,alignItems:'center',justifyContent:'center',padding:24,gap:12,backgroundColor:'#F4F6F3'},mapFallbackText:{color:'#26362C',fontSize:13,fontWeight:'800',textAlign:'center'},mapHead:{position:'absolute',top:0,left:0,right:0,zIndex:20,paddingTop:48,paddingHorizontal:17,paddingBottom:12,flexDirection:'row',alignItems:'center',gap:10,backgroundColor:'#FFFFFF'},mapActions:{position:'absolute',bottom:0,left:0,right:0,zIndex:20,padding:15,gap:9,backgroundColor:'#fff'},mapAttribution:{fontSize:9,color:'#718077',textAlign:'center'},gpsButton:{borderWidth:1,borderColor:'#DFE7E0',borderRadius:10,padding:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},gpsText:{fontSize:11,fontWeight:'900',color:'#6416A8'}
});

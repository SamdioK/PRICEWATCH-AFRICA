import {useEffect,useState} from 'react';
import {ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {supabase} from '@/lib/supabase';
import {theme} from '@/constants/theme';
import CountryPhoneInput from '@/components/CountryPhoneInput';

export default function EditProfileScreen(){
 const router=useRouter();
 const [name,setName]=useState('');
 const [phone,setPhone]=useState('');
 const [busy,setBusy]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 useEffect(()=>{let active=true;(async()=>{if(!supabase){setBusy(false);return;}const {data:{user}}=await supabase.auth.getUser();if(!user){setBusy(false);setError('Please sign in to edit your profile.');return;}const {data,error}=await supabase.from('user_profiles').select('display_name,phone_e164').eq('user_id',user.id).maybeSingle();if(!active)return;if(error)setError(error.message);setName(data?.display_name||user.user_metadata?.display_name||'');setPhone(data?.phone_e164||'');setBusy(false);})();return()=>{active=false;};},[]);
 async function save(){setError('');setMessage('');if(!supabase)return;const clean=name.trim();if(!clean){setError('Enter your display name.');return;}const normalizedPhone=phone.trim();if(normalizedPhone&&!/^\+[1-9]\d{7,14}$/.test(normalizedPhone)){setError('Enter your phone number in international format, for example +2348012345678.');return;}setSaving(true);try{const {data:{user}}=await supabase.auth.getUser();if(!user)throw new Error('Your session has expired. Please sign in again.');const {error}=await supabase.from('user_profiles').update({display_name:clean,phone_e164:normalizedPhone||null}).eq('user_id',user.id);if(error)throw error;const {error:metaError}=await supabase.auth.updateUser({data:{display_name:clean}});if(metaError)throw metaError;setMessage('Your profile has been saved successfully.');setTimeout(()=>router.back(),900);}catch(e){setError(e instanceof Error?e.message:'We could not save your profile.');}finally{setSaving(false);}}
 if(busy)return <View style={s.loading}><ActivityIndicator color={theme.colors.green}/><Text style={s.copy}>Loading profile…</Text></View>;
 return <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
  <Pressable onPress={()=>router.back()} style={s.back}><Ionicons name="chevron-back" size={20} color={theme.colors.green}/><Text style={s.backText}>Back to account</Text></Pressable>
  <View style={s.card}>
   <View style={s.brandRow}><View style={s.mark}><Text style={s.markText}>P</Text></View><Text style={s.brand}>PRICEWATCH <Text style={s.accent}>AFRICA</Text></Text></View>
   <Text style={s.eyebrow}>PERSONAL INFORMATION</Text>
   <Text style={s.title}>Edit your profile</Text>
   <Text style={s.copy}>Keep your account details accurate so your PRICEWATCH experience stays up to date.</Text>
   <Text style={s.label}>DISPLAY NAME</Text>
   <TextInput value={name} onChangeText={setName} placeholder="Your full name" placeholderTextColor="#9AA69E" style={s.input} autoCapitalize="words" maxLength={120}/>
   <Text style={s.label}>PHONE NUMBER</Text>
   <CountryPhoneInput value={phone} onChange={setPhone}/>
   <Text style={s.hint}>Choose a country flag and calling code, then enter the local number. The saved number uses international E.164 format.</Text>
   {!!error&&<Text style={s.error}>{error}</Text>}{!!message&&<Text style={s.success}>{message}</Text>}
   <Pressable onPress={save} disabled={saving} style={s.button}>{saving?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>Save profile</Text>}</Pressable>
  </View>
 </ScrollView>;
}
const s=StyleSheet.create({loading:{flex:1,alignItems:'center',justifyContent:'center',gap:12,backgroundColor:theme.colors.background},page:{flex:1,backgroundColor:theme.colors.background},content:{padding:20,paddingTop:55,flexGrow:1,justifyContent:'center'},back:{flexDirection:'row',alignItems:'center',marginBottom:18},backText:{color:theme.colors.green,fontWeight:'800'},card:{backgroundColor:'#fff',borderRadius:23,padding:23,gap:13,borderWidth:1,borderColor:theme.colors.border},brandRow:{flexDirection:'row',alignItems:'center',gap:10,marginBottom:8},mark:{width:36,height:36,borderRadius:12,backgroundColor:theme.colors.greenDark,alignItems:'center',justifyContent:'center'},markText:{fontSize:21,fontWeight:'900',color:'#fff'},brand:{fontSize:15,fontWeight:'900',color:theme.colors.ink},accent:{color:theme.colors.green},eyebrow:{fontSize:10,fontWeight:'900',letterSpacing:1.4,color:theme.colors.green},title:{fontSize:27,fontWeight:'900',color:theme.colors.ink},copy:{fontSize:13,lineHeight:20,color:theme.colors.muted},label:{fontSize:10,fontWeight:'900',letterSpacing:1,color:'#52645A',marginTop:5},input:{minHeight:55,borderWidth:1,borderColor:theme.colors.border,borderRadius:13,paddingHorizontal:15,color:theme.colors.ink,backgroundColor:'#FBFCFB'},hint:{fontSize:10,color:theme.colors.muted},button:{backgroundColor:theme.colors.greenDark,padding:16,borderRadius:13,alignItems:'center',marginTop:8},buttonText:{color:'#fff',fontWeight:'900'},error:{color:'#B42318',fontSize:12},success:{color:'#137547',fontSize:12}});

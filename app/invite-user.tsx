import {useState} from 'react';
import {ActivityIndicator,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {supabase} from '@/lib/supabase';
import {theme} from '@/constants/theme';

export default function InviteUserScreen(){
 const router=useRouter();const [email,setEmail]=useState('');const [displayName,setDisplayName]=useState('');const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const [error,setError]=useState('');
 async function sendInvite(){
  setMessage('');setError('');
  const clean=email.trim().toLowerCase();
  if(!clean||!clean.includes('@')){setError('Enter a valid email address.');return;}
  if(!supabase){setError('Account services are unavailable.');return;}
  setBusy(true);
  try{
   const {data,error}=await supabase.functions.invoke('pricewatch-invite-user',{body:{email:clean,displayName:displayName.trim()}});
   if(error)throw error;
   if(data?.error)throw new Error(data.error);
   setEmail('');setDisplayName('');
   setMessage('Invitation sent to '+clean+'. The recipient can use the email link to set up their account.');
  }catch(e){setError(e instanceof Error?e.message:'The invitation could not be sent. Check your administrator access and try again.');}
  finally{setBusy(false);}
 }
 return <View style={s.page}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back to account</Text></Pressable>
  <View style={s.card}>
   <Text style={s.brand}>PRICEWATCH <Text style={s.accent}>AFRICA</Text></Text>
   <Text style={s.title}>Invite someone</Text>
   <Text style={s.copy}>Send an invitation to create a PRICEWATCH AFRICA account. Invitations are restricted to authorised administrators.</Text>
   <TextInput value={displayName} onChangeText={setDisplayName} placeholder="Recipient's name (optional)" style={s.input}/>
   <TextInput value={email} onChangeText={setEmail} placeholder="Recipient's email address" keyboardType="email-address" autoCapitalize="none" style={s.input}/>
   {!!error&&<Text style={s.error}>{error}</Text>}{!!message&&<Text style={s.success}>{message}</Text>}
   <Pressable disabled={busy} onPress={sendInvite} style={s.button}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>Send invitation</Text>}</Pressable>
  </View>
 </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:theme.colors.background,padding:20,paddingTop:52,gap:16},back:{color:theme.colors.green,fontWeight:'800'},card:{backgroundColor:'#fff',borderRadius:20,padding:22,gap:15,borderWidth:1,borderColor:theme.colors.border},brand:{fontSize:17,fontWeight:'900',color:theme.colors.ink},accent:{color:theme.colors.green},title:{fontSize:26,fontWeight:'900',color:theme.colors.ink},copy:{fontSize:13,lineHeight:20,color:theme.colors.muted},input:{borderWidth:1,borderColor:theme.colors.border,borderRadius:12,padding:14,color:theme.colors.ink},button:{backgroundColor:theme.colors.greenDark,padding:15,borderRadius:12,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'900'},error:{color:'#B42318',fontSize:12},success:{color:'#137547',fontSize:12}});

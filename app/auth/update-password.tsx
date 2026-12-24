import {useState} from 'react';
import {ActivityIndicator,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {supabase} from '@/lib/supabase';
import {theme} from '@/constants/theme';

export default function UpdatePasswordScreen(){
 const router=useRouter();const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [message,setMessage]=useState('');
 async function save(){
  setError('');setMessage('');
  if(!supabase){setError('Account services are unavailable. Please try again later.');return;}
  if(password.length<8){setError('Your new password must contain at least 8 characters.');return;}
  if(password!==confirm){setError('The passwords do not match.');return;}
  setBusy(true);
  try{const {error}=await supabase.auth.updateUser({password});if(error)throw error;setPassword('');setConfirm('');setMessage('Your password has been updated successfully.');setTimeout(()=>router.replace('/profile'),1200);}
  catch(e){setError(e instanceof Error?e.message:'We could not update your password. Request a new reset link and try again.');}
  finally{setBusy(false);}
 }
 return <View style={s.page}><View style={s.card}>
  <Text style={s.brand}>PRICEWATCH <Text style={s.accent}>AFRICA</Text></Text>
  <Text style={s.title}>Choose a new password</Text>
  <Text style={s.copy}>Use at least 8 characters. Choose a password you have not used elsewhere.</Text>
  <TextInput value={password} onChangeText={setPassword} placeholder="New password" secureTextEntry autoCapitalize="none" style={s.input}/>
  <TextInput value={confirm} onChangeText={setConfirm} placeholder="Confirm new password" secureTextEntry autoCapitalize="none" style={s.input}/>
  {!!error&&<Text style={s.error}>{error}</Text>}{!!message&&<Text style={s.success}>{message}</Text>}
  <Pressable disabled={busy} onPress={save} style={s.button}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>Update password</Text>}</Pressable>
 </View></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:theme.colors.background,justifyContent:'center',padding:22},card:{backgroundColor:'#fff',borderRadius:20,padding:24,gap:15,borderWidth:1,borderColor:theme.colors.border},brand:{fontSize:17,fontWeight:'900',color:theme.colors.ink},accent:{color:theme.colors.green},title:{fontSize:25,fontWeight:'900',color:theme.colors.ink},copy:{fontSize:13,lineHeight:20,color:theme.colors.muted},input:{borderWidth:1,borderColor:theme.colors.border,borderRadius:12,padding:14,color:theme.colors.ink},button:{backgroundColor:theme.colors.greenDark,padding:15,borderRadius:12,alignItems:'center'},buttonText:{color:'#fff',fontWeight:'900'},error:{color:'#B42318',fontSize:12},success:{color:'#137547',fontSize:12}});

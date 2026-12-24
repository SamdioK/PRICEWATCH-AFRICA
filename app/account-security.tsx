import {useState} from 'react';
import {ActivityIndicator,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {theme} from '@/constants/theme';
import {supabase} from '@/lib/supabase';

export default function AccountSecurityScreen(){
 const router=useRouter();
 const [email,setEmail]=useState('');const [newPassword,setNewPassword]=useState('');const [confirmPassword,setConfirmPassword]=useState('');const [otp,setOtp]=useState('');
 const [pending,setPending]=useState<'email'|'password'|null>(null);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const [error,setError]=useState('');
 async function requestReauthentication(target:'email'|'password'){
  setError('');setMessage('');
  if(!supabase){setError('Account services are unavailable.');return;}
  if(target==='email'&&(!email.trim()||!email.trim().includes('@'))){setError('Enter a valid new email address.');return;}
  if(target==='password'&&(newPassword.length<8||newPassword!==confirmPassword)){setError(newPassword.length<8?'Your new password must contain at least 8 characters.':'The passwords do not match.');return;}
  setBusy(true);
  try{
   const {error}=await supabase.auth.reauthenticate();
   if(error)throw error;
   setPending(target);
   setMessage('A one-time security code has been sent to your confirmed email address. Enter it below to authorise this change.');
  }catch(e){setError(e instanceof Error?e.message:'We could not start identity verification.');}
  finally{setBusy(false);}
 }
 async function completeChange(){
  setError('');setMessage('');
  if(!supabase){setError('Account services are unavailable.');return;}
  if(!pending){setError('Request a security code first.');return;}
  if(!/^\d{6}$/.test(otp.trim())){setError('Enter the six-digit security code from your email.');return;}
  setBusy(true);
  try{
   const result=pending==='email'
    ? await supabase.auth.updateUser({email:email.trim().toLowerCase(),nonce:otp.trim()},{emailRedirectTo:'pricewatch://auth/callback?flow=email'})
    : await supabase.auth.updateUser({password:newPassword,nonce:otp.trim()});
   const {error}=result;
   if(error)throw error;
   setOtp('');setPending(null);setNewPassword('');setConfirmPassword('');
   setMessage(pending==='email'?'A confirmation message has been sent to your new email address. Your address will change after you confirm it.':'Your password has been changed successfully.');
  }catch(e){setError(e instanceof Error?e.message:'We could not complete this account change. Request a new code and try again.');}
  finally{setBusy(false);}
 }
 return <View style={s.page}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back to account</Text></Pressable>
  <Text style={s.title}>Account security</Text>
  <Text style={s.copy}>Manage your sign-in details. Sensitive changes require a one-time identity check.</Text>
  <View style={s.card}>
   <Text style={s.heading}>Change email address</Text>
   <TextInput value={email} onChangeText={setEmail} placeholder="New email address" keyboardType="email-address" autoCapitalize="none" style={s.input}/>
   <Pressable disabled={busy} onPress={()=>requestReauthentication('email')} style={s.secondary}><Text style={s.secondaryText}>Send verification code</Text></Pressable>
  </View>
  <View style={s.card}>
   <Text style={s.heading}>Change password</Text>
   <TextInput value={newPassword} onChangeText={setNewPassword} placeholder="New password (8 characters minimum)" secureTextEntry autoCapitalize="none" style={s.input}/>
   <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm new password" secureTextEntry autoCapitalize="none" style={s.input}/>
   <Pressable disabled={busy} onPress={()=>requestReauthentication('password')} style={s.secondary}><Text style={s.secondaryText}>Send verification code</Text></Pressable>
  </View>
  {pending&&<View style={s.card}>
   <Text style={s.heading}>Verify your identity</Text>
   <Text style={s.copy}>Enter the one-time code sent to your confirmed email address to complete the selected change.</Text>
   <TextInput value={otp} onChangeText={setOtp} placeholder="Six-digit security code" keyboardType="number-pad" maxLength={6} style={s.input}/>
   <Pressable disabled={busy} onPress={completeChange} style={s.primary}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.primaryText}>Confirm and continue</Text>}</Pressable>
  </View>}
  {!!error&&<Text style={s.error}>{error}</Text>}{!!message&&<Text style={s.success}>{message}</Text>}
  {busy&&<ActivityIndicator color={theme.colors.green}/>}
 </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:theme.colors.background,padding:20,paddingTop:52,gap:15},back:{color:theme.colors.green,fontWeight:'800'},title:{fontSize:27,fontWeight:'900',color:theme.colors.ink},copy:{fontSize:13,lineHeight:20,color:theme.colors.muted},card:{backgroundColor:'#fff',borderRadius:18,padding:18,gap:12,borderWidth:1,borderColor:theme.colors.border},heading:{fontSize:16,fontWeight:'900',color:theme.colors.ink},input:{borderWidth:1,borderColor:theme.colors.border,borderRadius:12,padding:13,color:theme.colors.ink},secondary:{borderWidth:1,borderColor:theme.colors.green,borderRadius:12,padding:13,alignItems:'center'},secondaryText:{color:theme.colors.green,fontWeight:'900'},primary:{backgroundColor:theme.colors.greenDark,borderRadius:12,padding:14,alignItems:'center'},primaryText:{color:'#fff',fontWeight:'900'},error:{color:'#B42318',fontSize:12},success:{color:'#137547',fontSize:12}});

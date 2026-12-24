import {useState} from 'react';
import {ActivityIndicator,KeyboardAvoidingView,Platform,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import * as Linking from 'expo-linking';
import {theme} from '@/constants/theme';
import {isSupabaseConfigured,supabase} from '@/lib/supabase';

export default function AuthScreen(){
  const router=useRouter();
  const [mode,setMode]=useState<'signin'|'signup'>('signin');
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  async function submit(){
    if(busy)return;
    setMessage('');setError('');
    const cleanEmail=email.trim().toLowerCase();
    if(!isSupabaseConfigured||!supabase){setError('Authentication is not configured. Please try again later.');return;}
    if(!cleanEmail||!cleanEmail.includes('@')){setError('Enter a valid email address.');return;}
    if(password.length<8){setError('Your password must contain at least 8 characters.');return;}
    if(mode==='signup'&&!name.trim()){setError('Enter your display name.');return;}
    setBusy(true);
    try{
      if(mode==='signup'){
        const {data,error}=await supabase.auth.signUp({email:cleanEmail,password,options:{data:{display_name:name.trim()},emailRedirectTo:Linking.createURL('/auth/callback')}});
        if(error)throw error;
        setPassword('');
        setName('');
        if(data.session){setMessage('Your account has been created.');router.replace('/profile');}
        else{setMessage('Registration received. Check your email to confirm your account, then sign in.');}
      }else{
        const {error}=await supabase.auth.signInWithPassword({email:cleanEmail,password});
        if(error)throw error;
        setPassword('');
        router.replace('/profile');
      }
    }catch(e){setError(e instanceof Error?e.message:'Authentication failed. Please try again.');}
    finally{setBusy(false);}
  }
  return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==='ios'?'padding':undefined}>
    <View style={s.top}><Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back</Text></Pressable><Text style={s.brand}>PRICEWATCH <Text style={{color:theme.colors.green}}>AFRICA</Text></Text></View>
    <View style={s.card}>
      <Text style={s.kicker}>YOUR MARKET INTELLIGENCE ACCOUNT</Text>
      <Text style={s.title}>{mode==='signup'?'Create your account':'Welcome back'}</Text>
      <Text style={s.copy}>Sign in to contribute market observations, manage alerts and keep your account in sync.</Text>
      {mode==='signup'&&<TextInput value={name} onChangeText={setName} placeholder="Full name or display name" placeholderTextColor={theme.colors.muted} style={s.input} autoCapitalize="words"/>}
      <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor={theme.colors.muted} style={s.input} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}/>
      <TextInput value={password} onChangeText={setPassword} placeholder="Password (minimum 8 characters)" placeholderTextColor={theme.colors.muted} style={s.input} secureTextEntry autoCapitalize="none"/>
      {!!error&&<Text style={s.error}>{error}</Text>}{!!message&&<Text style={s.success}>{message}</Text>}
      <Pressable disabled={busy} style={[s.primary,busy&&{opacity:.65}]} onPress={submit}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.primaryText}>{mode==='signup'?'Create account':'Sign in'}</Text>}</Pressable>
      <Pressable disabled={busy} onPress={()=>{setMode(mode==='signup'?'signin':'signup');setError('');setMessage('');}}><Text style={s.switch}>{mode==='signup'?'Already registered? Sign in':'New to PRICEWATCH? Create an account'}</Text></Pressable>
    </View>
    <Text style={s.foot}>Your account is protected by secure sign-in. Your password is handled securely and is never displayed to PRICEWATCH AFRICA.</Text>
  </KeyboardAvoidingView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:theme.colors.background,padding:20,paddingTop:48,gap:24},top:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},back:{fontSize:15,fontWeight:'700',color:theme.colors.green},brand:{fontSize:15,fontWeight:'900',color:theme.colors.ink},card:{backgroundColor:'#fff',borderRadius:22,padding:22,gap:14,borderWidth:1,borderColor:theme.colors.border},kicker:{fontSize:10,fontWeight:'900',letterSpacing:1,color:theme.colors.green},title:{fontSize:27,fontWeight:'900',color:theme.colors.ink},copy:{fontSize:13,lineHeight:20,color:theme.colors.muted,marginBottom:4},input:{borderWidth:1,borderColor:theme.colors.border,borderRadius:12,paddingHorizontal:14,paddingVertical:13,color:theme.colors.ink,fontSize:14},primary:{backgroundColor:theme.colors.greenDark,borderRadius:12,padding:15,alignItems:'center',minHeight:50,justifyContent:'center'},primaryText:{color:'#fff',fontWeight:'900',fontSize:15},switch:{textAlign:'center',color:theme.colors.green,fontWeight:'800',paddingVertical:8},error:{color:'#B42318',fontSize:12,lineHeight:18},success:{color:'#137547',fontSize:12,lineHeight:18},foot:{fontSize:11,lineHeight:17,color:theme.colors.muted,textAlign:'center',paddingHorizontal:12}});

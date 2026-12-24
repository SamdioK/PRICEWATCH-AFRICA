import {useState} from 'react';
import {ActivityIndicator,KeyboardAvoidingView,Platform,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {theme} from '@/constants/theme';
import {isSupabaseConfigured,supabase} from '@/lib/supabase';

type Mode='signin'|'signup'|'reset'|'magic';
export default function AuthScreen(){
  const router=useRouter();
  const [mode,setMode]=useState<Mode>('signin');
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  function changeMode(next:Mode){setMode(next);setError('');setMessage('');setPassword('');}
  async function submit(){
    if(busy)return;
    setMessage('');setError('');
    const cleanEmail=email.trim().toLowerCase();
    if(!isSupabaseConfigured||!supabase){setError('Account services are temporarily unavailable. Please try again later.');return;}
    if(!cleanEmail||!cleanEmail.includes('@')){setError('Enter a valid email address.');return;}
    if(mode==='reset'||mode==='magic'){
      setBusy(true);
      try{
        if(mode==='reset'){
          const {error}=await supabase.auth.resetPasswordForEmail(cleanEmail,{redirectTo:'pricewatch://auth/callback?flow=reset'});
          if(error)throw error;
          setMessage('If an account exists for this address, a password-reset email will arrive shortly.');
        }else{
          const {error}=await supabase.auth.signInWithOtp({email:cleanEmail,options:{emailRedirectTo:'pricewatch://auth/callback?flow=magiclink',shouldCreateUser:false}});
          if(error)throw error;
          setMessage('If this email belongs to an account, a secure sign-in link will arrive shortly.');
        }
      }catch(e){setError(e instanceof Error?e.message:'We could not process your request. Please try again.');}
      finally{setBusy(false);}
      return;
    }
    if(password.length<8){setError('Your password must contain at least 8 characters.');return;}
    if(mode==='signup'&&!name.trim()){setError('Enter your display name.');return;}
    setBusy(true);
    try{
      if(mode==='signup'){
        const {data,error}=await supabase.auth.signUp({email:cleanEmail,password,options:{data:{display_name:name.trim()},emailRedirectTo:'pricewatch://auth/callback?flow=signup'}});
        if(error)throw error;
        setPassword('');setName('');
        if(data.session){setMessage('Your account has been created.');router.replace('/profile');}
        else{setMessage('Registration received. Check your email to confirm your account, then sign in.');}
      }else{
        const {error}=await supabase.auth.signInWithPassword({email:cleanEmail,password});
        if(error)throw error;
        setPassword('');router.replace('/profile');
      }
    }catch(e){setError(e instanceof Error?e.message:'Authentication failed. Please try again.');}
    finally{setBusy(false);}
  }
  const title=mode==='signup'?'Create your account':mode==='reset'?'Reset your password':mode==='magic'?'Sign in with a secure link':'Welcome back';
  const action=mode==='signup'?'Create account':mode==='reset'?'Send reset link':mode==='magic'?'Send sign-in link':'Sign in';
  return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==='ios'?'padding':undefined}>
    <View style={s.top}><Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back</Text></Pressable><Text style={s.brand}>PRICEWATCH <Text style={{color:theme.colors.green}}>AFRICA</Text></Text></View>
    <View style={s.card}>
      <Text style={s.kicker}>YOUR MARKET INTELLIGENCE ACCOUNT</Text>
      <Text style={s.title}>{title}</Text>
      <Text style={s.copy}>{mode==='reset'?'Enter your registered email address. We will send a secure password-reset link if an account exists.':mode==='magic'?'Receive a one-time sign-in link by email. This will not create a new account.':'Sign in to contribute market observations, manage alerts and keep your account in sync.'}</Text>
      {mode==='signup'&&<TextInput value={name} onChangeText={setName} placeholder="Full name or display name" placeholderTextColor={theme.colors.muted} style={s.input} autoCapitalize="words"/>}
      <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor={theme.colors.muted} style={s.input} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}/>
      {(mode==='signup'||mode==='signin')&&<TextInput value={password} onChangeText={setPassword} placeholder="Password (minimum 8 characters)" placeholderTextColor={theme.colors.muted} style={s.input} secureTextEntry autoCapitalize="none"/>}
      {!!error&&<Text style={s.error}>{error}</Text>}{!!message&&<Text style={s.success}>{message}</Text>}
      <Pressable disabled={busy} style={[s.primary,busy&&{opacity:.65}]} onPress={submit}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.primaryText}>{action}</Text>}</Pressable>
      {mode==='signin'&&<><Pressable onPress={()=>changeMode('reset')}><Text style={s.link}>Forgot your password?</Text></Pressable><Pressable onPress={()=>changeMode('magic')}><Text style={s.link}>Email me a sign-in link</Text></Pressable><Pressable onPress={()=>changeMode('signup')}><Text style={s.switch}>New to PRICEWATCH? Create an account</Text></Pressable></>}
      {mode!=='signin'&&<Pressable onPress={()=>changeMode('signin')}><Text style={s.switch}>Back to sign in</Text></Pressable>}
      {mode==='signup'&&<Pressable onPress={()=>changeMode('signin')}><Text style={s.switch}>Already registered? Sign in</Text></Pressable>}
    </View>
    <Text style={s.foot}>Your account is protected by secure sign-in. Your password is handled securely and is never displayed to PRICEWATCH AFRICA.</Text>
  </KeyboardAvoidingView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:theme.colors.background,padding:20,paddingTop:48,gap:24},top:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},back:{fontSize:15,fontWeight:'700',color:theme.colors.green},brand:{fontSize:15,fontWeight:'900',color:theme.colors.ink},card:{backgroundColor:'#fff',borderRadius:22,padding:22,gap:14,borderWidth:1,borderColor:theme.colors.border},kicker:{fontSize:10,fontWeight:'900',letterSpacing:1,color:theme.colors.green},title:{fontSize:27,fontWeight:'900',color:theme.colors.ink},copy:{fontSize:13,lineHeight:20,color:theme.colors.muted,marginBottom:4},input:{borderWidth:1,borderColor:theme.colors.border,borderRadius:12,paddingHorizontal:14,paddingVertical:13,color:theme.colors.ink,fontSize:14},primary:{backgroundColor:theme.colors.greenDark,borderRadius:12,padding:15,alignItems:'center',minHeight:50,justifyContent:'center'},primaryText:{color:'#fff',fontWeight:'900',fontSize:15},switch:{textAlign:'center',color:theme.colors.green,fontWeight:'800',paddingVertical:8},link:{textAlign:'center',color:theme.colors.purple,fontWeight:'800',paddingVertical:4},error:{color:'#B42318',fontSize:12,lineHeight:18},success:{color:'#137547',fontSize:12,lineHeight:18},foot:{fontSize:11,lineHeight:17,color:theme.colors.muted,textAlign:'center',paddingHorizontal:12}});

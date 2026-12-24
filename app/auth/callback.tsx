import {useEffect,useState} from 'react';
import {ActivityIndicator,StyleSheet,Text,View} from 'react-native';
import {useLocalSearchParams,useRouter} from 'expo-router';
import {supabase} from '@/lib/supabase';
import {theme} from '@/constants/theme';

export default function AuthCallbackScreen(){
  const params=useLocalSearchParams<{code?:string;error?:string;error_description?:string}>();
  const router=useRouter();
  const [message,setMessage]=useState('Confirming your email address…');

  useEffect(()=>{
    let active=true;
    async function complete(){
      if(params.error){
        setMessage(params.error_description||'The confirmation link could not be completed. Please request a new email.');
        return;
      }
      if(!params.code||!supabase){
        setMessage('This confirmation link is incomplete or has expired. Please request a new confirmation email.');
        return;
      }
      const {error}=await supabase.auth.exchangeCodeForSession(params.code);
      if(!active)return;
      if(error){
        setMessage('We could not verify this link. It may have expired or already been used. Please request a new confirmation email.');
        return;
      }
      setMessage('Your email address is confirmed. Your account is ready.');
      setTimeout(()=>{if(active)router.replace('/profile');},1200);
    }
    void complete();
    return ()=>{active=false;};
  },[params.code,params.error,params.error_description,router]);

  return <View style={styles.page}>
    <View style={styles.card}>
      <Text style={styles.brand}>PRICEWATCH <Text style={styles.accent}>AFRICA</Text></Text>
      <ActivityIndicator color={theme.colors.green} style={styles.spinner}/>
      <Text style={styles.message}>{message}</Text>
    </View>
  </View>;
}
const styles=StyleSheet.create({page:{flex:1,backgroundColor:theme.colors.background,justifyContent:'center',padding:24},card:{backgroundColor:'#fff',borderRadius:20,padding:26,alignItems:'center',borderWidth:1,borderColor:theme.colors.border},brand:{fontSize:18,fontWeight:'900',color:theme.colors.ink},accent:{color:theme.colors.green},spinner:{marginTop:28,marginBottom:18},message:{fontSize:14,lineHeight:21,textAlign:'center',color:theme.colors.muted}});

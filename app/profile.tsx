import {useEffect,useState} from 'react';
import {ActivityIndicator,Pressable,StyleSheet,Text,View} from 'react-native';
import {useRouter} from 'expo-router';
import {theme} from '@/constants/theme';
import {isSupabaseConfigured,supabase} from '@/lib/supabase';
export default function ProfileScreen(){
 const router=useRouter();const [user,setUser]=useState<any>(null);const [displayName,setDisplayName]=useState('');const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 useEffect(()=>{if(!supabase){setLoading(false);return;}let active=true;
 const load=async()=>{const {data,error}=await supabase!.auth.getUser();if(!active)return;if(error&&error.name!=='AuthSessionMissingError')setError(error.message);const current=data.user??null;setUser(current);if(current){const {data:profile,error:profileError}=await supabase!.from('user_profiles').select('display_name').eq('user_id',current.id).maybeSingle();if(!active)return;if(profileError)setError(profileError.message);setDisplayName(profile?.display_name??current.user_metadata?.display_name??'');}setLoading(false);};
 load();const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{if(!active)return;setUser(session?.user??null);if(!session?.user){setDisplayName('');setLoading(false);}});return()=>{active=false;subscription.unsubscribe();};},[]);
 async function signOut(){if(!supabase)return;setLoading(true);const {error}=await supabase.auth.signOut();if(error)setError(error.message);else{setUser(null);setDisplayName('');}setLoading(false);}
 if(loading)return <View style={s.page}><ActivityIndicator color={theme.colors.green}/><Text style={s.muted}>Loading your account…</Text></View>;
 return <View style={s.page}><Text style={s.title}>Your account</Text>
 {!isSupabaseConfigured?<View style={s.card}><Text style={s.name}>Connection not configured</Text><Text style={s.copy}>The app cannot connect until the Supabase environment variables are set.</Text></View>
 :user?<View style={s.card}><Text style={{fontSize:40}}>👤</Text><Text style={s.name}>{displayName||'PRICEWATCH member'}</Text><Text style={s.copy}>{user.email}</Text><View style={s.status}><Text style={s.statusText}>Authenticated account</Text></View><Pressable style={s.primary} onPress={signOut}><Text style={s.primaryText}>Sign out</Text></Pressable></View>
 :<View style={s.card}><Text style={{fontSize:40}}>👤</Text><Text style={s.name}>Welcome to PRICEWATCH</Text><Text style={s.copy}>Sign in or create an account to manage your profile, contribute market observations and set price alerts.</Text><Pressable style={s.primary} onPress={()=>router.push('/auth')}><Text style={s.primaryText}>Sign in or create account</Text></Pressable></View>}
 <Pressable accessibilityRole="button" onPress={()=>router.push('/developers')} style={s.teamLink}><Text style={s.teamLinkText}>Meet the development team  ↗</Text></Pressable>
 {!!error&&<Text style={s.error}>{error}</Text>}</View>;
}
const s=StyleSheet.create({page:{flex:1,padding:20,paddingTop:55,gap:18,backgroundColor:theme.colors.background},title:{fontSize:26,fontWeight:'900',color:theme.colors.ink},card:{backgroundColor:'#fff',padding:24,borderRadius:18,alignItems:'center',gap:12,borderWidth:1,borderColor:theme.colors.border},name:{fontWeight:'800',fontSize:17,color:theme.colors.ink},copy:{fontSize:13,lineHeight:20,color:theme.colors.muted,textAlign:'center'},muted:{fontSize:12,color:theme.colors.muted},primary:{backgroundColor:theme.colors.greenDark,padding:14,borderRadius:12,alignSelf:'stretch',alignItems:'center'},primaryText:{color:'#fff',fontWeight:'900'},status:{backgroundColor:'#E8F4EC',paddingHorizontal:12,paddingVertical:7,borderRadius:20},statusText:{color:theme.colors.greenDark,fontSize:11,fontWeight:'800'},teamLink:{alignSelf:'center',paddingVertical:12,paddingHorizontal:16},teamLinkText:{color:theme.colors.purple,fontSize:12,fontWeight:'900'},error:{color:'#B42318',fontSize:12}});

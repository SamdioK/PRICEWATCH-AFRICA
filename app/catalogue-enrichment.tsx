import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,Alert,Image,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {useRouter} from 'expo-router';
import {Ionicons} from '@expo/vector-icons';
import {theme} from '@/constants/theme';
import {supabase} from '@/lib/supabase';

type Candidate={id:string;product_id:string;candidate_type:string;candidate_value:string;source_name:string;source_url:string;license_name:string|null;attribution:string|null;confidence:number;products?:{name:string;brand:string|null};product_variants?:{variant_name:string;attributes:any}};
export default function CatalogueEnrichmentScreen(){
 const router=useRouter();
 const [items,setItems]=useState<Candidate[]>([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('Review sourced product images and brand matches before applying them.');
 const [offset,setOffset]=useState(0);
 const [authorized,setAuthorized]=useState(false);
 const [loading,setLoading]=useState(true);
 const invoke=async(name:string,body:any)=>{if(!supabase)throw new Error('PRICEWATCH connection is unavailable');const {data,error}=await supabase.functions.invoke(name,{body});if(error)throw error;if(data?.error)throw new Error(data.error);return data;};
 const load=useCallback(async()=>{
  if(!supabase){setLoading(false);return;}
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setMessage('Sign in with the authorised catalogue account.');setLoading(false);return;}
  const {data:roles,error}=await supabase.from('user_role_assignments').select('role').eq('user_id',user.id).eq('role','catalogue_admin');
  if(error||!roles?.length){setMessage('This account is not authorised to manage catalogue enrichment.');setLoading(false);return;}
  setAuthorized(true);
  try{const data=await invoke('catalogue-enrichment-review',{action:'list'});setItems(data.candidates||[]);}
  catch(e){setMessage(e instanceof Error?e.message:'Could not load the review queue.');}
  setLoading(false);
 },[]);
 useEffect(()=>{void load();},[load]);
 async function scanBatch(){
  setBusy(true);setMessage('Searching verified catalogue sources…');
  try{
   const data=await invoke('catalogue-enrichment',{action:'scan',offset,limit:10});
   setOffset(data.next_offset??offset+10);
   setMessage('Scanned '+data.scanned+' products and staged '+data.candidates_added+' new source matches. Review each match below.');
   const queued=await invoke('catalogue-enrichment-review',{action:'list'});setItems(queued.candidates||[]);
  }catch(e){setMessage(e instanceof Error?e.message:'The scan could not be completed.');}
  finally{setBusy(false);}
 }
 async function decide(item:Candidate,decision:'approve'|'reject'){
  setBusy(true);
  try{
   await invoke('catalogue-enrichment-review',{action:'review',candidate_id:item.id,decision});
   setItems(old=>old.filter(x=>x.id!==item.id));
   setMessage(decision==='approve'?'Approved match applied to the catalogue with its source attribution.':'Candidate rejected; catalogue data was not changed.');
  }catch(e){Alert.alert('Could not update candidate',e instanceof Error?e.message:'Please try again.');}
  finally{setBusy(false);}
 }
 if(loading)return <View style={s.center}><ActivityIndicator color={theme.colors.green}/><Text style={s.muted}>Checking catalogue permissions…</Text></View>;
 return <View style={s.screen}>
  <View style={s.header}><Pressable onPress={()=>router.back()}><Ionicons name="arrow-back" size={24} color="#fff"/></Pressable><View style={{flex:1}}><Text style={s.heading}>Catalogue enrichment</Text><Text style={s.subheading}>Product images • Brand verification</Text></View><Ionicons name="images-outline" size={25} color="#fff"/></View>
  <ScrollView contentContainerStyle={s.content}>
   {!authorized?<View style={s.notice}><Text style={s.noticeText}>{message}</Text></View>:<>
    <View style={s.info}><Text style={s.infoTitle}>Source-controlled catalogue updates</Text><Text style={s.infoText}>Matches are collected from Wikimedia Commons and Open Food Facts. Confirm the product, brand and image before approval. Source and licence information is retained.</Text></View>
    <Pressable disabled={busy} onPress={()=>void scanBatch()} style={[s.scan,busy&&{opacity:.6}]}><Ionicons name="cloud-download-outline" size={20} color="#fff"/><Text style={s.scanText}>{busy?'Working…':'Scan next 10 products'}</Text></Pressable>
    <Text style={s.status}>{message}</Text>
    <View style={s.queueHead}><Text style={s.section}>Pending review</Text><Text style={s.count}>{items.length}</Text></View>
    {items.length===0?<View style={s.empty}><Ionicons name="checkmark-done-circle-outline" size={35} color={theme.colors.green}/><Text style={s.emptyTitle}>No pending matches</Text><Text style={s.muted}>Run a scan to find additional source matches.</Text></View>:items.map(item=><View key={item.id} style={s.card}>
      {item.candidate_type==='product_image'?<Image source={{uri:item.candidate_value}} style={s.photo} resizeMode="contain"/>:<View style={s.brandPlaceholder}><Ionicons name="pricetag-outline" size={28} color={theme.colors.purple}/></View>}
      <View style={s.cardBody}><Text style={s.product}>{item.products?.name||'Catalogue product'}</Text><Text style={s.match}>{item.candidate_type==='brand'?'Suggested brand: '+item.candidate_value:item.candidate_type==='variant_image'?'Variant image':'Product image'}</Text><Text style={s.source}>{item.source_name} • {Math.round(Number(item.confidence)*100)}% match</Text><Text style={s.license}>{item.license_name||'Licence not supplied'}{item.attribution?' • '+item.attribution:''}</Text><Text style={s.link} numberOfLines={1}>{item.source_url}</Text>
       <View style={s.actions}><Pressable disabled={busy} onPress={()=>void decide(item,'reject')} style={s.reject}><Text style={s.rejectText}>Reject</Text></Pressable><Pressable disabled={busy} onPress={()=>void decide(item,'approve')} style={s.approve}><Text style={s.approveText}>Approve match</Text></Pressable></View>
      </View>
    </View>)}
   </>}
  </ScrollView>
 </View>;
}
const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#F5F6FA'},center:{flex:1,alignItems:'center',justifyContent:'center',gap:12,backgroundColor:'#F5F6FA'},
 header:{backgroundColor:'#07532F',paddingHorizontal:18,paddingTop:48,paddingBottom:18,flexDirection:'row',alignItems:'center',gap:14,borderBottomWidth:4,borderBottomColor:theme.colors.gold},
 heading:{fontSize:19,fontWeight:'900',color:'#fff'},subheading:{fontSize:11,color:'#E4F1E8',marginTop:3},
 content:{padding:16,paddingBottom:35,gap:13},info:{backgroundColor:'#E1F4E8',borderRadius:15,padding:15,gap:6},infoTitle:{fontSize:15,fontWeight:'900',color:'#07532F'},infoText:{fontSize:12,lineHeight:18,color:'#294A36'},
 scan:{backgroundColor:'#07532F',borderRadius:13,padding:15,flexDirection:'row',justifyContent:'center',alignItems:'center',gap:9},scanText:{color:'#fff',fontWeight:'900',fontSize:14},
 status:{fontSize:11,lineHeight:16,color:theme.colors.muted},queueHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},section:{fontSize:17,fontWeight:'900',color:theme.colors.ink},count:{fontSize:12,fontWeight:'900',color:theme.colors.purple,backgroundColor:'#F0E4FA',paddingHorizontal:10,paddingVertical:5,borderRadius:20},
 card:{backgroundColor:'#fff',borderRadius:15,padding:12,borderWidth:1,borderColor:'#E4E8E4',flexDirection:'row',gap:11},photo:{width:94,height:112,backgroundColor:'#F6F7F6',borderRadius:10},brandPlaceholder:{width:94,height:112,backgroundColor:'#F3EAFB',borderRadius:10,alignItems:'center',justifyContent:'center'},cardBody:{flex:1,gap:4},product:{fontSize:14,fontWeight:'900',color:theme.colors.ink},match:{fontSize:12,fontWeight:'800',color:theme.colors.purple},source:{fontSize:11,fontWeight:'800',color:'#176B3E'},license:{fontSize:9,lineHeight:13,color:theme.colors.muted},link:{fontSize:9,color:'#426B9B'},actions:{flexDirection:'row',gap:8,marginTop:8},reject:{borderWidth:1,borderColor:'#C94B4B',borderRadius:9,paddingVertical:9,paddingHorizontal:12},rejectText:{fontSize:11,fontWeight:'900',color:'#B42318'},approve:{backgroundColor:'#087C3B',borderRadius:9,paddingVertical:9,paddingHorizontal:12},approveText:{fontSize:11,fontWeight:'900',color:'#fff'},
 empty:{backgroundColor:'#fff',borderRadius:15,padding:22,alignItems:'center',gap:8},emptyTitle:{fontSize:14,fontWeight:'900',color:theme.colors.ink},muted:{fontSize:12,color:theme.colors.muted,textAlign:'center'},notice:{backgroundColor:'#FFF1F0',borderRadius:13,padding:16},noticeText:{color:'#A12626',fontSize:13,lineHeight:19}
});
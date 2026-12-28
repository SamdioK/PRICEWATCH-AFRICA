import {useEffect,useMemo,useState} from 'react';
import {Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {PHONE_COUNTRIES,PhoneCountry} from '@/lib/phone-countries';
import {theme} from '@/constants/theme';

type Props={value:string;onChange:(value:string)=>void;countryIso2?:string;onCountryChange?:(iso2:string)=>void};
const digits=(value:string)=>value.replace(/\D/g,'');
export default function CountryPhoneInput({value,onChange,countryIso2,onCountryChange}:Props){
 const [country,setCountry]=useState<PhoneCountry>(PHONE_COUNTRIES.find(x=>x.code==='NG')!);
 const [local,setLocal]=useState('');
 const [open,setOpen]=useState(false);
 const [query,setQuery]=useState('');
 useEffect(()=>{if(!countryIso2)return;const next=PHONE_COUNTRIES.find(x=>x.code===countryIso2);if(next&&next.code!==country.code){setCountry(next);const digitsOnly=digits(local);setLocal(digitsOnly);onChange(digitsOnly?'+'+digits(next.callingCode)+digitsOnly:'');}},[countryIso2]);
 useEffect(()=>{
  if(!value){setLocal('');return;}
  const normalized='+'+digits(value);
  const match=[...PHONE_COUNTRIES].sort((a,b)=>digits(b.callingCode).length-digits(a.callingCode).length).find(x=>normalized.startsWith('+'+digits(x.callingCode)));
  if(match){setCountry(match);setLocal(normalized.slice(1+digits(match.callingCode).length));}
  else setLocal(digits(value));
 },[value]);
 const filtered=useMemo(()=>PHONE_COUNTRIES.filter(x=>(x.name+' '+x.code+' '+x.callingCode).toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name)),[query]);
 function updateLocal(next:string){const clean=digits(next);setLocal(clean);onChange(clean?'+'+digits(country.callingCode)+clean:'');}
 function choose(next:PhoneCountry){setCountry(next);onCountryChange?.(next.code);setOpen(false);setQuery('');onChange(local?'+'+digits(next.callingCode)+local:'');}
 return <View style={s.wrap}>
  <Pressable style={s.country} onPress={()=>setOpen(true)} accessibilityRole="button" accessibilityLabel="Choose country calling code">
   <Text style={s.flag}>{country.flag}</Text><Text style={s.code}>{country.callingCode.replace('-', ' ')}</Text><View style={s.chevron}><Ionicons name="chevron-down" size={13} color="#FFFFFF"/></View>
  </Pressable>
  <TextInput value={local} onChangeText={updateLocal} placeholder="Phone number" placeholderTextColor={theme.colors.muted} style={s.number} keyboardType="phone-pad" maxLength={16}/>
  <Modal visible={open} animationType="slide" transparent onRequestClose={()=>setOpen(false)}>
   <View style={s.shade}><Pressable style={s.scrim} onPress={()=>setOpen(false)}/><View style={s.sheet}>
    <View style={s.head}><Text style={s.title}>Select country code</Text><Pressable onPress={()=>setOpen(false)}><Ionicons name="close" size={23} color={theme.colors.purple}/></Pressable></View>
    <View style={s.search}><Ionicons name="search" size={18} color={theme.colors.green}/><TextInput value={query} onChangeText={setQuery} placeholder="Search country or calling code" placeholderTextColor={theme.colors.muted} style={s.searchInput}/></View>
    <ScrollView keyboardShouldPersistTaps="handled">
     {filtered.map(item=><Pressable key={item.code} onPress={()=>choose(item)} style={s.option}>
      <Text style={s.flag}>{item.flag}</Text><Text style={s.countryName}>{item.name}</Text><Text style={s.optionCode}>{item.callingCode.replace('-', ' ')}</Text>{country.code===item.code&&<Ionicons name="checkmark-circle" size={18} color={theme.colors.green}/>}
     </Pressable>)}
     {filtered.length===0&&<Text style={s.empty}>No matching country</Text>}
    </ScrollView>
   </View></View>
  </Modal>
 </View>;
}
const s=StyleSheet.create({
 wrap:{minHeight:56,flexDirection:'row',alignItems:'center',borderWidth:1,borderColor:theme.colors.border,borderRadius:13,backgroundColor:'#FBFCFB',overflow:'hidden'},
 country:{height:54,flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:12,borderRightWidth:1,borderRightColor:theme.colors.border},chevron:{width:27,height:27,borderRadius:9,backgroundColor:'#105B38',alignItems:'center',justifyContent:'center'},
 flag:{fontSize:21},code:{fontSize:13,fontWeight:'800',color:theme.colors.ink},number:{flex:1,minHeight:54,paddingHorizontal:13,color:theme.colors.ink,fontSize:14},
 shade:{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(10,24,16,.45)'},scrim:{...StyleSheet.absoluteFillObject},sheet:{height:'82%',backgroundColor:theme.colors.background,borderTopLeftRadius:24,borderTopRightRadius:24,padding:18,paddingBottom:28},
 head:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:8},title:{fontSize:19,fontWeight:'900',color:theme.colors.ink},search:{minHeight:52,flexDirection:'row',alignItems:'center',gap:10,borderWidth:1,borderColor:theme.colors.border,borderRadius:13,paddingHorizontal:13,backgroundColor:'#fff',marginVertical:12},searchInput:{flex:1,color:theme.colors.ink,fontSize:14},
 option:{minHeight:52,flexDirection:'row',alignItems:'center',gap:12,borderBottomWidth:1,borderBottomColor:theme.colors.border,paddingVertical:8},countryName:{flex:1,color:theme.colors.ink,fontSize:14,fontWeight:'700'},optionCode:{color:theme.colors.muted,fontSize:13,fontWeight:'800'},empty:{padding:20,textAlign:'center',color:theme.colors.muted}
});

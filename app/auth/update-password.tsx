import {useState} from 'react';
import {ActivityIndicator,KeyboardAvoidingView,Platform,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {supabase} from '@/lib/supabase';
import {theme} from '@/constants/theme';

type StrengthLevel=0|1|2|3;
const strengthPalette=[
 {label:'Weak',color:'#D94B4B',note:'Add length and a mix of character types.',lock:'!',state:'Needs improvement'},
 {label:'Moderate',color:'#E49A24',note:'A good start. Add more variety to strengthen it.',lock:'•',state:'Getting stronger'},
 {label:'Solid',color:'#219653',note:'Strong password. A little more complexity can improve it.',lock:'✓',state:'Well protected'},
 {label:'Bulletproof',color:'#6416A8',note:'Excellent. Your password has a strong mix of length and variety.',lock:'✓',state:'Excellent protection'},
] as const;

function analysePassword(value:string):StrengthLevel{
 if(!value)return 0;
 const classes=[/[a-z]/.test(value),/[A-Z]/.test(value),/\d/.test(value),/[^A-Za-z0-9]/.test(value)].filter(Boolean).length;
 const length=value.length;
 const repeated=/(.)\1{2,}/.test(value);
 const sequential=/abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|123|234|345|456|567|678|789|987|876|765|654|543|432|321/i.test(value);
 let score=0;
 if(length>=8)score++;
 if(length>=12)score++;
 if(length>=16)score++;
 score+=classes;
 if(!repeated&&!sequential)score++;
 if(length>=14&&classes>=3&&!repeated&&!sequential)return 3;
 if(score>=7)return 3;
 if(score>=5)return 2;
 if(score>=3)return 1;
 return 0;
}

export default function UpdatePasswordScreen(){
 const router=useRouter();
 const [password,setPassword]=useState('');
 const [confirm,setConfirm]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 const strength:StrengthLevel=analysePassword(password);
 const strengthInfo=strengthPalette[strength];

 async function save(){
  setError('');setMessage('');
  if(!supabase){setError('Account services are unavailable. Please try again later.');return;}
  if(password.length<8){setError('Your password must contain at least 8 characters.');return;}
  if(password!==confirm){setError('The passwords do not match. Check both fields and try again.');return;}
  setBusy(true);
  try{
   const {error}=await supabase.auth.updateUser({password});
   if(error)throw error;
   setPassword('');setConfirm('');
   setMessage('Your password has been updated successfully. Your account is now protected with your new password.');
   setTimeout(()=>router.replace('/profile'),1600);
  }catch(e){
   setError(e instanceof Error?e.message:'We could not update your password. Request a new reset link and try again.');
  }finally{setBusy(false);}
 }

 return <KeyboardAvoidingView style={s.page} behavior={Platform.OS==='ios'?'padding':undefined}>
  <View style={s.card}>
   <View style={s.brandRow}>
    <View style={s.brandMark}><Text style={s.brandMarkText}>P</Text></View>
    <Text style={s.brand}>PRICEWATCH <Text style={s.accent}>AFRICA</Text></Text>
   </View>
   <View style={s.headingBlock}>
    <Text style={s.eyebrow}>ACCOUNT SECURITY</Text>
    <Text style={s.title}>Create a new password</Text>
    <Text style={s.copy}>Choose a strong password to secure your PRICEWATCH AFRICA account. Use at least 8 characters and avoid reusing an old password.</Text>
   </View>
   <View style={s.fieldGroup}>
    <Text style={s.label}>NEW PASSWORD</Text>
    <TextInput value={password} onChangeText={setPassword} placeholder="Create a Secure password" placeholderTextColor="#9AA69E" secureTextEntry autoCapitalize="none" autoCorrect={false} textContentType="newPassword" style={s.input} accessibilityLabel="Create a Secure password"/>
   </View>
   <View style={s.strengthBlock}>
    <View style={s.strengthTitleRow}>
     <Text style={s.strengthTitle}>Password strength</Text>
     <Text style={[s.strengthValue,{color:password?strengthInfo.color:'#89958D'}]}>{password?strengthInfo.label:'Not assessed'}</Text>
    </View>
    <View style={s.meterTrack}>
     {strengthPalette.map((item,index)=><View key={item.label} style={[s.meterSegment,{backgroundColor:password&&index<=strength?item.color:'#E7ECE8'}]}/>)}
    </View>
    <View style={s.meterLabels}>
     {strengthPalette.map((item,index)=><Text key={item.label} style={[s.meterLabel,{color:password&&index===strength?item.color:'#9AA49D',fontWeight:password&&index===strength?'900':'600'}]}>{item.label}</Text>)}
    </View>
    <View style={[s.lockPanel,{backgroundColor:password?strengthInfo.color+'12':'#F2F5F3',borderColor:password?strengthInfo.color+'55':'#E5EBE6'}]}>
     <View style={s.lockGraphic}>
      <View style={[s.lockShackle,{borderColor:password?strengthInfo.color:'#AAB5AD'}]}/>
      <View style={[s.lockBody,{backgroundColor:password?strengthInfo.color:'#AAB5AD'}]}>
       <Text style={s.lockGlyph}>{password?strengthInfo.lock:'·'}</Text>
      </View>
     </View>
     <View style={s.lockCopy}>
      <Text style={[s.lockHeading,{color:password?strengthInfo.color:'#7A887F'}]}>{password?strengthInfo.label+' password':'Your security indicator'}</Text>
      <Text style={s.lockNote}>{password?strengthInfo.note:'Start typing to analyse your password strength in real time.'}</Text>
     </View>
    </View>
   </View>
   <View style={s.fieldGroup}>
    <Text style={s.label}>CONFIRM PASSWORD</Text>
    <TextInput value={confirm} onChangeText={setConfirm} placeholder="Re-enter Confirmation password" placeholderTextColor="#9AA69E" secureTextEntry autoCapitalize="none" autoCorrect={false} textContentType="newPassword" style={s.input} accessibilityLabel="Re-enter Confirmation password"/>
   </View>
   <View style={s.hintRow}>
    <View style={s.hintDot}/>
    <Text style={s.hint}>Minimum 8 characters</Text>
    <View style={s.hintDivider}/>
    <View style={s.hintDot}/>
    <Text style={s.hint}>Both entries must match</Text>
   </View>
   {!!error&&<Text style={s.error}>{error}</Text>}
   {!!message&&<Text style={s.success}>{message}</Text>}
   <Pressable disabled={busy} onPress={save} style={({pressed})=>[s.button,(pressed||busy)&&s.buttonPressed]}>
    {busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>Update password</Text>}
   </Pressable>
   <Text style={s.footer}>Your password is encrypted and securely managed. PRICEWATCH AFRICA will never ask you to share it.</Text>
  </View>
 </KeyboardAvoidingView>;
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:theme.colors.background,justifyContent:'center',paddingHorizontal:20,paddingVertical:28},
 card:{width:'100%',maxWidth:520,alignSelf:'center',backgroundColor:theme.colors.surface,borderRadius:26,padding:24,gap:18,borderWidth:1,borderColor:theme.colors.border,shadowColor:'#163B28',shadowOffset:{width:0,height:10},shadowOpacity:0.07,shadowRadius:24,elevation:3},
 brandRow:{flexDirection:'row',alignItems:'center',gap:11,marginBottom:3},
 brandMark:{width:36,height:36,borderRadius:12,backgroundColor:theme.colors.greenDark,alignItems:'center',justifyContent:'center'},
 brandMarkText:{color:'#fff',fontSize:20,fontWeight:'900'},
 brand:{fontSize:16,fontWeight:'900',letterSpacing:-.35,color:theme.colors.ink},
 accent:{color:theme.colors.green},
 headingBlock:{gap:9},
 eyebrow:{fontSize:10,fontWeight:'900',letterSpacing:1.5,color:theme.colors.green},
 title:{fontSize:27,lineHeight:34,fontWeight:'900',letterSpacing:-.8,color:theme.colors.ink},
 copy:{fontSize:13,lineHeight:21,color:theme.colors.muted},
 fieldGroup:{gap:8},
 label:{fontSize:10,fontWeight:'900',letterSpacing:1.1,color:'#52645A'},
 input:{minHeight:58,borderWidth:1,borderColor:'#DCE5DE',backgroundColor:'#FBFCFB',borderRadius:14,paddingHorizontal:16,paddingVertical:15,color:theme.colors.ink,fontSize:14},
 strengthBlock:{gap:9,marginTop:-7},
 strengthTitleRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 strengthTitle:{fontSize:12,fontWeight:'800',color:'#52645A'},
 strengthValue:{fontSize:13,fontWeight:'900'},
 meterTrack:{flexDirection:'row',gap:5,height:9},
 meterSegment:{flex:1,borderRadius:8},
 meterLabels:{flexDirection:'row',justifyContent:'space-between'},
 meterLabel:{fontSize:10},
 lockPanel:{flexDirection:'row',alignItems:'center',gap:14,borderWidth:1,borderRadius:15,padding:13,marginTop:3},
 lockGraphic:{width:48,height:48,alignItems:'center',justifyContent:'flex-end'},
 lockShackle:{position:'absolute',top:1,width:23,height:25,borderWidth:4,borderBottomWidth:0,borderTopLeftRadius:14,borderTopRightRadius:14},
 lockBody:{width:39,height:29,borderRadius:7,alignItems:'center',justifyContent:'center'},
 lockGlyph:{color:'#fff',fontSize:18,fontWeight:'900',lineHeight:22},
 lockCopy:{flex:1,gap:3},
 lockHeading:{fontSize:13,fontWeight:'900'},
 lockNote:{fontSize:10,lineHeight:15,color:'#66756B'},
 hintRow:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:7,marginTop:-5},
 hintDot:{width:6,height:6,borderRadius:3,backgroundColor:theme.colors.gold},
 hint:{fontSize:11,color:theme.colors.muted},
 hintDivider:{width:1,height:13,backgroundColor:theme.colors.border,marginHorizontal:3},
 button:{minHeight:56,backgroundColor:theme.colors.greenDark,borderRadius:14,alignItems:'center',justifyContent:'center',paddingHorizontal:18,shadowColor:theme.colors.greenDark,shadowOffset:{width:0,height:5},shadowOpacity:.16,shadowRadius:10,elevation:2},
 buttonPressed:{opacity:.78},
 buttonText:{color:'#fff',fontSize:15,fontWeight:'900',letterSpacing:.15},
 error:{color:'#B42318',fontSize:12,lineHeight:18,backgroundColor:'#FEF3F2',padding:12,borderRadius:10},
 success:{color:'#137547',fontSize:12,lineHeight:18,backgroundColor:'#EAF6EF',padding:12,borderRadius:10},
 footer:{fontSize:10,lineHeight:16,color:'#829087',textAlign:'center',paddingHorizontal:8,marginTop:-5}
});

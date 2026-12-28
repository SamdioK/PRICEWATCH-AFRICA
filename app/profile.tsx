import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,Alert,Image,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {useRouter} from 'expo-router';
import {StatusBar} from 'expo-status-bar';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Ionicons,MaterialCommunityIcons} from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import {theme} from '@/constants/theme';
import NavigationDrawer from '@/components/NavigationDrawer';
import {isSupabaseConfigured,supabase} from '@/lib/supabase';

type ProfileData={display_name:string|null;phone_e164:string|null;avatar_path:string|null;biometric_fingerprint_enabled:boolean;biometric_face_enabled:boolean;created_at:string;profession_id:string|null};
type Profession={id:string;name:string};
const BUCKET='profile-photos';

export default function ProfileScreen(){
 const router=useRouter();
 const insets=useSafeAreaInsets();
 const [user,setUser]=useState<any>(null);
 const [profile,setProfile]=useState<ProfileData|null>(null);
 const [avatarUrl,setAvatarUrl]=useState<string|null>(null);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [canInvite,setCanInvite]=useState(false);
 const [canManageCatalogue,setCanManageCatalogue]=useState(false);
 const [drawerOpen,setDrawerOpen]=useState(false);
 const [professionSearch,setProfessionSearch]=useState('');
 const [professions,setProfessions]=useState<Profession[]>([]);
 const [professionPickerOpen,setProfessionPickerOpen]=useState(false);
 const [biometricTypes,setBiometricTypes]=useState<LocalAuthentication.AuthenticationType[]>([]);
 const [biometricVerified,setBiometricVerified]=useState(false);

 const load=useCallback(async()=>{
  if(!supabase){setLoading(false);return;}
  setLoading(true);setError('');
  const {data:{user:current},error:authError}=await supabase.auth.getUser();
  if(authError){setError(authError.message);setUser(null);setLoading(false);return;}
  setUser(current);
  if(!current){setProfile(null);setLoading(false);return;}
  const [{data:row,error:profileError},{data:roles},{data:professionRows,error:professionError}] = await Promise.all([
   supabase.from('user_profiles').select('display_name,phone_e164,avatar_path,biometric_fingerprint_enabled,biometric_face_enabled,created_at,profession_id').eq('user_id',current.id).maybeSingle(),
   supabase.from('user_role_assignments').select('role').eq('user_id',current.id).in('role',['admin','platform_admin','catalogue_admin']),
   supabase.from('professions').select('id,name').eq('is_active',true).order('sort_order')
  ]);
  setProfessions(professionRows??[]);
  if(profileError)setError(profileError.message);
  if(professionError)setError((current)=>current||'The profession directory could not be loaded: '+professionError.message);
  setProfile(row as ProfileData|null);
  setCanInvite(Boolean(roles?.some((item:any)=>['admin','platform_admin'].includes(item.role))));
  setCanManageCatalogue(Boolean(roles?.some((item:any)=>['catalogue_admin','admin','platform_admin'].includes(item.role))));
  if(row?.avatar_path){const {data}=supabase.storage.from(BUCKET).getPublicUrl(row.avatar_path);setAvatarUrl(data.publicUrl);}
  else setAvatarUrl(null);
  setLoading(false);
 },[]);

 useEffect(()=>{void load();void LocalAuthentication.supportedAuthenticationTypesAsync().then(setBiometricTypes).catch(()=>setBiometricTypes([]));},[load]);

 async function saveProfession(id:string|null){
  if(!supabase||!user)return;
  setBusy(true);setError('');
  const {error:updateError}=await supabase.from('user_profiles').update({profession_id:id}).eq('user_id',user.id);
  setBusy(false);
  if(updateError){setError(updateError.message);return;}
  setProfile(old=>old?{...old,profession_id:id}:old);
  setProfessionPickerOpen(false);
  Alert.alert('Profession updated','Your profession has been saved to your PRICEWATCH profile.');
 }

 async function signOut(){
  if(!supabase)return;
  Alert.alert('Sign out','Are you sure you want to sign out of PRICEWATCH AFRICA?',[{text:'Cancel',style:'cancel'},{text:'Sign out',style:'destructive',onPress:async()=>{setBusy(true);const {error}=await supabase!.auth.signOut();setBusy(false);if(error)setError(error.message);else{setUser(null);setProfile(null);setAvatarUrl(null);}}}]);
 }

 async function choosePhoto(source:'camera'|'library'){
  if(!supabase||!user)return;
  const permission=source==='camera'?await ImagePicker.requestCameraPermissionsAsync():await ImagePicker.requestMediaLibraryPermissionsAsync();
  if(!permission.granted){Alert.alert('Permission needed',source==='camera'?'Allow camera access to take your profile photo.':'Allow photo access to choose a profile photo.');return;}
  const result=source==='camera'
   ?await ImagePicker.launchCameraAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:.82})
   :await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:.82});
  if(result.canceled||!result.assets?.[0])return;
  const asset=result.assets[0];
  const extension=(asset.mimeType?.split('/')[1]||'jpeg').replace('jpeg','jpg');
  const path=user.id+'/avatar-'+Date.now()+'.'+extension;
  setBusy(true);setError('');
  try{
   const response=await fetch(asset.uri);if(!response.ok)throw new Error('The selected photo could not be read from this device.');const fileBuffer=await response.arrayBuffer();
   const {error:uploadError}=await supabase.storage.from(BUCKET).upload(path,fileBuffer,{contentType:asset.mimeType||'image/jpeg',upsert:false,cacheControl:'0'});
   if(uploadError)throw uploadError;
   const {data:updatedProfile,error:updateError}=await supabase.from('user_profiles').update({avatar_path:path}).eq('user_id',user.id).select('avatar_path').single();
   if(updateError||!updatedProfile){await supabase.storage.from(BUCKET).remove([path]);throw updateError||new Error('Supabase did not confirm the profile photo update.');}
   const {data}=supabase.storage.from(BUCKET).getPublicUrl(path);
   setAvatarUrl(data.publicUrl+'?v='+Date.now());setProfile(old=>old?{...old,avatar_path:path}:old);
   Alert.alert('Profile photo updated','Your new photograph has been saved securely.');
  }catch(e){setError(e instanceof Error?e.message:'We could not upload your photograph. Please try again.');}
  finally{setBusy(false);}
 }

 function photoOptions(){
  Alert.alert('Update profile photo','Choose how you would like to add your photograph.',[
   {text:'Take a photo',onPress:()=>void choosePhoto('camera')},
   {text:'Upload from gallery',onPress:()=>void choosePhoto('library')},
   {text:'Cancel',style:'cancel'}
  ]);
 }

 async function setBiometric(kind:'fingerprint'|'face',enabled:boolean){
  if(!supabase||!user||!profile)return;
  const wanted=kind==='fingerprint'?LocalAuthentication.AuthenticationType.FINGERPRINT:LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION;
  if(enabled){
   const hasHardware=await LocalAuthentication.hasHardwareAsync();
   const enrolled=await LocalAuthentication.isEnrolledAsync();
   if(!hasHardware||!enrolled||!biometricTypes.includes(wanted)){
    Alert.alert('Biometric authentication unavailable',kind==='fingerprint'?'This device does not have an enrolled fingerprint sensor.':'This device does not have enrolled facial recognition.');return;
   }
   const result=await LocalAuthentication.authenticateAsync({promptMessage:kind==='fingerprint'?'Verify fingerprint to enable secure sign-in':'Verify your face to enable secure sign-in',cancelLabel:'Cancel',disableDeviceFallback:true});
   if(!result.success)return;
  }
  setBusy(true);setError('');
  const column=kind==='fingerprint'?'biometric_fingerprint_enabled':'biometric_face_enabled';
  try{
   const {error:updateError}=await supabase.from('user_profiles').update({[column]:enabled}).eq('user_id',user.id);
   if(updateError)throw updateError;
   setProfile(old=>old?{...old,[column]:enabled}:old);
  }catch(e){setError(e instanceof Error?e.message:'The biometric setting could not be saved.');}
  finally{setBusy(false);}
 }

 async function retryBiometric(){
  try{const auth=await LocalAuthentication.authenticateAsync({promptMessage:'Verify your identity to open your PRICEWATCH account',cancelLabel:'Cancel',disableDeviceFallback:false});setBiometricVerified(auth.success);}
  catch(e){Alert.alert('Biometric verification unavailable',e instanceof Error?e.message:'Use your device screen lock to continue.');}
 }
 const name=profile?.display_name||user?.user_metadata?.display_name||'PRICEWATCH member';
 const joined=user?.created_at?new Date(user.created_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}):'Member';
 const fingerprintAvailable=biometricTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
 const faceAvailable=biometricTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);

 if(loading)return <View style={s.loading}><ActivityIndicator size="large" color={theme.colors.green}/><Text style={s.muted}>Loading your account…</Text></View>;
 if(user&&profile&&(profile.biometric_fingerprint_enabled||profile.biometric_face_enabled)&&!biometricVerified)return <View style={s.lockScreen}>
  <View style={s.lockIcon}><Ionicons name="lock-closed" size={42} color="#fff"/></View>
  <Text style={s.lockTitle}>Verify your identity</Text>
  <Text style={s.muted}>Use your enabled fingerprint or facial recognition to securely open your account.</Text>
  <Pressable onPress={()=>void retryBiometric()} style={s.primaryButton}><Text style={s.primaryText}>Verify and continue</Text></Pressable>
  <Pressable onPress={async()=>{await supabase?.auth.signOut();setUser(null);setProfile(null);}}><Text style={s.lockSignOut}>Sign out</Text></Pressable>
 </View>;
 if(!isSupabaseConfigured)return <View style={s.screen}><Text style={s.pageTitle}>My Account</Text><View style={s.emptyCard}><Text style={s.cardTitle}>Connection not configured</Text><Text style={s.muted}>Account services are temporarily unavailable.</Text></View></View>;

 return <View style={[s.screen,{paddingTop:insets.top}]}>
  <StatusBar style="light" backgroundColor="#07532F"/>
  <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
   <View style={s.header}>
    <Pressable accessibilityLabel="Open home" onPress={()=>setDrawerOpen(true)} style={s.headerIcon}><Ionicons name="menu" size={25} color="#fff"/></Pressable>
    <View style={s.brandMark}><Text style={s.brandP}>P</Text></View>
    <View style={s.brandCopy}><Text style={s.brand}>PRICEWATCH <Text style={s.brandGold}>AFRICA</Text></Text><Text style={s.tagline}>Market Prices • Trends • Alerts • Verified Information</Text></View>
    <Pressable accessibilityLabel="Account security" onPress={()=>router.push('/account-security')} style={s.headerIcon}><Ionicons name="settings-sharp" size={23} color="#fff"/></Pressable>
   </View>

   <View style={s.intro}>
    <Ionicons name="person" size={35} color={theme.colors.green}/>
    <View style={{flex:1}}><Text style={s.pageTitle}>My Account</Text><Text style={s.introCopy}>Manage your profile, security and app preferences</Text></View>
   </View>

   {user?<View style={s.profileCard}>
    <View style={s.avatarWrap}>
     {avatarUrl?<Image key={avatarUrl} source={{uri:avatarUrl}} style={s.avatar} onError={()=>{setAvatarUrl(null);setError("The saved profile photo could not be loaded. Please upload it again.");}}/>:<View style={s.avatarFallback}><Ionicons name="person" size={68} color="#fff"/></View>}
     <Pressable accessibilityLabel="Update profile photo" onPress={photoOptions} style={s.cameraButton}><Ionicons name="camera" size={20} color="#fff"/></Pressable>
    </View>
    <View style={s.profileInfo}>
     <View style={s.nameLine}><Text numberOfLines={2} style={s.profileName}>{name}</Text><Ionicons name="checkmark-circle" size={22} color={theme.colors.gold}/></View>
     <Text style={s.memberType}>PRICEWATCH member</Text>
     <View style={s.detailLine}><Ionicons name="mail" size={17} color="#fff"/><Text style={s.detailText} numberOfLines={1}>{user.email}</Text></View>
     {!!profile?.phone_e164&&<View style={s.detailLine}><Ionicons name="call" size={17} color="#fff"/><Text style={s.detailText}>{profile.phone_e164}</Text></View>}
     <View style={s.detailLine}><Ionicons name="calendar" size={17} color="#fff"/><Text style={s.detailText}>Member since {joined}</Text></View>
    </View>
    <View style={s.authBadge}><Ionicons name="shield-checkmark" size={18} color="#087C3B"/><Text style={s.authText}>Authenticated</Text></View>
   </View>:<View style={s.emptyCard}><Text style={s.cardTitle}>Welcome to PRICEWATCH</Text><Text style={s.muted}>Sign in to manage your profile and account security.</Text><Pressable onPress={()=>router.push('/auth')} style={s.primaryButton}><Text style={s.primaryText}>Sign in or create account</Text></Pressable></View>}

   {user&&<Pressable onPress={()=>{setProfessionSearch('');setProfessionPickerOpen(true);}} style={s.professionCard}>
    <Ionicons name="briefcase-outline" size={23} color={theme.colors.purple}/>
    <View style={{flex:1}}><Text style={s.professionLabel}>Your profession</Text><Text style={s.professionValue}>{professions.find(p=>p.id===profile?.profession_id)?.name||'Select your profession'}</Text></View>
    <Ionicons name="chevron-down" size={20} color={theme.colors.purple}/>
   </Pressable>}

   {user&&<View style={s.bioCard}>
    <View style={s.bioShield}><Ionicons name="shield-checkmark" size={35} color="#fff"/></View>
    <View style={s.bioIntro}><Text style={s.bioTitle}>Biometric Security</Text><Text style={s.bioSub}>Use supported device biometrics for quick and secure verification.</Text></View>
    <View style={s.bioOptions}>
     <Pressable disabled={!fingerprintAvailable&&!profile?.biometric_fingerprint_enabled} onPress={()=>void setBiometric('fingerprint',!profile?.biometric_fingerprint_enabled)} style={[s.bioOption,!fingerprintAvailable&&!profile?.biometric_fingerprint_enabled&&{opacity:.5}]}>
      <MaterialCommunityIcons name="fingerprint" size={33} color={fingerprintAvailable?theme.colors.green:'#9AA69E'}/>
      <Text style={s.bioOptionText}>Fingerprint</Text>
      <Ionicons name={profile?.biometric_fingerprint_enabled?'toggle':'toggle-outline'} size={29} color={profile?.biometric_fingerprint_enabled?theme.colors.green:'#9AA69E'}/>
     </Pressable>
     <Pressable disabled={!faceAvailable&&!profile?.biometric_face_enabled} onPress={()=>void setBiometric('face',!profile?.biometric_face_enabled)} style={[s.bioOption,!faceAvailable&&!profile?.biometric_face_enabled&&{opacity:.5}]}>
      <MaterialCommunityIcons name="face-recognition" size={31} color={faceAvailable?theme.colors.green:'#9AA69E'}/>
      <Text style={s.bioOptionText}>Face recognition</Text>
      <Ionicons name={profile?.biometric_face_enabled?'toggle':'toggle-outline'} size={29} color={profile?.biometric_face_enabled?theme.colors.green:'#9AA69E'}/>
     </Pressable>
    </View>
   </View>}

   {user&&<View style={s.grid}>
    <ActionTile icon="person-circle-outline" color="#A52BE2" title="Edit Profile" subtitle="Update your name and phone" onPress={()=>router.push('/edit-profile')}/>
    <ActionTile icon="mail-outline" color={theme.colors.gold} title="Change Email" subtitle="Update your email address" onPress={()=>router.push('/account-security')}/>
    <ActionTile icon="lock-closed" color="#8B13D1" title="Change Password" subtitle="Create a new secure password" onPress={()=>router.push('/account-security')}/>
    <ActionTile icon="shield-checkmark" color="#8B13D1" title="Two-Factor Auth" subtitle="Additional account protection" onPress={()=>router.push('/account-security')}/>
    <ActionTile icon="finger-print" color="#8B13D1" title="Biometric Login" subtitle="Fingerprint and face verification" onPress={()=>router.push('/account-security')}/>
    <ActionTile icon="camera" color="#087C35" title="Update Photo" subtitle="Take a photo or upload from gallery" onPress={photoOptions}/>
    <ActionTile icon="phone-portrait-outline" color="#1678C8" title="Current Device" subtitle="This signed-in device" onPress={()=>Alert.alert('Current device','You are signed in on this device. Sign out below to end this session.')}/>
    <ActionTile icon="navigate-circle-outline" color={theme.colors.green} title="Live GPS Location" subtitle="Manage your private device location" onPress={()=>router.push('/location')}/>
    {canInvite&&<ActionTile icon="person-add" color={theme.colors.gold} title="Invite a User" subtitle="Invite a new PRICEWATCH member" onPress={()=>router.push('/invite-user')}/>}
    {canInvite&&<ActionTile icon="map" color={theme.colors.purple} title="Consented Live Locations" subtitle="View members sharing GPS" onPress={()=>router.push('/admin-locations')}/>}
    {canManageCatalogue&&<ActionTile icon="images" color={theme.colors.green} title="Catalogue Enrichment" subtitle="Review product images and brands" onPress={()=>router.push('/catalogue-enrichment')}/>}
    {canManageCatalogue&&<ActionTile icon="shield-checkmark" color={theme.colors.purple} title="Seller Product Review" subtitle="Verify seller product photographs" onPress={()=>router.push('/seller-product-review')}/>}
     {canManageCatalogue&&<ActionTile icon="pricetag" color={theme.colors.green} title="Merchant Offer Review" subtitle="Approve shop prices before publication" onPress={()=>router.push('/merchant-offer-review')}/ >}
   </View>}

   {user&&<View style={s.lowerGrid}>
    <View style={s.lowerCard}>
     <View style={s.lowerHeading}><Ionicons name="pulse" size={22} color={theme.colors.green}/><Text style={s.lowerTitle}>Recent Activity</Text></View>
     <View style={s.activityEmpty}><Ionicons name="time-outline" size={23} color={theme.colors.muted}/><Text style={s.muted}>Your recent account activity will appear here as you use PRICEWATCH AFRICA.</Text></View>
    </View>
    <View style={s.lowerCard}>
     <View style={s.lowerHeading}><Ionicons name="phone-portrait" size={21} color={theme.colors.green}/><Text style={s.lowerTitle}>Current Device</Text></View>
     <View style={s.deviceRow}><Ionicons name="phone-portrait-outline" size={31} color={theme.colors.green}/><View style={{flex:1}}><Text style={s.deviceTitle}>This device</Text><Text style={s.deviceSub}>Authenticated session</Text></View><View style={s.thisDevice}><Text style={s.thisDeviceText}>Active</Text></View></View>
     <Pressable onPress={signOut} style={s.signOutAll}><Ionicons name="log-out-outline" size={18} color="#C83232"/><Text style={s.signOutText}>Sign out of this device</Text></Pressable>
    </View>
   </View>}

   {!!error&&<Text style={s.error}>{error}</Text>}
   {busy&&<View style={s.busy}><ActivityIndicator color={theme.colors.green}/><Text style={s.muted}>Saving securely…</Text></View>}
   <Pressable onPress={()=>router.push('/developers')} style={s.teamLink}><Text style={s.teamText}>Meet the development team  ↗</Text></Pressable>
  </ScrollView>
  <Modal visible={professionPickerOpen} transparent animationType="slide" statusBarTranslucent onRequestClose={()=>setProfessionPickerOpen(false)}>
   <View style={s.professionShade}><Pressable style={s.professionScrim} onPress={()=>setProfessionPickerOpen(false)}/><View style={[s.professionModal,{height:'78%',maxHeight:'78%'}]}><View style={s.sheetHandle}/><View style={s.professionModalHead}><View><Text style={s.lowerTitle}>Choose your profession</Text><Text style={s.professionHint}>Select the option that best describes your work</Text></View><Pressable onPress={()=>setProfessionPickerOpen(false)} style={s.professionClose}><Ionicons name="close" size={22} color={theme.colors.purple}/></Pressable></View><View style={s.professionSearch}><Ionicons name="search" size={18} color={theme.colors.green}/><TextInput value={professionSearch} onChangeText={setProfessionSearch} placeholder="Search professions" placeholderTextColor="#87938B" style={s.professionSearchInput}/></View><ScrollView style={s.professionList} contentContainerStyle={{paddingBottom:22}} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator>
    <Pressable onPress={()=>void saveProfession(null)} style={s.professionOption}><Text style={s.professionOptionText}>Not specified</Text>{!profile?.profession_id&&<Ionicons name="checkmark-circle" size={19} color={theme.colors.green}/>}</Pressable>
    {professions.filter(item=>item.name.toLowerCase().includes(professionSearch.trim().toLowerCase())).map(item=><Pressable key={item.id} onPress={()=>void saveProfession(item.id)} style={s.professionOption}><Text style={s.professionOptionText}>{item.name}</Text>{profile?.profession_id===item.id&&<Ionicons name="checkmark-circle" size={19} color={theme.colors.green}/>}</Pressable>)}
    {professions.filter(item=>item.name.toLowerCase().includes(professionSearch.trim().toLowerCase())).length===0&&<Text style={s.professionHint}>{professions.length===0?'The profession directory could not be loaded. Please try again later.':'No matching professions'}</Text>}
   </ScrollView></View></View>
  </Modal>
  <NavigationDrawer visible={drawerOpen} onClose={()=>setDrawerOpen(false)} onNavigate={(route)=>{setDrawerOpen(false);router.push(route as never);}} />
  <View style={[s.bottomNav,{paddingBottom:Math.max(insets.bottom,8)+9}]}>
   <NavItem icon="home-outline" label="Home" onPress={()=>router.push('/')}/>
   <NavItem icon="storefront-outline" label="Markets" onPress={()=>router.push('/search')}/>
   <NavItem icon="cart-outline" label="Order" onPress={()=>router.push('/order-services')}/>
   <NavItem icon="search" label="Search" onPress={()=>router.push('/search')}/>
   <NavItem icon="notifications-outline" label="Alerts" onPress={()=>router.push('/trends')}/>
   <NavItem icon="person" label="Account" active/>
  </View>
 </View>;
}

function ActionTile({icon,color,title,subtitle,onPress}:{icon:any;color:string;title:string;subtitle:string;onPress:()=>void}){
 return <Pressable onPress={onPress} style={({pressed})=>[s.tile,pressed&&{opacity:.78}]}>
  <Ionicons name={icon} size={31} color={color}/>
  <Text style={s.tileTitle}>{title}</Text><Text style={s.tileSubtitle}>{subtitle}</Text>
 </Pressable>;
}
function NavItem({icon,label,onPress,active=false}:{icon:any;label:string;onPress?:()=>void;active?:boolean}){
 return <Pressable onPress={onPress} style={s.navItem}><Ionicons name={icon} size={22} color={active?theme.colors.gold:'#fff'}/><Text style={[s.navLabel,active&&{color:theme.colors.gold}]}>{label}</Text></Pressable>;
}

const s=StyleSheet.create({
 screen:{flex:1,backgroundColor:'#F5F6FA'},scroll:{paddingBottom:18},
 loading:{flex:1,alignItems:'center',justifyContent:'center',gap:12,backgroundColor:theme.colors.background},
 lockScreen:{flex:1,backgroundColor:theme.colors.background,alignItems:'center',justifyContent:'center',padding:28,gap:16},
 lockIcon:{width:82,height:82,borderRadius:28,backgroundColor:theme.colors.greenDark,alignItems:'center',justifyContent:'center'},
 lockTitle:{fontSize:24,fontWeight:'900',color:theme.colors.ink},
 lockSignOut:{color:theme.colors.danger,fontWeight:'800',padding:12},
 header:{backgroundColor:'#07532F',paddingTop:13,paddingBottom:23,paddingHorizontal:15,flexDirection:'row',alignItems:'center',gap:10,borderBottomWidth:5,borderBottomColor:theme.colors.gold},
 headerIcon:{width:32,alignItems:'center',justifyContent:'center'},
 brandMark:{width:48,height:48,borderRadius:14,backgroundColor:'#fff',alignItems:'center',justifyContent:'center'},
 brandP:{fontSize:36,fontWeight:'900',color:'#07532F'},
 brandCopy:{flex:1,gap:2},
 brand:{fontSize:17,fontWeight:'900',color:'#fff',letterSpacing:-.5},
 brandGold:{color:'#FFC928'},
 tagline:{fontSize:9,color:'#E5F3E9'},
 intro:{paddingHorizontal:20,paddingTop:17,paddingBottom:15,flexDirection:'row',alignItems:'center',gap:13},
 pageTitle:{fontSize:25,fontWeight:'900',color:'#10251A',letterSpacing:-.5},
 introCopy:{fontSize:11,color:'#31483B',marginTop:2},
 professionCard:{marginHorizontal:15,marginTop:10,backgroundColor:'#fff',borderWidth:1,borderColor:'#E3E8E3',borderRadius:15,padding:14,flexDirection:'row',alignItems:'center',gap:12},
 professionLabel:{fontSize:9,fontWeight:'900',letterSpacing:.7,color:'#87938B'},professionValue:{fontSize:12,fontWeight:'800',color:'#17251D',marginTop:3},
 professionShade:{flex:1,backgroundColor:'transparent',justifyContent:'flex-end'},professionScrim:{...StyleSheet.absoluteFillObject,backgroundColor:'rgba(10,20,14,.58)'},professionModal:{backgroundColor:'#F8FAF8',borderTopLeftRadius:24,borderTopRightRadius:24,paddingHorizontal:18,paddingTop:10,paddingBottom:16},sheetHandle:{width:42,height:4,borderRadius:4,backgroundColor:'#CBD4CD',alignSelf:'center',marginBottom:14},professionModalHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingBottom:13},professionHint:{fontSize:10,color:'#758178',marginTop:4},professionClose:{width:36,height:36,borderRadius:12,backgroundColor:'#F1EAF7',alignItems:'center',justifyContent:'center'},professionSearch:{height:44,flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:12,borderRadius:12,borderWidth:1,borderColor:'#E0E7E1',backgroundColor:'#fff',marginBottom:8},professionSearchInput:{flex:1,fontSize:12,color:'#17251D',paddingVertical:8},professionList:{flex:1},professionOption:{minHeight:48,borderBottomWidth:1,borderBottomColor:'#E3E9E3',flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:12},professionOptionText:{fontSize:13,fontWeight:'700',color:'#26362C'},
 profileCard:{marginHorizontal:15,backgroundColor:'#6416A8',borderRadius:22,padding:16,flexDirection:'row',alignItems:'center',gap:12,overflow:'hidden',minHeight:190},
 avatarWrap:{width:112,height:112,borderRadius:58,borderWidth:4,borderColor:'#fff',padding:3,position:'relative'},
 avatar:{width:'100%',height:'100%',borderRadius:55,backgroundColor:'#E9E9E9'},
 avatarFallback:{flex:1,borderRadius:55,backgroundColor:'#A77BC6',alignItems:'center',justifyContent:'center'},
 cameraButton:{position:'absolute',right:-5,bottom:-2,width:36,height:36,borderRadius:18,backgroundColor:'#0A8B37',borderWidth:2,borderColor:'#fff',alignItems:'center',justifyContent:'center'},
 profileInfo:{flex:1,gap:8},
 nameLine:{flexDirection:'row',alignItems:'center',gap:5},
 profileName:{fontSize:17,fontWeight:'900',color:'#fff',flexShrink:1},
 memberType:{fontSize:12,color:'#F0DDFB',marginTop:-5},
 detailLine:{flexDirection:'row',alignItems:'center',gap:8},
 detailText:{fontSize:11,color:'#fff',flexShrink:1},
 authBadge:{position:'absolute',top:15,right:12,backgroundColor:'#fff',borderRadius:20,paddingHorizontal:9,paddingVertical:6,flexDirection:'row',alignItems:'center',gap:4},
 authText:{fontSize:10,fontWeight:'900',color:'#10251A'},
 bioCard:{marginHorizontal:15,marginTop:14,backgroundColor:'#DDF6E7',borderRadius:20,padding:13,flexDirection:'row',alignItems:'center',gap:10,borderWidth:1,borderColor:'#C2E9D0'},
 bioShield:{width:48,height:48,borderRadius:15,backgroundColor:'#0A873D',alignItems:'center',justifyContent:'center'},
 bioIntro:{flex:1,gap:4},
 bioTitle:{fontSize:14,fontWeight:'900',color:'#10251A'},
 bioSub:{fontSize:10,lineHeight:15,color:'#344D3D'},
 bioOptions:{gap:6},
 bioOption:{flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'#fff',borderRadius:12,paddingHorizontal:8,paddingVertical:7,minWidth:142},
 bioOptionText:{fontSize:9,fontWeight:'800',color:'#17271D',flex:1},
 grid:{marginHorizontal:15,marginTop:14,flexDirection:'row',flexWrap:'wrap',gap:9},
 tile:{width:'23.5%',minHeight:120,flexGrow:1,flexBasis:'22%',backgroundColor:'#fff',borderRadius:17,paddingVertical:13,paddingHorizontal:5,alignItems:'center',justifyContent:'center',gap:5,borderWidth:1,borderColor:'#E7E7ED',elevation:2,shadowColor:'#182337',shadowOffset:{width:0,height:3},shadowOpacity:.08,shadowRadius:5},
 tileTitle:{fontSize:11,fontWeight:'900',color:'#101010',textAlign:'center'},
 tileSubtitle:{fontSize:9,lineHeight:13,color:'#34433A',textAlign:'center'},
 lowerGrid:{marginHorizontal:15,marginTop:14,gap:10},
 lowerCard:{backgroundColor:'#fff',borderRadius:19,padding:15,borderWidth:1,borderColor:'#E7E7ED',elevation:2,gap:13},
 lowerHeading:{flexDirection:'row',alignItems:'center',gap:9},
 lowerTitle:{fontSize:15,fontWeight:'900',color:'#111'},
 activityEmpty:{flexDirection:'row',alignItems:'center',gap:10,paddingVertical:7},
 deviceRow:{flexDirection:'row',alignItems:'center',gap:10},
 deviceTitle:{fontSize:13,fontWeight:'900',color:'#17271D'},
 deviceSub:{fontSize:10,color:theme.colors.muted,marginTop:2},
 thisDevice:{backgroundColor:'#DDF6E7',paddingHorizontal:9,paddingVertical:5,borderRadius:14},
 thisDeviceText:{fontSize:10,fontWeight:'900',color:'#087C3B'},
 signOutAll:{borderWidth:1,borderColor:'#E9A0A0',borderRadius:12,padding:11,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},
 signOutText:{fontSize:11,fontWeight:'900',color:'#C83232'},
 teamLink:{alignSelf:'center',paddingVertical:16},
 teamText:{color:theme.colors.purple,fontWeight:'900',fontSize:12},
 bottomNav:{backgroundColor:'#07532F',paddingHorizontal:10,paddingTop:9,paddingBottom:13,flexDirection:'row',justifyContent:'space-around',borderTopWidth:3,borderTopColor:theme.colors.gold},
 navItem:{alignItems:'center',gap:3,minWidth:48},
 navLabel:{fontSize:9,fontWeight:'800',color:'#fff'},
 emptyCard:{margin:20,padding:22,backgroundColor:'#fff',borderRadius:18,alignItems:'center',gap:12},
 cardTitle:{fontSize:19,fontWeight:'900',color:theme.colors.ink},
 muted:{fontSize:12,lineHeight:18,color:theme.colors.muted,textAlign:'center'},
 primaryButton:{backgroundColor:theme.colors.greenDark,padding:14,borderRadius:12,alignSelf:'stretch',alignItems:'center'},
 primaryText:{color:'#fff',fontWeight:'900'},
 error:{marginHorizontal:20,color:'#B42318',fontSize:12},
 busy:{alignItems:'center',gap:5,padding:10}
});

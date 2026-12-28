import {useEffect,useMemo,useState} from 'react';
import {ActivityIndicator,Alert,Image,Modal,Pressable,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {useRouter} from 'expo-router';
import {Feather} from '@expo/vector-icons';
import {supabase} from '@/lib/supabase';
import {isSpecificCatalogueVariant} from '@/lib/catalogue';

type Row={id:string;name:string};
type Product=Row&{category_id:string;product_categories?:{name:string}|null};
type Variant={id:string;variant_name:string;pack_quantity:number;pack_unit:string;attributes:Record<string,unknown>|null};
type Submission={id:string;status:string;created_at:string;product_variants:{variant_name:string;products:{name:string}|null}|null};
export default function SellerProductsScreen(){
 const router=useRouter();
 const [provider,setProvider]=useState<{id:string;business_name:string;verification_status:string}|null>(null);
 const [categories,setCategories]=useState<Row[]>([]);const [products,setProducts]=useState<Product[]>([]);const [variants,setVariants]=useState<Variant[]>([]);
 const [categoryId,setCategoryId]=useState('');const [product,setProduct]=useState<Product|null>(null);const [variant,setVariant]=useState<Variant|null>(null);
 const [brand,setBrand]=useState('');const [pack,setPack]=useState('');const [photo,setPhoto]=useState<ImagePicker.ImagePickerAsset|null>(null);
 const [rows,setRows]=useState<Submission[]>([]);const [picker,setPicker]=useState<'category'|'product'|'variant'|null>(null);
 const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 const visibleProducts=useMemo(()=>products.filter(x=>!categoryId||x.category_id===categoryId),[products,categoryId]);
 const visibleVariants=useMemo(()=>variants.filter(isSpecificCatalogueVariant),[variants]);
 useEffect(()=>{let alive=true;void(async()=>{
  if(!supabase){setError('PRICEWATCH server connection unavailable.');setLoading(false);return;}
  const {data:{user},error:ae}=await supabase.auth.getUser();if(ae||!user){setError('Sign in with your registered shop account.');setLoading(false);return;}
  const [p,c,g]=await Promise.all([
   supabase.from('service_provider_profiles').select('id,business_name,verification_status').eq('user_id',user.id).maybeSingle(),
   supabase.from('product_categories').select('id,name').eq('is_active',true).order('sort_order'),
   supabase.from('products').select('id,name,category_id,product_categories(name)').eq('is_active',true).order('name')
  ]);
  if(!alive)return;if(p.error||c.error||g.error)setError(p.error?.message||c.error?.message||g.error?.message||'Catalogue load failed.');
  setProvider(p.data);setCategories(c.data||[]);setProducts((g.data||[]) as unknown as Product[]);
  if(p.data){const q=await supabase.from('seller_product_confirmations').select('id,status,created_at,product_variants(variant_name,products(name))').eq('provider_id',p.data.id).order('created_at',{ascending:false}).limit(30);if(alive&&!q.error)setRows((q.data||[]) as unknown as Submission[]);}
  setLoading(false);
 })();return()=>{alive=false;};},[]);
 useEffect(()=>{let alive=true;setVariants([]);setVariant(null);if(!supabase||!product)return;void supabase.from('product_variants').select('id,variant_name,pack_quantity,pack_unit,attributes').eq('product_id',product.id).eq('is_active',true).order('variant_name').then(({data,error:e})=>{if(!alive)return;if(e)setError(e.message);setVariants((data||[]) as Variant[]);});return()=>{alive=false;};},[product]);
 async function pickPhoto(){const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!permission.granted){Alert.alert('Permission needed','Allow photo access to upload a photograph of the actual product.');return;}const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:ImagePicker.MediaTypeOptions.Images,allowsEditing:true,quality:.82});if(!r.canceled&&r.assets[0])setPhoto(r.assets[0]);}
 async function submit(){
  if(!supabase||!provider||!product||!variant||!photo){Alert.alert('Complete the confirmation','Choose a product, exact variant and a photo of the actual item in your shop.');return;}
  setBusy(true);setError('');
  try{const {data:{user},error:ae}=await supabase.auth.getUser();if(ae||!user)throw new Error('Sign-in expired. Sign in again.');
   const ext=photo.mimeType?.includes('png')?'png':photo.mimeType?.includes('webp')?'webp':'jpg';const mime=photo.mimeType||(ext==='png'?'image/png':ext==='webp'?'image/webp':'image/jpeg');
   const path=user.id+'/'+provider.id+'/'+variant.id+'-'+Date.now()+'.'+ext;const blob=await fetch(photo.uri).then(x=>x.blob());
   const {error:ue}=await supabase.storage.from('seller-product-evidence').upload(path,blob,{contentType:mime,upsert:false});if(ue)throw ue;
   const {error:ie}=await supabase.from('seller_product_confirmations').insert({provider_id:provider.id,seller_user_id:user.id,product_variant_id:variant.id,seller_photo_path:path,seller_confirmed_brand:brand.trim()||null,seller_confirmed_pack:pack.trim()||null,seller_attestation:'I confirm this is my own photograph of the actual product and exact variant currently carried by my business.'});
   if(ie)throw ie;const q=await supabase.from('seller_product_confirmations').select('id,status,created_at,product_variants(variant_name,products(name))').eq('provider_id',provider.id).order('created_at',{ascending:false}).limit(30);setRows((q.data||[]) as unknown as Submission[]);
   setPhoto(null);setBrand('');setPack('');setVariant(null);setProduct(null);Alert.alert('Submitted','Your seller photograph and product confirmation are securely saved. This is pending review, not a live price or stock offer.');
  }catch(e){setError(e instanceof Error?e.message:'Submission failed.');}finally{setBusy(false);}
 }
 if(loading)return <View style={s.center}><ActivityIndicator color="#07532F"/><Text style={s.muted}>Loading seller catalogue…</Text></View>;
 return <View style={s.page}><View style={s.header}><Pressable onPress={()=>router.back()}><Feather name="arrow-left" size={22} color="#fff"/></Pressable><View style={{flex:1}}><Text style={s.head}>Products I carry</Text><Text style={s.sub}>Seller-confirmed catalogue</Text></View><Feather name="shopping-bag" size={22} color="#FFD23F"/></View>
 <ScrollView contentContainerStyle={s.content}>{!provider?<View style={s.card}><Text style={s.title}>Register your shop first</Text><Text style={s.muted}>A registered business profile is required.</Text><Pressable onPress={()=>router.push('/register-shop')} style={s.button}><Text style={s.buttonText}>Register my shop</Text></Pressable></View>:<>
 <View style={s.notice}><Text style={s.title}>{provider.business_name}</Text><Text style={s.body}>Select only products physically carried by your shop. Category pictures are illustrative. Upload your own photograph of the actual item.</Text><Text style={s.muted}>Business verification: {provider.verification_status.replaceAll('_',' ')}</Text></View>
 <Text style={s.label}>Product category</Text><Pressable style={s.select} onPress={()=>setPicker('category')}><Text style={s.selectText}>{categories.find(x=>x.id===categoryId)?.name||'Choose category'}</Text><Feather name="chevron-down" color="#6416A8" size={18}/></Pressable>
 <Text style={s.label}>Catalogue product</Text><Pressable style={s.select} onPress={()=>setPicker('product')}><Text style={s.selectText}>{product?.name||'Choose product you carry'}</Text><Feather name="chevron-down" color="#6416A8" size={18}/></Pressable>
 <Text style={s.label}>Exact brand / variety / pack</Text><Pressable style={s.select} onPress={()=>product?setPicker('variant'):Alert.alert('Choose product first','Select a catalogue product first.')}><Text style={s.selectText}>{variant?.variant_name||'Choose exact variant'}</Text><Feather name="chevron-down" color="#6416A8" size={18}/></Pressable>
 <Text style={s.label}>Brand confirmation (optional)</Text><TextInput value={brand} onChangeText={setBrand} placeholder="Brand printed on the item" style={s.input}/>
 <Text style={s.label}>Pack confirmation (optional)</Text><TextInput value={pack} onChangeText={setPack} placeholder="Pack size printed on the item" style={s.input}/>
 <Text style={s.label}>Actual product photograph *</Text><Pressable onPress={()=>void pickPhoto()} style={s.photo}>{photo?<Image source={{uri:photo.uri}} style={s.preview} resizeMode="contain"/>:<><Feather name="camera" size={27} color="#6416A8"/><Text style={s.photoText}>Add photograph of the item in your shop</Text><Text style={s.muted}>JPG, PNG or WebP · up to 8 MB</Text></>}</Pressable>
 <Text style={s.attest}>I confirm this is my own photograph of the actual product and exact variant my business carries. This submission does not create a live price or stock offer.</Text>
 {!!error&&<Text style={s.error}>{error}</Text>}<Pressable disabled={busy} onPress={()=>void submit()} style={[s.button,busy&&{opacity:.6}]}><Text style={s.buttonText}>{busy?'Saving securely…':'Confirm product I carry'}</Text></Pressable>
 <Text style={s.section}>My product confirmations</Text>{rows.length===0?<Text style={s.muted}>No confirmations submitted yet.</Text>:rows.map(x=><View key={x.id} style={s.row}><View style={{flex:1}}><Text style={s.item}>{x.product_variants?.products?.name||'Catalogue product'}</Text><Text style={s.muted}>{x.product_variants?.variant_name||'Selected variant'} · {new Date(x.created_at).toLocaleDateString('en-GB')}</Text></View><Text style={s.pending}>{x.status.toUpperCase()}</Text></View>)}
 </>}
 </ScrollView><Modal visible={!!picker} transparent animationType="slide" onRequestClose={()=>setPicker(null)}><View style={s.shade}><View style={s.modal}><View style={s.modalHead}><Text style={s.section}>{picker==='category'?'Choose category':picker==='product'?'Choose product':'Choose exact variant'}</Text><Pressable onPress={()=>setPicker(null)}><Feather name="x" size={22} color="#17251D"/></Pressable></View><ScrollView style={{maxHeight:460}}>
 {picker==='category'&&categories.map(x=><Pressable key={x.id} style={s.option} onPress={()=>{setCategoryId(x.id);setProduct(null);setVariant(null);setPicker(null);}}><Text style={s.optionText}>{x.name}</Text></Pressable>)}
 {picker==='product'&&visibleProducts.map(x=><Pressable key={x.id} style={s.option} onPress={()=>{setProduct(x);setVariant(null);setPicker(null);}}><Text style={s.optionText}>{x.name}</Text><Text style={s.muted}>{x.product_categories?.name||''}</Text></Pressable>)}
 {picker==='variant'&&visibleVariants.map(x=><Pressable key={x.id} style={s.option} onPress={()=>{setVariant(x);setPicker(null);}}><Text style={s.optionText}>{x.variant_name}</Text><Text style={s.muted}>{x.pack_quantity} {x.pack_unit}</Text></Pressable>)}
 {picker==='variant'&&visibleVariants.length===0&&<Text style={s.muted}>No exact verified variant is available. Generic placeholders are not accepted as confirmed products.</Text>}
 </ScrollView></View></View></Modal></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4F6F3'},center:{flex:1,alignItems:'center',justifyContent:'center',gap:10},header:{backgroundColor:'#07532F',paddingTop:48,paddingBottom:17,paddingHorizontal:17,flexDirection:'row',alignItems:'center',gap:13,borderBottomWidth:4,borderBottomColor:'#F4C52D'},head:{color:'#fff',fontSize:19,fontWeight:'900'},sub:{color:'#E1F0E6',fontSize:11,marginTop:3},content:{padding:16,paddingBottom:35,gap:10},notice:{backgroundColor:'#E4F3E8',padding:14,borderRadius:14,gap:6},title:{fontSize:15,fontWeight:'900',color:'#07532F'},body:{fontSize:11,lineHeight:17,color:'#355341'},muted:{fontSize:10,lineHeight:15,color:'#738078'},label:{fontSize:11,fontWeight:'900',color:'#34463A',marginTop:4},select:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DDE6DF',borderRadius:11,padding:13,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},selectText:{fontSize:12,color:'#23362B',fontWeight:'700'},input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#DDE6DF',borderRadius:11,padding:12,fontSize:12,color:'#17251D'},photo:{minHeight:145,backgroundColor:'#fff',borderWidth:1,borderColor:'#CFC1E4',borderStyle:'dashed',borderRadius:13,alignItems:'center',justifyContent:'center',padding:12,gap:7},preview:{width:'100%',height:190},photoText:{fontSize:12,fontWeight:'900',color:'#6416A8'},attest:{fontSize:10,lineHeight:15,color:'#66746B',backgroundColor:'#F0EAF7',padding:11,borderRadius:10},button:{backgroundColor:'#07532F',borderRadius:12,padding:15,alignItems:'center',marginTop:4},buttonText:{color:'#fff',fontSize:12,fontWeight:'900'},error:{fontSize:11,color:'#B42318'},section:{fontSize:16,fontWeight:'900',color:'#17251D',marginTop:10},row:{backgroundColor:'#fff',borderRadius:12,padding:12,borderWidth:1,borderColor:'#E2E8E2',flexDirection:'row',alignItems:'center',gap:10},item:{fontSize:12,fontWeight:'900',color:'#17251D'},pending:{fontSize:9,fontWeight:'900',padding:7,borderRadius:15,overflow:'hidden',backgroundColor:'#FFF2D6',color:'#946200'},shade:{flex:1,backgroundColor:'rgba(5,15,10,0.55)',justifyContent:'flex-end'},modal:{backgroundColor:'#F8FAF8',borderTopLeftRadius:20,borderTopRightRadius:20,padding:17},modalHead:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingBottom:10},option:{paddingVertical:12,borderBottomWidth:1,borderBottomColor:'#E4EAE4'},optionText:{fontSize:12,fontWeight:'800',color:'#23362B'},card:{backgroundColor:'#fff',padding:16,borderRadius:14,gap:8}});

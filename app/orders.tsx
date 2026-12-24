import {useCallback,useEffect,useState} from 'react';
import {ActivityIndicator,Pressable,RefreshControl,ScrollView,StyleSheet,Text,View} from 'react-native';
import {useRouter} from 'expo-router';
import {supabase} from '@/lib/supabase';
type Order={id:string;order_number:string;status:string;payment_status:string;subtotal:number;delivery_fee:number;total_amount:number;placed_at:string;delivery_address:string;recipient_name:string;service_provider_profiles:{business_name:string}|null;delivery_jobs:{status:string;assigned_at:string|null;delivered_at:string|null}|null;service_order_items:{item_title_snapshot:string;quantity:number;unit_price:number;line_total:number}[]};
type Enquiry={id:string;enquiry_number:string;status:string;created_at:string;delivery_address:string;provider_quote:number|null;quote_currency:string;service_provider_profiles:{business_name:string}|null;service_listings:{title:string}|null};
const statusLabel=(value:string)=>value.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase());
export default function OrdersScreen(){
 const router=useRouter();
 const [orders,setOrders]=useState<Order[]>([]);
 const [enquiries,setEnquiries]=useState<Enquiry[]>([]);
 const [loading,setLoading]=useState(true);
 const [refreshing,setRefreshing]=useState(false);
 const [error,setError]=useState('');
 const load=useCallback(async(refresh=false)=>{
  if(!supabase){setError('Order services are not connected.');setLoading(false);return;}
  if(refresh)setRefreshing(true);else setLoading(true);
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user){setError('Sign in to view your orders.');setOrders([]);setLoading(false);setRefreshing(false);return;}
  const [orderResult,enquiryResult]=await Promise.all([
   supabase.from('service_orders')
    .select('id,order_number,status,payment_status,subtotal,delivery_fee,total_amount,placed_at,delivery_address,recipient_name,service_provider_profiles(business_name),delivery_jobs(status,assigned_at,delivered_at),service_order_items(item_title_snapshot,quantity,unit_price,line_total)')
    .eq('buyer_user_id',user.id).order('placed_at',{ascending:false}),
   supabase.from('service_enquiries')
    .select('id,enquiry_number,status,created_at,delivery_address,provider_quote,quote_currency,service_provider_profiles(business_name),service_listings(title)')
    .eq('customer_user_id',user.id).order('created_at',{ascending:false})
  ]);
  const queryError=orderResult.error||enquiryResult.error;
  if(queryError){setError(queryError.message);setOrders([]);setEnquiries([]);}
  else{setError('');setOrders((orderResult.data??[]) as unknown as Order[]);setEnquiries((enquiryResult.data??[]) as unknown as Enquiry[]);}
  setLoading(false);setRefreshing(false);
 },[]);
 useEffect(()=>{void load();},[load]);
 return <View style={s.page}><ScrollView contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>void load(true)} tintColor="#105B38"/>}>
  <Pressable onPress={()=>router.back()}><Text style={s.back}>‹ Back to Order Services</Text></Pressable>
  <Text style={s.title}>My Orders</Text><Text style={s.copy}>Review order requests and follow delivery progress.</Text>
  {loading?<View style={s.state}><ActivityIndicator color="#105B38"/><Text style={s.copy}>Loading your orders…</Text></View>
  :error?<View style={s.empty}><Text style={s.emptyTitle}>Orders unavailable</Text><Text style={s.copy}>{error}</Text><Pressable onPress={()=>router.push('/auth')}><Text style={s.link}>Sign in</Text></Pressable></View>
  :orders.length===0&&enquiries.length===0?<View style={s.empty}><Text style={s.icon}>🛍️</Text><Text style={s.emptyTitle}>No orders yet</Text><Text style={s.copy}>When you order from a verified shop or request a service, your order history and delivery updates will appear here.</Text><Pressable onPress={()=>router.push('/order-services')} style={s.button}><Text style={s.buttonText}>Explore Order Services</Text></Pressable></View>
  :orders.map(order=><View key={order.id} style={s.card}>
   <View style={s.cardHead}><View style={{flex:1}}><Text style={s.reference}>{order.order_number}</Text><Text style={s.shop}>{order.service_provider_profiles?.business_name||'PRICEWATCH provider'}</Text></View><Text style={s.status}>{statusLabel(order.status)}</Text></View>
   {(order.service_order_items??[]).map((item,index)=><View key={index} style={s.item}><Text style={s.itemName}>{item.item_title_snapshot} × {item.quantity}</Text><Text style={s.itemPrice}>₦{Number(item.line_total).toLocaleString('en-NG')}</Text></View>)}
   <View style={s.line}/><View style={s.totalRow}><Text style={s.totalLabel}>Order subtotal</Text><Text style={s.total}>₦{Number(order.subtotal).toLocaleString('en-NG')}</Text></View>
   <View style={s.delivery}><Text style={s.deliveryTitle}>Delivery status</Text><Text style={s.deliveryStatus}>{statusLabel(order.delivery_jobs?.status||'awaiting assignment')}</Text><Text style={s.deliveryCopy}>Delivery fee and payment instructions are confirmed by operations before dispatch.</Text></View>
   <Text style={s.date}>Placed {new Date(order.placed_at).toLocaleString('en-GB')}</Text>
  </View>)}
  {enquiries.length>0&&<View style={s.enquiries}><Text style={s.enquiriesTitle}>My service enquiries</Text>{enquiries.map(enquiry=><View key={enquiry.id} style={s.card}><View style={s.cardHead}><View style={{flex:1}}><Text style={s.reference}>{enquiry.enquiry_number}</Text><Text style={s.shop}>{enquiry.service_provider_profiles?.business_name||'PRICEWATCH provider'}</Text></View><Text style={s.status}>{statusLabel(enquiry.status)}</Text></View><Text style={s.itemName}>{enquiry.service_listings?.title||'Service quote request'}</Text><Text style={s.deliveryCopy}>A provider quote will appear here when it has been submitted and approved.</Text>{enquiry.provider_quote!==null&&<Text style={s.total}>Quote: {enquiry.quote_currency} {Number(enquiry.provider_quote).toLocaleString('en-NG')}</Text>}<Text style={s.date}>Submitted {new Date(enquiry.created_at).toLocaleString('en-GB')}</Text></View>)}</View>}
 </ScrollView></View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#F4F6F3'},content:{padding:18,paddingBottom:35,gap:13},back:{fontSize:12,color:'#16784A',fontWeight:'900'},title:{fontSize:25,fontWeight:'900',color:'#17251D'},copy:{fontSize:11,color:'#718077',lineHeight:17},state:{minHeight:140,alignItems:'center',justifyContent:'center',gap:9,backgroundColor:'#fff',borderRadius:15},empty:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E1E7E1',borderRadius:16,padding:20,alignItems:'center',gap:9},icon:{fontSize:33},emptyTitle:{fontSize:15,color:'#17251D',fontWeight:'900'},link:{color:'#6416A8',fontWeight:'900',padding:8},button:{backgroundColor:'#105B38',borderRadius:11,paddingHorizontal:15,paddingVertical:11,marginTop:4},buttonText:{color:'#fff',fontSize:11,fontWeight:'900'},card:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E1E7E1',borderRadius:15,padding:14,gap:9},cardHead:{flexDirection:'row',alignItems:'center',gap:8},reference:{fontSize:12,fontWeight:'900',color:'#6416A8'},shop:{fontSize:10,color:'#718077',marginTop:3},status:{fontSize:9,color:'#105B38',fontWeight:'900',backgroundColor:'#E8F3EC',padding:7,borderRadius:10,overflow:'hidden'},item:{flexDirection:'row',justifyContent:'space-between',gap:8},itemName:{fontSize:11,color:'#33443A',flex:1},itemPrice:{fontSize:11,fontWeight:'800',color:'#17251D'},line:{height:1,backgroundColor:'#E6ECE6'},totalRow:{flexDirection:'row',justifyContent:'space-between'},totalLabel:{fontSize:10,color:'#718077'},total:{fontSize:13,fontWeight:'900',color:'#105B38'},delivery:{backgroundColor:'#F1E8FA',borderRadius:11,padding:11,gap:4},deliveryTitle:{fontSize:10,color:'#6416A8',fontWeight:'900'},deliveryStatus:{fontSize:11,color:'#32104F',fontWeight:'900'},deliveryCopy:{fontSize:9,color:'#62516F',lineHeight:14},date:{fontSize:9,color:'#87938B',textAlign:'right'},enquiries:{gap:9},enquiriesTitle:{fontSize:15,fontWeight:'900',color:'#17251D'}});

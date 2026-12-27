import {Modal,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {theme} from '@/constants/theme';

type Props={visible:boolean;onClose:()=>void;onNavigate:(route:string)=>void};
const links=[
 {label:'Home',detail:'Market intelligence dashboard',icon:'home-outline',route:'/'},
 {label:'Markets',detail:'Compare products and markets',icon:'storefront-outline',route:'/search'},
 {label:'Order Services',detail:'Find shops and local services',icon:'cube-outline',route:'/order-services'},
 {label:'Search Products',detail:'Browse brands and pack sizes',icon:'search-outline',route:'/search'},
 {label:'Report a Price',detail:'Submit a market price observation',icon:'add-circle-outline',route:'/report'},
 {label:'Price Trends',detail:'Follow price movements',icon:'pulse-outline',route:'/trends'},
 {label:'My Account',detail:'Profile and account security',icon:'person-circle-outline',route:'/profile'},
 {label:'Catalogue Enrichment',detail:'Review product images and brands',icon:'images-outline',route:'/catalogue-enrichment'},
];
export default function NavigationDrawer({visible,onClose,onNavigate}:Props){
 return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
  <View style={s.overlay}>
   <View style={s.panel}>
    <View style={s.brandHeader}><View style={s.mark}><Text style={s.markText}>P</Text></View><View style={{flex:1}}><Text style={s.brand}>PRICEWATCH <Text style={s.gold}>AFRICA</Text></Text><Text style={s.tagline}>MARKET PRICE INTELLIGENCE</Text></View><Pressable onPress={onClose} style={s.close}><Ionicons name="close" size={23} color="#fff"/></Pressable></View>
    <Text style={s.menuLabel}>NAVIGATION</Text>
    <ScrollView contentContainerStyle={s.links} showsVerticalScrollIndicator={false}>
     {links.map(item=><Pressable key={item.route+item.label} onPress={()=>onNavigate(item.route)} style={({pressed})=>[s.link,pressed&&s.pressed]}>
      <View style={s.iconBox}><Ionicons name={item.icon as any} size={21} color={theme.colors.greenDark}/></View><View style={{flex:1}}><Text style={s.linkTitle}>{item.label}</Text><Text style={s.linkDetail}>{item.detail}</Text></View><Ionicons name="chevron-forward" size={17} color="#8B958D"/>
     </Pressable>)}
    </ScrollView>
    <View style={s.footer}><Text style={s.footerText}>PRICE TRANSPARENCY FOR ALL</Text></View>
   </View>
   <Pressable accessibilityLabel="Close navigation" style={s.scrim} onPress={onClose}/>
  </View>
 </Modal>;
}
const s=StyleSheet.create({
 overlay:{flex:1,flexDirection:'row',backgroundColor:'rgba(7,22,13,.48)'},
 scrim:{flex:1},
 panel:{width:'86%',maxWidth:360,backgroundColor:'#F7F9F7',paddingTop:0,paddingBottom:22,elevation:18,shadowColor:'#000',shadowOpacity:.22,shadowRadius:16,shadowOffset:{width:5,height:0}},
 brandHeader:{backgroundColor:'#07532F',paddingTop:58,paddingBottom:24,paddingHorizontal:18,flexDirection:'row',alignItems:'center',gap:11,borderBottomWidth:4,borderBottomColor:theme.colors.gold},
 mark:{width:47,height:47,borderRadius:14,backgroundColor:'#fff',alignItems:'center',justifyContent:'center',borderBottomWidth:3,borderBottomColor:theme.colors.gold},
 markText:{fontSize:32,fontWeight:'900',color:'#07532F'},brand:{fontSize:16,fontWeight:'900',color:'#fff'},gold:{color:'#FFC928'},tagline:{fontSize:8,fontWeight:'800',letterSpacing:1.3,color:'#DCEBE1',marginTop:4},
 close:{width:35,height:35,borderRadius:12,backgroundColor:'rgba(255,255,255,.14)',alignItems:'center',justifyContent:'center'},
 menuLabel:{fontSize:10,fontWeight:'900',letterSpacing:1.5,color:'#829087',paddingHorizontal:19,paddingTop:24,paddingBottom:10},
 links:{paddingHorizontal:12,paddingBottom:16,gap:5},
 link:{minHeight:62,borderRadius:13,paddingHorizontal:10,paddingVertical:9,flexDirection:'row',alignItems:'center',gap:11},
 pressed:{backgroundColor:'#E5F2E9'},iconBox:{width:40,height:40,borderRadius:12,backgroundColor:'#E5F2E9',alignItems:'center',justifyContent:'center'},
 linkTitle:{fontSize:13,fontWeight:'900',color:'#17251D'},linkDetail:{fontSize:10,color:'#748178',marginTop:3},
 footer:{marginTop:'auto',marginHorizontal:18,paddingTop:15,borderTopWidth:1,borderTopColor:'#E1E8E2'},footerText:{fontSize:9,fontWeight:'900',letterSpacing:1.2,color:'#A17A35'}
});
import 'react-native-url-polyfill/auto';
import {createClient} from '@supabase/supabase-js';
const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const isSupabaseConfigured=Boolean(url&&anonKey);
export const supabase=isSupabaseConfigured?createClient(url!,anonKey!,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}}):null;

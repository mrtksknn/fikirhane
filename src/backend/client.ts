import { createClient } from "@supabase/supabase-js";
import { Database } from "@/types/database";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "[Supabase Client]: VITE_SUPABASE_URL veya VITE_SUPABASE_ANON_KEY bulunamadı! Lütfen .env.local dosyanızı kontrol edin."
  );
}

/**
 * Proje genelinde kullanılan singleton Supabase İstemcisi.
 * Tip güvenliği için `Database` şema tanımlarını kullanır.
 */
export const supabase = createClient<Database>(
  supabaseUrl || "",
  supabaseAnonKey || "",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

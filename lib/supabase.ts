import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Faltan SUPABASE_URL o SUPABASE_ANON_KEY en el entorno.");
}

export const SERVICE_IMAGES_BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET ?? "morpho";

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

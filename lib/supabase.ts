import { createClient } from "@supabase/supabase-js";

// Solo servidor: la clave secreta salta RLS, así que nunca debe llegar al navegador
// (no usar el prefijo NEXT_PUBLIC_). Las rutas que lo usan exigen rol de personal (proxy.ts).
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
  throw new Error("Faltan SUPABASE_URL o SUPABASE_SECRET_KEY en el entorno.");
}

export const SERVICE_IMAGES_BUCKET =
  process.env.SUPABASE_STORAGE_BUCKET ?? "morpho";

export const supabase = createClient(supabaseUrl, supabaseSecretKey, {
  auth: { persistSession: false },
});

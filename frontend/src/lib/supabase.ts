import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

/**
 * Cliente de Supabase Auth. Es `null` cuando no hay credenciales configuradas,
 * en cuyo caso la app funciona en "modo invitado".
 */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null;

export const authHabilitado = supabase !== null;

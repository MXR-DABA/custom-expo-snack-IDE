// Every setting from .env is read here.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const PLAYER_ORIGIN = import.meta.env.VITE_PLAYER_ORIGIN || window.location.origin
export const STORAGE_KEY = import.meta.env.VITE_STORAGE_KEY ?? "my-rn-sandbox";

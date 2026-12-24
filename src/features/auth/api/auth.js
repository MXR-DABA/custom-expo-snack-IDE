import { forgetDisplay } from '@/features/display'
import { supabase } from '@/lib/supabase'
import { HOME, goHome } from '@/utils/navigation'

const RETURN_KEY = "sandbox-return-to";

export async function signIn() {
  sessionStorage.setItem(RETURN_KEY, window.location.search);
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: HOME },
  });
  if (error) throw error;
}

// After GitHub sends someone back, return them to the page they signed in from.
export function returnAfterSignIn() {
  const search = sessionStorage.getItem(RETURN_KEY);
  sessionStorage.removeItem(RETURN_KEY);
  if (search && search !== window.location.search)
    window.location.replace(HOME + search);
}

export async function signOut() {
  await forgetDisplay()
  await supabase.auth.signOut({ scope: "local" });
  goHome();
}

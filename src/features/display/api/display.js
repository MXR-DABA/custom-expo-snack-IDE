import { supabase } from "@/lib/supabase";

// Returns this person's saved settings, or null if they have none.
export async function loadDisplay(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("display")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.display ?? null;
}

export async function saveDisplay(userId, display) {
  const { error } = await supabase
    .from("profiles")
    .update({ display })
    .eq("id", userId);
  if (error) throw error;
}

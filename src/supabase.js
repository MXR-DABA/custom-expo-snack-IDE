import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Without these settings, the app still works but only saves in the browser.
export const supabase =
  url && key ? createClient(url, key, { auth: { flowType: "pkce" } }) : null;

const HOME = window.location.origin + window.location.pathname;
export const projectURL = (id) => `${HOME}?p=${id}`;
export const goHome = () => window.location.assign(HOME);
export const goToProject = (id) => window.location.assign(projectURL(id));

// ---------- Signing in ----------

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
  await supabase.auth.signOut({ scope: "local" });
  goHome();
}

// ---------- Projects ----------

async function check(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

export const listProjects = () =>
  check(
    supabase
      .from("projects")
      .select("id, title, is_shared, forked_from, updated_at")
      .order("updated_at", { ascending: false })
  );

export async function createProject(title, content) {
  const { id } = await check(
    supabase.from("projects").insert({ title, content }).select("id").single()
  );
  return id;
}

export const forkProject = (id) =>
  check(supabase.rpc("fork_project", { project_id: id }));

export const deleteProject = (id) =>
  check(supabase.from("projects").delete().eq("id", id));

export const setShared = (id, isShared) =>
  check(supabase.from("projects").update({ is_shared: isShared }).eq("id", id));

const onlyText = (items) =>
  Object.fromEntries(
    Object.entries(items ?? {}).filter(([, value]) => typeof value === "string")
  );

// Returns null if it doesn't exist or isn't shared with you.
export async function openProject(id) {
  const found = await check(supabase.rpc("open_project", { project_id: id }));
  if (!found) return null;
  const { files, folders, packages } = found.content;
  return {
    id,
    title: found.title,
    content: {
      files: { "App.js": "", ...onlyText(files) },
      folders: Array.isArray(folders)
        ? folders.filter((folder) => typeof folder === "string")
        : [],
      packages: onlyText(packages),
    },
    version: found.version,
    isShared: found.is_shared,
    isOwner: found.is_owner,
    owner: found.owner,
    forkedFrom: found.forked_from,
  };
}

// The database reorders keys, so sort them before comparing.
const sorted = (value) =>
  JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort())
      : v
  );

// Saves only if nobody else saved since we last did. Returns the new version number.
export async function saveProjectOnline(id, version, title, content) {
  const saved = await check(
    supabase
      .from("projects")
      .update({ title, content })
      .eq("id", id)
      .eq("version", version)
      .select("version")
  );
  if (saved.length === 1) return saved[0].version;

  // Nothing was saved. Maybe our last save worked, but the answer never reached us.
  const latest = await openProject(id);
  if (
    latest?.isOwner &&
    sorted([latest.title, latest.content]) === sorted([title, content])
  )
    return latest.version;
  throw new Error(latest?.isOwner ? "conflict" : "gone");
}

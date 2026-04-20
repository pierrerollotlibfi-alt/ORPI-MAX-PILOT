// ─── CONFIGURATION SUPABASE ───────────────────────────────────────────────────
// 1. Créez un projet gratuit sur https://supabase.com
// 2. Settings → API → copiez "Project URL" et "anon public" key
// 3. Remplacez les valeurs ci-dessous

var SUPABASE_URL = "VOTRE_URL_ICI";       // ex: https://xxxxx.supabase.co
var SUPABASE_KEY = "VOTRE_CLE_ANON_ICI";  // ex: eyJhbGciO...

// ─── VÉRIFICATION ─────────────────────────────────────────────────────────────
export var supabaseConfigured = (
  SUPABASE_URL !== "VOTRE_URL_ICI" &&
  SUPABASE_KEY !== "VOTRE_CLE_ANON_ICI" &&
  SUPABASE_URL.startsWith("https://")
);

// ─── CLIENT ───────────────────────────────────────────────────────────────────
var client = null;

export function getClient() {
  if (client) return client;
  if (!supabaseConfigured) return null;
  // Supabase JS v2 chargé depuis CDN dans index.html
  if (window.supabase && window.supabase.createClient) {
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  }
  return client;
}

// ─── TABLE UNIQUE : orpi_data ─────────────────────────────────────────────────
// Structure : { agence_id TEXT, collection TEXT, data JSONB }
// Une seule ligne par (agence_id, collection)

var AGENCE_ID = "agence-1";

export async function dbLoad(collection, fallback) {
  var sb = getClient();
  if (!sb) return fallback;
  try {
    var res = await sb
      .from("orpi_data")
      .select("data")
      .eq("agence_id", AGENCE_ID)
      .eq("collection", collection)
      .single();
    if (res.error || !res.data) return fallback;
    return res.data.data;
  } catch(e) {
    console.warn("Supabase load error:", e);
    return fallback;
  }
}

export async function dbSave(collection, value) {
  var sb = getClient();
  if (!sb) return;
  try {
    await sb
      .from("orpi_data")
      .upsert(
        { agence_id: AGENCE_ID, collection: collection, data: value, updated_at: new Date().toISOString() },
        { onConflict: "agence_id,collection" }
      );
  } catch(e) {
    console.warn("Supabase save error:", e);
  }
}

// Abonnement temps réel pour une collection
export function dbSubscribe(collection, callback) {
  var sb = getClient();
  if (!sb) return function(){};
  var channel = sb
    .channel("orpi_"+collection)
    .on("postgres_changes", {
      event: "UPDATE",
      schema: "public",
      table: "orpi_data",
      filter: "agence_id=eq."+AGENCE_ID+",collection=eq."+collection
    }, function(payload) {
      if (payload.new && payload.new.data) callback(payload.new.data);
    })
    .subscribe();
  return function() { sb.removeChannel(channel); };
}

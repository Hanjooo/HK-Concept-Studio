// Actieve configuratie.
// - Met SUPABASE_URL + SUPABASE_ANON_KEY: gedeelde database (alle telefoons zien hetzelfde).
// - Lokale demo (gegevens alleen op dit toestel): open de app met ?demo=1 in het adres.
//
// SUPABASE_ANON_KEY is de *publishable* sleutel (sb_publishable_...). Die is bedoeld om
// in de app te staan; de beveiliging zit in de regels van supabase/schema.sql.
// Zet hier NOOIT de secret/service_role-sleutel.
export const CONFIG = {
  SUPABASE_URL: 'https://vaikxtpfrmdvuqhimyzj.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_JOpKfPjAUgfMEVLSLjB4Mw_cDZkQJEO',
  // Gebruikersnamen (jan.devries) worden intern gebruikersnaam@LOGIN_DOMAIN.
  // Moet gelijk zijn aan LOGIN_DOMAIN in tools/maak_accounts.py.
  LOGIN_DOMAIN: 'gebruiker.hkconceptstudio.com',
  // Webadres (slug) van de Edge Function voor collega aanmaken / wachtwoord resetten.
  // In het Supabase-dashboard heet hij "gebruikers", het adres is .../functions/v1/smart-task
  USERS_FUNCTION: 'smart-task',
  LOCATION: 'Moerdijk',
  // Vestiging: vast punt op de kaart (startpunt en middelpunt als er nog geen klussen zijn)
  BASE: { name: 'Heros Moerdijk B.V.', address: 'Graanweg 12, 4782 PP Moerdijk', lat: 51.68427226, lng: 4.60511324 },
  PHOTO_BUCKET: 'retourfotos',
};

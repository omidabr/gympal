// Contact details for "Report a problem" (Settings). 
// >>> PLACEHOLDERS: Omid, replace both values below. <<<
//   OMID_WHATSAPP: your number in international format, digits only, no + or spaces (e.g. 4915112345678)
//   OMID_EMAIL:    your email address
export const OMID_WHATSAPP = 'PLACEHOLDER_WHATSAPP_NUMBER';
export const OMID_EMAIL = 'PLACEHOLDER_EMAIL_ADDRESS';
// Hevy routine links (Plans → Add by link) go through Omid's relay, see tools/hevy-relay/README.md. Empty = not set up yet.
export const HEVY_RELAY = 'https://gympal-hevy.omidabolahrari.workers.dev';
export const isPlaceholder = v => /^PLACEHOLDER/.test(v);

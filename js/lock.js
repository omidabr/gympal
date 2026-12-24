// A backup file with a password: AES-GCM, with a key made from the password by PBKDF2 (the browser's own encryption).
// The file: { app: 'gympal', locked: 1, rounds, salt, iv, data } with base64 text. Without the password nobody can open it.
const ROUNDS = 600000;
const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function keyFrom(password, salt, rounds) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export const can = () => !!(window.crypto && crypto.subtle);
export const isLocked = o => !!(o && o.app === 'gympal' && o.locked);

export async function lock(text, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(password, salt, ROUNDS), new TextEncoder().encode(text));
  return JSON.stringify({ app: 'gympal', locked: 1, rounds: ROUNDS, salt: b64(salt), iv: b64(iv), data: b64(data) });
}
// the text again; throws when the password is wrong or the file is damaged
export async function open(o, password) {
  const rounds = Math.min(5e6, Math.max(1, +o.rounds || ROUNDS));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw(o.iv) }, await keyFrom(password, raw(o.salt), rounds), raw(o.data)));
}

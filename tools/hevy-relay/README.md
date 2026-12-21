# Hevy relay (for "Add by link" with a Hevy routine link)

A Hevy routine link (`https://hevy.com/routine/...`) has no exercises in the page itself. The page asks Hevy's server for them, and
Hevy's server only answers the hevy.com website, so GymPal on a phone is refused. This tiny relay asks on GymPal's behalf and passes
back only the plan (exercise names, sets, reps, rest, weights, notes). No accounts, no logging, nothing stored.

It uses the key Hevy's own website uses. That is not an official Hevy API: Hevy can change or block it at any time, and then
GymPal shows "Hevy did not answer". Nothing else in GymPal depends on it.

## Set it up once (about 5 minutes, on a computer)
1. Make a free Cloudflare account: https://dash.cloudflare.com/sign-up (email and password, then confirm the email).
2. In the dashboard open **Workers & Pages** (under Compute), tap **Create**, then **Start with Hello World**. Name it `gympal-hevy` and tap **Deploy**.
3. Tap **Edit code**. Delete everything in the editor, paste the whole of `tools/hevy-relay/worker.js` from this repo, and tap **Deploy**.
4. Copy the worker's address. It looks like `https://gympal-hevy.<your-name>.workers.dev`.
5. In this repo, edit `js/config.js` and put that address in `HEVY_RELAY`, for example
   `export const HEVY_RELAY = 'https://gympal-hevy.omid.workers.dev';` (or send the address and it gets added in a pull request).
   Also bump `APP_VERSION` in `js/version.js` and `CACHE` in `sw.js`, so phones get the change.

Check: open `https://gympal-hevy.<your-name>.workers.dev/routine/9wWcVDSieNi` in a browser. It should say `{"error":"origin"}`:
that means it works, and it only answers GymPal.

Free plan: 100,000 requests a day. One Hevy link = one request.

## If GymPal moves to another address
Change `ALLOW` at the top of `worker.js` and deploy again.

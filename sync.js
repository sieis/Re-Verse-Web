/* Account sync for memorized-verse progress (Supabase, magic-link email sign-in).

   Project: "Progress and Perfection Verses" on Supabase. The publishable key is meant
   for the browser; row-level security keeps each user to their own row.
   Clear either value to turn sync off.

   Server shape: table `progress`, one row per user: { user_id, verses, updated_at },
   where `verses` matches localStorage: { "<verse slug>": "<ISO date checked>" }.
   Schema: supabase/schema.sql.

   Rules:
   - First sign-in on a device, or local changes not yet pushed: merge local and
     server (union of verse slugs, earliest date wins), then push the result.
   - Otherwise the server copy wins, so a reset or uncheck on one device reaches the others.
   - Every local change is pushed shortly after it happens. */
(function () {
  const SUPABASE_URL = 'https://lrhxabyncmrnnhchsycr.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_W9nPCJbglCJgh82P-bbwdA_d5UIEt8O';

  const progress = window.reverseProgress;
  if (!progress || !SUPABASE_URL || !SUPABASE_ANON_KEY || !window.supabase) return;

  const UID_KEY = 'reverse-sync-uid';      // which account this device last synced with
  const DIRTY_KEY = 'reverse-sync-dirty';  // '1' while local changes wait to be pushed
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    del: (k) => { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };

  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const listeners = new Set();
  let user = null;
  let pushTimer = null;

  const notify = () => listeners.forEach((fn) => fn());

  function merge(a, b) {
    const out = { ...a };
    for (const [id, at] of Object.entries(b || {})) {
      if (!out[id] || at < out[id]) out[id] = at;
    }
    return out;
  }

  async function push() {
    clearTimeout(pushTimer);
    if (!user) return;
    const { error } = await client.from('progress').upsert({
      user_id: user.id,
      verses: progress.all(),
      updated_at: new Date().toISOString()
    });
    if (!error) store.del(DIRTY_KEY);
  }

  async function pull() {
    if (!user) return;
    const { data, error } = await client.from('progress')
      .select('verses').eq('user_id', user.id).maybeSingle();
    if (error) return;
    const server = (data && data.verses) || {};
    const firstTime = store.get(UID_KEY) !== user.id;
    if (firstTime || store.get(DIRTY_KEY) === '1') {
      progress.replaceAll(merge(progress.all(), server));
      store.set(UID_KEY, user.id);
      await push();
    } else {
      progress.replaceAll(server);
    }
  }

  /* Local changes: push soon. Changes that came from sync or another tab are skipped. */
  progress.subscribe((c) => {
    if (c.external) return;
    store.set(DIRTY_KEY, '1');
    if (!user) return;
    clearTimeout(pushTimer);
    if (c.cleared) push();
    else pushTimer = setTimeout(push, 800);
  });

  client.auth.onAuthStateChange((event, session) => {
    const next = session ? session.user : null;
    const changed = (next && next.id) !== (user && user.id);
    user = next;
    if (changed) {
      notify();
      /* Run outside the auth callback, as Supabase recommends. */
      if (user) setTimeout(pull, 0);
    }
  });

  /* Coming back to the tab: pick up changes made on another device. */
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pull();
  });

  window.reverseSync = {
    user: () => user,
    signIn: (email) => client.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: location.origin + location.pathname }
    }),
    signOut: async () => {
      await push();
      await client.auth.signOut();
      store.del(UID_KEY);
    },
    subscribe: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }
  };
})();

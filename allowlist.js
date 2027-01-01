// Allowlist sign-up inside the Farcaster mini app. It writes to the same list
// as the website (https://www.holdingpatterns.xyz/api/allowlist), so a person
// can join from either place, once. Farcaster users sign with their Farcaster
// wallet and a Quick Auth token proves their account; anyone can choose to use
// another wallet on the website instead (the one they mint with on OpenSea).
(() => {
  const API = "https://www.holdingpatterns.xyz/api/allowlist";
  const SITE = "https://www.holdingpatterns.xyz/";
  const $ = id => document.getElementById(id);
  if (!$("al-card")) return;
  const msg = (t, kind) => { $("al-msg").textContent = t; $("al-msg").className = "al-msg " + (kind || ""); };
  let sdk = null, provider = null, account = null, pending = null, user = null;

  // ---- SHA-256 for the bot check (same as the website)
  const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  const W = new Uint32Array(64);
  function sha256(bytes) {
    const l = bytes.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n);
    m.set(bytes); m[l] = 0x80; const bits = l * 8;
    m[n - 4] = bits >>> 24; m[n - 3] = bits >>> 16; m[n - 2] = bits >>> 8; m[n - 1] = bits;
    let a0 = 0x6a09e667, b0 = 0xbb67ae85, c0 = 0x3c6ef372, d0 = 0xa54ff53a, e0 = 0x510e527f, f0 = 0x9b05688c, g0 = 0x1f83d9ab, h0 = 0x5be0cd19;
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
      for (let i = 16; i < 64; i++) {
        const x = W[i - 15], y = W[i - 2];
        W[i] = (W[i - 16] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + W[i - 7] + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0;
      }
      let a = a0, b = b0, c = c0, d = d0, e = e0, f = f0, g = g0, h = h0;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
        const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0; e0 = (e0 + e) | 0; f0 = (f0 + f) | 0; g0 = (g0 + g) | 0; h0 = (h0 + h) | 0;
    }
    return [a0, b0, c0, d0, e0, f0, g0, h0];
  }
  const zeroBits = w => { let n = 0; for (const x of w) { if (x === 0) { n += 32; continue; } return n + Math.clz32(x); } return n; };
  function solve(prefix, bits) {
    const enc = new TextEncoder();
    return new Promise(done => {
      let i = 0;
      (function chunk() {
        const end = i + 20000;
        for (; i < end; i++) if (zeroBits(sha256(enc.encode(prefix + i))) >= bits) return done(String(i));
        setTimeout(chunk, 0);
      })();
    });
  }

  const short = a => a.slice(0, 6) + "…" + a.slice(-4);
  const reasonLen = () => $("al-reason").value.trim().length;
  const reasonIssue = t => { t = t.trim(); const w = t.split(/\s+/).filter(x => /[\p{L}\p{N}]/u.test(x));
    if (t.length < 100) return `${t.length} of 100 characters`;
    if (w.length < 12) return `${t.length.toLocaleString()} characters · ${w.length} of 12 words`;
    if (new Set(w.map(x => x.toLowerCase())).size < 8) return "Try a few different words, not the same ones repeated";
    if (/https?:\/\/|www\./i.test(t)) return "Please leave links out";
    return ""; };
  const airportOk = () => /^[A-Za-z0-9]{3,4}$/.test($("al-airport").value.trim());
  const ready = () => { $("al-join").disabled = !(account && airportOk() && !reasonIssue($("al-reason").value)); };
  $("al-reason").addEventListener("input", () => {
    const n = reasonLen();
    $("al-count").textContent = reasonIssue($("al-reason").value) || `${n.toLocaleString()} of 1,000 characters ✓`;
    ready();
  });
  $("al-airport").addEventListener("input", ready);

  const getNonce = async () => {
    const n = await (await fetch(API)).json();
    if (!n.nonce) throw new Error(n.error || "Please try again.");
    pending = { ...n, at: Date.now() };
  };
  const otherWalletUrl = () => SITE + (user && user.username ? `?handle=${encodeURIComponent("@" + user.username)}` : "") + "#allowlist";
  const openSite = async () => {
    const url = otherWalletUrl();
    try { if (sdk && sdk.actions && sdk.actions.openUrl) return await sdk.actions.openUrl({ url }); } catch {}
    window.open(url, "_blank", "noopener");
  };
  $("al-other").addEventListener("click", openSite);
  $("al-web").addEventListener("click", openSite);
  $("al-cast").addEventListener("click", () => window.hpCastAllowlist && window.hpCastAllowlist());

  function showStatus(st) {
    $("al-spots").textContent = st.open ? `${st.count.toLocaleString()} of ${st.cap.toLocaleString()} spots taken` : `The allowlist is closed (${st.count.toLocaleString()} of ${st.cap.toLocaleString()} spots taken).`;
    $("al-meter").style.width = Math.min(100, 100 * st.count / st.cap) + "%";
    if (!st.open) { $("al-form").hidden = true; $("al-browser").hidden = true; }
  }
  fetch(API + "?status").then(r => { if (!r.ok) throw 0; return r.json(); }).then(showStatus)
    .catch(() => { $("al-spots").textContent = "The allowlist sign-up isn't available right now. Please check back soon."; $("al-form").hidden = true; });

  // ---- inside Farcaster: sign with the Farcaster wallet; elsewhere: send people to the website
  window.addEventListener("load", async () => {
    sdk = window.miniapp && window.miniapp.sdk;
    let inApp = false;
    try { inApp = !!(sdk && await sdk.isInMiniApp()); } catch {}
    if (!inApp) { $("al-form").hidden = true; $("al-browser").hidden = false; return; }
    try { const ctx = await sdk.context; user = ctx && ctx.user; } catch {}
    if (user && user.username) { $("al-who").textContent = `Signing up as @${user.username}`; $("al-who").hidden = false; }
    $("al-form").hidden = false; $("al-browser").hidden = true;
  });

  $("al-connect").addEventListener("click", async () => {
    msg("");
    try {
      provider = await sdk.wallet.getEthereumProvider();
      const [a] = await provider.request({ method: "eth_requestAccounts" });
      account = a;
      $("al-addr").textContent = short(a); $("al-addr").title = a;
      $("al-wallet").hidden = false; $("al-connect").hidden = true;
      getNonce().catch(() => {});
      ready();
    } catch (e) { msg(e && e.code === 4001 ? "You cancelled the wallet connection." : "Your Farcaster wallet didn't connect. You can use another wallet on the website instead.", "err"); }
  });

  $("al-join").addEventListener("click", async () => {
    $("al-join").disabled = true;
    try {
      if (!airportOk()) throw new Error("Please enter your home airport code, for example BOS.");
      if (reasonIssue($("al-reason").value)) throw new Error("Please finish your answer: " + reasonIssue($("al-reason").value) + ".");
      msg("Confirming your Farcaster account…");
      const { token } = await sdk.quickAuth.getToken();
      if (!pending || Date.now() - pending.at > 25 * 60 * 1000) await getNonce();
      const n = pending; pending = null;
      // Sign first, while the wallet session is fresh. Farcaster's wallet sometimes
      // shows the prompt but returns an error instead of the signature (a known
      // Farcaster bug), so retry with a fresh provider and both message forms.
      const text = ["Holding Patterns allowlist", "", `Wallet: ${account}`, `Nonce: ${n.nonce}`, `Issued: ${n.issued}`, "",
        "Signing is free. It proves you own this wallet and does not send a transaction."].join("\n");
      const hex = "0x" + Array.from(new TextEncoder().encode(text), b => b.toString(16).padStart(2, "0")).join("");
      let signature = "";
      for (let attempt = 1; attempt <= 3 && !signature; attempt++) {
        msg(attempt === 1 ? "Asking your wallet to sign. It's free and sends no transaction…" : `Your wallet didn't return a signature. Trying again (${attempt} of 3)…`);
        try {
          if (attempt > 1) {
            await new Promise(r => setTimeout(r, 1200));
            provider = await sdk.wallet.getEthereumProvider();
            const [a2] = await provider.request({ method: "eth_requestAccounts" });
            if (a2 && a2.toLowerCase() !== account.toLowerCase()) throw Object.assign(new Error("switched"), { switched: true });
          }
          const s = await provider.request({ method: "personal_sign", params: [attempt === 2 ? text : hex, account] });
          if (typeof s === "string" && /^0x[0-9a-fA-F]{130,}$/.test(s)) signature = s;
        } catch (e) {
          if (e && e.code === 4001) throw new Error("You cancelled the signature. Nothing was sent.");
          if (e && e.switched) throw new Error("Your Farcaster wallet changed accounts. Please reopen the mini app and try again.");
        }
      }
      if (!signature) msg("Your wallet didn't sign, so we'll confirm it through your Farcaster account instead…");
      msg("Running the bot check. This takes a few seconds…");
      const work = await solve(`${n.nonce}:${account.toLowerCase()}:`, n.difficulty);
      const wait = n.at + 21000 - Date.now();
      if (wait > 0) { msg("Almost there…"); await new Promise(r => setTimeout(r, wait)); }
      msg("Checking…");
      const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        wallet: account, nonce: n.nonce, work, ...(signature ? { signature } : {}), fcToken: token,
        airport: $("al-airport").value.trim(), reason: $("al-reason").value.trim(),
        handle: user && user.username ? "@" + user.username : "", discord: $("al-discord").value.trim(),
        website: $("al-website").value }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Please try again.");
      showStatus(j);
      msg(j.already ? (j.error || "This wallet is already on the allowlist.") : "You're on the allowlist. The allowlist mint opens Friday, January 15 at 11:11 AM ET on OpenSea.", "ok");
      if (!j.already) $("al-form").querySelectorAll("input,textarea,button").forEach(el => { if (el.id !== "al-other") el.disabled = true; });
      $("al-cast").hidden = false;
      window.dispatchEvent(new Event("hp:joined"));
    } catch (e) {
      msg(e && e.message ? e.message : "Something went wrong. Please try again.", "err");
      ready();
    }
  });
})();

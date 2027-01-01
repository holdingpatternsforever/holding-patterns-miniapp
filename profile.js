// Profile and settings inside Farcaster: your picture, whether you're on the
// allowlist, a cast you can send any time, and a few settings kept on this device.
(() => {
  const API = "https://www.holdingpatterns.xyz/api/allowlist";
  const APP = "https://holdingpatternz.vercel.app/";
  const $ = id => document.getElementById(id);
  let sdk = null, user = null, me = null;
  const get = k => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
  const put = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };
  const short = a => a ? a.slice(0, 6) + "…" + a.slice(-4) : "";
  const PH = "media/logo_64.png";

  function mintLine() {
    const now = Date.now(), al = Date.parse("2027-01-15T16:11:00Z"), pub = Date.parse("2027-01-19T18:23:00Z"), end = Date.parse("2027-12-22T18:24:00Z");
    if (now < al) return "Allowlist mint opens Fri Jan 15 at 11:11 AM ET";
    if (now < pub) return "Allowlist mint is live now";
    if (now < end) return "Public mint is live now";
    return "Find yours on OpenSea";
  }
  const home = () => get("hp-home") || (me && me.airport) || "";

  async function cast(onList) {
    const h = home();
    const text = onList
      ? `I'm on the Holding Patterns allowlist ✈️\n\n3,235 airports, each drawn by its own arrivals. ${mintLine()}.${h ? `\n\nMy home airport: ${h.toUpperCase()}` : ""}\n\nFind yours:`
      : `Holding Patterns: 3,235 airports, each drawn by its own arrivals ✈️ ${mintLine()}.\n\nFind your airport:`;
    const embeds = [h ? `${location.origin}/api/share?airport=${encodeURIComponent(h.toUpperCase())}` : APP];
    try { if (sdk && sdk.actions && sdk.actions.composeCast) return await sdk.actions.composeCast({ text, embeds }); } catch {}
    try { await navigator.clipboard.writeText(`${text} ${embeds[0]}`); } catch {}
  }
  window.hpCastAllowlist = () => cast(true);

  // ---- mint-day alerts: adding the app turns on Farcaster notifications; we pass the
  // details to the site (with a Quick Auth token) so the 11:11 alert can reach you
  async function register(details) {
    if (!details || !details.token) return "Farcaster didn't give an alert address.";
    try { if (sessionStorage.getItem("hp-alert") === details.token) return true; } catch {}
    try {
      const { token } = await sdk.quickAuth.getToken();
      const r = await fetch("https://www.holdingpatterns.xyz/api/fc-webhook?register", { method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ notificationDetails: details }) });
      if (r.ok) { try { sessionStorage.setItem("hp-alert", details.token); } catch {} return true; }
      const j = await r.json().catch(() => ({}));
      return j.error || `The site said ${r.status}.`;
    } catch (e) { return "Couldn't reach the site: " + (e && e.message ? e.message : "network error"); }
  }
  function alertsOn(on) {
    document.querySelectorAll("[data-alert]").forEach(b => { b.textContent = on ? "Mint-day alert is on ✓" : "Get a mint-day alert"; b.disabled = on; });
  }
  // a short note right under the button that was pressed
  function note(btn, t) {
    let el = btn && btn.nextElementSibling && btn.nextElementSibling.classList.contains("alert-note") ? btn.nextElementSibling : null;
    if (!el && btn) { el = document.createElement("p"); el.className = "alert-note"; btn.after(el); }
    if (el) { el.textContent = t; el.hidden = false; }
  }
  // never leave a button stuck: each Farcaster step gets a time limit
  const within = (p, ms, step) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Object.assign(new Error(step), { timeout: step })), ms))]);
  const OFF = "Notifications are off for Holding Patterns. In Farcaster, open the app's menu (⋯), turn on notifications, then reopen the app.";
  async function addApp(e) {
    const btn = e && e.currentTarget;
    if (btn) { btn.disabled = true; btn.textContent = "One moment…"; }
    try {
      // already added? use what Farcaster already gave us
      const ctx = await within(Promise.resolve(sdk.context), 4000, "reading the app state").catch(() => null);
      let nd = ctx && ctx.client && ctx.client.notificationDetails;
      if (!nd && !(ctx && ctx.client && ctx.client.added)) {
        const r = await within(sdk.actions.addMiniApp(), 25000, "the Add app prompt");
        nd = r && r.notificationDetails;
        $("pf-add").textContent = "Added to your apps ✓"; $("pf-add").disabled = true;
      }
      if (!nd) { alertsOn(false); note(btn, OFF); return; }
      const ok = await within(register(nd), 15000, "saving the alert").catch(e => `Timed out while ${e.timeout || "saving"}. Please try again.`);
      if (ok === true) { alertsOn(true); note(btn, "You'll get a Farcaster notification when the mint goes live."); }
      else { alertsOn(false); note(btn, "Couldn't save your alert. " + (ok || "Please try again in a minute.")); }
    } catch (err) {
      alertsOn(false);
      if (err && err.timeout) { note(btn, `Farcaster didn't answer (${err.timeout}). Close the mini app fully, reopen it, and tap again. If it still sticks, turn on notifications from the app's ⋯ menu instead.`); return; }
      const m = String(err && (err.name || err.message || err));
      note(btn, /reject/i.test(m) ? "You closed the Farcaster prompt. Tap again and choose Add to get the alert."
        : /domain|manifest/i.test(m) ? "Farcaster couldn't add the app from here. Try in the Farcaster phone app."
        : `Farcaster didn't add the app (${m.slice(0, 60)}). Please tell us what this says.`);
    } finally {
      if (btn && btn.id === "pf-add") {
        const ctx = await within(Promise.resolve(sdk.context), 3000, "x").catch(() => null);
        const added = !!(ctx && ctx.client && ctx.client.added) || btn.textContent === "Added to your apps ✓";
        btn.textContent = added ? "Added to your apps ✓" : "Add Holding Patterns to my apps"; btn.disabled = added;
      }
    }
  }
  function msgAlert(t) { const el = $("alert-note"); if (el) { el.textContent = t; el.hidden = false; } }

  function render() {
    const on = !!(me && me.on);
    $("pf-card").classList.toggle("on", on);
    $("me-dot").hidden = !on;
    if (!me) $("pf-status").textContent = "Couldn't check right now. Open this again in a moment.";
    else if (on) $("pf-status").textContent = `You're on the allowlist${me.wallet ? ` with ${short(me.wallet)}` : ""}. You can mint up to 2 at 0.0003 ETH. ${mintLine()}.`;
    else if (me.open) $("pf-status").textContent = "You're not on the allowlist yet. It's free to join and takes a minute.";
    else $("pf-status").textContent = "You're not on the allowlist, and sign-up has closed. The public mint is open to everyone.";
    $("pf-cast").textContent = on ? "Cast that you're on the allowlist ↗" : "Cast Holding Patterns ↗";
    $("pf-join").hidden = on || !(me && me.open);
    $("pf-mint").textContent = "Allowlist mint Fri Jan 15, 11:11 AM ET (0.0003 ETH, 2 per wallet). Public mint Tue Jan 19, 1:23 PM ET to Dec 22, 2027 (0.00042 ETH). Mint on OpenSea.";
    if (!$("pf-home").value) $("pf-home").value = home().toUpperCase();
    // already on the list: the sign-up section says so and offers the cast instead of the form
    if (on && $("al-form")) {
      $("al-form").hidden = true;
      $("al-msg").textContent = `You're on the allowlist${me.wallet ? ` with ${short(me.wallet)}` : ""}. ${mintLine()} on OpenSea.`;
      $("al-msg").className = "al-msg ok";
      $("al-cast").hidden = false;
    }
  }

  async function check() {
    try {
      const { token } = await sdk.quickAuth.getToken();
      const r = await fetch(API + "?me", { headers: { Authorization: "Bearer " + token } });
      me = r.ok ? await r.json() : null;
    } catch { me = null; }
    render();
  }

  window.addEventListener("load", async () => {
    sdk = window.miniapp && window.miniapp.sdk;
    let inApp = false;
    try { inApp = !!(sdk && await sdk.isInMiniApp()); } catch {}
    if (!inApp) return;
    let ctx = null;
    try { ctx = await sdk.context; user = ctx && ctx.user; } catch {}
    const pfp = (user && user.pfpUrl) || PH;
    $("me-pfp").src = pfp; $("pf-pfp").src = pfp;
    $("me-pfp").onerror = $("pf-pfp").onerror = e => { e.target.onerror = null; e.target.src = PH; };
    $("pf-name").textContent = (user && (user.displayName || user.username)) || "Your profile";
    $("pf-user").textContent = user && user.username ? `@${user.username}` : "";
    $("me-btn").hidden = false;
    if (ctx && ctx.client && ctx.client.added) { $("pf-add").textContent = "Added to your apps ✓"; $("pf-add").disabled = true; }
    const nd = ctx && ctx.client && ctx.client.notificationDetails;
    if (nd) { alertsOn(true); register(nd); }
    document.querySelectorAll("[data-alert]").forEach(b => { b.hidden = false; b.addEventListener("click", addApp); });
    $("pf-still").checked = get("hp-still") === "1";
    check();
  });

  $("me-btn").addEventListener("click", () => { render(); $("profile").showModal(); check(); });
  $("pf-close").addEventListener("click", () => $("profile").close());
  $("profile").addEventListener("click", e => { if (e.target === $("profile")) $("profile").close(); });
  $("pf-cast").addEventListener("click", () => cast(!!(me && me.on)));
  $("pf-join").addEventListener("click", () => { $("profile").close(); document.getElementById("allowlist").scrollIntoView({ behavior: "smooth" }); });
  $("pf-home").addEventListener("change", () => { const v = $("pf-home").value.trim().toUpperCase(); put("hp-home", /^[A-Z0-9]{3,4}$/.test(v) ? v : ""); });
  $("pf-open").addEventListener("click", () => {
    const v = $("pf-home").value.trim().toUpperCase();
    if (/^[A-Z0-9]{3,4}$/.test(v)) put("hp-home", v);
    if (window.hpOpenAirport && window.hpOpenAirport(v)) $("profile").close();
    else $("pf-home").setCustomValidity("Airport not found"), $("pf-home").reportValidity(), setTimeout(() => $("pf-home").setCustomValidity(""), 1500);
  });
  $("pf-still").addEventListener("change", () => put("hp-still", $("pf-still").checked ? "1" : ""));
  $("pf-add").addEventListener("click", addApp);
  // after joining, refresh the profile badge
  window.addEventListener("hp:joined", () => { if (sdk) check(); });
})();

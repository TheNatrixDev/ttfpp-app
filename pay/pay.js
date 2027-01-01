// Paying for a group's report on the website. Uses the app's own sign-in and
// its payment server, so the price, the one payment per group and the
// unlocking are the same as in the app.
(() => {
  const BASE = "https://xebnxvihvzaeiazhgeke.supabase.co";
  const KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhlYm54dmlodnphZWlhemhnZWtlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE4NDE1NjUsImV4cCI6MjA4NzQxNzU2NX0.FWv2DXHGN4E8kGdJbTA3T_7Opqk1M3Y6MbB0KvO7Y88"; // public key, the same one the app carries
  const NETS = [["mtn", "MTN", ["024", "025", "053", "054", "055", "059"]], ["vod", "Telecel", ["020", "050"]], ["atl", "AT", ["026", "027", "056", "057"]]];
  const POLL_MS = 6000, WAIT_MS = 3 * 60 * 1000;
  const card = document.getElementById("card");
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const $ = (id) => document.getElementById(id);
  const OFFLINE = "No connection. Check your internet and try again.";

  // Kept for this tab only, so a card payment can come back signed in.
  const store = {
    get: () => { try { return JSON.parse(sessionStorage.getItem("pay") || "null"); } catch { return null; } },
    set: (v) => { try { v ? sessionStorage.setItem("pay", JSON.stringify(v)) : sessionStorage.removeItem("pay"); } catch { /* private mode */ } },
  };
  let me = store.get(); // { token, id }
  let group = null; // { product, number, level, community, year, price }

  const call = async (path, options = {}) => {
    let r;
    try {
      r = await fetch(BASE + path, { ...options, headers: { apikey: KEY, "Content-Type": "application/json", ...(me ? { Authorization: `Bearer ${me.token}` } : {}), ...options.headers } });
    } catch {
      throw new Error(OFFLINE);
    }
    const d = await r.json().catch(() => null);
    if (r.status === 401 && me) {
      signOut("Please sign in again.");
      throw Object.assign(new Error(""), { done: true });
    }
    if (d?.error_code === "user_banned" || d?.message === "account_suspended") throw new Error("This account is suspended. The reason was sent to your email.");
    if (!r.ok) throw new Error(d?.msg || d?.error_description || d?.message || "Something went wrong. Please try again.");
    return d;
  };
  const pay = (body) => call("/functions/v1/payment", { method: "POST", body: JSON.stringify({ ...body, product: group.product }) });
  const row = async (path) => (await call(`/rest/v1/${path}`))[0] ?? null;

  const show = (html, mid) => { card.innerHTML = `<div class="${mid ? "mid" : ""}">${html}</div>`; };
  const error = (e) => {
    if (e?.done) return;
    let box = card.querySelector(".err");
    if (!box) {
      box = document.createElement("p");
      box.className = "err";
      box.setAttribute("role", "alert");
      card.firstChild.append(box);
    }
    box.textContent = e?.message || "Something went wrong. Please try again.";
  };
  // One tap at a time: a second one can't start a second payment.
  const busy = async (b, work) => {
    if (b.disabled) return;
    const buttons = [...card.querySelectorAll("button")], label = b.textContent;
    buttons.forEach((x) => (x.disabled = true));
    b.textContent = "Please wait…";
    card.querySelector(".err")?.remove();
    try { await work(); } catch (e) { error(e); }
    buttons.forEach((x) => (x.disabled = false));
    b.textContent = label;
  };
  const wait = (title, text) => show(`<div class="ring"></div><h1>${esc(title)}</h1><p class="m">${esc(text)}</p>`, true);

  function signOut(message) {
    me = group = null;
    store.set(null);
    signIn();
    if (message) error(new Error(message));
  }

  function signIn() {
    show(`<h1>Unlock your report</h1><p class="m">Sign in with the same email and password you use in the app.</p>
      <form id="f"><label for="email">Email</label><input id="email" type="email" autocomplete="username" autocapitalize="none" required>
      <label for="password">Password</label><input id="password" type="password" autocomplete="current-password" required>
      <button class="btn" id="go">Sign in</button></form>
      <p class="m" style="margin:14px 0 0">Forgot your password? Tap "Forgot password?" on the app's sign-in page.</p>`);
    $("f").onsubmit = (e) => {
      e.preventDefault();
      busy($("go"), async () => {
        const d = await call("/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email: $("email").value.trim(), password: $("password").value }) });
        me = { token: d.access_token, id: d.user.id };
        store.set(me);
        await start();
      });
    };
  }

  const out = `<button class="link" id="out">Sign out</button>`;
  const bindOut = () => { $("out").onclick = () => signOut(); };
  const message = (title, text) => { show(`<h1>${esc(title)}</h1><p class="m">${esc(text)}</p>${out}`); bindOut(); };

  /** Finds the student's group, then whether it has paid. */
  async function start() {
    const p = await row(`profiles?id=eq.${me.id}&select=role,current_group_id`);
    if (p?.role === "admin") return message("This page is for students", "You're signed in as an admin, so there is nothing to pay here.");
    const g = p?.current_group_id ? await row(`ttfpp_groups?id=eq.${p.current_group_id}&select=group_number,level,community_name,academic_years(name)`) : null;
    if (!g) return message("Join your group first", "Open the app and join your group, then come back to pay.");
    const price = await call("/rest/v1/rpc/report_price_pesewas", { method: "POST", body: "{}" });
    if (!(Number(price) > 0)) throw new Error("The price couldn't be loaded. Please try again.");
    group = { product: /200/.test(g.level) ? "level200" : "level100", number: g.group_number, level: g.level, community: g.community_name, year: g.academic_years?.name, price: `GHS ${(Number(price) / 100).toLocaleString("en-GH", { maximumFractionDigits: 2 })}` };
    const paid = await pay({ action: "check_group" });
    if (paid?.unlocked) return done(paid.payerId);
    if (typeof paid?.unlocked !== "boolean") throw new Error(paid?.message);
    review();
  }

  function review() {
    const line = (k, v) => (v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : "");
    show(`<h1>Is this your group?</h1><dl>${line("Group", `${group.number}, ${group.level}`)}${line("Community", group.community)}${line("Year", group.year)}</dl>
      <div class="price">${esc(group.price)}</div><p class="m">Paid once, for the whole group</p>
      <p>Unlocks ${group.product === "level200" ? "Units 3 onward" : "Units 3 to 7"}, the full report download and your survey data. The person who pays is the one who generates the report.</p>
      <button class="btn" id="go">Continue to payment</button>${out}`);
    $("go").onclick = () => form();
    bindOut();
  }

  function form(problem) {
    show(`<h1>Pay ${esc(group.price)}</h1><p class="m">For Group ${esc(group.number)}, ${esc(group.level)}</p>
      <form id="f"><label for="phone">Mobile money number</label><input id="phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="024 123 4567" maxlength="16" required>
      <label id="netl">Network</label><div class="nets" role="group" aria-labelledby="netl">${NETS.map(([k, l]) => `<button type="button" data-n="${k}" aria-pressed="false">${l}</button>`).join("")}</div>
      <button class="btn" id="go">Pay ${esc(group.price)}</button></form>
      <button class="btn o" id="bank">Pay with a card</button><button class="link" id="back">Back</button>`);
    let net = null, picked = false;
    const nets = [...card.querySelectorAll("[data-n]")];
    const set = (k) => { net = k; nets.forEach((b) => { const on = b.dataset.n === k; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); };
    const local = () => $("phone").value.replace(/\D/g, "").replace(/^(00)?233(?=\d{9}$)/, "0");
    nets.forEach((b) => (b.onclick = () => { picked = true; set(b.dataset.n); }));
    $("phone").oninput = () => { if (!picked) set(NETS.find((n) => n[2].includes(local().slice(0, 3)))?.[0] ?? null); };
    $("back").onclick = review;
    $("f").onsubmit = (e) => {
      e.preventDefault();
      if (!/^0\d{9}$/.test(local())) return error(new Error("Enter a 10-digit mobile money number."));
      if (!net) return error(new Error("Pick the number's network."));
      const phone = $("phone").value;
      busy($("go"), async () => {
        const r = await pay({ action: "charge_momo", phone: local(), provider: net });
        if (r?.message === "already_paid") return done(r.payerId);
        if (r?.code === "waiting") return approve(r.reference, phone);
        if (!r?.success) throw new Error(r?.message || "The payment couldn't start. Please try again.");
        r.state === "send_otp" ? code(r, phone) : approve(r.reference, phone, r.display_text);
      });
    };
    $("bank").onclick = (e) => busy(e.currentTarget, async () => {
      const r = await pay({ action: "initialize", web: true });
      if (r?.message === "already_paid") return done(r.payerId);
      if (!r?.success) throw new Error(r?.message || "The payment couldn't start. Please try again.");
      location.href = r.authorization_url;
    });
    if (problem) error(new Error(problem));
  }

  /** Some networks text a code before they ask for the PIN. */
  function code(r, phone) {
    show(`<h1>Enter the code</h1><p class="m">${esc(r.display_text || "Enter the code sent to your phone.")}</p>
      <form id="f"><label for="otp">Code</label><input id="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="12" required><button class="btn" id="go">Continue</button></form>`);
    $("f").onsubmit = (e) => {
      e.preventDefault();
      busy($("go"), async () => {
        const d = await pay({ action: "submit_otp", reference: r.reference, otp: $("otp").value.trim() });
        if (!d?.success) throw new Error(d?.message || "That code didn't work.");
        d.state === "send_otp" ? code(d, phone) : approve(r.reference, phone, d.display_text);
      });
    };
  }

  /** Asks the server how the payment went until it is settled. */
  function approve(reference, phone, note) {
    wait("Approve it on your phone", note || `A request for ${group.price} was sent to ${phone}. Enter your mobile money PIN there. This page moves on by itself.`);
    follow(reference);
  }
  function follow(reference) {
    const until = Date.now() + WAIT_MS;
    const look = async () => {
      let r = null;
      try { r = await pay({ action: "verify", reference }); } catch (e) { if (e.done) return; }
      if (r?.success) return done(r.payerId);
      if (["failed", "reversed", "abandoned"].includes(r?.state) && !(r.state === "abandoned" && Date.now() < until - WAIT_MS + 20000)) return form(r.reason && r.state === "failed" ? r.reason : "The payment didn't go through. Nothing was unlocked.");
      if (r && !r.state) return form(r.message || "The payment couldn't be confirmed.");
      if (Date.now() > until) return slow(reference);
      setTimeout(look, POLL_MS);
    };
    setTimeout(look, 1500);
  }
  function slow(reference) {
    show(`<h1>Not confirmed yet</h1><p class="m">If you approved it, check again. You can also close this page: the report unlocks once the payment is confirmed.</p><button class="btn" id="again">Check again</button><button class="btn o" id="new">Start again</button>`);
    $("again").onclick = () => { wait("Checking your payment", "This can take a moment."); follow(reference); };
    $("new").onclick = () => form();
  }

  async function done(payerId) {
    const mine = payerId === me.id;
    const who = !mine && payerId ? await row(`profiles?id=eq.${payerId}&select=full_name`).catch(() => null) : null;
    show(`<div class="ok"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg></div>
      <h1>Your group's report is unlocked</h1><p class="m">${mine ? "" : `${esc(who?.full_name || "A teammate")} paid for your group, so there is nothing more to pay. `}Open the app and go to Reports.${mine ? " You generate the report for the whole group." : ""}</p>
      <dl style="text-align:left"><div><dt>Group</dt><dd>${esc(group.number)}, ${esc(group.level)}</dd></div></dl>${out}`, true);
    bindOut();
  }

  (async () => {
    const q = new URLSearchParams(location.search), reference = q.get("reference") || q.get("trxref");
    if (reference) history.replaceState(null, "", location.pathname);
    if (!me) return signIn();
    try {
      // Also settles a card payment that just finished: the server checks it.
      await start();
      if (reference && group && card.querySelector(".price")) { wait("Checking your payment", "This can take a moment."); follow(reference); }
    } catch (e) {
      if (e.done) return;
      show(`<h1>Couldn't load your group</h1><button class="btn" id="again">Try again</button>${out}`);
      bindOut();
      $("again").onclick = () => location.reload();
      error(e);
    }
  })();
})();

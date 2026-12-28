/* The TTFPP App website: one page, views switched by the address hash.
   Every figure comes live from the app's database through the
   explore-donate function; nothing here is sample data. */
(() => {
  "use strict";
  const FN = "https://xebnxvihvzaeiazhgeke.supabase.co/functions/v1/explore-donate";
  const STORAGE = "https://xebnxvihvzaeiazhgeke.supabase.co/storage/v1/object/public/explore/";
  const ASSET = window.SITE_ASSET || "";
  const CONTACT = "natrixtechnologies@gmail.com";
  const DEV = "Natrix Technologies";
  const ROOT = new URL(ASSET || "./", location.href).href; // the site's folder
  const GIVE = ROOT + "give/"; // Paystack only returns to this page
  const IMG = {
    hero: ASSET + "img/impact-hero.jpg",
    community: ASSET + "img/impact-community.jpg",
    water: ASSET + "img/impact-water.jpg",
    learn: ASSET + "img/impact-learn.jpg",
  };

  // ── helpers ──────────────────────────────────────────────────────────
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ic = (name, cls = "") => {
    const n = (window.ICONS || {})[name];
    if (!n) return "";
    return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${n.map(([t, a]) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(" ")}/>`).join("")}</svg>`;
  };
  const GHS = (pesewas, dp = 0) => "GH₵" + (Number(pesewas || 0) / 100).toLocaleString("en-GH", { minimumFractionDigits: dp, maximumFractionDigits: dp });
  const GHSc = (pesewas) => {
    const c = Number(pesewas || 0) / 100;
    if (c >= 1e6) return "GH₵" + (c / 1e6).toLocaleString("en-GH", { maximumFractionDigits: 2 }) + "M";
    if (c >= 1e4) return "GH₵" + (c / 1e3).toLocaleString("en-GH", { maximumFractionDigits: 1 }) + "k";
    return GHS(pesewas);
  };
  const cedi = (n) => "GH₵" + Number(n).toLocaleString("en-GH", { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 });
  const num = (n) => Number(n || 0).toLocaleString("en-GH");
  const pct = (p) => (p.goal_pesewas ? Math.min(100, Math.round(((p.raised_pesewas || 0) / p.goal_pesewas) * 100)) : 0);
  const day = (iso) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");
  const monthName = (ym) => new Date(ym + "-01T00:00:00Z").toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  const plural = (n, one, many = one + "s") => `${num(n)} ${n === 1 ? one : many}`;
  const url = (path) => (path ? STORAGE + path.split("/").map(encodeURIComponent).join("/") : null);
  const call = (body) =>
    fetch(FN, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then((r) => r.json())
      .catch(() => ({ success: false, message: "No connection. Check your internet and try again." }));

  const CATS = {
    education: { label: "Education", icon: "graduation-cap", tone: "" },
    health: { label: "Health", icon: "heart-pulse", tone: "red" },
    water: { label: "Water", icon: "droplets", tone: "blue" },
    sanitation: { label: "Sanitation", icon: "recycle", tone: "blue" },
    agriculture: { label: "Agriculture", icon: "wheat", tone: "amber" },
    roads: { label: "Roads & bridges", icon: "construction", tone: "amber" },
    energy: { label: "Energy", icon: "sun", tone: "amber" },
    livelihoods: { label: "Livelihoods", icon: "store", tone: "" },
    other: { label: "Community", icon: "sprout", tone: "" },
  };
  const cat = (k) => CATS[k] || CATS.other;
  const STAGE = { planned: "Planned", ongoing: "Work under way", completed: "Completed" };
  const who = (p) => [p.level ? p.level.replace("Level ", "Level ") : null, p.group_number ? `Group ${p.group_number}` : null].filter(Boolean).join(" · ");
  const status = (p) => (p.stage === "completed" ? "completed" : p.fundraiser && p.goal_pesewas && p.raised_pesewas >= p.goal_pesewas ? "funded" : p.fundraiser ? "raising" : "listed");
  const coverOf = (p) => p.cover_path || (p.photos || [])[0] || (p.media || []).find((m) => m.kind === "image")?.path || null;

  const photo = (path, category, cls = "", label = "") =>
    `<div class="ph ${cls}">${path ? `<img src="${esc(url(path))}" alt="" loading="lazy">` : `<div class="ph-icon">${ic(cat(category).icon)}</div>`}${label ? `<div class="ph-label">${esc(label)}</div>` : ""}</div>`;

  // ── data ─────────────────────────────────────────────────────────────
  let sitePromise = null;
  const site = (fresh = false) => {
    if (!sitePromise || fresh) sitePromise = call({ action: "site" }).then((r) => (r && r.success ? r : Promise.reject(r)));
    return sitePromise.catch((e) => {
      sitePromise = null;
      throw e;
    });
  };
  const projectCache = new Map();
  const project = (id) => {
    if (!projectCache.has(id)) projectCache.set(id, call({ action: "project", project_id: id }).then((r) => (r && r.success ? r.project : null)));
    return projectCache.get(id);
  };

  // ── toast, modal, tooltip ────────────────────────────────────────────
  let toastT;
  const toast = (msg) => {
    const t = $("#toast");
    $("#toastText").textContent = msg;
    t.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => (t.hidden = true), 3200);
  };
  const modal = (title, html) => {
    $("#modalTitle").textContent = title;
    $("#modalBody").innerHTML = html;
    $("#modal").hidden = false;
    $("#modal .x").focus();
  };
  const closeModal = () => ($("#modal").hidden = true);

  // ── layout ───────────────────────────────────────────────────────────
  const NAV = [
    ["what", "What is TTFPP?"],
    ["projects", "Explore Projects"],
    ["transparency", "Transparency"],
    ["stories", "Field Stories"],
    ["about", "About"],
    ["involved", "Get Involved"],
    ["download", "Download App"],
  ];
  const shell = () => {
    $("#nav").innerHTML = NAV.map(([r, l]) => `<a href="#/${r}" data-r="${r}">${l}</a>`).join("");
    $("#drawer").innerHTML = [["", "Home"], ...NAV, ["noya", "Noya (coming soon)"], ["faq", "FAQ & contact"]].map(([r, l]) => `<a href="#/${r}" data-r="${r}">${l}</a>`).join("");
    $("#footLinks").innerHTML = [
      ["#/about", "About"],
      ["#/projects", "Projects"],
      ["#/transparency", "Spending record"],
      ["#/what", "How it works"],
      ["#/download", "Download app"],
      ["#/noya", "Noya"],
      ["#/faq", "FAQ & contact"],
      [ASSET + "privacy/", "Privacy"],
      [ASSET + "terms/", "Terms"],
    ]
      .map(([h, l]) => `<a href="${h}">${l}</a>`)
      .join("");
    $("#year").textContent = new Date().getFullYear();
    $("#menuBtn").onclick = () => $("#drawer").classList.toggle("open");
    $("#modal").onclick = (e) => {
      if (e.target.id === "modal" || e.target.closest(".x")) closeModal();
    };
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });
  };
  const highlight = (r) => {
    const key = r === "project" || r === "give" ? "projects" : r;
    $$("#nav a, #drawer a").forEach((a) => a.classList.toggle("on", a.dataset.r === key));
    $("#drawer").classList.remove("open");
  };

  // Shared bits ─────────────────────────────────────────────────────────
  const projectCard = (p, detailLabel = "View details") => {
    const c = cat(p.category);
    const funding = p.fundraiser && p.goal_pesewas;
    return `<article class="card pcard">
      <a href="#/project/${p.id}" aria-label="${esc(p.title)}">${photo(coverOf(p), p.category)}</a>
      <div class="body">
        <h3><a href="#/project/${p.id}">${esc(p.title)}</a></h3>
        <div class="meta"><span class="tag ${c.tone}">${esc(c.label)}</span><span>${esc(p.community || "")}${who(p) ? " · " + esc(who(p)) : ""}</span></div>
        <p class="sum">${esc(p.summary || "")}</p>
        ${
          funding
            ? `<div><div class="money-row" style="margin-bottom:6px"><span></span><b>${pct(p)}%</b></div>
               <div class="progress"><i style="width:${pct(p)}%"></i></div>
               <div class="money-row" style="margin-top:6px"><span><b>${GHS(p.raised_pesewas)}</b> / ${GHS(p.goal_pesewas)}</span><span>${plural(p.donor_count || 0, "donation")}</span></div></div>`
            : `<div class="money-row"><span class="tag plain">${esc(STAGE[p.stage] || "Planned")}</span><span>Community project</span></div>`
        }
        <div class="actions ${p.accepting ? "" : "one"}">
          ${p.accepting ? `<a class="btn primary" href="#/give/${p.id}">Donate</a>` : ""}
          <a class="btn outline" href="#/project/${p.id}">${detailLabel} ${ic("arrow-right", "sm")}</a>
        </div>
      </div>
    </article>`;
  };
  const errorView = (msg = "We couldn't load this right now.") =>
    `<div class="wrap"><div class="empty"><p>${esc(msg)}</p><p style="margin-top:12px"><button class="btn outline" onclick="location.reload()">Try again</button></p></div></div>`;
  const phoneMock = (kind) => {
    const shot = `<img src="${ASSET}img/screens/${kind}.png" alt="" onerror="this.remove()" style="position:absolute;inset:0">`;
    const home = `<div class="mock-top"><small>Good morning,</small><b>Your name</b><small style="margin-top:2px">Level 200 · Group 135</small><div class="mock-bar"><i></i></div></div>
      <div class="mock-body"><div class="mock-card">${ic("users")}Team progress</div>
      <div class="mock-grid"><div class="on">${ic("clipboard-list")}Surveys</div><div>${ic("chart-column")}Analysis</div><div>${ic("file-text")}Reports</div></div>
      <div class="mock-card">${ic("graduation-cap")}TTFPP Lessons</div><div class="mock-card">${ic("calendar")}This week</div></div>`;
    const impact = `<div class="mock-top"><b>Impact</b></div><div class="mock-body">
      <div class="ph" style="height:96px;border-radius:10px"><img src="${IMG.hero}" alt=""><div class="ph-label">Change starts in the community</div></div>
      <div class="mock-grid"><div class="on">${ic("graduation-cap")}Lessons</div><div>${ic("users")}Projects</div><div>${ic("hand-heart")}Fundraisers</div><div>${ic("folder-heart")}My Projects</div><div>${ic("wallet")}Fund</div><div>${ic("trending-up")}Progress</div></div></div>`;
    return `<div class="phone"><div class="screen">${kind === "impact" ? impact : home}${shot}</div></div>`;
  };

  // ══ HOME ═════════════════════════════════════════════════════════════
  // What a few cedis buy, from the prices in the app's budget templates.
  const cediSlides = (P) => {
    const buys = (cedis) => {
      const out = [];
      if (P.cement) out.push(`${num(Math.floor(cedis / P.cement.price))} bags of cement (${cedi(P.cement.price)} a bag)`);
      if (P.block) out.push(`${num(Math.floor(cedis / P.block.price))} sandcrete blocks (${cedi(P.block.price)} each)`);
      if (P.roofing) out.push(`${num(Math.floor(cedis / P.roofing.price))} roofing sheets (${cedi(P.roofing.price)} each)`);
      return out;
    };
    const s = (tab, gift, people, title, body, img) => ({ tab, gift, people, title, body, img, bullets: buys(gift * people) });
    return [
      s("GH₵ 5", 5, 200, "The price of a snack, multiplied by a whole class", "When 200 people each give GH₵5, a group has GH₵1,000 for the first materials of its project.", IMG.water),
      s("GH₵ 20", 20, 100, "A hundred small gifts lay a foundation", "One hundred gifts of GH₵20 make GH₵2,000: enough for real building materials, bought by the group in the community's market.", IMG.community),
      s("GH₵ 50", 50, 100, "Enough to put a roof over a classroom", "One hundred gifts of GH₵50 make GH₵5,000. Roofing is often the last thing standing between a half-built block and a classroom.", IMG.learn),
      s("GH₵ 100", 100, 100, "Ten thousand cedis, one hundred people", "One hundred gifts of GH₵100 make GH₵10,000, a large share of many Level 200 proposals.", IMG.hero),
      { tab: "Custom amount", custom: true, title: "Work out what your group of friends could do", body: "Choose an amount and how many people give it.", img: IMG.community, buys },
    ];
  };
  const homeState = { slide: 0, cat: "all", customGift: 10, customPeople: 50 };

  const cediView = (S) => {
    const slides = cediSlides(S.prices || {});
    const sl = slides[homeState.slide];
    const total = sl.custom ? homeState.customGift * homeState.customPeople : sl.gift * sl.people;
    const bullets = sl.custom ? sl.buys(total) : sl.bullets;
    return `<div class="pills" style="justify-content:center;margin-bottom:22px" role="tablist">
        ${slides.map((x, i) => `<button class="pill ${i === homeState.slide ? "on" : ""}" data-slide="${i}" role="tab" aria-selected="${i === homeState.slide}">${esc(x.tab)}</button>`).join("")}
      </div>
      <div class="card slide-card fade">
        <div class="ph"><img src="${sl.img}" alt=""></div>
        <div style="padding:30px 34px;display:flex;flex-direction:column;gap:14px">
          <span class="eyebrow" style="align-self:flex-start">${sl.custom ? "Any amount adds up" : `If ${num(sl.people)} people give ${esc(sl.tab)}`}</span>
          <h3 style="font-size:26px">${esc(sl.title)}</h3>
          <p class="muted">${esc(sl.body)}</p>
          ${
            sl.custom
              ? `<div class="row flexwrap" style="gap:12px"><div class="field" style="flex:1;min-width:140px"><label for="cg">Each person gives (GH₵)</label><input class="input" id="cg" inputmode="decimal" value="${homeState.customGift}"></div>
                 <div class="field" style="flex:1;min-width:140px;margin-top:0"><label for="cp">Number of people</label><input class="input" id="cp" inputmode="numeric" value="${homeState.customPeople}"></div></div>`
              : ""
          }
          <p style="font-weight:700">${cedi(total)} together buys about:</p>
          <ul class="checks">${bullets.map((b) => `<li>${ic("circle-check")}<span>${esc(b)}</span></li>`).join("") || "<li>Prices are loading.</li>"}</ul>
          <p class="quote small">Prices come from the budget templates Level 200 groups use to cost their proposals.</p>
          <div class="row between" style="border-top:1px solid var(--line);padding-top:14px;margin-top:auto">
            <button class="btn ghost" data-slide="${(homeState.slide + slides.length - 1) % slides.length}">${ic("chevron-left")} Previous</button>
            <span class="xs soft">Pick a project below when you're ready to give</span>
            <button class="btn ghost" data-slide="${(homeState.slide + 1) % slides.length}">Next ${ic("chevron-right")}</button>
          </div>
        </div>
      </div>`;
  };

  const FAQS = () => [
    {
      c: "Independence",
      q: "Is this an official UDS or TTFPP website?",
      a: `No. The TTFPP App is built and run by ${DEV}, a software startup founded by a student at the University for Development Studies. It is not run, funded or endorsed by UDS or the TTFPP office. Your fieldwork, grades and supervision stay with the university.`,
    },
    {
      c: "Donations",
      q: "Where does my donation go?",
      a: "Straight to the student group's own payout account (mobile money or bank), through Paystack. The money never passes through The TTFPP App's account, and the app takes no share of it.",
    },
    {
      c: "Donations",
      q: "Are there any fees?",
      a: "Paystack charges its usual processing fee on each payment, and it comes out of the donation before it reaches the group. The TTFPP App adds no fee of its own.",
    },
    {
      c: "Checks",
      q: "How do I know the money was used well?",
      a: "Each time a group spends from its fundraiser, it records the amount, what it was for and the date in the app, and can add photos and receipts. Every record appears on the project's page and in the public spending record. These records come from the groups themselves: The TTFPP App shows them but does not audit them.",
    },
    {
      c: "Checks",
      q: "Who decides which projects are listed?",
      a: "Fundraisers come only from a Level 200 group's report: the community's most pressing need, ranked with the community, and the group's costed proposal for it. The proposal's budget is the fundraiser's target. Other community projects are listed after The TTFPP App checks them with the community's leaders.",
    },
    { c: "Donations", q: "Can I get a refund?", a: "Donations go straight to the group, so they can't be refunded, except for duplicate or mistaken charges reported within 14 days. Email us with your payment reference." },
    { c: "Donations", q: "Can I give without my name showing?", a: "Yes. Tick “Give anonymously” and the group and the public see “Anonymous”. Paystack still emails you a receipt." },
    { c: "Noya", q: "When will Noya take donations?", a: "Not yet. Noya is in its pre-launch and registration phase and takes no money. Join the list on the Noya page to hear when it launches." },
    { c: "Student app", q: "Does the student app work without internet?", a: "Surveys can be filled in without a connection. The app keeps them on the phone and sends them as soon as you're back online." },
    { c: "Student app", q: "Who can use the student app?", a: "UDS Level 100 and Level 200 students on the TTFPP. You sign in, join your group and community, and work together on surveys, analysis and reports." },
  ];
  const faqHtml = (list, firstOpen = false) =>
    list
      .map(
        (f, i) => `<div class="faq ${firstOpen && i === 0 ? "open" : ""}">
        <button class="q" aria-expanded="${firstOpen && i === 0}"><span>${esc(f.q)}</span>${ic("plus")}</button>
        <div class="a">${esc(f.a)}</div></div>`,
      )
      .join("");
  const bindFaq = (root) =>
    $$(".faq button.q", root).forEach(
      (b) =>
        (b.onclick = () => {
          const f = b.closest(".faq");
          f.classList.toggle("open");
          b.setAttribute("aria-expanded", f.classList.contains("open"));
        }),
    );

  async function home() {
    const S = await site();
    const T = S.totals;
    const featured = S.projects.find((p) => p.featured && coverOf(p) && p.fundraiser) || S.projects.find((p) => coverOf(p)) || S.projects[0];
    const cats = ["all", ...new Set(S.projects.map((p) => p.category))].slice(0, 6);
    const shown = () => S.projects.filter((p) => homeState.cat === "all" || p.category === homeState.cat).slice(0, 3);
    const places = Object.values(
      S.projects.reduce((m, p) => {
        const k = (p.community || "").trim();
        if (!k) return m;
        m[k] = m[k] || { name: k, n: 0, raised: 0, campus: p.campus };
        m[k].n++;
        m[k].raised += p.raised_pesewas || 0;
        return m;
      }, {}),
    )
      .sort((a, b) => b.n - a.n || b.raised - a.raised)
      .slice(0, 3);
    const spent = T.spent_pesewas, held = Math.max(0, T.raised_pesewas - spent);
    const share = T.raised_pesewas ? Math.round((spent / T.raised_pesewas) * 100) : 0;
    const html = `
    <section class="hero-band" style="padding:52px 0 64px">
      <div class="wrap hero-grid">
        <div>
          <span class="eyebrow">${ic("sparkles", "sm")} From fieldwork to real change</span>
          <h1 style="margin-top:16px">Turn TTFPP fieldwork into <span style="color:var(--green)">projects communities can see</span></h1>
          <p class="lead">Every year, UDS students live in communities across northern Ghana and study what they need most. With The TTFPP App, a group's findings become a community project anyone can follow and support, and every cedi spent is shown in public.</p>
          <div class="row flexwrap" style="margin-top:24px;gap:12px">
            <a class="btn primary lg" href="#/projects">Explore community projects ${ic("arrow-right")}</a>
            <a class="btn outline lg" href="#/transparency/ledger">See the spending record</a>
          </div>
          <div class="grid g3" style="margin-top:30px;max-width:470px;gap:14px">
            <div class="stat"><b>${num(T.projects)}</b><span>projects listed</span></div>
            <div class="stat"><b>${num(T.communities)}</b><span>${T.communities === 1 ? "community" : "communities"}</span></div>
            <div class="stat"><b>${GHSc(T.raised_pesewas)}</b><span>given so far</span></div>
          </div>
        </div>
        <div class="rel">
          ${
            featured
              ? `<a href="#/project/${featured.id}" class="card" style="display:block;overflow:hidden;border-radius:20px">${photo(coverOf(featured), featured.category, "", "")}
                 <div style="padding:16px 18px"><span class="xs soft">Featured · ${esc(featured.community || "")}</span><div style="font-weight:700;margin-top:2px;color:var(--ink)">${esc(featured.title)}</div>
                 ${featured.goal_pesewas ? `<div class="progress" style="margin-top:10px"><i style="width:${pct(featured)}%"></i></div><div class="money-row" style="margin-top:6px"><span><b>${GHS(featured.raised_pesewas)}</b> raised of ${GHS(featured.goal_pesewas)}</span><span>${pct(featured)}%</span></div>` : ""}</div></a>`
              : `<div class="card" style="overflow:hidden;border-radius:20px"><div class="ph" style="height:340px"><img src="${IMG.hero}" alt=""></div></div>`
          }
          <a href="#/download" class="hide-sm" style="position:absolute;right:-14px;bottom:-40px;transform:scale(.72);transform-origin:bottom right" aria-label="Get the student app">${phoneMock("impact")}</a>
        </div>
      </div>
    </section>

    <section id="what" class="band white">
      <div class="wrap">
        <div class="head">
          <span class="eyebrow">What is TTFPP?</span>
          <h2 style="margin-top:12px">From fieldwork to community action</h2>
          <p>The <b>Third Trimester Field Practical Programme (TTFPP)</b> is the University for Development Studies' field programme. In the third trimester, Level 100 and Level 200 students live in a host community, survey its households, schools, health facilities and leaders, and write reports on what they find.</p>
          <p style="margin-top:10px"><b>The TTFPP App</b> helps students do that work, and gives the need a community ranks highest a way to be met: as a project the public can follow, fund and check.</p>
        </div>
        <div class="grid g3">
          ${[
            [IMG.community, "1. Living in the community", "Level 100 groups profile their community: households, schools, health facilities, businesses and the chief, all surveyed in the app.", "#/download", "How the app helps"],
            [IMG.water, "2. Finding the most pressing need", "Level 200 groups see what has changed, rank the community's problems with its people and write a costed proposal for the top one.", "#/about", "How projects are chosen"],
            [IMG.learn, "3. Turning the proposal into a project", "The proposal becomes a fundraiser with its budget as the target. Gifts go straight to the group, and spending is recorded in public.", "#/projects", "See the projects"],
          ]
            .map(
              ([img, t, d, href, cta]) => `<a href="${href}" class="card" style="overflow:hidden;color:inherit;text-decoration:none">
              <div class="ph" style="height:170px"><img src="${img}" alt="" loading="lazy"></div>
              <div style="padding:18px"><h3>${t}</h3><p class="muted small" style="margin-top:6px">${d}</p><span class="btn ghost sm" style="margin-top:8px">${cta} ${ic("arrow-right", "sm")}</span></div></a>`,
            )
            .join("")}
        </div>
      </div>
    </section>

    <section class="band" id="cedi">
      <div class="wrap">
        <div class="head"><span class="eyebrow">Small gifts, together</span><h2 style="margin-top:12px">The power of your cedi</h2><p>Most projects are paid for by many small gifts. Here is what they add up to, at the prices groups use in their budgets.</p></div>
        <div id="cediBox">${cediView(S)}</div>
      </div>
    </section>

    <section class="band white">
      <div class="wrap">
        <div class="split-head"><div><span class="eyebrow">Projects</span><h2 style="margin-top:10px">Explore community projects</h2></div><a class="btn ghost" href="#/projects">Browse all ${plural(T.projects, "project")} ${ic("arrow-right")}</a></div>
        <div class="pills" id="homeCats" style="margin-bottom:22px">${cats.map((c) => `<button class="pill ${homeState.cat === c ? "on" : ""}" data-cat="${c}">${c === "all" ? "All" : esc(cat(c).label)}</button>`).join("")}</div>
        <div class="grid g3" id="homeGrid">${shown().map((p) => projectCard(p, p.from_report ? "Read the proposal" : "View details")).join("") || `<div class="empty">No projects are listed yet.</div>`}</div>
      </div>
    </section>

    <section class="band">
      <div class="wrap">
        <div class="head"><h2>How it works</h2><p>Four steps from a survey in the field to a project the community can use.</p></div>
        <div class="grid g4">
          ${[
            ["clipboard-list", "Survey", "Students collect their community's data in the app, even without a connection."],
            ["chart-column", "Rank and propose", "The Level 200 report ranks the community's problems and costs a proposal for the top one."],
            ["hand-heart", "Fund", "Anyone can give by mobile money or card. Paystack pays the money straight into the group's account."],
            ["receipt", "Show the spending", "The group records what it spends, with photos and receipts, and posts updates as work goes on."],
          ]
            .map(([i, t, d], n) => `<div class="card pad rel"><span class="num-badge">0${n + 1}</span><span class="icon-box">${ic(i)}</span><h3 style="margin-top:14px">${t}</h3><p class="muted small" style="margin-top:6px">${d}</p></div>`)
            .join("")}
        </div>
      </div>
    </section>

    <section class="band white">
      <div class="wrap">
        <div class="split-head"><div><h2>Field stories and updates</h2><p>Straight from the groups doing the work.</p></div><a class="btn ghost" href="#/stories">All stories ${ic("arrow-right")}</a></div>
        <div class="grid g3">${S.updates.slice(0, 3).map(storyCard(S)).join("") || `<div class="empty">No updates yet.</div>`}</div>
      </div>
    </section>

    <section class="band">
      <div class="wrap stack" style="--gap:24px">
        ${
          places.length
            ? `<div class="grid g3">${places
                .map(
                  (r) => `<a class="card pad region-card" href="#/projects/community=${encodeURIComponent(r.name)}" style="color:inherit;text-decoration:none">
                <span class="xs" style="font-weight:700;color:var(--green);text-transform:uppercase">${esc(r.campus ? r.campus + " campus groups" : "Community")}</span>
                <div style="font-size:22px;font-weight:800;margin-top:4px">${esc(r.name)}</div>
                <div class="muted small">${plural(r.n, "project")}${r.raised ? ` · ${GHS(r.raised)} given` : ""}</div></a>`,
                )
                .join("")}</div>`
            : ""
        }
        <div class="cols-75" style="margin-top:24px">
          <div class="card pad">
            <span class="eyebrow">Transparency</span>
            <h3 style="font-size:22px;margin-top:10px">Follow every cedi</h3>
            <div class="row" style="gap:22px;margin-top:16px;flex-wrap:wrap">
              ${donut([
                [spent, "var(--green)"],
                [held, "#9fd3ad"],
              ], `${share}%`, "spent")}
              <ul class="legend">
                <li><i style="background:var(--green)"></i><span><b>${GHS(spent)}</b> spent and recorded</span></li>
                <li><i style="background:#9fd3ad"></i><span><b>${GHS(held)}</b> with the groups, not yet spent</span></li>
                <li><i style="background:#e7ece8"></i><span>${plural(T.donations, "donation")} in total</span></li>
              </ul>
            </div>
            <a class="btn ghost" style="margin-top:12px" href="#/transparency">Open the spending record ${ic("arrow-right", "sm")}</a>
          </div>
          <div class="card pad">
            <div class="row between"><h3>Latest spending</h3><a class="small" href="#/transparency/ledger">See all</a></div>
            <div class="table-wrap" style="margin-top:10px"><table class="t"><tbody>
              ${S.ledger.slice(0, 4).map((r) => `<tr><td class="xs soft" style="white-space:nowrap">${day(r.date)}</td><td><b class="small">${esc(r.purpose)}</b><div class="xs soft">${esc(r.community)}</div></td><td class="num"><b>${GHS(r.amount_pesewas)}</b></td></tr>`).join("") || `<tr><td class="muted">Nothing spent yet.</td></tr>`}
            </tbody></table></div>
          </div>
        </div>
      </div>
    </section>

    <section class="band white">
      <div class="wrap grid g2">
        <div class="card pad" style="border-color:var(--amber-line);background:#fffdf5">
          <span class="tag amber">${ic("clock")} Coming soon · not taking money</span>
          <h3 style="font-size:24px;margin-top:12px">Noya (Tamale)</h3>
          <p class="muted" style="margin-top:8px">An upcoming initiative for out-of-school and over-age learners in Tamale: functional English, practical numeracy and hands-on vocational skills.</p>
          <a class="btn ghost" style="margin-top:10px;color:var(--amber)" href="#/noya">See the Noya roadmap ${ic("arrow-right", "sm")}</a>
        </div>
        <div class="card pad">
          <span class="tag">Beyond donations</span>
          <h3 style="font-size:24px;margin-top:12px">Help in other ways</h3>
          <p class="muted" style="margin-top:8px">Course reps, builders, suppliers and organisations can help groups plan, cost and finish their projects.</p>
          <a class="btn ghost" style="margin-top:10px" href="#/involved">Get involved ${ic("arrow-right", "sm")}</a>
        </div>
      </div>
    </section>

    <section class="band">
      <div class="wrap">
        <div class="green-panel" style="padding:40px;display:grid;grid-template-columns:1.4fr 1fr;gap:30px;align-items:center">
          <div>
            <span class="tag" style="background:rgba(255,255,255,.15);color:#dff5e5;border-color:transparent">For UDS students on the TTFPP</span>
            <h2 style="font-size:32px;margin-top:14px">Get The TTFPP App</h2>
            <p style="color:#d7f0de;margin-top:10px;max-width:520px">Fill your surveys offline, follow your group's progress, see your community's figures and build your report, all in one app.</p>
            <div class="row flexwrap" style="margin-top:20px;gap:12px"><a class="btn white" href="#/download">${ic("download")} Download for Android</a><a class="btn line-white" href="#/download">Learn more</a></div>
          </div>
          <div class="row hide-sm" style="justify-content:center;gap:14px;transform:scale(.8)">${phoneMock("home")}${phoneMock("impact")}</div>
        </div>
      </div>
    </section>

    <section class="band white">
      <div class="wrap" style="max-width:860px">
        <div class="head"><h2>Questions people ask</h2></div>
        <div id="homeFaq">${faqHtml(FAQS().slice(0, 4))}</div>
        <p class="center" style="margin-top:18px"><a href="#/faq">All questions, policies and contact ${ic("arrow-right", "sm")}</a></p>
      </div>
    </section>`;
    return {
      html,
      mount(root) {
        const box = $("#cediBox", root);
        const bindCedi = () => {
          $$("[data-slide]", box).forEach((b) => (b.onclick = () => ((homeState.slide = Number(b.dataset.slide)), (box.innerHTML = cediView(S)), bindCedi())));
          const upd = () => {
            homeState.customGift = Math.max(0, parseFloat($("#cg", box).value) || 0);
            homeState.customPeople = Math.max(0, parseInt($("#cp", box).value, 10) || 0);
            const keep = document.activeElement && document.activeElement.id;
            box.innerHTML = cediView(S);
            bindCedi();
            if (keep) {
              const el = $("#" + keep, box);
              el.focus();
              el.setSelectionRange(el.value.length, el.value.length);
            }
          };
          if ($("#cg", box)) ["cg", "cp"].forEach((id) => ($("#" + id, box).oninput = upd));
        };
        bindCedi();
        $$("#homeCats .pill", root).forEach(
          (b) =>
            (b.onclick = () => {
              homeState.cat = b.dataset.cat;
              $$("#homeCats .pill", root).forEach((x) => x.classList.toggle("on", x === b));
              $("#homeGrid", root).innerHTML = shown().map((p) => projectCard(p, p.from_report ? "Read the proposal" : "View details")).join("");
            }),
        );
        bindFaq(root);
      },
    };
  }

  const donut = (parts, big, small) => {
    const total = parts.reduce((a, [v]) => a + v, 0);
    let off = 0;
    const r = 15.915;
    const segs = total
      ? parts
          .filter(([v]) => v > 0)
          .map(([v, c]) => {
            const len = (v / total) * 100;
            const s = `<circle cx="18" cy="18" r="${r}" fill="none" stroke="${c}" stroke-width="3.6" stroke-dasharray="${Math.max(0, len - 0.8)} ${100 - Math.max(0, len - 0.8)}" stroke-dashoffset="${-off}"/>`;
            off += len;
            return s;
          })
          .join("")
      : "";
    return `<div class="rel donut"><svg viewBox="0 0 36 36" style="transform:rotate(-90deg);width:100%;height:100%"><circle cx="18" cy="18" r="${r}" fill="none" stroke="#e7ece8" stroke-width="3.6"/>${segs}</svg>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font-size:24px">${big}</b><span class="xs soft">${small}</span></div></div>`;
  };

  // ══ PROJECTS ═════════════════════════════════════════════════════════
  const dir = { q: "", tab: "all", cat: "all", community: "", sort: "newest", page: 1 };
  const PER = 9;
  async function projects(arg) {
    const S = await site();
    const T = S.totals;
    const params = new URLSearchParams(arg || "");
    if (params.has("community")) {
      dir.community = params.get("community");
      dir.page = 1;
    }
    if (params.has("cat")) dir.cat = params.get("cat");
    const communities = [...new Set(S.projects.map((p) => (p.community || "").trim()).filter(Boolean))].sort();
    const base = () =>
      S.projects.filter((p) => {
        const q = dir.q.toLowerCase();
        return (
          (!dir.community || (p.community || "").trim() === dir.community) &&
          (!q || [p.title, p.community, p.summary, p.group_number && `group ${p.group_number}`, cat(p.category).label].join(" ").toLowerCase().includes(q))
        );
      });
    const count = (tab) => base().filter((p) => tab === "all" || status(p) === tab).length;
    const catCount = (c) => base().filter((p) => (dir.tab === "all" || status(p) === dir.tab) && (c === "all" || p.category === c)).length;
    const list = () => {
      const l = base().filter((p) => (dir.tab === "all" || status(p) === dir.tab) && (dir.cat === "all" || p.category === dir.cat));
      const by = {
        newest: (a, b) => new Date(b.listed_at) - new Date(a.listed_at),
        funded: (a, b) => pct(b) - pct(a),
        close: (a, b) => (a.goal_pesewas ? a.goal_pesewas - a.raised_pesewas : 9e15) - (b.goal_pesewas ? b.goal_pesewas - b.raised_pesewas : 9e15),
        raised: (a, b) => (b.raised_pesewas || 0) - (a.raised_pesewas || 0),
      };
      return l.sort(by[dir.sort]);
    };
    const cats = ["all", ...Object.keys(CATS).filter((c) => S.projects.some((p) => p.category === c))];
    const TABS = [
      ["all", "All"],
      ["raising", "Raising funds"],
      ["funded", "Fully funded"],
      ["completed", "Completed"],
      ["listed", "Community projects"],
    ];
    const closest = S.projects.filter((p) => p.accepting && p.goal_pesewas).sort((a, b) => b.raised_pesewas / b.goal_pesewas - a.raised_pesewas / a.goal_pesewas)[0];
    const filtersHtml = () => `
      <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button class="${dir.tab === k ? "on" : ""}" data-tab="${k}">${l} (${count(k)})</button>`).join("")}</div>
      <div class="pills">${cats.map((c) => `<button class="pill ${dir.cat === c ? "on" : ""}" data-c="${c}">${c === "all" ? "All projects" : esc(cat(c).label)} (${catCount(c)})</button>`).join("")}</div>`;
    const gridHtml = () => {
      const l = list();
      const pages = Math.max(1, Math.ceil(l.length / PER));
      dir.page = Math.min(dir.page, pages);
      const slice = l.slice((dir.page - 1) * PER, dir.page * PER);
      return `<div class="grid g3">${slice.map((p) => projectCard(p)).join("") || `<div class="empty card" style="grid-column:1/-1">No projects match. Try another filter.</div>`}</div>
        ${
          l.length > PER
            ? `<div class="pager"><button data-pg="${dir.page - 1}" ${dir.page === 1 ? "disabled" : ""}>${ic("arrow-left", "sm")} Previous</button>
               ${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === dir.page ? "on" : ""}" data-pg="${i + 1}">${i + 1}</button>`).join("")}
               <button data-pg="${dir.page + 1}" ${dir.page === pages ? "disabled" : ""}>Next ${ic("arrow-right", "sm")}</button></div>
               <p class="center xs soft" style="margin-top:8px">Page ${dir.page} of ${pages} · showing ${(dir.page - 1) * PER + 1}–${Math.min(l.length, dir.page * PER)} of ${l.length}</p>`
            : ""
        }`;
    };
    const html = `
    <section class="hero-band"><div class="wrap page-title">
      <h1>Explore community projects</h1>
      <p>Projects chosen by UDS student groups with the communities they live in during the TTFPP. Read each one, follow its updates and give to the ones taking donations.</p>
      <div class="grid g4" style="margin-top:26px">
        <div class="stat-box stat"><b>${num(T.accepting)}</b><span>taking donations now</span></div>
        <div class="stat-box stat"><b>${num(T.completed)}</b><span>completed</span></div>
        <div class="stat-box stat"><b>${GHSc(T.raised_pesewas)}</b><span>given so far</span></div>
        <div class="stat-box stat"><b>${num(T.communities)}</b><span>${T.communities === 1 ? "community" : "communities"}</span></div>
      </div>
    </div></section>
    <section style="padding:8px 0 56px"><div class="wrap">
      <div class="card filters">
        <div style="display:grid;grid-template-columns:2fr 1.2fr 1fr;gap:12px" class="filter-row">
          <div class="search">${ic("search")}<input class="input" id="dq" placeholder="Search by project, community or group…" value="${esc(dir.q)}" aria-label="Search projects"></div>
          <select class="select input" id="dc" aria-label="Community"><option value="">All communities</option>${communities.map((c) => `<option ${dir.community === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
          <select class="select input" id="ds" aria-label="Sort">${[
            ["newest", "Newest first"],
            ["close", "Closest to goal"],
            ["funded", "Most funded (%)"],
            ["raised", "Most given"],
          ]
            .map(([k, l]) => `<option value="${k}" ${dir.sort === k ? "selected" : ""}>Sort: ${l}</option>`)
            .join("")}</select>
        </div>
        <div id="dFilters">${filtersHtml()}</div>
      </div>
      <div id="dGrid" style="margin-top:24px">${gridHtml()}</div>
      ${
        closest
          ? `<div class="card pad row between wrap" style="margin-top:34px;background:var(--sage);border-color:#cfe5d4">
              <div><h3>Not sure which project to choose?</h3><p class="muted small" style="margin-top:4px">${esc(closest.title)} is ${pct(closest)}% of the way to its goal. Your gift could help it finish.</p></div>
              <a class="btn primary" href="#/give/${closest.id}">Give to this project ${ic("arrow-right")}</a></div>`
          : ""
      }
    </div></section>`;
    return {
      html,
      mount(root) {
        const refresh = (filters = true) => {
          if (filters) $("#dFilters", root).innerHTML = filtersHtml();
          $("#dGrid", root).innerHTML = gridHtml();
          bind();
        };
        const bind = () => {
          $$("[data-tab]", root).forEach((b) => (b.onclick = () => ((dir.tab = b.dataset.tab), (dir.page = 1), refresh())));
          $$("[data-c]", root).forEach((b) => (b.onclick = () => ((dir.cat = b.dataset.c), (dir.page = 1), refresh())));
          $$("[data-pg]", root).forEach((b) => (b.onclick = () => ((dir.page = Number(b.dataset.pg)), refresh(false), $("#dGrid", root).scrollIntoView({ behavior: "smooth", block: "start" }))));
        };
        $("#dq", root).oninput = (e) => ((dir.q = e.target.value), (dir.page = 1), refresh());
        $("#dc", root).onchange = (e) => ((dir.community = e.target.value), (dir.page = 1), refresh());
        $("#ds", root).onchange = (e) => ((dir.sort = e.target.value), refresh(false));
        bind();
      },
    };
  }

  // ══ PROJECT ══════════════════════════════════════════════════════════
  async function projectPage(id) {
    const [p, S] = await Promise.all([project(id), site().catch(() => null)]);
    if (!p) return { html: errorView("This project isn't available. It may have been taken down.") };
    const c = cat(p.category);
    const pics = [p.cover_path, ...(p.media || []).filter((m) => m.kind === "image").map((m) => m.path)].filter(Boolean);
    const vids = (p.media || []).filter((m) => m.kind === "video");
    const left = p.goal_pesewas ? Math.max(0, p.goal_pesewas - p.raised_pesewas) : 0;
    const spent = (p.uses || []).reduce((a, u) => a + u.amount_pesewas, 0);
    const link = GIVE + "?p=" + p.id;
    const steps = [
      ["Proposal written", p.from_report ? `In Group ${p.group_number || ""}'s Level 200 report` : "By the student group", "done"],
      ["Listed", p.listed_at ? day(p.listed_at) : "Checked and published", "done"],
      p.goal_pesewas
        ? ["Fundraising", `${pct(p)}% · ${GHS(p.raised_pesewas)} given`, p.raised_pesewas >= p.goal_pesewas ? "done" : "now"]
        : ["Planning", "With the community", p.stage === "planned" ? "now" : "done"],
      ["Work under way", spent ? `${GHS(spent)} spent so far` : "Materials and labour", p.stage === "ongoing" ? "now" : p.stage === "completed" ? "done" : "todo"],
      ["Completed", "Handed over to the community", p.stage === "completed" ? "done" : "todo"],
    ];
    const why = !p.goal_pesewas ? "" : p.accepting ? "" : !p.fundraising_open ? "Donations are paused on The TTFPP App right now." : p.fundraising !== "active" ? "This fundraiser has closed." : !p.has_payout ? "Donations open as soon as the group adds its payout account." : "";
    const html = `
    <section class="hero-band"><div class="wrap" style="padding-top:34px;padding-bottom:40px">
      <div class="row flexwrap" style="gap:8px">
        <span class="tag ${c.tone}">${ic(c.icon)} ${esc(c.label)}</span>
        ${p.from_report ? `<span class="tag">${ic("circle-check")} From ${esc(p.level || "Level 200")} report · Group ${esc(p.group_number || "")}</span>` : `<span class="tag">${ic("circle-check")} Checked with the community</span>`}
        ${p.community ? `<span class="tag plain">${ic("map-pin")} ${esc(p.community)}${p.campus ? ` · ${esc(p.campus)} campus` : ""}</span>` : ""}
        <span class="tag plain">${esc(STAGE[p.stage] || "Planned")}</span>
      </div>
      <h1 style="font-size:38px;font-weight:800;margin-top:16px;max-width:880px">${esc(p.title)}</h1>
      ${p.summary ? `<p class="lead" style="max-width:820px">${esc(p.summary)}</p>` : ""}
      <div class="cols-12" style="margin-top:28px">
        <div>
          <div class="card" style="overflow:hidden">${photo(pics[0], p.category, "main", "")}</div>
          ${pics.length > 1 ? `<div class="thumbs" id="thumbs">${pics.slice(0, 8).map((x, i) => `<button class="${i === 0 ? "on" : ""}" data-i="${i}" aria-label="Photo ${i + 1}"><img src="${esc(url(x))}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
        </div>
        <aside class="card pad sticky">
          ${
            p.goal_pesewas
              ? `<div style="font-size:28px;font-weight:800;color:var(--green)">${GHS(p.raised_pesewas)}</div>
                 <div class="small muted">given of ${GHS(p.goal_pesewas)} goal</div>
                 <div style="font-size:26px;font-weight:800;margin:14px 0 8px">${pct(p)}% funded</div>
                 <div class="progress"><i style="width:${pct(p)}%"></i></div>
                 <div class="grid g3" style="gap:8px;margin-top:16px;text-align:left">
                   <div><b style="font-size:18px">${num(p.donor_count)}</b><div class="xs soft">${p.donor_count === 1 ? "donation" : "donations"}</div></div>
                   <div><b style="font-size:18px">${GHSc(spent)}</b><div class="xs soft">spent</div></div>
                   <div><b style="font-size:18px">${GHSc(left)}</b><div class="xs soft">still needed</div></div>
                 </div>`
              : `<h3>A community project</h3><p class="muted small" style="margin-top:6px">This project isn't raising money on The TTFPP App. Follow its updates below.</p>`
          }
          <div class="stack" style="margin-top:18px">
            ${p.accepting ? `<a class="btn primary block lg" href="#/give/${p.id}">Donate to this project</a>` : why ? `<div class="note amber">${ic("info")}<span>${esc(why)}</span></div>` : ""}
            ${p.description ? `<button class="btn outline block" id="readProp">${ic("file-text")} ${p.from_report ? "Read the proposal summary" : "Read more about it"}</button>` : ""}
            <button class="btn outline block" id="share">${ic("share-2")} Share this project</button>
          </div>
          ${p.goal_pesewas ? `<p class="xs muted" style="margin-top:14px;display:flex;gap:6px">${ic("check", "sm")}<span>Gifts go straight to the group's own account through Paystack. Every spending appears below and in the public record.</span></p>` : ""}
        </aside>
      </div>
    </div></section>

    ${
      p.description
        ? `<section class="band white"><div class="wrap cols-75">
          <div><h2 style="font-size:26px">The need, as the community ranked it</h2><p class="muted" style="margin-top:12px;white-space:pre-line">${esc(p.description)}</p></div>
          <div class="card pad flat" style="background:#f7faf8">
            <h3>At a glance</h3>
            <ul class="checks" style="margin-top:10px">
              <li>${ic("map-pin")}<span>${esc(p.community || "Community")}${p.campus ? `, with a student group from the ${esc(p.campus)} campus` : ""}</span></li>
              ${p.from_report ? `<li>${ic("file-text")}<span>Costed in the group's Level 200 proposal. The budget is the goal.</span></li>` : ""}
              <li>${ic("users")}<span>${plural(p.donor_count || 0, "donation")}${(p.supporters || []).length ? `, most recently from ${esc(p.supporters[0].name)}` : ""}</span></li>
              <li>${ic("megaphone")}<span>${plural((p.updates || []).length, "update")} from the group</span></li>
            </ul>
          </div></div></section>`
        : ""
    }

    <section class="band tint"><div class="wrap">
      <div class="head"><h2>Project milestones</h2></div>
      <div class="timeline" style="--n:${steps.length}">${steps
        .map(([t, d, st]) => `<div class="step ${st}"><div class="node">${st === "done" ? ic("check") : st === "now" ? ic("clock") : ""}</div><div><b>${esc(t)}</b><small>${esc(d)}</small><div class="st">${st === "done" ? "Done" : st === "now" ? "In progress" : "To come"}</div></div></div>`)
        .join("")}</div>
    </div></section>

    ${
      p.goal_pesewas
        ? `<section class="band white"><div class="wrap">
          <div class="head"><h2>How the money has been used</h2><p>Recorded by the group each time it spends. Tap a row to see its photos and receipts.</p></div>
          ${
            (p.uses || []).length
              ? `<div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Date</th><th>What it was for</th><th>Photos</th><th class="num">Amount</th></tr></thead><tbody>
              ${p.uses.map((u, i) => `<tr data-use="${i}" style="cursor:pointer"><td class="small" style="white-space:nowrap">${day(u.paid_at)}</td><td><b>${esc(u.purpose)}</b>${u.proof_note ? `<div class="xs soft">${esc(u.proof_note)}</div>` : ""}</td><td class="small">${(u.proofs || []).length ? `${ic("camera", "sm")} ${(u.proofs || []).length}` : `<span class="soft">None yet</span>`}</td><td class="num"><b>${GHS(u.amount_pesewas)}</b></td></tr>`).join("")}
              </tbody><tfoot><tr><td colspan="3">Total spent</td><td class="num">${GHS(spent)}</td></tr></tfoot></table></div></div>`
              : `<div class="card empty">Nothing has been spent yet. When the group spends, each record appears here.</div>`
          }
        </div></section>`
        : ""
    }

    <section class="band"><div class="wrap">
      <div class="head"><h2>Updates from the field</h2></div>
      ${
        (p.updates || []).length
          ? `<div class="grid g3">${p.updates.map((u) => `<article class="card" style="overflow:hidden">${u.photo_path ? photo(u.photo_path, p.category, "", "") : ""}<div style="padding:16px"><div class="xs soft">${day(u.created_at)}</div><p style="margin-top:6px">${esc(u.body)}</p></div></article>`).join("")}</div>`
          : `<div class="card empty">No updates yet.</div>`
      }
      ${vids.length ? `<div class="grid g2" style="margin-top:20px">${vids.map((v) => `<video src="${esc(url(v.path))}" controls preload="metadata" playsinline style="width:100%;border-radius:12px;background:#000"></video>`).join("")}</div>` : ""}
      ${
        (p.supporters || []).length
          ? `<div class="card pad" style="margin-top:24px"><h3>Recent supporters</h3><div class="row flexwrap" style="gap:8px;margin-top:12px">${p.supporters
              .slice(0, 16)
              .map((s) => `<span class="tag plain">${esc(s.name)} · ${GHS(s.amount_pesewas)}</span>`)
              .join("")}</div></div>`
          : ""
      }
    </div></section>`;
    return {
      html,
      mount(root) {
        const main = $(".cols-12 .ph", root);
        $$("#thumbs button", root).forEach(
          (b) =>
            (b.onclick = () => {
              $$("#thumbs button", root).forEach((x) => x.classList.toggle("on", x === b));
              main.innerHTML = `<img src="${esc(url(pics[Number(b.dataset.i)]))}" alt="">`;
            }),
        );
        const share = $("#share", root);
        share.onclick = async () => {
          if (navigator.share) {
            try {
              await navigator.share({ title: p.title, url: link });
              return;
            } catch (_) {}
          }
          try {
            await navigator.clipboard.writeText(link);
            toast("Link copied. Paste it anywhere to share.");
          } catch (_) {
            modal("Share this project", `<p class="muted">Copy this link:</p><input class="input" style="margin-top:8px" value="${esc(link)}" readonly onclick="this.select()">`);
          }
        };
        const rp = $("#readProp", root);
        if (rp) rp.onclick = () => modal(p.from_report ? "Proposal summary" : p.title, `<h3 style="font-size:18px">${esc(p.title)}</h3>${p.summary ? `<p style="margin-top:8px"><b>Goal:</b> ${esc(p.summary)}</p>` : ""}<p class="muted" style="margin-top:10px;white-space:pre-line">${esc(p.description)}</p>${p.goal_pesewas ? `<p style="margin-top:12px"><b>Budget:</b> ${GHS(p.goal_pesewas, 2)}</p>` : ""}<p class="xs soft" style="margin-top:14px">The full report is the group's academic work and stays private.</p>`);
        $$("[data-use]", root).forEach((tr) => (tr.onclick = () => useModal(p.uses[Number(tr.dataset.use)], p.title)));
      },
    };
  }
  const useModal = (u, title) =>
    modal(
      "Spending record",
      `<dl style="display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0 0 14px">
        <dt class="muted">Project</dt><dd style="margin:0;font-weight:600">${esc(title)}</dd>
        <dt class="muted">For</dt><dd style="margin:0;font-weight:600">${esc(u.purpose)}</dd>
        <dt class="muted">Amount</dt><dd style="margin:0;font-weight:600">${GHS(u.amount_pesewas, 2)}</dd>
        <dt class="muted">Date</dt><dd style="margin:0;font-weight:600">${day(u.paid_at || u.date)}</dd></dl>
       ${u.proof_note || u.note ? `<p class="quote">${esc(u.proof_note || u.note)}</p>` : ""}
       ${
         (u.proofs || u.photos || []).length
           ? `<div class="grid g2" style="margin-top:14px;gap:10px">${(u.proofs || u.photos.map((x) => ({ path: x }))).map((x) => `<a href="${esc(url(x.path))}" target="_blank" rel="noopener"><img src="${esc(url(x.path))}" alt="" style="border-radius:10px;aspect-ratio:4/3;object-fit:cover;width:100%"></a>`).join("")}</div>`
           : `<div class="note" style="margin-top:12px">${ic("info")}<span>The group hasn't added photos or receipts for this one yet.</span></div>`
       }
       <p class="xs soft" style="margin-top:14px">Recorded by the group in The TTFPP App. The TTFPP App shows these records but doesn't audit them.</p>`,
    );

  // ══ GIVE (checkout) ══════════════════════════════════════════════════
  const give = { amount: 100, custom: "", channel: "mobile_money", name: "", email: "", message: "", anon: false };
  async function givePage(id) {
    const S = await site();
    const open = S.projects.filter((p) => p.accepting);
    if (!open.length)
      return {
        html: `<div class="wrap page-title"><h1>Support a project</h1><div class="card pad" style="margin-top:20px"><p class="muted">No project is taking donations right now. ${S.settings.fundraising ? "Fundraisers open as soon as their group adds a payout account." : "Donations are paused on The TTFPP App."} You can still <a href="#/projects">read the projects</a> and follow their updates.</p></div></div>`,
      };
    const pid = open.some((p) => p.id === id) ? id : open[0].id;
    const amountOf = () => (give.custom ? parseFloat(give.custom) || 0 : give.amount);
    const summary = () => {
      const p = open.find((x) => x.id === pid);
      const a = amountOf();
      const P = S.prices || {};
      return `${photo(coverOf(p), p.category, "", "")}
        <div style="padding:20px">
          <h3>${esc(p.title)}</h3><div class="small muted" style="margin-top:2px">${esc(p.community || "")}${who(p) ? " · " + esc(who(p)) : ""}</div>
          <div class="progress" style="margin-top:14px"><i style="width:${pct(p)}%"></i></div>
          <div class="small" style="margin-top:6px"><b style="color:var(--green)">${pct(p)}% funded</b> · ${GHS(p.raised_pesewas)} of ${GHS(p.goal_pesewas)}</div>
          <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:10px">
            <div class="sum-line"><span>Paystack's processing fee</span><span class="small">comes out of the gift</span></div>
            <div class="sum-line"><span>Group ${esc(p.group_number || "")}'s own account gets</span><span class="small">the rest</span></div>
            <div class="sum-line"><span>The TTFPP App's share</span><b>GH₵0</b></div>
            <div class="sum-line" style="border-top:1px solid var(--line);margin-top:6px;padding-top:12px;font-size:16px"><b>Your gift</b><b style="color:var(--green)">${a ? cedi(a) : "–"}</b></div>
          </div>
          ${P.cement && a >= P.cement.price ? `<p class="xs muted" style="margin-top:10px">${cedi(a)} is about ${num(Math.floor(a / P.cement.price))} bag${Math.floor(a / P.cement.price) === 1 ? "" : "s"} of cement at the prices groups budget with.</p>` : P.block && a >= P.block.price ? `<p class="xs muted" style="margin-top:10px">${cedi(a)} is about ${num(Math.floor(a / P.block.price))} sandcrete blocks at the prices groups budget with.</p>` : ""}
          <div class="note" style="margin-top:14px">${ic("shield-check")}<span>Paid securely through Paystack. Paystack emails your receipt, and the gift shows on the project's page.</span></div>
        </div>`;
    };
    const html = `
    <section class="hero-band"><div class="wrap page-title" style="padding-bottom:20px">
      <h1>Support a community project</h1>
      <p>Your gift goes straight to the student group's own account and pays for the project the community chose.</p>
    </div></section>
    <section style="padding:10px 0 56px"><div class="wrap cols-75">
      <form id="giveForm" class="stack" novalidate>
        <div class="card pad"><h3>1. Choose the project</h3>
          <div class="field" style="margin-top:12px"><label for="gp">The project to support</label>
          <select class="select input" id="gp">${open.map((p) => `<option value="${p.id}" ${p.id === pid ? "selected" : ""}>${esc(p.title)} (${pct(p)}% funded)</option>`).join("")}</select></div>
          <p class="xs soft" style="margin-top:8px">Each gift goes to one project, so you always know where it went.</p>
        </div>
        <div class="card pad"><h3>2. Choose an amount</h3>
          <div class="amounts" style="margin-top:12px">${[20, 50, 100, 250, 500].map((a) => `<button type="button" data-a="${a}" class="${!give.custom && give.amount === a ? "on" : ""}">GH₵ ${a}${a === 100 ? " ★" : ""}</button>`).join("")}</div>
          <div class="field" style="margin-top:14px"><label for="gc">Or another amount (GH₵1 to GH₵20,000)</label><input class="input" id="gc" inputmode="decimal" placeholder="e.g. 35" value="${esc(give.custom)}"></div>
          <p class="xs soft" id="gHelp" style="margin-top:8px"></p>
        </div>
        <div class="card pad"><h3>3. How you'll pay</h3>
          <div class="stack" style="margin-top:12px">
            <button type="button" class="choice ${give.channel === "mobile_money" ? "on" : ""}" data-ch="mobile_money"><span class="radio"></span><span style="flex:1">Mobile money <span class="xs soft" style="font-weight:500">(MTN MoMo, Telecel Cash, AT Money)</span></span>${ic("smartphone")}</button>
            <button type="button" class="choice ${give.channel === "card" ? "on" : ""}" data-ch="card"><span class="radio"></span><span style="flex:1">Debit or credit card <span class="xs soft" style="font-weight:500">(Visa, Mastercard)</span></span>${ic("credit-card")}</button>
            <p class="xs soft center">${ic("lock", "sm")} You'll enter your number or card on Paystack's secure page.</p>
          </div>
        </div>
        <div class="card pad"><h3>4. Your details</h3>
          <div class="field" style="margin-top:12px"><label for="gn">Your name</label><input class="input" id="gn" autocomplete="name" placeholder="Shown to the group" value="${esc(give.name)}"></div>
          <div class="field"><label for="ge">Email (for your receipt)</label><input class="input" id="ge" type="email" autocomplete="email" required value="${esc(give.email)}"></div>
          <div class="field"><label for="gm">A message for the group (optional)</label><textarea class="input" id="gm" rows="2" maxlength="280" placeholder="e.g. Well done, keep going!">${esc(give.message)}</textarea></div>
          <label class="chip-check" style="margin-top:12px"><input type="checkbox" id="ga" ${give.anon ? "checked" : ""}> Give anonymously (your name isn't shown on the project)</label>
          <button class="btn primary block lg" id="gBtn" style="margin-top:18px" type="submit">Give</button>
          <div class="err" id="gErr"></div>
          <p class="xs soft center" style="margin-top:8px">You'll finish on Paystack, then come back here for your receipt.</p>
        </div>
      </form>
      <aside class="card sticky" id="gSum" style="overflow:hidden">${summary()}</aside>
    </div></section>`;
    return {
      html,
      mount(root) {
        let cur = pid;
        const sync = () => {
          const a = amountOf();
          $("#gBtn", root).textContent = a ? `Give ${cedi(a)} ${"→"}` : "Give";
          $("#gHelp", root).textContent = a && (a < 1 || a > 20000) ? "Choose an amount from GH₵1 to GH₵20,000." : "";
          $("#gSum", root).innerHTML = summary();
        };
        $("#gp", root).onchange = (e) => {
          cur = e.target.value;
          history.replaceState(null, "", "#/give/" + cur);
          render();
        };
        $$("[data-a]", root).forEach(
          (b) =>
            (b.onclick = () => {
              give.amount = Number(b.dataset.a);
              give.custom = "";
              $("#gc", root).value = "";
              $$("[data-a]", root).forEach((x) => x.classList.toggle("on", x === b));
              sync();
            }),
        );
        $("#gc", root).oninput = (e) => {
          give.custom = e.target.value.replace(/[^\d.]/g, "");
          $$("[data-a]", root).forEach((x) => x.classList.toggle("on", !give.custom && Number(x.dataset.a) === give.amount));
          sync();
        };
        $$("[data-ch]", root).forEach((b) => (b.onclick = () => ((give.channel = b.dataset.ch), $$("[data-ch]", root).forEach((x) => x.classList.toggle("on", x === b)))));
        ["gn", "ge", "gm"].forEach((k) => ($("#" + k, root).oninput = (e) => (give[{ gn: "name", ge: "email", gm: "message" }[k]] = e.target.value)));
        $("#ga", root).onchange = (e) => (give.anon = e.target.checked);
        $("#giveForm", root).onsubmit = async (e) => {
          e.preventDefault();
          const err = $("#gErr", root);
          err.textContent = "";
          const a = amountOf();
          if (!(a >= 1 && a <= 20000)) return (err.textContent = "Choose an amount from GH₵1 to GH₵20,000.");
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(give.email.trim())) return (err.textContent = "Enter a valid email for your receipt.");
          const btn = $("#gBtn", root);
          btn.disabled = true;
          btn.textContent = "Opening Paystack…";
          const r = await call({
            action: "initialize",
            project_id: cur,
            amount_pesewas: Math.round(a * 100),
            email: give.email.trim(),
            donor_name: give.name.trim(),
            message: give.message.trim(),
            anonymous: give.anon,
            channel: give.channel,
            callback_url: GIVE + "?p=" + encodeURIComponent(cur),
          });
          if (r && r.success) return (location.href = r.authorization_url);
          err.textContent = (r && r.message) || "Payment isn't available right now.";
          btn.disabled = false;
          sync();
        };
        sync();
      },
    };
  }

  // After Paystack: confirm the payment and show the receipt.
  async function receiptPage(arg) {
    const q = new URLSearchParams(arg);
    const ref = q.get("reference");
    const id = q.get("p");
    const [v, p] = await Promise.all([call({ action: "verify", reference: ref }), id ? project(id) : null]);
    const ok = v && v.status === "success";
    const html = `<section class="hero-band"><div class="wrap" style="padding:48px 20px 64px">
      <div class="card pad receipt fade">
        <div class="center">
          <div class="icon-box" style="width:60px;height:60px;border-radius:50%;margin:0 auto">${ic(ok ? "check" : "clock", "xl")}</div>
          <h1 style="font-size:26px;margin-top:14px;color:var(--green)">${ok ? "Thank you for your support!" : "We're still confirming your payment"}</h1>
          <p class="muted" style="margin-top:6px">${ok ? "Your gift has reached the group's account." : "Paystack hasn't confirmed it yet. It will show on the project within a few minutes. If money left your account and it doesn't show within a day, email us with the reference below."}</p>
        </div>
        <dl style="margin-top:20px">
          <dt>Reference</dt><dd>${esc(ref)}</dd>
          ${ok ? `<dt>Amount</dt><dd>${GHS(v.amount_pesewas, 2)}</dd>` : ""}
          ${p ? `<dt>Project</dt><dd style="word-break:normal">${esc(p.title)}</dd>` : ""}
          <dt>Date</dt><dd>${new Date().toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</dd>
          <dt>Status</dt><dd>${ok ? "Paid ✓" : "Waiting for Paystack"}</dd>
        </dl>
        <div class="row flexwrap no-print" style="justify-content:center;gap:10px;margin-top:20px">
          <button class="btn outline" onclick="window.print()">${ic("printer")} Print or save receipt</button>
          ${id ? `<a class="btn primary" href="#/project/${encodeURIComponent(id)}">See the project ${ic("arrow-right", "sm")}</a>` : ""}
        </div>
        <p class="xs soft center" style="margin-top:14px">Paystack also emails you a receipt. Every cedi the group spends is shown on the <a href="#/transparency">spending record</a>.</p>
      </div></div></section>`;
    projectCache.delete(id);
    sitePromise = null;
    return { html };
  }

  // ══ TRANSPARENCY ═════════════════════════════════════════════════════
  const led = { q: "", project: "", cat: "", range: "all", page: 1 };
  async function transparency() {
    const S = await site();
    const T = S.totals;
    const held = Math.max(0, T.raised_pesewas - T.spent_pesewas);
    const funds = S.projects.filter((p) => p.fundraiser);
    const months = S.monthly || [];
    const peak = Math.max(1, ...months.map((m) => Math.max(m.donated_pesewas, m.spent_pesewas)));
    const rows = () => {
      const q = led.q.toLowerCase();
      const since = led.range === "all" ? 0 : Date.now() - Number(led.range) * 86400000;
      return S.ledger.filter(
        (r) =>
          (!led.project || r.project_id === led.project) &&
          (!led.cat || r.category === led.cat) &&
          (!since || new Date(r.date).getTime() >= since) &&
          (!q || [r.purpose, r.project, r.community, r.note, r.id.slice(0, 8)].join(" ").toLowerCase().includes(q)),
      );
    };
    const PERL = 8;
    const tableHtml = () => {
      const l = rows();
      const pages = Math.max(1, Math.ceil(l.length / PERL));
      led.page = Math.min(led.page, pages);
      const slice = l.slice((led.page - 1) * PERL, led.page * PERL);
      return `<div class="card"><div class="table-wrap"><table class="t"><thead><tr><th>Date</th><th>Record</th><th>Project</th><th>What it was for</th><th class="num">Amount</th><th>Photos & receipts</th></tr></thead><tbody>
        ${
          slice
            .map(
              (r) => `<tr><td class="small" style="white-space:nowrap">${day(r.date)}</td><td class="xs" style="font-family:ui-monospace,monospace;color:var(--green);font-weight:700">${r.id.slice(0, 8).toUpperCase()}</td>
          <td><b class="small">${esc(r.project)}</b><div class="xs soft">${esc(r.community)}</div></td><td class="small">${esc(r.purpose)}</td><td class="num"><b>${GHS(r.amount_pesewas)}</b></td>
          <td><button class="btn ghost sm" data-led="${r.id}">${r.photos.length ? `${ic("camera", "sm")} View ${r.photos.length}` : `${ic("file-text", "sm")} Details`}</button></td></tr>`,
            )
            .join("") || `<tr><td colspan="6" class="empty">No spending matches.</td></tr>`
        }
        </tbody></table></div></div>
        <div class="row between wrap" style="margin-top:14px"><span class="xs soft">Showing ${l.length ? (led.page - 1) * PERL + 1 : 0}–${Math.min(l.length, led.page * PERL)} of ${plural(l.length, "record")}</span>
        ${pages > 1 ? `<div class="pager" style="margin:0"><button data-lp="${led.page - 1}" ${led.page === 1 ? "disabled" : ""}>${ic("arrow-left", "sm")} Previous</button>${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === led.page ? "on" : ""}" data-lp="${i + 1}">${i + 1}</button>`).join("")}<button data-lp="${led.page + 1}" ${led.page === pages ? "disabled" : ""}>Next ${ic("arrow-right", "sm")}</button></div>` : ""}</div>`;
    };
    const html = `
    <section style="padding:30px 0 10px"><div class="wrap">
      <div class="green-panel" style="padding:44px;display:grid;grid-template-columns:1.25fr 1fr;gap:30px;align-items:center" id="tHero">
        <div>
          <span class="tag" style="background:rgba(255,255,255,.95);color:var(--green-dark)">${ic("sparkles")} Open to everyone</span>
          <h1 style="font-size:44px;font-weight:800;margin-top:16px">Transparency and the spending record</h1>
          <p style="color:#d4f0dc;font-size:17px;margin-top:12px;max-width:560px">Every gift is counted when Paystack confirms it, and every cedi a group spends is recorded here with what it paid for, the date, and photos or receipts when the group adds them.</p>
          <div class="row flexwrap" style="gap:12px;margin-top:22px"><a class="btn white" href="#/transparency/ledger">Jump to the spending record ${ic("arrow-down", "sm")}</a><button class="btn line-white" id="csv">${ic("download", "sm")} Download as a spreadsheet (CSV)</button></div>
          <p class="xs" style="color:#bce8c8;margin-top:14px">${ic("check", "sm")} Live from the app · records come from the student groups</p>
        </div>
        <div class="card pad" style="color:var(--ink)">
          <div class="row between"><span class="xs" style="font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Summary</span><span class="tag">${ic("check", "sm")} Live</span></div>
          <div style="border-bottom:1px solid var(--line);padding:12px 0"><b style="font-size:30px;color:var(--green)">${GHS(T.raised_pesewas)}</b><div class="small muted">given, in ${plural(T.donations, "donation")}</div></div>
          <div style="border-bottom:1px solid var(--line);padding:12px 0"><b style="font-size:24px">${GHS(T.spent_pesewas)}</b><div class="small muted">spent and recorded</div></div>
          <div style="padding:12px 0 0"><b style="font-size:24px">${num(T.spending_records)}</b><div class="small muted">spending ${T.spending_records === 1 ? "record" : "records"}</div></div>
        </div>
      </div>
    </div></section>
    <section style="padding:24px 0"><div class="wrap">
      <div class="grid g4">
        <div class="card kpi"><div class="k-l">Given so far</div><div class="k-v">${GHS(T.raised_pesewas)}</div><span class="tag">${plural(funds.length, "fundraiser")}</span></div>
        <div class="card kpi"><div class="k-l">Spent and recorded</div><div class="k-v">${GHS(T.spent_pesewas)}</div><span class="tag">${T.raised_pesewas ? Math.round((T.spent_pesewas / T.raised_pesewas) * 100) : 0}% of gifts</span></div>
        <div class="card kpi"><div class="k-l">With the groups, not yet spent</div><div class="k-v">${GHS(held)}</div><span class="tag">In their own accounts</span></div>
        <div class="card kpi"><div class="k-l">The TTFPP App's share</div><div class="k-v">GH₵0</div><span class="tag">No fee added</span></div>
      </div>
      <div class="grid g2" style="margin-top:20px">
        <div class="card pad"><h3>Where the money is</h3>
          <div class="row" style="gap:24px;margin-top:16px;flex-wrap:wrap">
            ${donut([
              [T.spent_pesewas, "var(--green)"],
              [held, "#9fd3ad"],
            ], GHSc(T.raised_pesewas), "given")}
            <ul class="legend"><li><i style="background:var(--green)"></i>${GHS(T.spent_pesewas)} spent on the projects</li><li><i style="background:#9fd3ad"></i>${GHS(held)} with the groups, not yet spent</li></ul>
          </div>
          <p class="xs soft" style="margin-top:14px">Paystack's processing fee comes out of each gift before it reaches the group, so groups receive slightly less than the amounts given.</p>
        </div>
        <div class="card pad"><h3>Given and spent, month by month</h3>
          <div class="bars" style="margin-top:16px" id="bars">${months
            .map(
              (m) => `<div class="m"><div class="pair">
              <i style="height:${(m.donated_pesewas / peak) * 100}%;background:var(--green)" data-tip="${monthName(m.month)}: ${GHS(m.donated_pesewas)} given"></i>
              <i style="height:${(m.spent_pesewas / peak) * 100}%;background:#9fd3ad" data-tip="${monthName(m.month)}: ${GHS(m.spent_pesewas)} spent"></i></div></div>`,
            )
            .join("")}</div>
          <div class="bars-labels">${months.map((m) => `<span>${monthName(m.month)}</span>`).join("")}</div>
          <ul class="legend row" style="gap:16px;justify-content:center;margin-top:10px"><li><i style="background:var(--green)"></i>Given</li><li><i style="background:#9fd3ad"></i>Spent</li></ul>
        </div>
      </div>
    </div></section>
    <section class="band tint" id="ledger"><div class="wrap">
      <div class="head"><h2>The spending record</h2><p>Every spending from every fundraiser, newest first.</p></div>
      <div class="card filters" style="margin-bottom:16px"><div style="display:grid;grid-template-columns:2fr 1.4fr 1fr 1fr;gap:10px" class="filter-row">
        <div class="search">${ic("search")}<input class="input" id="lq" placeholder="Search by what it was for, project, community or record…" value="${esc(led.q)}" aria-label="Search the record"></div>
        <select class="select input" id="lp" aria-label="Project"><option value="">All projects</option>${funds.map((p) => `<option value="${p.id}" ${led.project === p.id ? "selected" : ""}>${esc(p.title)}</option>`).join("")}</select>
        <select class="select input" id="lc" aria-label="Category"><option value="">All categories</option>${[...new Set(funds.map((p) => p.category))].map((c) => `<option value="${c}" ${led.cat === c ? "selected" : ""}>${esc(cat(c).label)}</option>`).join("")}</select>
        <select class="select input" id="lr" aria-label="Dates">${[
          ["all", "All dates"],
          ["30", "Last 30 days"],
          ["90", "Last 90 days"],
          ["365", "Last 12 months"],
        ]
          .map(([k, l]) => `<option value="${k}" ${led.range === k ? "selected" : ""}>${l}</option>`)
          .join("")}</select>
      </div></div>
      <div id="lTable">${tableHtml()}</div>
      <p class="xs soft center" style="margin-top:18px">${ic("info", "sm")} Groups record their own spending in The TTFPP App, and donors can check it here. The TTFPP App shows these records but does not audit them.</p>
    </div></section>
    <section class="band white"><div class="wrap">
      <div class="head"><h2>Take the record with you</h2></div>
      <div class="grid g3">
        <div class="card pad"><span class="icon-box">${ic("download")}</span><h3 style="margin-top:12px">The spending record</h3><p class="small muted" style="margin-top:4px">Every record above, as a spreadsheet you can open in Excel or Google Sheets.</p><button class="btn primary block" style="margin-top:14px" data-csv>Download CSV</button></div>
        <div class="card pad"><span class="icon-box">${ic("printer")}</span><h3 style="margin-top:12px">This page</h3><p class="small muted" style="margin-top:4px">Print the summary and the record, or save them as a PDF.</p><button class="btn primary block" style="margin-top:14px" onclick="window.print()">Print or save as PDF</button></div>
        <div class="card pad"><span class="icon-box">${ic("mail")}</span><h3 style="margin-top:12px">A question about a record?</h3><p class="small muted" style="margin-top:4px">Email us the record number (the code in the second column) and we'll ask the group.</p><a class="btn primary block" style="margin-top:14px" href="mailto:${CONTACT}?subject=Spending%20record%20question">Email us</a></div>
      </div>
    </div></section>`;
    return {
      html,
      mount(root) {
        const refresh = () => ((led.page = 1), ($("#lTable", root).innerHTML = tableHtml()), bindT());
        const bindT = () => {
          $$("[data-lp]", root).forEach((b) => (b.onclick = () => ((led.page = Number(b.dataset.lp)), ($("#lTable", root).innerHTML = tableHtml()), bindT())));
          $$("[data-led]", root).forEach((b) => (b.onclick = () => useModal(S.ledger.find((r) => r.id === b.dataset.led), S.ledger.find((r) => r.id === b.dataset.led).project)));
        };
        $("#lq", root).oninput = (e) => ((led.q = e.target.value), refresh());
        $("#lp", root).onchange = (e) => ((led.project = e.target.value), refresh());
        $("#lc", root).onchange = (e) => ((led.cat = e.target.value), refresh());
        $("#lr", root).onchange = (e) => ((led.range = e.target.value), refresh());
        bindT();
        const csv = () => {
          const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
          const lines = [["Date", "Record", "Project", "Community", "What it was for", "Amount (GHS)", "Photos"].join(",")].concat(
            S.ledger.map((r) => [r.date ? r.date.slice(0, 10) : "", r.id.slice(0, 8).toUpperCase(), q(r.project), q(r.community), q(r.purpose), (r.amount_pesewas / 100).toFixed(2), r.photos.length].join(",")),
          );
          const a = document.createElement("a");
          a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
          a.download = `ttfpp-spending-record-${new Date().toISOString().slice(0, 10)}.csv`;
          a.click();
          toast("Spending record downloaded.");
        };
        $("#csv", root).onclick = csv;
        $$("[data-csv]", root).forEach((b) => (b.onclick = csv));
        tooltips(root);
      },
    };
  }
  const tooltips = (root) => {
    const tip = $("#tip");
    $$("[data-tip]", root).forEach((el) => {
      el.onmouseenter = el.onfocus = () => {
        const r = el.getBoundingClientRect();
        tip.textContent = el.dataset.tip;
        tip.hidden = false;
        tip.style.left = Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2) + "px";
        tip.style.top = r.top - 34 + "px";
      };
      el.onmouseleave = el.onblur = () => (tip.hidden = true);
    });
  };

  // ══ STORIES ══════════════════════════════════════════════════════════
  const storyState = { cat: "all", shown: 6 };
  const storyCard = (S) => (u) => {
    const p = S.projects.find((x) => x.id === u.project_id) || {};
    const kind = u.stage === "completed" ? "Completed project" : u.photo_path ? "Field photo" : "Project update";
    return `<a class="card" href="#/project/${u.project_id}" style="overflow:hidden;color:inherit;text-decoration:none;display:flex;flex-direction:column">
      ${photo(u.photo_path || coverOf(p), u.category, "r43", "")}
      <div style="padding:18px;display:flex;flex-direction:column;gap:6px;flex:1">
        <div class="row" style="gap:8px"><span class="tag" style="font-size:11px;text-transform:uppercase">${kind}</span><span class="xs soft">${esc(u.community)} · ${day(u.date)}</span></div>
        <h3 style="font-size:16px;line-height:1.35">${esc(u.project)}</h3>
        <p class="small muted" style="flex:1">${esc(u.body)}</p>
        <p class="xs soft" style="border-top:1px solid var(--line);padding-top:10px">By ${esc(who(p) || "the student group")}</p>
      </div></a>`;
  };
  async function stories() {
    const S = await site();
    const T = S.totals;
    const lead = S.updates.find((u) => u.photo_path) || S.updates[0];
    const leadP = lead ? S.projects.find((p) => p.id === lead.project_id) : null;
    const KINDS = [
      ["all", "All stories"],
      ["completed", "Completed projects"],
      ["under-way", "Work under way"],
      ["photos", "With photos"],
    ];
    const list = () =>
      S.updates.filter((u) => storyState.cat === "all" || (storyState.cat === "completed" && u.stage === "completed") || (storyState.cat === "under-way" && u.stage !== "completed") || (storyState.cat === "photos" && u.photo_path));
    const gridHtml = () => {
      const l = list();
      return `<div class="grid g3">${l.slice(0, storyState.shown).map(storyCard(S)).join("") || `<div class="card empty" style="grid-column:1/-1">No stories here yet.</div>`}</div>
        ${l.length > storyState.shown ? `<p class="center" style="margin-top:22px"><button class="btn outline" id="more">Show more stories</button></p>` : ""}`;
    };
    // Before and after: a completed project with a first picture and a later one.
    const ba = S.projects
      .filter((p) => p.stage === "completed" && (p.photos || []).length + (p.cover_path ? 1 : 0) >= 2)
      .map((p) => ({ p, pics: [...new Set([p.cover_path, ...(p.photos || [])].filter(Boolean))] }))
      .filter((x) => x.pics.length >= 2)[0];
    const html = `
    <section style="padding:30px 0 10px"><div class="wrap">
      <div class="green-panel" style="min-height:360px;display:grid;grid-template-columns:1fr 1fr;align-items:stretch;padding:0">
        <div style="padding:46px;display:flex;flex-direction:column;justify-content:center;gap:14px">
          <span class="tag" style="background:#fff;color:var(--green-dark);align-self:flex-start">${ic("sparkles")} From the groups in the field</span>
          <h1 style="font-size:44px;font-weight:800;font-family:Georgia,'Times New Roman',serif">Field stories and community updates</h1>
          <p style="color:#daf3e1;font-size:17px">Progress, photos and finished projects, posted by the student groups themselves.</p>
          <div class="row flexwrap" style="gap:8px">
            <span class="tag" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.25)">${plural(S.updates.length, "update")}</span>
            <span class="tag" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.25)">${plural(T.communities, "community", "communities")}</span>
            <span class="tag" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.25)">${plural(T.completed, "completed project")}</span>
          </div>
          ${lead ? `<a class="btn white" style="align-self:flex-start" href="#/project/${lead.project_id}">Read the latest: ${esc(lead.community || "update")} ${ic("arrow-right")}</a>` : ""}
          ${lead ? `<p class="xs" style="color:#bce8c8">Latest update · ${day(lead.date)} · ${esc(lead.community)}</p>` : ""}
        </div>
        <div class="ph" style="min-height:320px;background:transparent">${lead && (lead.photo_path || coverOf(leadP || {})) ? `<img src="${esc(url(lead.photo_path || coverOf(leadP)))}" alt="">` : `<img src="${IMG.hero}" alt="">`}</div>
      </div>
    </div></section>
    <section style="padding:26px 0 56px"><div class="wrap">
      <div class="pills" style="justify-content:center;margin-bottom:24px" id="sKinds">${KINDS.map(([k, l]) => `<button class="pill ${storyState.cat === k ? "on" : ""}" data-k="${k}">${l}</button>`).join("")}</div>
      <div id="sGrid">${gridHtml()}</div>
      ${
        ba
          ? `<div class="card pad" style="margin-top:36px;background:#f0f7f1;border-color:#cfe5d4">
            <div class="head" style="margin-bottom:18px"><h2 style="font-size:24px">Before and after: ${esc(ba.p.community || ba.p.title)}</h2><p>${esc(ba.p.title)}</p></div>
            <div class="grid g2">
              <div class="card" style="overflow:hidden"><div style="padding:12px 16px;font-weight:700">Before</div>${photo(ba.pics[0], ba.p.category, "r43")}</div>
              <div class="card" style="overflow:hidden"><div style="padding:12px 16px;font-weight:700">After</div>${photo(ba.pics[ba.pics.length - 1], ba.p.category, "r43")}</div>
            </div>
            <p class="center small muted" style="margin-top:14px">${ba.p.spent_pesewas ? `${GHS(ba.p.spent_pesewas)} spent, as recorded by the group.` : "Photos posted by the group."} <a href="#/project/${ba.p.id}">See the project</a></p></div>`
          : ""
      }
    </div></section>
    <section style="background:var(--green);color:#fff;padding:34px 0"><div class="wrap" style="display:grid;grid-template-columns:1fr 1fr;gap:22px;align-items:center">
      <div><h3 style="font-size:20px">Hear about new stories</h3><p style="color:#d7f0de;margin-top:4px" class="small">Leave your email and we will send you occasional round-ups of new projects and updates.</p></div>
      <form id="sForm" class="row" style="gap:10px" novalidate><input class="input" id="sEmail" type="email" placeholder="Your email address" aria-label="Email" style="background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.35);color:#fff"><button class="btn white" type="submit">Keep me posted</button></form>
    </div></section>`;
    return {
      html,
      mount(root) {
        const bind = () => {
          const m = $("#more", root);
          if (m) m.onclick = () => ((storyState.shown += 6), ($("#sGrid", root).innerHTML = gridHtml()), bind());
        };
        $$("#sKinds .pill", root).forEach(
          (b) =>
            (b.onclick = () => {
              storyState.cat = b.dataset.k;
              storyState.shown = 6;
              $$("#sKinds .pill", root).forEach((x) => x.classList.toggle("on", x === b));
              $("#sGrid", root).innerHTML = gridHtml();
              bind();
            }),
        );
        bind();
        signupForm($("#sForm", root), () => ({ kind: "stories", email: $("#sEmail", root).value }), "You're on the list. Thank you!");
      },
    };
  }
  const signupForm = (form, data, done) => {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const d = data();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(d.email || "").trim())) return toast("Enter a valid email address.");
      if (d.kind === "involved" && !String(d.name || "").trim()) return toast("Enter your name.");
      const btn = form.querySelector("[type=submit]");
      btn.disabled = true;
      const r = await call({ action: "signup", ...d });
      btn.disabled = false;
      if (r && r.success) {
        form.reset();
        toast(done);
        return true;
      }
      toast((r && r.message) || "Couldn't send that. Try again.");
    };
  };

  // ══ ABOUT ════════════════════════════════════════════════════════════
  async function about() {
    const S = await site().catch(() => null);
    const T = S ? S.totals : null;
    const html = `
    <section class="hero-band"><div class="wrap hero-grid" style="padding:46px 20px 56px">
      <div>
        <span class="tag amber">Made with ❤️ in Tamale for UDS students</span>
        <h1 style="margin-top:16px;color:var(--green)">From fieldwork findings to real community action</h1>
        <p class="lead">The TTFPP App helps UDS students through the Third Trimester Field Practical Programme: surveys, analysis, reports and proposals. Then it gives the need each community ranks highest a public page, so people who want to help can see it, fund it and check how the money is used.</p>
        <div class="note" style="margin-top:18px;display:inline-flex">${ic("triangle-alert")}<span>Built independently by ${DEV}. Not an official UDS or TTFPP portal.</span></div>
        <div class="row flexwrap" style="gap:12px;margin-top:22px"><a class="btn primary" href="#/projects">Explore the projects ${ic("arrow-right")}</a><a class="btn outline" href="#/about" id="toIndep">How we stay independent</a></div>
        ${T ? `<p class="small muted" style="margin-top:16px">${plural(T.projects, "project")} listed · ${plural(T.communities, "community", "communities")} · ${GHS(T.raised_pesewas)} given so far</p>` : ""}
      </div>
      <div class="collage">
        <span class="tag t1">${ic("sprout")} Built in Tamale</span>
        <div class="c1"><img src="${IMG.community}" alt=""></div>
        <div class="c2"><img src="${IMG.water}" alt=""></div>
        <div class="c3"><img src="${IMG.learn}" alt=""></div>
        <span class="tag t2">${ic("users")} Community first</span>
      </div>
    </div></section>
    <section class="band white"><div class="wrap">
      <div class="head"><h2>Why it exists</h2></div>
      <div class="cols-75" style="align-items:center">
        <div class="card" style="overflow:hidden"><div class="ph" style="height:320px"><img src="${IMG.hero}" alt=""></div></div>
        <div class="stack">
          <p style="font-size:20px;font-weight:600;line-height:1.4">Every year, TTFPP students spend weeks learning what their host communities need. Too often, the report is handed in and the need stays where it was.</p>
          <p class="muted">The TTFPP App was started by a UDS student to change that. It makes the fieldwork itself easier: surveys that work offline, a group's figures in one place, and help writing the report. And it carries the work one step further: a Level 200 group's costed proposal for its community's top need becomes a fundraiser anyone can support, with the money going straight to the group and every spending shown in public.</p>
          <p class="muted">It is built and run by ${DEV}, a software startup founded by a student at the University for Development Studies.</p>
        </div>
      </div>
    </div></section>
    <section class="band tint" id="indep"><div class="wrap">
      <div class="head"><h2>How we stay independent from UDS</h2><p>The university runs the programme. The TTFPP App is a tool students choose to use.</p></div>
      <div class="grid g2">
        <div class="card pad"><h3>What UDS and the TTFPP office handle</h3><ul class="dots muted" style="margin-top:12px">
          <li>The programme itself, its timetable and its rules</li><li>Placing students and groups in host communities</li><li>Field supervision, coordinators and assessment</li><li>Grades, credits and academic policy</li><li>Accepting and marking the reports</li></ul></div>
        <div class="card pad" style="border:2px solid var(--green);background:#f3faf4"><h3 style="color:var(--green)">What The TTFPP App does (independently)</h3><ul class="dots" style="margin-top:12px">
          <li>Gives students tools for their surveys, analysis and reports</li><li>Lists the projects groups propose with their communities</li><li>Takes donations through Paystack, paid straight to each group</li><li>Shows every spending a group records, in public</li><li>Takes no share of any donation</li></ul></div>
      </div>
    </div></section>
    <section class="band white"><div class="wrap">
      <div class="head"><h2>How a project gets here</h2><p>Three steps, each one visible.</p></div>
      <div class="grid g3">
        ${[
          ["1. Data from the field", "Students survey households, schools, health facilities, businesses and leaders. The figures in a proposal come from that data."],
          ["2. A need the community ranked", "Level 200 groups rank the community's problems with its people, weigh what the community already has, and write a proposal with a budget built from standard material prices."],
          ["3. An open spending record", "Gifts go to the group's own account. Each spending is recorded with its purpose and date, with photos and receipts, for anyone to see."],
        ]
          .map(([t, d], i) => `<div class="card pad rel"><span class="num-badge">0${i + 1}</span><h3 style="padding-right:40px">${t}</h3><p class="muted small" style="margin-top:8px">${d}</p></div>`)
          .join("")}
      </div>
    </div></section>
    <section class="band"><div class="wrap">
      <div class="head"><h2>Who's behind it</h2></div>
      <div class="card pad" style="max-width:760px;margin:0 auto;display:flex;gap:18px;align-items:flex-start">
        <span class="icon-box" style="width:52px;height:52px">${ic("sprout", "lg")}</span>
        <div><h3>${DEV}</h3><p class="muted" style="margin-top:6px">A one-person software startup in Tamale, founded by a UDS student. The founder designs, builds and runs The TTFPP App, with feedback from the students who use it.</p>
        <p class="small" style="margin-top:10px">Write to <a href="mailto:${CONTACT}">${CONTACT}</a></p></div>
      </div>
      <div class="card row wrap" style="max-width:760px;margin:20px auto 0;padding:12px 16px;justify-content:center;gap:14px;background:var(--sage);border-color:#cfe5d4">
        ${ic("users")}<span>Want to help as a course rep, builder, supplier or partner?</span><a class="btn primary sm" href="#/involved">Get involved ${ic("arrow-right", "sm")}</a>
      </div>
    </div></section>`;
    return {
      html,
      mount(root) {
        $("#toIndep", root).onclick = (e) => {
          e.preventDefault();
          $("#indep", root).scrollIntoView({ behavior: "smooth" });
        };
      },
    };
  }

  // ══ GET INVOLVED ═════════════════════════════════════════════════════
  const ROLES = [
    ["graduation-cap", "Course reps and student leads", "Help with student coordination", "Tell your class about the app, help groups set up, and pass on what students need from it.", "Course rep or student lead", "For UDS students"],
    ["hard-hat", "Engineers and builders", "Help groups cost and check their work", "Review a group's budget, advise on materials, or look over the work as it goes up.", "Engineer or builder", "Engineers and artisans"],
    ["wrench", "Local artisans and suppliers", "Supply and build near the communities", "Masons, carpenters, plumbers, electricians and material suppliers in the districts where groups work.", "Artisan or supplier", "Trades and suppliers"],
    ["handshake", "Organisations, alumni and diaspora", "Fund or adopt a project", "Match community donations, adopt a whole project, or support projects in a district you care about.", "Organisation, alumni or diaspora", "Organisations and diaspora"],
  ];
  async function involved() {
    const S = await site().catch(() => null);
    const T = S ? S.totals : { projects: 0, communities: 0, fundraisers: 0, donations: 0 };
    const html = `
    <section class="hero-band" style="overflow:hidden"><div class="wrap hero-grid" style="padding:46px 20px 56px">
      <div>
        <span class="tag">Help in other ways</span>
        <h1 style="margin-top:16px;color:var(--green);font-size:52px">Get involved beyond donations</h1>
        <p class="lead">Groups have the community's trust and a costed plan. What they often lack is someone who has built a classroom before, a supplier who delivers on time, or a partner who can fund the rest. That could be you.</p>
        <div class="row flexwrap" style="gap:12px;margin-top:22px"><a class="btn primary lg" href="#/involved" id="toRoles">See the ways to help ${ic("arrow-right")}</a><a class="btn outline lg" href="#/involved" id="toForm">Send us a message</a></div>
        <p class="small muted" style="margin-top:14px">${ic("check", "sm")} Volunteer, unpaid help · ${ic("check", "sm")} We reply by email</p>
      </div>
      <div class="green-panel" style="padding:24px"><div class="grid g2" style="gap:14px">
        ${[
          ["sprout", num(T.projects), "projects listed"],
          ["map-pin", num(T.communities), T.communities === 1 ? "community" : "communities"],
          ["hand-heart", num(T.fundraisers), T.fundraisers === 1 ? "fundraiser" : "fundraisers"],
          ["heart", num(T.donations), T.donations === 1 ? "donation" : "donations"],
        ]
          .map(([i, v, l], n) => `<div class="card pad" style="${n === 1 || n === 2 ? "background:var(--sage)" : ""}"><span style="color:var(--green)">${ic(i, "xl")}</span><div style="font-size:34px;font-weight:800;color:var(--green);margin-top:6px">${v}</div><div class="small muted">${l}</div></div>`)
          .join("")}
      </div></div>
    </div></section>
    <section class="band white" id="roles"><div class="wrap">
      <div class="head"><h2>Choose how you'd like to help</h2><p>Pick the one closest to you. It fills in the form below.</p></div>
      <div class="grid g2" style="max-width:940px;margin:0 auto">
        ${ROLES.map(([i, t, sub, d, role, chip]) => `<div class="card pad"><span style="color:var(--green)">${ic(i, "xl")}</span><h3 style="font-size:20px;margin-top:10px">${t}</h3><div style="font-weight:600;margin-top:4px">${sub}</div><p class="muted small" style="margin-top:6px">${d}</p><button class="btn ghost" data-role="${esc(role)}" style="margin-top:6px">I can help with this ${ic("arrow-right", "sm")}</button><div><span class="tag plain" style="margin-top:6px">${chip}</span></div></div>`).join("")}
      </div>
    </div></section>
    <section class="band" id="form"><div class="wrap">
      <div class="head"><h2>Tell us how you'd like to help</h2><p>Send your details and we will get back to you by email within 48 hours.</p></div>
      <div class="cols-75" style="max-width:940px;margin:0 auto">
        <form class="card pad" id="iForm" novalidate>
          <h3>Expression of interest</h3>
          <div class="field" style="margin-top:14px"><label for="iName">Full name</label><input class="input" id="iName" autocomplete="name" placeholder="e.g. Ama Boateng" required></div>
          <div class="field"><label for="iEmail">Email address</label><input class="input" id="iEmail" type="email" autocomplete="email" placeholder="you@example.com" required></div>
          <div class="field"><label for="iRole">How you'd like to help</label><select class="select input" id="iRole">${ROLES.map((r) => `<option>${esc(r[4])}</option>`).join("")}<option>Something else</option></select>
            <div class="pills" style="margin-top:8px">${ROLES.map((r) => `<button type="button" class="pill" data-pick="${esc(r[4])}" style="font-size:12px;padding:5px 10px">${esc(r[4])}</button>`).join("")}</div></div>
          <div class="field"><label for="iRegion">Where you are</label><select class="select input" id="iRegion">${["Northern", "Savannah", "North East", "Upper East", "Upper West", "Bono, Bono East or Ahafo", "Ashanti", "Greater Accra", "Another region of Ghana", "Outside Ghana"].map((r) => `<option>${r}</option>`).join("")}</select></div>
          <div class="field"><label for="iMsg">Tell us about yourself and how you'd like to help</label><textarea class="input" id="iMsg" rows="4" placeholder="Your background, skills, or a project you'd like to support"></textarea></div>
          <label class="chip-check" style="margin-top:12px"><input type="checkbox" id="iOk"> I'm happy for The TTFPP App to email me about this.</label>
          <button class="btn primary block lg" type="submit" style="margin-top:16px">Send</button>
        </form>
        <div class="card pad" style="background:var(--sage);border-color:#cfe5d4">
          <h3 style="color:var(--green)">What you can expect</h3>
          <ul class="checks" style="margin-top:12px">
            <li>${ic("receipt")}<div><b>An open spending record</b><div class="small muted">Every project you help shows what was spent, on what, and when.</div></div></li>
            <li>${ic("megaphone")}<div><b>Updates from the group</b><div class="small muted">Photos and progress posted by the students as the work goes on.</div></div></li>
            <li>${ic("users")}<div><b>Direct contact with the group</b><div class="small muted">We put you in touch with the students who know the community best.</div></div></li>
            <li>${ic("star")}<div><b>Thanks in public</b><div class="small muted">Donors appear on the project's supporters list, unless they give anonymously.</div></div></li>
          </ul>
          <p class="small muted" style="border-top:1px solid #cfe5d4;padding-top:12px;margin-top:12px">Questions? Write to <a href="mailto:${CONTACT}">${CONTACT}</a></p>
        </div>
      </div>
    </div></section>`;
    return {
      html,
      mount(root) {
        const go = (id) => $(id, root).scrollIntoView({ behavior: "smooth" });
        $("#toRoles", root).onclick = (e) => (e.preventDefault(), go("#roles"));
        $("#toForm", root).onclick = (e) => (e.preventDefault(), go("#form"));
        const pick = (role) => {
          $("#iRole", root).value = role;
          $$("[data-pick]", root).forEach((b) => b.classList.toggle("on", b.dataset.pick === role));
        };
        $$("[data-role]", root).forEach((b) => (b.onclick = () => (pick(b.dataset.role), go("#form"), setTimeout(() => $("#iName", root).focus(), 400))));
        $$("[data-pick]", root).forEach((b) => (b.onclick = () => pick(b.dataset.pick)));
        $("#iRole", root).onchange = (e) => pick(e.target.value);
        const form = $("#iForm", root);
        signupForm(
          form,
          () => ({ kind: "involved", name: $("#iName", root).value, email: $("#iEmail", root).value, role: $("#iRole", root).value, region: $("#iRegion", root).value, message: $("#iMsg", root).value }),
          "Thank you! We'll get back to you by email within 48 hours.",
        );
        const sub = form.onsubmit;
        form.onsubmit = (e) => {
          if (!$("#iOk", root).checked) {
            e.preventDefault();
            return toast("Tick the box so we can email you back.");
          }
          return sub(e);
        };
      },
    };
  }

  // ══ DOWNLOAD ═════════════════════════════════════════════════════════
  const GUIDES = {
    setup: [
      "Setting up your group",
      [
        "Install The TTFPP App and create your account with your email.",
        "Choose your level, campus and faculty, and enter your group number.",
        "Your group's community is filled in from the group. Teammates who join the same group number see the same data.",
        "Verify your phone number when asked, so your group can reach you.",
      ],
    ],
    offline: [
      "Filling surveys without a connection",
      [
        "Open Surveys and choose the survey (households, schools, health facilities, businesses or the chief).",
        "Fill it in as you talk. You can do this with no data or Wi-Fi.",
        "The app keeps every survey on your phone and sends it as soon as you're back online.",
        "A survey the server can't accept stays on your phone, marked, so nothing is lost silently.",
      ],
    ],
    report: [
      "Building and exporting your report",
      [
        "When your group's surveys are in, open Reports.",
        "Each section is written from your group's own data. A section is generated once for the whole group.",
        "Read and edit the text, add your photos and front matter.",
        "Export the report to share and print. Level 200 groups also write their proposal and budget here.",
      ],
    ],
  };
  async function download() {
    const S = await site().catch(() => null);
    const st = (S && S.settings) || {};
    const html = `
    <section class="hero-band"><div class="wrap hero-grid" style="padding:46px 20px 60px">
      <div>
        <span class="eyebrow">For UDS students on the TTFPP</span>
        <h1 style="margin-top:16px">Fieldwork made simple: get The TTFPP App</h1>
        <p class="lead">Made for UDS Level 100 and Level 200 students and course reps on the Third Trimester Field Practical Programme. Fill your surveys offline, follow your group's progress, see your community's figures and build your report.</p>
        <div class="row flexwrap" style="gap:12px;margin-top:24px">
          <button class="btn lg" style="background:#111;color:#fff" data-dl="play">${ic("play")} <span style="text-align:left;line-height:1.1"><span class="xs" style="display:block;font-weight:500;opacity:.8">GET IT ON</span>Google Play</span></button>
          <button class="btn primary lg" data-dl="apk">${ic("download")} <span style="text-align:left;line-height:1.1">Download for Android<span class="xs" style="display:block;font-weight:500;opacity:.85">${st.app_version ? `Version ${esc(st.app_version)} · ` : ""}APK file</span></span></button>
        </div>
        ${!st.apk_url && !st.play_url ? `<p class="small muted" style="margin-top:10px">${ic("clock", "sm")} The download is coming soon. Check back here, or ask your course rep.</p>` : ""}
        <div style="border-top:1px solid var(--line);margin-top:26px;padding-top:18px" class="grid g2">
          <span class="small">${ic("check", "sm")} For Android phones</span><span class="small">${ic("check", "sm")} Surveys work offline</span>
          <span class="small">${ic("check", "sm")} Your group works together</span><span class="small">${ic("check", "sm")} Your data stays with your group</span>
        </div>
      </div>
      <div class="row" style="justify-content:center;gap:18px">${phoneMock("home")}<div style="margin-top:50px">${phoneMock("impact")}</div></div>
    </div></section>
    <section class="band white"><div class="wrap">
      <div class="head"><h2>Built for the realities of fieldwork</h2><p>Tools for surveying in the community and working as a group.</p></div>
      <div class="grid g2">
        ${[
          ["wifi-off", "Surveys without a connection", "Fill in household, school, health facility, business and chief surveys with no data. They send by themselves when you're back online."],
          ["users", "Your whole group, in step", "See who has done what, what's left this week and how far the group has come, from week one to the end."],
          ["file-text", "Help with your report", "Report sections are written from your group's own survey data, then you read, edit and export them."],
          ["hand-heart", "From proposal to project", "With the community's agreement, a Level 200 proposal becomes a public project people can support, with the money going straight to your group."],
        ]
          .map(([i, t, d]) => `<div class="card pad row" style="align-items:flex-start;gap:18px"><span style="color:var(--green)">${ic(i, "xl")}</span><div><h3>${t}</h3><p class="muted small" style="margin-top:6px">${d}</p></div></div>`)
          .join("")}
      </div>
    </div></section>
    <section class="band tint"><div class="wrap">
      <div class="head"><h2>Get started in three steps</h2><p>Set up your group before you leave for the community.</p></div>
      <div class="grid g3">
        ${[
          ["smartphone", "1. Download and join your group", "Install the app, sign in, and enter your level, campus and group number (for example Level 100, Group 12)."],
          ["clipboard-list", "2. Fill your surveys in the field", "Record what you find in households, schools and health facilities. No data needed: it sends when you're back online."],
          ["file-text", "3. Build your report together", "When the data is in, generate and edit your report sections, then export the report for submission."],
        ]
          .map(([i, t, d], n) => `<div class="card pad rel"><span class="num-badge">0${n + 1}</span><span class="icon-box" style="width:54px;height:54px">${ic(i, "lg")}</span><h3 style="margin-top:14px">${t}</h3><p class="muted small" style="margin-top:6px">${d}</p></div>`)
          .join("")}
      </div>
    </div></section>
    <section class="band white"><div class="wrap">
      <div class="head"><h2>Quick guides</h2><p>Short, step-by-step help for the things students ask about most.</p></div>
      <div class="grid g3">
        ${[
          ["setup", IMG.community],
          ["offline", IMG.water],
          ["report", IMG.learn],
        ]
          .map(([k, img]) => `<button class="card" data-guide="${k}" style="overflow:hidden;text-align:left;padding:0;border:1px solid var(--line)"><div class="ph" style="height:160px"><img src="${img}" alt=""><div class="ph-icon" style="background:rgba(0,0,0,.25)">${ic("book-open")}</div></div><div style="padding:16px"><h3>${GUIDES[k][0]}</h3><div class="small muted" style="margin-top:4px">Guide · ${GUIDES[k][1].length} steps</div></div></button>`)
          .join("")}
      </div>
      <div class="card pad" style="margin-top:30px;background:var(--sage);border-color:#cfe5d4;display:grid;grid-template-columns:1.3fr 1fr;gap:20px;align-items:center">
        <div><h3 style="font-size:20px">Need help in the field?</h3><p class="muted small" style="margin-top:6px">Ask your course rep first, they know the app. Or email us and we'll help you sort it out.</p><a class="btn primary" style="margin-top:12px" href="mailto:${CONTACT}?subject=Help%20with%20The%20TTFPP%20App">${ic("mail")} Email support</a></div>
        <div class="card pad grid g2" style="gap:8px"><span class="small">${ic("check", "sm")} Android phones</span><span class="small">${ic("check", "sm")} Works offline</span><span class="small">${ic("check", "sm")} Group data, shared</span><span class="small">${ic("check", "sm")} Level 100 and 200</span></div>
      </div>
    </div></section>`;
    return {
      html,
      mount(root) {
        $$("[data-dl]", root).forEach(
          (b) =>
            (b.onclick = () => {
              const link = b.dataset.dl === "play" ? st.play_url : st.apk_url;
              if (link) location.href = link;
              else toast(b.dataset.dl === "play" ? "The app isn't on Google Play yet. Coming soon." : "The download link is coming soon.");
            }),
        );
        $$("[data-guide]", root).forEach((b) => {
          const [t, steps] = GUIDES[b.dataset.guide];
          b.onclick = () => modal(t, `<ol style="margin:0;padding-left:20px;display:grid;gap:10px">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><p class="xs soft" style="margin-top:16px">Still stuck? Email <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>`);
        });
      },
    };
  }

  // ══ NOYA ═════════════════════════════════════════════════════════════
  async function noya() {
    const html = `
    <section class="hero-band"><div class="wrap hero-grid" style="padding:46px 20px 56px">
      <div>
        <span class="tag amber">${ic("star")} UPCOMING INITIATIVE · PRE-LAUNCH · NOT YET ACCEPTING DIRECT FUNDS</span>
        <h1 style="margin-top:16px">Meet Noya: building practical futures in Tamale</h1>
        <p class="lead">An upcoming partner initiative dedicated to supporting out-of-school and over-age learners in Tamale with functional English, practical numeracy, and hands-on vocational skills to build independent futures.</p>
        <div class="quote" style="margin-top:18px;font-style:normal">Noya is currently in its pre-launch and registration phase. We are not accepting donations or funds. Sign up below to get updates on our launch timeline.</div>
        <div class="row flexwrap" style="gap:16px;margin-top:22px"><a class="btn ghost" href="#/noya" id="toRoad">${ic("arrow-down", "sm")} View launch roadmap</a><a class="btn outline" href="#/noya" id="toNotify">Get launch notifications ${ic("mail", "sm")}</a></div>
        <p class="xs soft" style="margin-top:16px">Location: Tamale, Northern Region · Partner initiative</p>
      </div>
      <div class="card" style="overflow:hidden;border-radius:18px"><div class="ph" style="height:400px"><img src="${IMG.learn}" alt=""></div></div>
    </div></section>
    <section class="band white"><div class="wrap">
      <div class="head"><h2>The challenge we are preparing to address</h2><p>Understanding the educational gaps facing out-of-school and over-age youth in Tamale.</p></div>
      <div class="card pad" style="display:grid;grid-template-columns:1.2fr 1fr;gap:26px">
        <div class="stack" style="font-size:16px"><p>In Tamale and rural Northern Ghana, hundreds of children remain out of school, while many over-age learners spend years without acquiring basic literacy or arithmetic. Traditional classrooms often fail to accommodate youth who missed early schooling, leaving them without functional tools for life.</p>
        <p>Noya was conceived to address this gap directly: by taking over-age and out-of-school youth out of formal classroom frustration and equipping them with accelerated practical learning, literacy, and vocational capabilities.</p></div>
        <div class="stack">
          ${[
            ["Over 35% out of school", "Children in under-resourced rural Tamale peripheries lack school access or functional attendance."],
            ["Over-age learner deficit", "Youth aged 12–16 stuck in lower primary grades with no age-appropriate learning pathway."],
            ["Zero vocational prep", "Youth entering the informal labour market without basic reading, numeracy, or trade skills."],
          ]
            .map(([t, d]) => `<div class="card flat" style="padding:14px 16px;background:#f7faf8"><b>${t}</b><div class="small muted">${d}</div></div>`)
            .join("")}
        </div>
      </div>
    </div></section>
    <section class="band tint"><div class="wrap">
      <div class="head"><h2>How the Noya model works</h2><p>An accelerated, practical three-pillar approach designed for over-age and out-of-school youth.</p></div>
      <div class="grid g3">
        ${[
          [["book-open", "message-circle"], "Functional English & literacy", "Accelerated remedial reading, phonics, and communication centred on practical daily use, commercial interaction, and basic trade documentation.", "Reading, writing, and conversational confidence."],
          [["calculator", "ruler"], "Practical numeracy", "Practical arithmetic, financial literacy, measurement, inventory maths, and budgeting relevant to micro-enterprises and artisan trades.", "Everyday calculation and trade finance."],
          [["wrench", "scissors", "pencil"], "Hands-on vocational skills", "Direct apprenticeship-style modules in tailoring, carpentry, electronics, solar installation, and local trades, equipped with safety and tools.", "Tangible livelihood skills."],
        ]
          .map(([icons, t, d, f]) => `<div class="card pad"><div class="row" style="color:var(--green);gap:12px">${icons.map((x) => ic(x, "xl")).join("")}</div><h3 style="margin-top:14px">${t}</h3><p class="muted small" style="margin-top:6px">${d}</p><p class="small soft" style="border-top:1px solid var(--line);margin-top:14px;padding-top:12px">${f}</p></div>`)
          .join("")}
      </div>
    </div></section>
    <section class="band white" id="road"><div class="wrap">
      <div class="head"><h2>Launch roadmap</h2><p>Tracking our preparatory milestones before opening the first pilot cohort.</p></div>
      <div class="grid g3">
        ${[
          ["Phase 1: Registration & safeguarding (current)", "In progress", "amber", ["Finalising NGO legal registration in Tamale", "Establishing child safeguarding policies", "Vetting local learning space and volunteer instructors"]],
          ["Phase 2: Pilot cohort curriculum", "Scheduled Q2 2027", "plain", ["Designing accelerated English & maths modules", "Procuring vocational toolkits for 25 pilot youth", "Developing local community leader partnerships"]],
          ["Phase 3: Separate public ledger & launch", "Scheduled Q4 2027", "plain", ["Setting up a dedicated, ring-fenced transparent ledger", "Launching the Tamale learning centre", "Welcoming the first cohort of 25 youth"]],
        ]
          .map(([t, s, tone, items]) => `<div class="card pad"><div class="row between" style="align-items:flex-start;gap:10px"><h3>${t}</h3><span class="tag ${tone}">${s}</span></div><ul class="dots small" style="margin-top:12px">${items.map((i) => `<li>${i}</li>`).join("")}</ul></div>`)
          .join("")}
      </div>
    </div></section>
    <section class="band" id="notify"><div class="wrap">
      <div class="card pad" style="background:#f0f7f1;border-color:#cfe5d4;display:grid;grid-template-columns:1fr 1fr;gap:28px;align-items:center;padding:30px">
        <div><span class="tag">LAUNCH UPDATES</span><h2 style="font-size:30px;margin-top:12px">Get notified when Noya launches</h2><p class="muted" style="margin-top:10px">Noya is not yet accepting donations or direct funding. Join our launch interest list to receive curriculum updates, progress reports, and notification when our first pilot cohort opens.</p></div>
        <form id="nForm" novalidate>
          <div class="grid g2" style="gap:10px"><input class="input" id="nName" placeholder="Enter full name…" autocomplete="name" aria-label="Full name"><input class="input" id="nEmail" type="email" placeholder="Enter email address…" autocomplete="email" aria-label="Email"></div>
          <label class="chip-check" style="margin-top:12px"><input type="checkbox" id="nOk" checked> Notify me when Noya officially registers and launches</label>
          <button class="btn primary block" type="submit" style="margin-top:14px">${ic("mail")} Keep me updated</button>
          <p class="xs soft" style="margin-top:8px">${ic("check", "sm")} Free updates · no donation requests until Noya is officially registered.</p>
        </form>
      </div>
    </div></section>`;
    return {
      html,
      mount(root) {
        $("#toRoad", root).onclick = (e) => (e.preventDefault(), $("#road", root).scrollIntoView({ behavior: "smooth" }));
        $("#toNotify", root).onclick = (e) => (e.preventDefault(), $("#notify", root).scrollIntoView({ behavior: "smooth" }), setTimeout(() => $("#nName", root).focus(), 400));
        const form = $("#nForm", root);
        signupForm(form, () => ({ kind: "noya", name: $("#nName", root).value, email: $("#nEmail", root).value }), "You're on the Noya launch list. Thank you!");
        const sub = form.onsubmit;
        form.onsubmit = (e) => {
          if (!$("#nOk", root).checked) {
            e.preventDefault();
            return toast("Tick the box to join the launch list.");
          }
          return sub(e);
        };
      },
    };
  }

  // ══ FAQ ══════════════════════════════════════════════════════════════
  const faqState = { cat: "All", q: "" };
  async function faq() {
    const all = FAQS();
    const cats = ["All", ...new Set(all.map((f) => f.c))];
    const list = () => all.filter((f) => (faqState.cat === "All" || f.c === faqState.cat) && (!faqState.q || (f.q + " " + f.a).toLowerCase().includes(faqState.q.toLowerCase())));
    const html = `
    <section class="hero-band"><div class="wrap center" style="padding:46px 20px 40px">
      <h1 style="font-size:40px;font-weight:800">Frequently asked questions and policies</h1>
      <p class="lead" style="max-width:640px;margin:12px auto 0">Straight answers about the platform, where donations go, how projects are chosen and how to reach us.</p>
      <div class="search" style="max-width:500px;margin:22px auto 0">${ic("search")}<input class="input" id="fq" placeholder="Search questions or policies…" value="${esc(faqState.q)}" aria-label="Search questions"></div>
    </div></section>
    <section style="padding:30px 0 50px"><div class="wrap" style="max-width:900px">
      <div class="pills" style="justify-content:center;margin-bottom:24px" id="fCats">${cats.map((c) => `<button class="pill ${faqState.cat === c ? "on" : ""}" data-c="${esc(c)}">${c === "All" ? `All questions (${all.length})` : esc(c)}</button>`).join("")}</div>
      <div id="fList">${faqHtml(list(), true)}</div>
    </div></section>
    <section class="band tint"><div class="wrap" style="max-width:960px">
      <div class="head"><h2>Policies</h2><p>What we collect, the rules for using the app, and how to leave.</p></div>
      <div class="grid g3">
        ${[
          ["shield", "Privacy Policy", "What the app and this site collect, why, who sees it and how long it's kept.", ASSET + "privacy/", "Read the Privacy Policy"],
          ["file-text", "Terms of Service", "The rules for using the app, payments, donations and refunds.", ASSET + "terms/", "Read the Terms"],
          ["user-x", "Delete your account", "How to delete your account, in the app or by email, and what happens to your data.", ASSET + "delete-account/", "Delete an account"],
        ]
          .map(([i, t, d, h, l]) => `<div class="card pad"><span style="color:var(--green)">${ic(i, "xl")}</span><h3 style="margin-top:12px">${t}</h3><p class="muted small" style="margin-top:6px">${d}</p><a class="btn ghost" style="margin-top:8px" href="${h}">${l} ${ic("arrow-right", "sm")}</a></div>`)
          .join("")}
      </div>
    </div></section>
    <section class="band white"><div class="wrap" style="max-width:960px">
      <div class="head"><h2>Need help? Get in touch</h2><p>We're a small team, and every message is read.</p></div>
      <div class="card pad grid g2" style="text-align:center">
        <div><span style="color:var(--green)">${ic("mail", "xl")}</span><h3 style="margin-top:8px">Email</h3><p style="font-weight:600;margin-top:4px">${CONTACT}</p><p class="small muted" style="margin-top:4px">Questions about a project, a donation, the app or your data.</p><a class="btn outline sm" style="margin-top:10px" href="mailto:${CONTACT}">Send an email ${ic("mail", "sm")}</a></div>
        <div style="border-left:1px solid var(--line)"><span style="color:var(--green)">${ic("building-2", "xl")}</span><h3 style="margin-top:8px">${DEV}</h3><p style="font-weight:600;margin-top:4px">Tamale, Northern Region, Ghana</p><p class="small muted" style="margin-top:4px">Students: your course rep can help with most app questions in the field.</p></div>
      </div>
    </div></section>`;
    return {
      html,
      mount(root) {
        const refresh = () => (($("#fList", root).innerHTML = faqHtml(list(), true)), bindFaq(root));
        $("#fq", root).oninput = (e) => ((faqState.q = e.target.value), refresh());
        $$("#fCats .pill", root).forEach((b) => (b.onclick = () => ((faqState.cat = b.dataset.c), $$("#fCats .pill", root).forEach((x) => x.classList.toggle("on", x === b)), refresh())));
        bindFaq(root);
        // Keyboard: Enter/Space already toggle (buttons).
      },
    };
  }

  // ── router ───────────────────────────────────────────────────────────
  const PAGES = { "": home, what: home, projects, project: projectPage, give: givePage, receipt: receiptPage, transparency, stories, about, involved, download, noya, faq };
  let seq = 0;
  const PAGE_TITLE = document.title;
  async function render() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [r, ...rest] = raw.split("/");
    const arg = rest.join("/");
    const fn = PAGES[r] || home;
    const root = $("#app");
    const n = ++seq;
    highlight(r);
    root.innerHTML = `<div class="loading">Loading…</div>`;
    let view;
    try {
      view = await fn(decodeURIComponent(arg));
    } catch (e) {
      view = { html: errorView((e && e.message) || undefined) };
    }
    if (n !== seq) return;
    root.innerHTML = `<div class="fade">${view.html}</div>`;
    if (view.mount) view.mount(root);
    // A section on its own page keeps that page's title (the one search engines show).
    if (r === (window.SITE_START || "") && !arg) document.title = PAGE_TITLE;
    else document.title = (r && r !== "what" ? (NAV.find(([k]) => k === r) || [, { project: "Project", give: "Donate", receipt: "Receipt", noya: "Noya", faq: "FAQ" }[r] || ""])[1] + " · " : "") + "The TTFPP App";
    const anchor = r === "what" ? "what" : r === "transparency" && arg === "ledger" ? "ledger" : null;
    if (anchor) setTimeout(() => $("#" + anchor)?.scrollIntoView({ behavior: "smooth" }), 60);
    else window.scrollTo(0, 0);
  }

  // Search engines: once the app's store links are set (Admin → Website), describe the app with them.
  const appSchema = () =>
    site()
      .then((S) => {
        const st = (S && S.settings) || {};
        const links = [st.play_url, st.apk_url].filter(Boolean);
        if (!links.length || document.getElementById("appSchema")) return;
        const el = document.createElement("script");
        el.type = "application/ld+json";
        el.id = "appSchema";
        el.textContent = JSON.stringify({
          "@context": "https://schema.org",
          "@type": "MobileApplication",
          name: "The TTFPP App",
          alternateName: ["TTFPP App", "TTFPP Companion"],
          operatingSystem: "Android",
          applicationCategory: "EducationalApplication",
          description: "The app for UDS students on the Third Trimester Field Practical Programme (TTFPP): offline surveys, group progress, analysis and reports.",
          downloadUrl: links[0],
          installUrl: st.play_url || links[0],
          ...(st.app_version ? { softwareVersion: st.app_version } : {}),
          offers: { "@type": "Offer", price: "0", priceCurrency: "GHS" },
          publisher: { "@type": "Organization", name: "Natrix Technologies" },
        });
        document.head.appendChild(el);
      })
      .catch(() => {});

  // On the donation page (/give/?p=…), Paystack's return and shared links.
  const start = () => {
    shell();
    const q = new URLSearchParams(location.search);
    const p = q.get("p");
    const ref = q.get("reference") || q.get("trxref");
    if (ref) {
      history.replaceState(null, "", location.pathname + "?p=" + encodeURIComponent(p || "") + "#/receipt/" + new URLSearchParams({ reference: ref, p: p || "" }).toString());
    } else if (p && !location.hash) {
      history.replaceState(null, "", location.pathname + "?p=" + encodeURIComponent(p) + "#/project/" + encodeURIComponent(p));
    } else if (window.SITE_START && !location.hash) {
      // A section's own page (/projects/, /faq/ …): open that section.
      history.replaceState(null, "", location.pathname + location.search + "#/" + window.SITE_START);
    }
    appSchema();
    window.addEventListener("hashchange", render);
    render();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();

/* TTFPP Impact, the website of The TTFPP App: one page, views switched by
   the address hash. Every figure comes live from the app's database through
   the explore-donate function; nothing here is sample data. The words,
   pictures and order of sections can be changed by the admins in the app
   (Admin → Website → Site content), which the site reads as `content`. */
(() => {
  "use strict";
  const FN = "https://xebnxvihvzaeiazhgeke.supabase.co/functions/v1/explore-donate";
  const STORAGE = "https://xebnxvihvzaeiazhgeke.supabase.co/storage/v1/object/public/explore/";
  const ASSET = window.SITE_ASSET || "";
  const CONTACT = "natrixtechnologies@gmail.com";
  const DEV = "Natrix Technologies";
  const BRAND = "TTFPP Impact";
  const ROOT = new URL(ASSET || "./", location.href).href; // the site's folder
  const GIVE = ROOT + "give/"; // Paystack only returns to this page
  const IMG = {
    hero: ASSET + "img/impact-hero.jpg",
    community: ASSET + "img/impact-community.jpg",
    water: ASSET + "img/impact-water.jpg",
    learn: ASSET + "img/impact-learn.jpg",
  };
  const SHOT = (n) => `${ASSET}img/screens/${n}.PNG`;
  const BADGE = { play: ASSET + "img/badges/google-play.png", apple: ASSET + "img/badges/app-store.svg" };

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
  const initials = (name) =>
    String(name || "?")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
  // *word* in an admin's title is shown in gold.
  const titleHtml = (t) => esc(t).replace(/\*([^*]+)\*/g, "<em>$1</em>");
  const paras = (t) =>
    String(t || "")
      .split(/\n{2,}/)
      .filter((x) => x.trim())
      .map((x) => `<p>${esc(x.trim())}</p>`)
      .join("");

  const CATS = {
    education: { label: "Education", icon: "graduation-cap", tone: "" },
    health: { label: "Health", icon: "heart-pulse", tone: "red" },
    water: { label: "Water", icon: "droplets", tone: "blue" },
    sanitation: { label: "Sanitation", icon: "recycle", tone: "blue" },
    agriculture: { label: "Agriculture", icon: "wheat", tone: "amber" },
    roads: { label: "Roads & bridges", icon: "construction", tone: "amber" },
    energy: { label: "Energy", icon: "sun", tone: "amber" },
    livelihoods: { label: "Livelihoods", icon: "store", tone: "clay" },
    other: { label: "Community", icon: "sprout", tone: "" },
  };
  const cat = (k) => CATS[k] || CATS.other;
  // A project's stage: where the work itself is (separate from the money).
  const STAGE = { planned: "Planned", ongoing: "Work under way", completed: "Completed" };
  const STAGE_HELP = {
    planned: "Planned: the group and the community have agreed on the project and costed it. Work starts once the money or materials are in.",
    ongoing: "Work under way: building or setup has started in the community.",
    completed: "Completed: finished and handed over to the community.",
  };
  const stageTag = (p) => `<span class="tag plain stage-tag" title="${esc(STAGE_HELP[p.stage] || STAGE_HELP.planned)}">${ic("info", "sm")} Stage: ${esc(STAGE[p.stage] || "Planned")}</span>`;
  const who = (p) => [p.level || null, p.group_number ? `Group ${p.group_number}` : null].filter(Boolean).join(" · ");
  const status = (p) => (p.stage === "completed" ? "completed" : p.fundraiser && p.goal_pesewas && p.raised_pesewas >= p.goal_pesewas ? "funded" : p.fundraiser ? "raising" : "listed");
  // A fundraiser's end date, in words.
  const endsTxt = (p) => {
    if (!p.ends_on || !p.fundraiser) return "";
    const end = new Date(p.ends_on + "T23:59:59Z");
    const d = end.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    if (!p.accepting && end < new Date()) return `Ended ${d}`;
    const n = Math.max(0, Math.floor((end - Date.now()) / 86400000));
    return n === 0 ? "Last day today" : `${n} day${n === 1 ? "" : "s"} left · ends ${d}`;
  };
  const coverOf = (p) => p.cover_path || (p.photos || [])[0] || (p.media || []).find((m) => m.kind === "image")?.path || null;

  const photo = (path, category, cls = "", label = "", extra = "") =>
    `<div class="ph ${cls}">${path ? `<img src="${esc(url(path))}" alt="" loading="lazy">` : `<div class="ph-icon">${ic(cat(category).icon)}</div>`}${label ? `<div class="ph-label">${esc(label)}</div>` : ""}${extra}</div>`;

  // ── data ─────────────────────────────────────────────────────────────
  let CMS = {};
  let sitePromise = null;
  const site = (fresh = false) => {
    if (!sitePromise || fresh)
      sitePromise = call({ action: "site" }).then((r) => {
        if (!r || !r.success) return Promise.reject(r);
        CMS = r.content || {};
        return r;
      });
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

  // ── what the admins wrote (site content) ─────────────────────────────
  const pageCms = (pg) => (CMS.pages && CMS.pages[pg]) || {};
  // A picture: an upload in the explore bucket, a web address, or one of the site's own.
  const imgSrc = (v, fallback) => (!v ? fallback : /^https?:/.test(v) ? v : v.startsWith("builtin:") ? IMG[v.slice(8)] || fallback : url(v));
  const heroOf = (pg, d) => {
    const h = pageCms(pg).hero || {};
    return { kicker: h.kicker ?? d.kicker, title: h.title || d.title, text: h.text || d.text, image: imgSrc(h.image, d.image) };
  };
  const customHtml = (c, i) =>
    `<section class="band ${i % 2 ? "white" : "mint"} custom-sec"><div class="wrap">
      <div class="${c.image ? "cols-55" : ""}">
        ${c.image ? `<div class="ph"><img src="${esc(imgSrc(c.image))}" alt="" loading="lazy"></div>` : ""}
        <div class="head" style="margin-bottom:0">${c.kicker ? `<span class="kicker">${esc(c.kicker)}</span>` : ""}<h2>${titleHtml(c.title || "")}</h2>
          <div class="muted" style="margin-top:12px;font-size:16.5px;display:grid;gap:10px">${paras(c.text)}</div>
          ${c.button_label && c.button_url ? `<a class="btn primary lg" style="margin-top:22px" href="${esc(c.button_url)}">${esc(c.button_label)} ${ic("arrow-right")}</a>` : ""}</div>
      </div></div></section>`;
  // A page's sections, in the admins' order, without the hidden ones, with theirs added.
  const arrange = (pg, parts) => {
    const c = pageCms(pg);
    const hidden = new Set(c.hidden || []);
    const custom = (CMS.custom || []).filter((x) => x.page === pg && !x.hidden && x.id);
    const all = [...Object.keys(parts), ...custom.map((x) => "custom:" + x.id)];
    const order = (c.order || []).filter((k) => all.includes(k));
    return [...order, ...all.filter((k) => !order.includes(k))]
      .filter((k) => !hidden.has(k))
      .map((k, i) => (k.startsWith("custom:") ? customHtml(custom.find((x) => "custom:" + x.id === k), i) : parts[k] || ""))
      .join("");
  };
  const heroHtml = (h, { actions = "", side = "", cls = "", stats = "", slides = null } = {}) =>
    `<section class="hero ${cls}">
      <div class="bg ${slides ? "slides" : ""}">${slides ? slides.map((s, i) => `<img src="${esc(s)}" alt="" class="${i === 0 ? "on" : ""}">`).join("") : `<img src="${esc(h.image)}" alt="">`}</div>
      <div class="wrap ${side ? "hero-grid" : ""}">
        <div class="hero-copy fade">
          ${h.kicker ? `<span class="kicker">${esc(h.kicker)}</span>` : ""}
          <h1 style="${h.kicker ? "margin-top:16px" : ""}">${titleHtml(h.title)}</h1>
          ${h.text ? `<p class="lead">${esc(h.text)}</p>` : ""}
          ${actions ? `<div class="hero-actions">${actions}</div>` : ""}
          ${stats ? `<div class="hero-stats">${stats}</div>` : ""}
        </div>
        ${side ? `<div class="hide-sm">${side}</div>` : ""}
      </div>
      ${slides && slides.length > 1 ? `<div class="wrap" style="position:absolute;left:0;right:0;bottom:0;height:0"><div class="dots-nav">${slides.map((_, i) => `<button class="${i === 0 ? "on" : ""}" data-slide-dot="${i}" aria-label="Picture ${i + 1}"></button>`).join("")}</div></div>` : ""}
    </section>`;
  // A figure that counts up when it comes into view.
  const count = (v, fmt = "num") => `<b data-count="${Number(v) || 0}" data-fmt="${fmt}">${fmt === "ghs" ? GHS(v) : fmt === "ghsc" ? GHSc(v) : fmt === "pct" ? `${v}%` : num(v)}</b>`;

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
    ["projects", "Explore projects"],
    ["about", "About"],
    ["involved", "Get involved"],
    ["download", "Download"],
  ];
  const TITLES = { "": "Home", projects: "Projects", project: "Project", give: "Donate", receipt: "Receipt", transparency: "Transparency", stories: "Field stories", about: "About", involved: "Get involved", download: "Download", faq: "FAQ" };
  const setSolid = () => $("#top").classList.toggle("solid", window.scrollY > 30 || $("#drawer").classList.contains("open"));
  const shell = () => {
    $("#nav").innerHTML = NAV.map(([r, l]) => `<a href="#/${r}" data-r="${r}">${l}</a>`).join("");
    $("#drawer").innerHTML = [["", "Home"], ...NAV, ["transparency", "Transparency"], ["stories", "Field stories"], ["faq", "FAQ & contact"]].map(([r, l]) => `<a href="#/${r}" data-r="${r}">${l}</a>`).join("");
    const links = (list) => list.map(([h, l]) => `<a href="${h}">${l}</a>`).join("");
    $("#footExplore").innerHTML = links([
      ["#/projects", "Community projects"],
      ["#/map", "Communities map"],
      ["#/transparency", "Spending record"],
      ["#/stories", "Field stories"],
    ]);
    $("#footOrg").innerHTML = links([
      ["#/about", "About us"],
      ["#/involved", "Get involved"],
      ["#/download", "Download the app"],
      ["#/faq", "FAQ & contact"],
    ]);
    $("#footLegal").innerHTML = links([
      [ASSET + "privacy/", "Privacy Policy"],
      [ASSET + "terms/", "Terms of Service"],
      [ASSET + "delete-account/", "Delete an account"],
      [`mailto:${CONTACT}`, CONTACT],
    ]);
    $("#year").textContent = new Date().getFullYear();
    $("#menuBtn").onclick = () => ($("#drawer").classList.toggle("open"), setSolid());
    window.addEventListener("scroll", setSolid, { passive: true });
    $("#modal").onclick = (e) => {
      if (e.target.id === "modal" || e.target.closest(".x")) closeModal();
    };
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
      const c = e.target.closest && e.target.closest(".pcard[data-href]");
      if (c && e.key === "Enter" && e.target === c) location.hash = c.dataset.href;
    });
    // A project card opens its project, wherever on it you tap (its buttons do their own thing).
    document.addEventListener("click", (e) => {
      const c = e.target.closest(".pcard[data-href]");
      if (c && !e.target.closest("a, button")) location.hash = c.dataset.href;
    });
  };
  const highlight = (r) => {
    const key = r === "project" || r === "give" ? "projects" : r;
    $$("#nav a, #drawer a").forEach((a) => a.classList.toggle("on", a.dataset.r === key));
    $("#drawer").classList.remove("open");
    setSolid();
  };

  // Count-ups, growing bars and the donut, when they come into view.
  const animate = (root) => {
    const fmt = (v, f) => (f === "ghs" ? GHS(v) : f === "ghsc" ? GHSc(v) : f === "pct" ? `${Math.round(v)}%` : num(Math.round(v)));
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const run = (el) => {
      if (el.dataset.count != null) {
        const to = Number(el.dataset.count), f = el.dataset.fmt, t0 = performance.now(), dur = 1300;
        if (still || !to) return (el.textContent = fmt(to, f));
        const step = (t) => {
          const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
          el.textContent = fmt(f === "num" || f === "pct" ? Math.round(to * e) : Math.round((to * e) / 100) * 100, f);
          if (k < 1) requestAnimationFrame(step);
          else el.textContent = fmt(to, f);
        };
        requestAnimationFrame(step);
      }
      if (el.dataset.dash) el.setAttribute("stroke-dasharray", el.dataset.dash);
      if (el.dataset.h) el.style.height = el.dataset.h;
      if (el.classList.contains("reveal")) el.classList.add("in");
    };
    const els = $$("[data-count], [data-dash], [data-h], .reveal", root);
    if (!("IntersectionObserver" in window)) return els.forEach(run);
    const io = new IntersectionObserver(
      (xs) =>
        xs.forEach((x) => {
          if (!x.isIntersecting) return;
          io.unobserve(x.target);
          run(x.target);
        }),
      { threshold: 0.2 },
    );
    els.forEach((el) => {
      if (el.dataset.count != null && !still) el.textContent = fmt(0, el.dataset.fmt);
      io.observe(el);
    });
  };

  // Shared bits ─────────────────────────────────────────────────────────
  const projectCard = (p) => {
    const c = cat(p.category);
    const funding = p.fundraiser && p.goal_pesewas && !p.proposal;
    return `<article class="card pcard" data-href="#/project/${p.id}" tabindex="0" role="link" aria-label="${esc(p.title)}">
      ${photo(coverOf(p), p.category, "", "", `<span class="tag ${c.tone} badge">${ic(c.icon)} ${esc(c.label)}</span>`)}
      <div class="body">
        <div class="meta">${ic("map-pin")}<span>${esc(p.community || "Community")}${who(p) ? " · " + esc(who(p)) : ""}</span></div>
        <h3>${esc(p.title)}</h3>
        <p class="sum">${esc(p.summary || "")}</p>
        ${
          funding
            ? `<div><div class="progress"><i style="width:${pct(p)}%"></i></div>
               <div class="money-row" style="margin-top:7px"><span><b>${GHS(p.raised_pesewas)}</b> of ${GHS(p.goal_pesewas)}</span><b style="color:var(--green)">${pct(p)}%</b></div>
               ${endsTxt(p) ? `<div class="xs soft" style="margin-top:4px">${ic("clock", "sm")} ${esc(endsTxt(p))}</div>` : ""}</div>`
            : p.proposal
              ? `<div class="money-row"><span>Costed at <b>${GHS(p.goal_pesewas || 0)}</b></span><span class="tag blue">${ic("file-text", "sm")} Proposal</span></div>`
              : `<div class="money-row">${stageTag(p)}<span>${p.level === "Level 100" ? "Level 100 project" : "Community project"}</span></div>`
        }
        <div class="actions">
          ${
            p.proposal
              ? `<a class="btn primary" href="#/project/${p.id}/proposal">${ic("file-text", "sm")} View full proposal</a>`
              : funding
                ? `<a class="btn ${p.accepting ? "gold" : "outline"}" href="#/give/${p.id}">${ic("heart", "sm")} Donate</a><a class="btn outline" href="#/project/${p.id}">View</a>`
                : `<a class="btn outline" href="#/project/${p.id}">${ic("arrow-right", "sm")} View project</a>`
          }
        </div>
      </div>
    </article>`;
  };
  const errorView = (msg = "We couldn't load this right now.") =>
    `<section class="hero short"><div class="bg"><img src="${IMG.hero}" alt=""></div><div class="wrap"><div class="hero-copy"><h1>Something went wrong</h1><p class="lead">${esc(msg)}</p><div class="hero-actions"><button class="btn white" onclick="location.reload()">Try again</button></div></div></div></section>`;
  const phone = (shot) => `<div class="phone"><div class="screen"><img src="${SHOT(shot)}" alt="The TTFPP App: ${esc(shot)} screen" loading="lazy"></div></div>`;
  const badges = (st, extra = "") =>
    `<div class="badges" ${extra}>
      <button class="store" data-dl="play" aria-label="Get it on Google Play"><img src="${BADGE.play}" alt="Get it on Google Play"></button>
      <button class="store soon" data-dl="apple" aria-label="Download on the App Store (coming soon)"><img src="${BADGE.apple}" alt="Download on the App Store"><span class="soon-tag">Coming soon</span></button>
    </div>`;
  const bindBadges = (root, st) =>
    $$("[data-dl]", root).forEach(
      (b) =>
        (b.onclick = () => {
          if (b.dataset.dl === "apple") return toast("The iPhone app is coming soon. For now, The TTFPP App is on Android.");
          const link = st.play_url || st.apk_url;
          if (link) location.href = link;
          else toast("The Android download is coming soon. Check back here.");
        }),
    );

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
  const homeState = { slide: 0, cat: "all", q: "", customGift: 10, customPeople: 50, about: "what", comm: "" };

  const cediView = (S) => {
    const slides = cediSlides(S.prices || {});
    const sl = slides[homeState.slide];
    const total = sl.custom ? homeState.customGift * homeState.customPeople : sl.gift * sl.people;
    const bullets = sl.custom ? sl.buys(total) : sl.bullets;
    return `<div class="pills" style="margin-bottom:22px" role="tablist">
        ${slides.map((x, i) => `<button class="pill ${i === homeState.slide ? "on" : ""}" data-slide="${i}" role="tab" aria-selected="${i === homeState.slide}">${esc(x.tab)}</button>`).join("")}
      </div>
      <div class="card slide-card fade">
        <div class="ph"><img src="${sl.img}" alt=""></div>
        <div>
          <span class="tag amber" style="align-self:flex-start">${sl.custom ? "Any amount adds up" : `If ${num(sl.people)} people give ${esc(sl.tab)}`}</span>
          <h3>${esc(sl.title)}</h3>
          <p class="muted">${esc(sl.body)}</p>
          ${
            sl.custom
              ? `<div class="row flexwrap" style="gap:12px"><div class="field" style="flex:1;min-width:140px"><label for="cg">Each person gives (GH₵)</label><input class="input" id="cg" inputmode="decimal" value="${homeState.customGift}"></div>
                 <div class="field" style="flex:1;min-width:140px;margin-top:0"><label for="cp">Number of people</label><input class="input" id="cp" inputmode="numeric" value="${homeState.customPeople}"></div></div>`
              : ""
          }
          <p style="font-weight:800">${cedi(total)} together buys about:</p>
          <ul class="checks">${bullets.map((b) => `<li>${ic("circle-check")}<span>${esc(b)}</span></li>`).join("") || "<li>Prices are loading.</li>"}</ul>
          <div class="row between" style="border-top:1px solid var(--line);padding-top:14px;margin-top:auto">
            <button class="btn ghost" data-slide="${(homeState.slide + slides.length - 1) % slides.length}">${ic("chevron-left")} Previous</button>
            <span class="xs soft hide-sm">Prices from the groups' budget templates</span>
            <button class="btn ghost" data-slide="${(homeState.slide + 1) % slides.length}">Next ${ic("chevron-right")}</button>
          </div>
        </div>
      </div>`;
  };

  const FAQS = () => [
    {
      c: "Independence",
      q: "Is this an official UDS or TTFPP website?",
      a: `No. ${BRAND} and The TTFPP App are built and run by ${DEV}, a software startup founded by a student at the University for Development Studies. They are not run, funded or endorsed by UDS or the TTFPP office. Your fieldwork, grades and supervision stay with the university.`,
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
    { c: "Checks", q: "What does “Stage: Planned” mean?", a: "It is where the work itself is. Planned: the group and the community have agreed on the project and costed it, and work starts once the money or materials are in. Work under way: building or setup has started. Completed: finished and handed over." },
    { c: "Donations", q: "Can I get a refund?", a: "Donations go straight to the group, so they can't be refunded, except for duplicate or mistaken charges reported within 14 days. Email us with your payment reference." },
    { c: "Donations", q: "Can I give without my name showing?", a: "Yes. Tick “Give anonymously” and the group and the public see “Anonymous”. Paystack still emails you a receipt." },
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

  // ── Communities on a map of Ghana ──
  const regionKey = (n) => String(n || "").toLowerCase().replace(/\s+region$/, "").trim();
  const GH_BOX = { w: -3.2604, e: 1.1993, s: 4.7369, n: 11.1749 };
  const hash = (s) => [...String(s)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const communities = (S) => {
    const G = window.GHANA;
    const by = {};
    for (const p of S.projects) {
      const name = (p.community || "").trim();
      if (!name) continue;
      const k = name.toLowerCase();
      const c = (by[k] = by[k] || { key: k, name, region: p.region, projects: [], given: 0, spent: 0, lat: null, lng: null });
      c.projects.push(p);
      c.given += p.raised_pesewas || 0;
      c.spent += p.spent_pesewas || 0;
      if (p.lat != null && p.lng != null && c.lat == null) {
        c.lat = Number(p.lat);
        c.lng = Number(p.lng);
      }
    }
    // On the map: the group's pin, else near the middle of the region.
    return Object.values(by).map((c) => {
      if (G && c.lat != null) {
        c.x = ((c.lng - GH_BOX.w) / (GH_BOX.e - GH_BOX.w)) * G.w;
        c.y = ((GH_BOX.n - c.lat) / (GH_BOX.n - GH_BOX.s)) * G.h;
      } else if (G) {
        const r = G.regions.find((g) => regionKey(g.name) === regionKey(c.region)) || G.regions.find((g) => g.name === "Northern");
        const h = hash(c.key);
        c.x = r.x + ((h % 41) - 20) * 1.4;
        c.y = r.y + (((h >> 6) % 41) - 20) * 1.4;
      }
      return c;
    });
  };
  const mapSvg = (list) => {
    const G = window.GHANA;
    if (!G) return "";
    const has = new Set(list.map((c) => regionKey(c.region)));
    return `<svg viewBox="-10 -10 ${G.w + 20} ${G.h + 20}" class="gh-map" role="img" aria-label="Map of Ghana with the communities that have projects">
      ${G.regions.map((g) => `<path d="${g.d}" class="rg ${has.has(regionKey(g.name)) ? "has" : ""}"/>`).join("")}
      ${G.regions.map((g) => `<text x="${g.x}" y="${g.y + 26}" class="rg-label">${esc(g.name)}</text>`).join("")}
      ${list
        .map(
          (c) => `<g class="pin ${homeState.comm === c.key ? "on" : ""}" data-comm="${esc(c.key)}" tabindex="0" role="button" aria-label="${esc(c.name)}: ${plural(c.projects.length, "project")}">
          <circle class="halo" cx="${c.x}" cy="${c.y}" r="9"/><circle class="dot" cx="${c.x}" cy="${c.y}" r="${homeState.comm === c.key ? 8 : 6.5}"/>
          ${homeState.comm === c.key ? `<text class="pin-label" x="${c.x + 11}" y="${c.y + 4}">${esc(c.name)}</text>` : ""}</g>`,
        )
        .join("")}
    </svg>`;
  };
  const excerpt = (t, n = 220) => {
    const s = String(t || "").replace(/\s+/g, " ").trim();
    return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s;
  };
  const commPanel = (list) => {
    const c = list.find((x) => x.key === homeState.comm);
    if (!c)
      return `<span class="kicker">${ic("map-pin", "sm")} Tap a pin</span>
        <h3 style="margin-top:12px">${list.length ? `${plural(list.length, "community", "communities")} with projects` : "No communities on the map yet"}</h3>
        <p class="muted" style="margin-top:8px">Each pin is a community where a TTFPP group lived and worked. Tap one to see the problem the community ranked first, the group's proposal for it, and what has happened since.</p>
        <div class="comm-list">${list.map((x) => `<button class="pill" data-comm="${esc(x.key)}">${esc(x.name)}</button>`).join("")}</div>`;
    return `<div class="row between"><span class="kicker">${ic("map-pin", "sm")} ${esc(c.region ? c.region + " Region" : "Community")}</span><button class="btn ghost sm" data-comm="">${ic("x", "sm")} All communities</button></div>
      <h3 style="margin-top:10px">${esc(c.name)}</h3>
      <div class="grid g3" style="gap:10px;margin-top:14px">
        <div class="mini"><b>${num(c.projects.length)}</b><span>${c.projects.length === 1 ? "project" : "projects"}</span></div>
        <div class="mini"><b>${GHSc(c.given)}</b><span>given</span></div>
        <div class="mini"><b>${GHSc(c.spent)}</b><span>spent</span></div>
      </div>
      ${c.projects
        .slice(0, 3)
        .map(
          (p) => `<div class="comm-proj">
          <div class="lbl p">${ic("triangle-alert", "sm")} The problem</div><p>${esc(excerpt(p.description || p.summary || "The need the community ranked highest.", 180))}</p>
          <div class="lbl s">${ic("file-text", "sm")} The proposal</div><p><b style="color:var(--ink)">${esc(p.title)}</b>${p.goal_pesewas ? ` · costed at ${GHS(p.goal_pesewas)}` : ""} · ${esc(who(p))}</p>
          <div class="lbl i">${ic("sprout", "sm")} The impact so far</div><p>${esc(STAGE[p.stage] || "Planned")}${p.goal_pesewas ? ` · ${pct(p)}% funded (${GHS(p.raised_pesewas)})` : ""}${p.spent_pesewas ? ` · ${GHS(p.spent_pesewas)} spent and recorded` : ""}</p>
          <a class="btn ghost sm" href="#/project/${p.id}">See the project ${ic("arrow-right", "sm")}</a>
        </div>`,
        )
        .join("")}`;
  };

  const ABOUT_TABS = () => {
    const a = CMS.home_about || {};
    const t = (k, d) => ({ title: (a[k] && a[k].title) || d.title, text: (a[k] && a[k].text) || d.text, image: imgSrc(a[k] && a[k].image, d.image) });
    return [
      ["what", "What is TTFPP?", t("what", { title: "A field programme in the heart of the community", text: "The Third Trimester Field Practical Programme (TTFPP) is the University for Development Studies' field programme. In the third trimester, Level 100 and Level 200 students live in a host community, survey its households, schools, health facilities and leaders, and write reports on what they find.\n\nLevel 100 groups profile the community. Level 200 groups see what has changed, rank its problems with its people and write a costed proposal for the most pressing one.", image: IMG.community })],
      ["problem", "The problem", t("problem", { title: "Documented, but not done", text: "Every year, students document what their communities need in careful, detailed reports. But documentation is not implementation. The report is handed in and marked, and the need stays where it was.\n\nThe people who could help rarely see these findings, and communities rarely see anything change after the students leave.", image: IMG.water })],
      ["solution", "The solution", t("solution", { title: "From the report to a project anyone can back", text: `The TTFPP App helps students do the fieldwork: surveys that work offline, the group's figures in one place, and help writing the report. ${BRAND} then turns a Level 200 group's costed proposal into a public project.\n\nAnyone can follow it, give to it by mobile money or card, and see every cedi the group spends, with photos and receipts.`, image: IMG.learn })],
    ];
  };

  async function home() {
    const S = await site();
    const T = S.totals;
    const st = S.settings || {};
    const featured = S.projects.find((p) => p.featured && coverOf(p) && p.fundraiser) || S.projects.find((p) => coverOf(p) && p.fundraiser) || S.projects[0];
    const cats = ["all", ...new Set(S.projects.map((p) => p.category))].slice(0, 7);
    const shown = () => {
      const q = (homeState.q || "").trim().toLowerCase();
      return S.projects.filter((p) => (homeState.cat === "all" || p.category === homeState.cat) && (!q || `${p.title} ${p.community || ""} ${p.summary || ""}`.toLowerCase().includes(q)));
    };
    const trackHtml = () => shown().map(projectCard).join("") || `<div class="card empty" style="grid-column:1/-1">${homeState.q ? "No projects match that search." : "No projects are listed yet."}</div>`;
    const comms = communities(S);
    const spent = T.spent_pesewas, held = Math.max(0, T.raised_pesewas - spent);
    const share = T.raised_pesewas ? Math.round((spent / T.raised_pesewas) * 100) : 0;
    const h = heroOf("home", {
      kicker: "",
      title: "Turn TTFPP fieldwork into *projects communities can see*",
      text: "Every year, UDS students live in communities across Ghana and study what they need most. Here, a group's findings become a community project anyone can follow and support, and every cedi spent is shown in public.",
      image: IMG.hero,
    });
    const aboutTab = () => {
      const tabs = ABOUT_TABS();
      const [, , a] = tabs.find(([k]) => k === homeState.about) || tabs[0];
      return `<div class="card about-box fade"><div class="ph"><img src="${esc(a.image)}" alt="" loading="lazy"></div><div class="txt"><h3>${esc(a.title)}</h3>${paras(a.text)}<a class="btn primary" style="align-self:flex-start;margin-top:6px" href="#/projects">See the projects ${ic("arrow-right")}</a></div></div>`;
    };
    const parts = {
      about: `<section class="band white" id="about"><div class="wrap">
        <div class="head"><span class="kicker">Why this exists</span><h2>${esc((CMS.home_about || {}).heading || "From fieldwork to community action")}</h2></div>
        <div class="pills" id="aboutTabs" style="margin-bottom:22px">${ABOUT_TABS().map(([k, l]) => `<button class="pill ${homeState.about === k ? "on" : ""}" data-about="${k}">${l}</button>`).join("")}</div>
        <div id="aboutBox">${aboutTab()}</div>
      </div></section>`,
      projects: `<section class="band mint" id="projects"><div class="wrap">
        <div class="split-head"><div class="head"><span class="kicker">Projects</span><h2>Explore community projects</h2><p>Chosen by student groups with the communities they live in. Tap a card to read it.</p></div>
          <a class="btn outline" id="homeAll" href="#/projects">Browse all ${plural(T.projects, "project")} ${ic("arrow-right")}</a></div>
        <div class="search big" style="margin-bottom:16px">${ic("search")}<input class="input" id="homeQ" placeholder="Search projects, communities or groups…" value="${esc(homeState.q || "")}" aria-label="Search projects"></div>
        <div class="pills" id="homeCats" style="margin-bottom:20px">${cats.map((c) => `<button class="pill ${homeState.cat === c ? "on" : ""}" data-cat="${c}">${c === "all" ? "All" : esc(cat(c).label)}</button>`).join("")}</div>
        <div class="carousel"><button class="arrow prev" id="cPrev" aria-label="Previous projects">‹</button><div class="track" id="homeTrack">${trackHtml()}</div><button class="arrow next" id="cNext" aria-label="More projects">›</button></div>
      </div></section>`,
      map: `<section class="band white" id="map"><div class="wrap">
        <div class="head"><span class="kicker">Communities</span><h2>Where the groups work</h2><p>Every community with a project, on the map. Tap one to see what its group found and what it has done there.</p></div>
        <div class="map-grid">
          <div class="card map-box" id="mapBox">${mapSvg(comms)}</div>
          <div class="card pad comm-panel" id="commPanel">${commPanel(comms)}</div>
        </div>
        <p class="xs soft" style="margin-top:12px">Map boundaries © OpenStreetMap contributors, via geoBoundaries.</p>
      </div></section>`,
      cedi: `<section class="band cream" id="cedi"><div class="wrap">
        <div class="head"><span class="kicker">Small gifts, together</span><h2>The power of your cedi</h2><p>Most projects are paid for by many small gifts. Here is what they add up to, at the prices groups use in their budgets.</p></div>
        <div id="cediBox">${cediView(S)}</div>
      </div></section>`,
      how: `<section class="band white"><div class="wrap">
        <div class="head"><span class="kicker">How it works</span><h2>From a survey to a finished project</h2><p>Four steps, each one visible.</p></div>
        <div class="grid g4 how">${[
          ["clipboard-list", "Survey", "Students collect their community's data in the app, even without a connection.", "var(--sky)", "sky"],
          ["chart-column", "Rank and propose", "The Level 200 report ranks the community's problems and costs a proposal for the top one.", "var(--clay)", "clay"],
          ["hand-heart", "Fund", "Anyone can give by mobile money or card. Paystack pays the money straight into the group's account.", "var(--gold)", "amber"],
          ["receipt", "Show the spending", "The group records what it spends, with photos and receipts, and posts updates as work goes on.", "var(--green)", ""],
        ]
          .map(([i, t, d, c, tone]) => `<div class="card reveal" style="--hc:${c}"><span class="icon-box ${tone}">${ic(i)}</span><h3>${t}</h3><p class="muted small" style="margin-top:8px">${d}</p></div>`)
          .join("")}</div>
      </div></section>`,
      stories: `<section class="band tint"><div class="wrap">
        <div class="split-head"><div class="head"><span class="kicker">From the field</span><h2>Field stories and updates</h2><p>Straight from the groups doing the work.</p></div><a class="btn outline" href="#/stories">All stories ${ic("arrow-right")}</a></div>
        <div class="grid g3">${S.updates.slice(0, 3).map(storyCard(S)).join("") || `<div class="card empty" style="grid-column:1/-1">No updates yet.</div>`}</div>
      </div></section>`,
      transparency: `<section class="band white"><div class="wrap">
        <div class="head"><span class="kicker">Transparency</span><h2>Follow every cedi</h2><p>Gifts are counted when Paystack confirms them. Spending is recorded by the groups, with photos and receipts.</p></div>
        <div class="cols-75">
          <div class="card pad"><div class="row" style="gap:26px;flex-wrap:wrap">
            ${donut([
              [spent, "var(--green)"],
              [held, "var(--gold)"],
            ], `${share}%`, "spent")}
            <ul class="legend">
              <li><i style="background:var(--green)"></i><span><b>${GHS(spent)}</b> spent and recorded</span></li>
              <li><i style="background:var(--gold)"></i><span><b>${GHS(held)}</b> with the groups, not yet spent</span></li>
              <li><i style="background:#e7ece8"></i><span>${plural(T.donations, "donation")} in total</span></li>
            </ul></div>
            <a class="btn primary" style="margin-top:18px" href="#/transparency">Open the spending record ${ic("arrow-right", "sm")}</a>
          </div>
          <div class="card pad">
            <div class="row between"><h3>Latest spending</h3><a class="small" href="#/transparency/ledger">See all</a></div>
            <div class="table-wrap" style="margin-top:10px"><table class="t"><tbody>
              ${S.ledger.slice(0, 5).map((r) => `<tr><td class="xs soft" style="white-space:nowrap">${day(r.date)}</td><td><b class="small">${esc(r.purpose)}</b><div class="xs soft">${esc(r.community)}</div></td><td class="num"><b>${GHS(r.amount_pesewas)}</b></td></tr>`).join("") || `<tr><td class="muted">Nothing spent yet.</td></tr>`}
            </tbody></table></div>
          </div>
        </div>
      </div></section>`,
      help: `<section class="band tight white"><div class="wrap">
        <div class="help-band">
          <span class="icon-box amber" style="width:58px;height:58px">${ic("package", "lg")}</span>
          <div><h3 style="font-size:24px">Help in other ways</h3><p class="muted" style="margin-top:6px">Give materials a project needs, or partner with us as an organisation or business.</p></div>
          <a class="btn primary lg" href="#/involved">Get involved ${ic("arrow-right", "sm")}</a>
        </div>
      </div></section>`,
      download: `<section class="band tight white" id="get"><div class="wrap">
        <div class="green-panel dl-band">
          <div>
            <span class="tag glass">For UDS students on the TTFPP</span>
            <h2 style="margin-top:16px">Get The TTFPP App</h2>
            <p style="color:rgba(255,255,255,.82);margin-top:12px;max-width:520px;font-size:16.5px">Fill your surveys offline, follow your group's progress, see your community's figures and build your report, all in one app.</p>
            <div style="margin-top:24px">${badges(st)}</div>
            <a class="btn line-white" style="margin-top:16px" href="#/download">How it works for students ${ic("arrow-right", "sm")}</a>
          </div>
          <div class="phones hide-sm">${phone("home")}${phone("impact")}</div>
        </div>
      </div></section>`,
      faq: `<section class="band cream"><div class="wrap" style="max-width:900px">
        <div class="head center"><span class="kicker">Questions</span><h2>Questions people ask</h2></div>
        <div id="homeFaq">${faqHtml(FAQS().slice(0, 4))}</div>
        <p class="center" style="margin-top:20px"><a class="btn outline" href="#/faq">All questions, policies and contact ${ic("arrow-right", "sm")}</a></p>
      </div></section>`,
    };
    const html =
      heroHtml(h, {
        cls: "tall",
        actions: `<a class="btn gold lg" href="#/projects">Explore community projects ${ic("arrow-right")}</a><a class="btn line-white lg" href="#/transparency">See the spending record</a>`,
        stats: `<div>${count(T.projects)}<span>projects listed</span></div><div>${count(T.communities)}<span>${T.communities === 1 ? "community" : "communities"}</span></div><div>${count(T.raised_pesewas, "ghsc")}<span>given so far</span></div>`,
        side: featured
          ? `<a href="#/project/${featured.id}" class="card" style="display:block;overflow:hidden;border-radius:22px;max-width:420px;margin-left:auto;color:inherit;text-decoration:none;transform:rotate(1.5deg)">${photo(coverOf(featured), featured.category, "", "")}
             <div style="padding:16px 18px"><span class="xs soft">Featured · ${esc(featured.community || "")}</span><div style="font-weight:800;margin-top:2px;color:var(--ink)">${esc(featured.title)}</div>
             ${featured.goal_pesewas ? `<div class="progress" style="margin-top:10px"><i style="width:${pct(featured)}%"></i></div><div class="money-row" style="margin-top:6px"><span><b>${GHS(featured.raised_pesewas)}</b> raised of ${GHS(featured.goal_pesewas)}</span><span>${pct(featured)}%</span></div>` : ""}</div></a>`
          : "",
      }) + arrange("home", parts);
    return {
      html,
      mount(root) {
        const box = $("#cediBox", root);
        const bindCedi = () => {
          if (!box) return;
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
        $$("[data-about]", root).forEach(
          (b) =>
            (b.onclick = () => {
              homeState.about = b.dataset.about;
              $$("[data-about]", root).forEach((x) => x.classList.toggle("on", x === b));
              $("#aboutBox", root).innerHTML = aboutTab();
            }),
        );
        const track = $("#homeTrack", root);
        if (track) {
          const arrows = () => {
            $("#cPrev", root).disabled = track.scrollLeft < 8;
            $("#cNext", root).disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
          };
          const page = (d) => track.scrollBy({ left: d * (track.clientWidth + 22), behavior: "smooth" });
          $("#cPrev", root).onclick = () => page(-1);
          $("#cNext", root).onclick = () => page(1);
          track.onscroll = arrows;
          const refresh = () => ((track.innerHTML = trackHtml()), (track.scrollLeft = 0), arrows());
          $$("#homeCats .pill", root).forEach(
            (b) =>
              (b.onclick = () => {
                homeState.cat = b.dataset.cat;
                $$("#homeCats .pill", root).forEach((x) => x.classList.toggle("on", x === b));
                refresh();
              }),
          );
          $("#homeQ", root).oninput = (e) => ((homeState.q = e.target.value), refresh());
          $("#homeQ", root).onkeydown = (e) => e.key === "Enter" && $("#homeAll", root).click();
          $("#homeAll", root).onclick = () => ((dir.q = homeState.q || ""), (dir.page = 1));
          setTimeout(arrows, 50);
        }
        const bindMap = () => {
          $$("[data-comm]", root).forEach((el) => {
            const pick = () => {
              homeState.comm = homeState.comm === el.dataset.comm ? "" : el.dataset.comm;
              $("#mapBox", root).innerHTML = mapSvg(comms);
              $("#commPanel", root).innerHTML = commPanel(comms);
              bindMap();
            };
            el.onclick = pick;
            el.onkeydown = (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick());
          });
        };
        if ($("#mapBox", root)) bindMap();
        bindBadges(root, st);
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
            const d = Math.max(0, len - 0.8);
            const s = `<circle class="seg" cx="18" cy="18" r="${r}" fill="none" stroke="${c}" stroke-width="3.8" stroke-linecap="round" stroke-dasharray="0 100" data-dash="${d} ${100 - d}" stroke-dashoffset="${-off}"/>`;
            off += len;
            return s;
          })
          .join("")
      : "";
    return `<div class="rel donut"><svg viewBox="0 0 36 36" style="transform:rotate(-90deg);width:100%;height:100%"><circle cx="18" cy="18" r="${r}" fill="none" stroke="#e7ece8" stroke-width="3.8"/>${segs}</svg>
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center"><b style="font-size:26px">${big}</b><span class="xs soft">${small}</span></div></div>`;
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
    const commNames = [...new Set(S.projects.map((p) => (p.community || "").trim()).filter(Boolean))].sort();
    const base = () =>
      S.projects.filter((p) => {
        const q = dir.q.toLowerCase();
        return (
          (!dir.community || (p.community || "").trim() === dir.community) &&
          (!q || [p.title, p.community, p.summary, p.group_number && `group ${p.group_number}`, cat(p.category).label].join(" ").toLowerCase().includes(q))
        );
      });
    const countOf = (tab) => base().filter((p) => tab === "all" || status(p) === tab).length;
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
      <div class="tabs" role="tablist">${TABS.map(([k, l]) => `<button class="${dir.tab === k ? "on" : ""}" data-tab="${k}">${l} (${countOf(k)})</button>`).join("")}</div>
      <div class="pills">${cats.map((c) => `<button class="pill ${dir.cat === c ? "on" : ""}" data-c="${c}">${c === "all" ? "All projects" : esc(cat(c).label)} (${catCount(c)})</button>`).join("")}</div>`;
    const gridHtml = () => {
      const l = list();
      const pages = Math.max(1, Math.ceil(l.length / PER));
      dir.page = Math.min(dir.page, pages);
      const slice = l.slice((dir.page - 1) * PER, dir.page * PER);
      return `<div class="grid g3">${slice.map(projectCard).join("") || `<div class="empty card" style="grid-column:1/-1">No projects match. Try another filter.</div>`}</div>
        ${
          l.length > PER
            ? `<div class="pager"><button data-pg="${dir.page - 1}" ${dir.page === 1 ? "disabled" : ""}>${ic("arrow-left", "sm")} Previous</button>
               ${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === dir.page ? "on" : ""}" data-pg="${i + 1}">${i + 1}</button>`).join("")}
               <button data-pg="${dir.page + 1}" ${dir.page === pages ? "disabled" : ""}>Next ${ic("arrow-right", "sm")}</button></div>
               <p class="center xs soft" style="margin-top:8px">Page ${dir.page} of ${pages} · showing ${(dir.page - 1) * PER + 1}–${Math.min(l.length, dir.page * PER)} of ${l.length}</p>`
            : ""
        }`;
    };
    const h = heroOf("projects", { kicker: "Community projects", title: "Explore community projects", text: "Projects chosen by UDS student groups with the communities they live in during the TTFPP. Read each one, follow its updates and give to the ones taking donations.", image: IMG.community });
    const parts = {
      grid: `<section class="band mint" style="padding-top:40px"><div class="wrap">
        <div class="card filters">
          <div style="display:grid;grid-template-columns:2fr 1.2fr 1fr;gap:12px" class="filter-row">
            <div class="search">${ic("search")}<input class="input" id="dq" placeholder="Search by project, community or group…" value="${esc(dir.q)}" aria-label="Search projects"></div>
            <select class="select input" id="dc" aria-label="Community"><option value="">All communities</option>${commNames.map((c) => `<option ${dir.community === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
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
        <div id="dGrid" style="margin-top:26px">${gridHtml()}</div>
      </div></section>`,
      pick: closest
        ? `<section class="band white"><div class="wrap">
          <div class="card pick">
            ${photo(coverOf(closest), closest.category)}
            <div class="txt">
              <span class="kicker">Not sure which to choose?</span>
              <h3>Help ${esc(closest.community || "a community")} cross the line</h3>
              <p class="muted"><b style="color:var(--ink)">${esc(closest.title)}</b> is ${pct(closest)}% of the way to its goal. ${closest.goal_pesewas - closest.raised_pesewas > 0 ? `${GHS(closest.goal_pesewas - closest.raised_pesewas)} more finishes it.` : ""}</p>
              <div class="progress" style="margin-top:4px"><i style="width:${pct(closest)}%"></i></div>
              <div class="money-row"><span><b>${GHS(closest.raised_pesewas)}</b> of ${GHS(closest.goal_pesewas)}</span><span>${plural(closest.donor_count || 0, "donation")}</span></div>
              <div class="row flexwrap" style="gap:10px;margin-top:8px"><a class="btn gold lg" href="#/give/${closest.id}">Give to this project ${ic("arrow-right")}</a><a class="btn outline lg" href="#/project/${closest.id}">Read it first</a></div>
            </div>
          </div></div></section>`
        : "",
    };
    const html =
      heroHtml(h, {
        cls: "short",
        stats: `<div>${count(T.accepting)}<span>taking donations now</span></div><div>${count(T.completed)}<span>completed</span></div><div>${count(T.raised_pesewas, "ghsc")}<span>given so far</span></div><div>${count(T.communities)}<span>${T.communities === 1 ? "community" : "communities"}</span></div>`,
      }) + arrange("projects", parts);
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
        if (!$("#dq", root)) return;
        $("#dq", root).oninput = (e) => ((dir.q = e.target.value), (dir.page = 1), refresh());
        $("#dc", root).onchange = (e) => ((dir.community = e.target.value), (dir.page = 1), refresh());
        $("#ds", root).onchange = (e) => ((dir.sort = e.target.value), refresh(false));
        bind();
      },
    };
  }

  // ══ PROJECT ══════════════════════════════════════════════════════════
  // The budget: what each part of the project costs (from the group's proposal).
  const budgetParts = (b) => {
    const rows = b.rows || [];
    const out = [];
    let cur = null;
    rows.forEach((r) => {
      const label = String(r[1] || "");
      if (!r[0] && label && label === label.toUpperCase() && !/TOTAL/.test(label)) cur = { title: label.charAt(0) + label.slice(1).toLowerCase(), amount: 0 };
      else if (/^Subtotal:/i.test(label) && cur) {
        cur.amount = Number(String(r[r.length - 1]).replace(/[^\d.]/g, "")) || 0;
        out.push(cur);
        cur = null;
      }
    });
    return out;
  };
  const budgetTable = (b) => {
    const shade = new Set(b.shadeRows || []);
    return `<div class="table-wrap"><table class="t"><thead><tr>${(b.head || []).map((x, i) => `<th class="${i >= (b.head || []).length - 2 ? "num" : ""}">${esc(x)}</th>`).join("")}</tr></thead><tbody>${(b.rows || [])
      .map((r, i) => {
        if (shade.has(i) && !/TOTAL/.test(r[1])) return `<tr class="band"><td colspan="${r.length}">${esc(r[1])}</td></tr>`;
        const total = /TOTAL/.test(r[1]) || /^Subtotal/.test(r[1]);
        return `<tr class="${total ? "total" : ""}">${r.map((c, j) => `<td class="${j >= r.length - 2 ? "num" : ""}">${esc(c)}</td>`).join("")}</tr>`;
      })
      .join("")}</tbody></table></div>`;
  };
  async function projectPage(arg) {
    const [id, sub] = String(arg || "").split("/");
    const [p, S] = await Promise.all([project(id), site().catch(() => null)]);
    if (!p) return { html: errorView("This project isn't available. It may have been taken down.") };
    const c = cat(p.category);
    const pics = [p.cover_path, ...(p.media || []).filter((m) => m.kind === "image").map((m) => m.path)].filter(Boolean);
    const vids = (p.media || []).filter((m) => m.kind === "video");
    const left = p.goal_pesewas ? Math.max(0, p.goal_pesewas - p.raised_pesewas) : 0;
    const spent = (p.uses || []).reduce((a, u) => a + u.amount_pesewas, 0);
    const link = GIVE + "?p=" + p.id;
    const sp = S ? S.projects.find((x) => x.id === p.id) : null;
    const region = sp && sp.region;
    const steps = [
      ["Proposal written", p.from_report ? `In Group ${p.group_number || ""}'s Level 200 report` : "By the student group", "done"],
      ["Listed", p.listed_at ? day(p.listed_at) : "Checked and published", "done"],
      p.goal_pesewas
        ? ["Fundraising", `${pct(p)}% · ${GHS(p.raised_pesewas)} given`, p.raised_pesewas >= p.goal_pesewas ? "done" : "now"]
        : ["Planning", "With the community", p.stage === "planned" ? "now" : "done"],
      ["Work under way", spent ? `${GHS(spent)} spent so far` : "Materials and labour", p.stage === "ongoing" ? "now" : p.stage === "completed" ? "done" : "todo"],
      ["Completed", "Handed over to the community", p.stage === "completed" ? "done" : "todo"],
    ];
    const ended = p.ends_on && new Date(p.ends_on + "T23:59:59Z") < new Date();
    const why = !p.goal_pesewas || p.proposal ? "" : p.accepting ? "" : !p.fundraising_open ? "Donations are paused right now." : p.fundraising !== "active" || ended ? `This fundraiser has closed${p.ends_on ? ` (it ran until ${day(p.ends_on)})` : ""}.` : !p.has_payout ? "Donations open as soon as the group adds its payout account." : "";
    const team = p.team || [];
    const parts = budgetParts(p.budget || {});
    const peak = Math.max(1, ...parts.map((x) => x.amount));
    const html = `
    <section class="hero">
      <div class="bg">${pics[0] ? `<img src="${esc(url(pics[0]))}" alt="">` : `<img src="${IMG.community}" alt="">`}</div>
      <div class="wrap"><div class="hero-copy fade" style="max-width:760px">
        <div class="row flexwrap" style="gap:8px">
          <span class="tag glass">${ic(c.icon)} ${esc(c.label)}</span>
          ${p.from_report ? `<span class="tag glass">${ic("circle-check")} From ${esc(p.level || "Level 200")} report · Group ${esc(p.group_number || "")}</span>` : `<span class="tag glass">${ic("circle-check")} Checked with the community</span>`}
          ${p.community ? `<span class="tag glass">${ic("map-pin")} ${esc(p.community)}${region ? `, ${esc(region)} Region` : ""}</span>` : ""}
          <span class="tag glass stage-tag" title="${esc(STAGE_HELP[p.stage] || STAGE_HELP.planned)}">${ic("info", "sm")} Stage: ${esc(STAGE[p.stage] || "Planned")}</span>
        </div>
        <h1 style="font-size:46px;margin-top:18px">${esc(p.title)}</h1>
        ${p.summary ? `<p class="lead">${esc(p.summary)}</p>` : ""}
        <div class="hero-actions">${p.accepting ? `<a class="btn gold lg" href="#/give/${p.id}">${ic("heart")} Donate to this project</a>` : ""}${p.description ? `<button class="btn ${p.proposal ? "gold" : "line-white"} lg" data-proposal>${ic("file-text")} ${p.proposal ? "View full proposal" : "Read the proposal"}</button>` : ""}</div>
      </div></div>
    </section>

    <section class="band white" style="padding-top:44px"><div class="wrap">
      <div class="cols-12">
        <div>
          <div class="card" style="overflow:hidden">${photo(pics[0], p.category, "main", "")}</div>
          ${pics.length > 1 ? `<div class="thumbs" id="thumbs">${pics.slice(0, 10).map((x, i) => `<button class="${i === 0 ? "on" : ""}" data-i="${i}" aria-label="Photo ${i + 1}"><img src="${esc(url(x))}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
          ${p.description ? `<div style="margin-top:34px"><span class="kicker">The need</span><h2 style="font-size:30px;margin-top:10px">The need, as the community ranked it</h2><div class="muted" style="margin-top:12px;white-space:pre-line;font-size:16px">${esc(p.description)}</div></div>` : ""}
        </div>
        <aside class="card pad sticky">
          ${
            p.proposal
              ? `<span class="tag blue">${ic("file-text", "sm")} Level 200 proposal</span>
                 <div style="font-size:30px;font-weight:800;color:var(--green);margin-top:12px">${GHS(p.goal_pesewas || 0)}</div>
                 <div class="small muted">the group's costed budget</div>
                 <p class="muted small" style="margin-top:12px">The group ranked their community's problems with its people and wrote this plan for the most pressing one. Proposals are for reading: they don't take donations. The group may raise smaller amounts for parts of it through its own fundraisers.</p>`
              : p.goal_pesewas
              ? `<div style="font-size:30px;font-weight:800;color:var(--green)">${GHS(p.raised_pesewas)}</div>
                 <div class="small muted">given of a ${GHS(p.goal_pesewas)} goal</div>
                 <div style="font-size:24px;font-weight:800;margin:14px 0 8px">${pct(p)}% funded</div>
                 <div class="progress"><i style="width:${pct(p)}%"></i></div>
                 <div class="grid g3" style="gap:8px;margin-top:16px;text-align:left">
                   <div><b style="font-size:18px">${num(p.donor_count)}</b><div class="xs soft">${p.donor_count === 1 ? "donation" : "donations"}</div></div>
                   <div><b style="font-size:18px">${GHSc(spent)}</b><div class="xs soft">spent</div></div>
                   <div><b style="font-size:18px">${GHSc(left)}</b><div class="xs soft">still needed</div></div>
                 </div>
                 ${p.ends_on ? `<div class="small" style="margin-top:12px;display:flex;gap:6px;align-items:center">${ic("clock", "sm")}<span>${p.accepting ? `Open until ${day(p.ends_on)}` : `Ran until ${day(p.ends_on)}`}</span></div>` : ""}`
              : `<h3>A community project</h3><p class="muted small" style="margin-top:6px">This project isn't raising money here. Follow its updates below, or get in touch to help with materials.</p>`
          }
          <div class="stack" style="margin-top:18px">
            ${p.proposal ? `<button class="btn gold block lg" data-proposal>${ic("file-text")} View full proposal</button><a class="btn outline block" href="#/involved">Offer materials or a partnership</a>` : p.accepting ? `<a class="btn gold block lg" href="#/give/${p.id}">Donate to this project</a>` : why ? `<div class="note amber">${ic("info")}<span>${esc(why)}</span></div>` : `<a class="btn primary block" href="#/involved">Offer materials or help</a>`}
            ${p.description && !p.proposal ? `<button class="btn outline block" data-proposal>${ic("file-text")} ${p.from_report ? "Read the proposal summary" : "Read more about it"}</button>` : ""}
            <button class="btn outline block" id="share">${ic("share-2")} Share this project</button>
          </div>
          <p class="xs muted" style="margin-top:14px;display:flex;gap:6px">${ic("info", "sm")}<span>${esc(STAGE_HELP[p.stage] || STAGE_HELP.planned)}</span></p>
        </aside>
      </div>
    </div></section>

    <section class="band mint"><div class="wrap">
      <div class="head"><span class="kicker">The people behind the project</span><h2>${p.group_number ? `Group ${esc(p.group_number)}${p.campus ? `, ${esc(p.campus)} campus` : ""}` : "The student group"}</h2></div>
      <div class="cols-55" style="align-items:start">
        <div class="card pad">
          <span class="icon-box">${ic("users")}</span>
          <h3 style="margin-top:12px">The team</h3>
          <p class="muted" style="margin-top:8px">${team.length ? `${plural(team.length, "student")}` : "A group of students"} from the University for Development Studies${p.campus ? ` (${esc(p.campus)} campus)` : ""}${p.level ? `, ${esc(p.level)}` : ""}. They lived in ${esc(p.community || "the community")} during the TTFPP, surveyed it, ranked its problems with its people${p.from_report ? " and wrote the costed proposal this project comes from" : " and listed this project with its leaders"}.</p>
          ${team.length ? `<div class="people">${team.slice(0, 18).map((m) => `<div class="person"><div class="av">${m.photo ? `<img src="${esc(m.photo)}" alt="" loading="lazy">` : esc(initials(m.name))}</div><b>${esc(m.name)}</b></div>`).join("")}</div>` : ""}
        </div>
        <div class="card pad">
          <span class="icon-box clay">${ic("map-pin")}</span>
          <h3 style="margin-top:12px">The community: ${esc(p.community || "")}</h3>
          <p class="muted" style="margin-top:8px">${esc(p.community || "The community")} ${region ? `is in Ghana's ${esc(region)} Region. It ` : ""}hosted the group during the Third Trimester Field Practical Programme. ${p.from_report ? "Its people ranked this need first among the problems the group found, and agreed on the proposal to meet it." : "Its leaders agreed to this project with the group."}</p>
          <ul class="checks" style="margin-top:12px">
            <li>${ic("users")}<span>${plural(p.donor_count || 0, "donation")}${(p.supporters || []).length ? `, most recently from ${esc(p.supporters[0].name)}` : ""}</span></li>
            <li>${ic("megaphone")}<span>${plural((p.updates || []).length, "update")} from the group</span></li>
            ${p.from_report ? `<li>${ic("file-text")}<span>Costed in the group's Level 200 proposal. The budget is the goal.</span></li>` : ""}
          </ul>
        </div>
      </div>
    </div></section>

    <section class="band white"><div class="wrap">
      <div class="head"><span class="kicker">Milestones</span><h2>Where the project is</h2></div>
      <div class="timeline" style="--n:${steps.length}">${steps
        .map(([t, d, st]) => `<div class="step ${st}"><div class="node">${st === "done" ? ic("check") : st === "now" ? ic("clock") : ""}</div><div><b>${esc(t)}</b><small>${esc(d)}</small><div class="st">${st === "done" ? "Done" : st === "now" ? "In progress" : "To come"}</div></div></div>`)
        .join("")}</div>
    </div></section>

    ${
      p.goal_pesewas
        ? `<section class="band cream"><div class="wrap">
          <div class="head"><span class="kicker">The budget</span><h2>How the money will be used</h2><p>The goal is the group's costed budget, built from standard material prices${region ? ` for the ${esc(region)} Region` : ""}.</p></div>
          ${
            parts.length
              ? `<div class="cols-75"><div class="card pad"><h3>Where it goes</h3><div style="display:grid;gap:14px;margin-top:16px">${parts
                  .map((x) => `<div><div class="money-row" style="font-size:14px"><span style="color:var(--ink);font-weight:700">${esc(x.title)}</span><b>${cedi(x.amount)}</b></div><div class="progress" style="margin-top:6px"><i style="width:${Math.round((x.amount / peak) * 100)}%;background:linear-gradient(90deg,var(--gold),#f6c25b)"></i></div></div>`)
                  .join("")}</div></div>
                 <div class="card pad"><div class="xs soft" style="font-weight:700;text-transform:uppercase;letter-spacing:.06em">Total budget</div><div style="font-size:34px;font-weight:800;color:var(--green);margin-top:4px">${GHS(p.budget.total_pesewas || p.goal_pesewas, 2)}</div><p class="muted small" style="margin-top:8px">Every item, quantity and unit price is in the full budget.</p><button class="btn primary block" style="margin-top:16px" data-budget>${ic("file-text")} See the full budget</button></div></div>`
              : `<div class="card pad row between flexwrap"><div><div style="font-size:30px;font-weight:800;color:var(--green)">${GHS(p.goal_pesewas, 2)}</div><p class="muted small" style="margin-top:4px">The total of the group's costed budget. The itemised budget appears here once the group updates its proposal in the app.</p></div></div>`
          }
          <h3 style="margin-top:34px;font-size:22px">Spent so far</h3>
          <p class="muted small" style="margin-top:4px">Recorded by the group each time it spends. Tap a row to see its photos and receipts.</p>
          ${
            (p.uses || []).length
              ? `<div class="card" style="margin-top:14px"><div class="table-wrap"><table class="t"><thead><tr><th>Date</th><th>What it was for</th><th>Photos</th><th class="num">Amount</th></tr></thead><tbody>
              ${p.uses.map((u, i) => `<tr data-use="${i}" style="cursor:pointer"><td class="small" style="white-space:nowrap">${day(u.paid_at)}</td><td><b>${esc(u.purpose)}</b>${u.proof_note ? `<div class="xs soft">${esc(u.proof_note)}</div>` : ""}</td><td class="small">${(u.proofs || []).length ? `${ic("camera", "sm")} ${(u.proofs || []).length}` : `<span class="soft">None yet</span>`}</td><td class="num"><b>${GHS(u.amount_pesewas)}</b></td></tr>`).join("")}
              </tbody><tfoot><tr><td colspan="3">Total spent</td><td class="num">${GHS(spent)}</td></tr></tfoot></table></div></div>`
              : `<div class="card empty" style="margin-top:14px">Nothing has been spent yet. When the group spends, each record appears here.</div>`
          }
        </div></section>`
        : ""
    }

    <section class="band white"><div class="wrap">
      <div class="head"><span class="kicker">From the field</span><h2>Updates from the group</h2></div>
      ${
        (p.updates || []).length
          ? `<div class="grid g3">${p.updates.map((u) => `<article class="card" style="overflow:hidden">${u.photo_path ? photo(u.photo_path, p.category, "r43", "") : ""}<div style="padding:18px"><div class="xs soft">${day(u.created_at)}</div><p style="margin-top:6px">${esc(u.body)}</p></div></article>`).join("")}</div>`
          : `<div class="card empty">No updates yet.</div>`
      }
      ${vids.length ? `<div class="grid g2" style="margin-top:20px">${vids.map((v) => `<video src="${esc(url(v.path))}" controls preload="metadata" playsinline style="width:100%;border-radius:14px;background:#000"></video>`).join("")}</div>` : ""}
      ${
        (p.supporters || []).length
          ? `<div class="card pad" style="margin-top:24px"><h3>Recent supporters</h3><div class="row flexwrap" style="gap:8px;margin-top:12px">${p.supporters
              .slice(0, 16)
              .map((s) => `<span class="tag plain">${esc(s.name)} · ${GHS(s.amount_pesewas)}</span>`)
              .join("")}</div></div>`
          : ""
      }
    </div></section>`;
    const openProposal = () =>
      modal(
        p.from_report ? "Proposal summary" : p.title,
        `<h3 style="font-size:19px">${esc(p.title)}</h3>${p.summary ? `<p style="margin-top:8px"><b>Goal:</b> ${esc(p.summary)}</p>` : ""}<p class="muted" style="margin-top:10px;white-space:pre-line">${esc(p.description || "The group hasn't written more about this project yet.")}</p>${p.goal_pesewas ? `<p style="margin-top:12px"><b>Budget:</b> ${GHS(p.goal_pesewas, 2)}</p>` : ""}
         <div class="row flexwrap" style="gap:10px;margin-top:16px">${p.accepting ? `<a class="btn gold" href="#/give/${p.id}" onclick="document.getElementById('modal').hidden=true">Donate</a>` : ""}${p.budget ? `<button class="btn outline" id="mBudget">See the full budget</button>` : ""}</div>
         <p class="xs soft" style="margin-top:14px">The full report is the group's academic work and stays private.</p>`,
      );
    const openBudget = () => modal("The full budget", `<h3 style="font-size:17px">${esc(p.title)}</h3><p class="muted small" style="margin:6px 0 14px">From Group ${esc(p.group_number || "")}'s proposal. Amounts in GHS.</p>${budgetTable(p.budget)}`);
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
        $("#share", root).onclick = async () => {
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
        const prop = () => {
          openProposal();
          const mb = $("#mBudget");
          if (mb) mb.onclick = openBudget;
        };
        $$("[data-proposal]", root).forEach((b) => (b.onclick = prop));
        $$("[data-budget]", root).forEach((b) => (b.onclick = openBudget));
        $$("[data-use]", root).forEach((tr) => (tr.onclick = () => useModal(p.uses[Number(tr.dataset.use)], p.title)));
        if (sub === "proposal") setTimeout(prop, 150);
        if (sub === "budget" && p.budget) setTimeout(openBudget, 150);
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
       <p class="xs soft" style="margin-top:14px">Recorded by the group in The TTFPP App. ${BRAND} shows these records but doesn't audit them.</p>`,
    );

  // ══ GIVE (checkout) ══════════════════════════════════════════════════
  // Paystack's own checkout opens on this page (its popup), loaded ahead of
  // time; if it can't, the donor is sent to Paystack's page instead.
  let paystackJs = null;
  const loadPaystack = () =>
    (paystackJs =
      paystackJs ||
      new Promise((res) => {
        const s = document.createElement("script");
        s.src = "https://js.paystack.co/v2/inline.js";
        s.async = true;
        s.onload = () => res(window.PaystackPop || null);
        s.onerror = () => res(null);
        document.head.appendChild(s);
      }));
  const give = { amount: 100, custom: "", channel: "mobile_money", name: "", email: "", message: "", anon: false };
  async function givePage(id) {
    call({ action: "warm" });
    loadPaystack();
    const S = await site();
    const open = S.projects.filter((p) => p.accepting);
    const p = S.projects.find((x) => x.id === id);
    const giveHero = (title, text, img) => heroHtml({ kicker: "Donate", title, text, image: img || IMG.hero }, { cls: "short" });
    // Opened from the menu: choose a project first.
    if (!p) {
      return {
        html:
          giveHero("Support a community project", "Choose the project your gift goes to. It goes straight to that student group's own account and pays for what the community chose.") +
          `<section class="band mint"><div class="wrap">${
            open.length
              ? `<div class="head"><h2>Projects taking donations</h2></div><div class="grid g3">${open.map(projectCard).join("")}</div>`
              : `<div class="card pad"><p class="muted">No project is taking donations right now. ${S.settings.fundraising ? "Fundraisers open as soon as their group adds a payout account." : "Donations are paused."} You can still <a href="#/projects">read the projects</a> and follow their updates.</p></div>`
          }</div></section>`,
      };
    }
    if (!p.accepting) {
      return {
        html:
          giveHero(p.title, "This project isn't taking donations here.", url(coverOf(p))) +
          `<section class="band mint"><div class="wrap" style="max-width:820px"><div class="card pad">
            <h3>${p.proposal ? "This is a Level 200 proposal: it's for reading and doesn't take donations." : p.fundraiser ? (p.ends_on && new Date(p.ends_on + "T23:59:59Z") < new Date() ? "This fundraiser has ended." : S.settings.fundraising ? "Donations open as soon as the group adds its payout account." : "Donations are paused right now.") : "This is a community project without a fundraiser."}</h3>
            <p class="muted" style="margin-top:8px">${p.proposal ? "Read the full proposal and its budget, or give to one of the groups' fundraisers." : p.fundraiser ? "Check back soon, or give to another project in the meantime." : "Level 100 projects are listed so people can follow them. You can still help with materials or a partnership."}</p>
            <div class="row flexwrap" style="gap:10px;margin-top:16px"><a class="btn primary" href="#/project/${p.id}${p.proposal ? "/proposal" : ""}">${p.proposal ? "View full proposal" : "See the project"}</a><a class="btn outline" href="#/involved">Offer materials</a>${open.length ? `<a class="btn outline" href="#/give">Projects taking donations</a>` : ""}</div>
          </div></div></section>`,
      };
    }
    const pid = p.id;
    const amountOf = () => (give.custom ? parseFloat(give.custom) || 0 : give.amount);
    const summary = () => {
      const a = amountOf();
      const P = S.prices || {};
      return `${photo(coverOf(p), p.category, "", "")}
        <div style="padding:22px">
          <h3>${esc(p.title)}</h3><div class="small muted" style="margin-top:2px">${esc(p.community || "")}${who(p) ? " · " + esc(who(p)) : ""}</div>
          <div class="progress" style="margin-top:14px"><i style="width:${pct(p)}%"></i></div>
          <div class="small" style="margin-top:6px"><b style="color:var(--green)">${pct(p)}% funded</b> · ${GHS(p.raised_pesewas)} of ${GHS(p.goal_pesewas)}</div>
          <div style="border-top:1px solid var(--line);margin-top:16px;padding-top:10px">
            <div class="sum-line"><span>Paystack's processing fee</span><span class="small">comes out of the gift</span></div>
            <div class="sum-line"><span>Group ${esc(p.group_number || "")}'s own account gets</span><span class="small">the rest</span></div>
            <div class="sum-line"><span>The TTFPP App's share</span><b>GH₵0</b></div>
            <div class="sum-line" style="border-top:1px solid var(--line);margin-top:6px;padding-top:12px;font-size:17px"><b>Your gift</b><b style="color:var(--green)">${a ? cedi(a) : "–"}</b></div>
          </div>
          ${P.cement && a >= P.cement.price ? `<p class="xs muted" style="margin-top:10px">${cedi(a)} is about ${num(Math.floor(a / P.cement.price))} bag${Math.floor(a / P.cement.price) === 1 ? "" : "s"} of cement at the prices groups budget with.</p>` : P.block && a >= P.block.price ? `<p class="xs muted" style="margin-top:10px">${cedi(a)} is about ${num(Math.floor(a / P.block.price))} sandcrete blocks at the prices groups budget with.</p>` : ""}
          <div class="note" style="margin-top:14px">${ic("shield-check")}<span>Paid securely through Paystack. Paystack emails your receipt, and the gift shows on the project's page.</span></div>
        </div>`;
    };
    const html =
      giveHero("Support this project", "Your gift goes straight to the student group's own account and pays for the project the community chose.", url(coverOf(p)) || IMG.hero) +
      `<section class="band mint" style="padding-top:44px"><div class="wrap cols-75">
      <form id="giveForm" class="stack" novalidate>
        <div class="card pad"><h3><span class="step-n">1</span>Your project</h3>
          <div class="locked" style="margin-top:14px">${photo(coverOf(p), p.category)}<div style="flex:1"><b>${esc(p.title)}</b><span class="xs soft">${esc(p.community || "")} · ${pct(p)}% funded</span></div>${ic("lock", "sm")}</div>
          <p class="xs soft" style="margin-top:10px">Your gift goes to this project only. <a href="#/give">Choose a different project</a></p>
        </div>
        <div class="card pad"><h3><span class="step-n">2</span>Choose an amount</h3>
          <div class="amounts" style="margin-top:14px">${[20, 50, 100, 250, 500].map((a) => `<button type="button" data-a="${a}" class="${!give.custom && give.amount === a ? "on" : ""}">GH₵ ${a}</button>`).join("")}</div>
          <div class="field" style="margin-top:14px"><label for="gc">Or another amount (GH₵1 to GH₵20,000)</label><input class="input" id="gc" inputmode="decimal" placeholder="e.g. 35" value="${esc(give.custom)}"></div>
          <p class="xs soft" id="gHelp" style="margin-top:8px"></p>
        </div>
        <div class="card pad"><h3><span class="step-n">3</span>How you'll pay</h3>
          <div class="stack" style="margin-top:12px">
            <button type="button" class="choice ${give.channel === "mobile_money" ? "on" : ""}" data-ch="mobile_money"><span class="radio"></span><span style="flex:1">Mobile money <span class="xs soft" style="font-weight:500">(MTN MoMo, Telecel Cash, AT Money)</span></span>${ic("smartphone")}</button>
            <button type="button" class="choice ${give.channel === "card" ? "on" : ""}" data-ch="card"><span class="radio"></span><span style="flex:1">Debit or credit card <span class="xs soft" style="font-weight:500">(Visa, Mastercard)</span></span>${ic("credit-card")}</button>
            <p class="xs soft center">${ic("lock", "sm")} You'll enter your number or card in Paystack's secure checkout.</p>
          </div>
        </div>
        <div class="card pad"><h3><span class="step-n">4</span>Your details</h3>
          <div class="field" style="margin-top:14px"><label for="gn">Your name</label><input class="input" id="gn" autocomplete="name" placeholder="Shown to the group" value="${esc(give.name)}"></div>
          <div class="field"><label for="ge">Enter your email</label><input class="input" id="ge" type="email" autocomplete="email" placeholder="you@example.com" required value="${esc(give.email)}"><div class="xs soft" style="margin-top:6px">Your receipt is sent here.</div></div>
          <div class="field"><label for="gm">A message for the group (optional)</label><textarea class="input" id="gm" rows="2" maxlength="280" placeholder="e.g. Well done, keep going!">${esc(give.message)}</textarea></div>
          <label class="chip-check" style="margin-top:12px"><input type="checkbox" id="ga" ${give.anon ? "checked" : ""}> Give anonymously (your name isn't shown on the project)</label>
          <button class="btn gold block lg" id="gBtn" style="margin-top:18px" type="submit">Give</button>
          <div class="err" id="gErr"></div>
        </div>
      </form>
      <aside class="card sticky" id="gSum" style="overflow:hidden">${summary()}</aside>
    </div></section>`;
    return {
      html,
      mount(root) {
        const sync = () => {
          const a = amountOf();
          $("#gBtn", root).textContent = a ? `Give ${cedi(a)} →` : "Give";
          $("#gHelp", root).textContent = a && (a < 1 || a > 20000) ? "Choose an amount from GH₵1 to GH₵20,000." : "";
          $("#gSum", root).innerHTML = summary();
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
          btn.textContent = "Opening secure checkout…";
          const [r, Pop] = await Promise.all([
            call({
              action: "initialize",
              project_id: pid,
              amount_pesewas: Math.round(a * 100),
              email: give.email.trim(),
              donor_name: give.name.trim(),
              message: give.message.trim(),
              anonymous: give.anon,
              channel: give.channel,
              callback_url: GIVE + "?p=" + encodeURIComponent(pid),
            }),
            Promise.race([loadPaystack(), new Promise((res) => setTimeout(() => res(null), 2500))]),
          ]);
          if (!(r && r.success)) {
            err.textContent = (r && r.message) || "Payment isn't available right now.";
            btn.disabled = false;
            return sync();
          }
          const done = () => (location.href = GIVE + "?p=" + encodeURIComponent(pid) + "&reference=" + encodeURIComponent(r.reference));
          if (Pop && r.access_code) {
            try {
              new Pop().resumeTransaction(r.access_code, {
                onSuccess: done,
                onCancel: () => ((btn.disabled = false), sync(), toast("Payment cancelled. Nothing was charged.")),
                onError: () => (location.href = r.authorization_url),
              });
              return;
            } catch (_) {}
          }
          location.href = r.authorization_url;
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
    const now = new Date().toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const html = `<section class="band mint" style="padding-top:calc(var(--nav-h) + 50px)"><div class="wrap">
      <div class="card receipt fade">
        <div class="r-top">
          <img src="${ASSET}img/logo.png" alt="">
          <div class="xs" style="opacity:.8;font-weight:700;letter-spacing:.08em;text-transform:uppercase">${BRAND} · Donation receipt</div>
          <h1>${ok ? "Thank you for your gift!" : "We're still confirming your payment"}</h1>
          <p>${ok ? "It has reached the group's own account." : "Paystack hasn't confirmed it yet. It shows on the project within a few minutes."}</p>
        </div>
        <div class="r-amt">${ok ? `<b>${GHS(v.amount_pesewas, 2)}</b><span>${p ? `to ${esc(p.title)}` : "given"}</span>` : `<b style="color:var(--amber)">Pending</b><span>Waiting for Paystack</span>`}</div>
        <dl>
          ${p ? `<dt>Project</dt><dd>${esc(p.title)}</dd>` : ""}
          ${p && p.community ? `<dt>Community</dt><dd>${esc(p.community)}</dd>` : ""}
          ${p && p.group_number ? `<dt>Received by</dt><dd>Group ${esc(p.group_number)}${p.level ? ` · ${esc(p.level)}` : ""}</dd>` : ""}
          <dt>Reference</dt><dd style="font-family:ui-monospace,Consolas,monospace;font-size:12.5px">${esc(ref)}</dd>
          <dt>Date</dt><dd>${now}</dd>
          <dt>Status</dt><dd><span class="r-status" style="color:${ok ? "var(--green)" : "var(--amber)"}">${ic(ok ? "circle-check" : "clock", "sm")} ${ok ? "Paid" : "Waiting for Paystack"}</span></dd>
          <dt>The TTFPP App's share</dt><dd>GH₵0</dd>
        </dl>
        <div class="r-foot">
          ${ok ? "" : `<div class="note amber" style="margin-bottom:14px">${ic("info")}<span>If money left your account and this doesn't change within a day, email <a href="mailto:${CONTACT}">${CONTACT}</a> with the reference above.</span></div>`}
          <div class="row flexwrap no-print" style="justify-content:center;gap:10px">
            <button class="btn outline" onclick="window.print()">${ic("printer")} Print or save</button>
            ${id ? `<a class="btn primary" href="#/project/${encodeURIComponent(id)}">See the project ${ic("arrow-right", "sm")}</a>` : ""}
          </div>
          <p class="xs soft center" style="margin-top:14px">Paystack also emails you a receipt. Every cedi the group spends appears on the <a href="#/transparency">spending record</a>.</p>
        </div>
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
        <div class="row between flexwrap" style="margin-top:14px"><span class="xs soft">Showing ${l.length ? (led.page - 1) * PERL + 1 : 0}–${Math.min(l.length, led.page * PERL)} of ${plural(l.length, "record")}</span>
        ${pages > 1 ? `<div class="pager" style="margin:0"><button data-lp="${led.page - 1}" ${led.page === 1 ? "disabled" : ""}>${ic("arrow-left", "sm")} Previous</button>${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === led.page ? "on" : ""}" data-lp="${i + 1}">${i + 1}</button>`).join("")}<button data-lp="${led.page + 1}" ${led.page === pages ? "disabled" : ""}>Next ${ic("arrow-right", "sm")}</button></div>` : ""}</div>`;
    };
    const h = heroOf("transparency", { kicker: "Open to everyone", title: "Transparency and the spending record", text: "Every gift is counted when Paystack confirms it, and every cedi a group spends is recorded here with what it paid for, the date, and photos or receipts when the group adds them.", image: IMG.water });
    const parts = {
      kpis: `<section class="band white" style="padding-top:48px"><div class="wrap">
        <div class="grid g4">
          <div class="card kpi" style="--kc:var(--mint)"><div class="k-l">Given so far</div><div class="k-v">${count(T.raised_pesewas, "ghs")}</div><span class="tag">${plural(funds.length, "fundraiser")}</span></div>
          <div class="card kpi" style="--kc:#e1eefa"><div class="k-l">Spent and recorded</div><div class="k-v">${count(T.spent_pesewas, "ghs")}</div><span class="tag blue">${T.raised_pesewas ? Math.round((T.spent_pesewas / T.raised_pesewas) * 100) : 0}% of gifts</span></div>
          <div class="card kpi" style="--kc:var(--amber-bg)"><div class="k-l">With the groups, not yet spent</div><div class="k-v">${count(held, "ghs")}</div><span class="tag amber">In their own accounts</span></div>
          <div class="card kpi" style="--kc:var(--clay-bg)"><div class="k-l">The TTFPP App's share</div><div class="k-v">GH₵0</div><span class="tag clay">No fee added</span></div>
        </div>
      </div></section>`,
      charts: `<section class="band mint"><div class="wrap">
        <div class="grid g2">
          <div class="card pad"><h3>Where the money is</h3>
            <div class="row" style="gap:26px;margin-top:18px;flex-wrap:wrap">
              ${donut([
                [T.spent_pesewas, "var(--green)"],
                [held, "var(--gold)"],
              ], GHSc(T.raised_pesewas), "given")}
              <ul class="legend"><li><i style="background:var(--green)"></i>${GHS(T.spent_pesewas)} spent on the projects</li><li><i style="background:var(--gold)"></i>${GHS(held)} with the groups, not yet spent</li></ul>
            </div>
            <p class="xs soft" style="margin-top:16px">Paystack's processing fee comes out of each gift before it reaches the group, so groups receive slightly less than the amounts given.</p>
          </div>
          <div class="card pad"><h3>Given and spent, month by month</h3>
            <div class="bars" style="margin-top:18px" id="bars">${months
              .map(
                (m) => `<div class="m"><div class="pair">
                <i style="height:0;background:var(--green)" data-h="${(m.donated_pesewas / peak) * 100}%" data-tip="${monthName(m.month)}: ${GHS(m.donated_pesewas)} given"></i>
                <i style="height:0;background:var(--gold)" data-h="${(m.spent_pesewas / peak) * 100}%" data-tip="${monthName(m.month)}: ${GHS(m.spent_pesewas)} spent"></i></div></div>`,
              )
              .join("")}</div>
            <div class="bars-labels">${months.map((m) => `<span>${monthName(m.month)}</span>`).join("")}</div>
            <ul class="legend row" style="gap:16px;justify-content:center;margin-top:10px"><li><i style="background:var(--green)"></i>Given</li><li><i style="background:var(--gold)"></i>Spent</li></ul>
          </div>
        </div>
      </div></section>`,
      ledger: `<section class="band white" id="ledger"><div class="wrap">
        <div class="head"><span class="kicker">The record</span><h2>The spending record</h2><p>Every spending from every fundraiser, newest first.</p></div>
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
        <p class="xs soft center" style="margin-top:18px">${ic("info", "sm")} Groups record their own spending in The TTFPP App, and donors can check it here. ${BRAND} shows these records but does not audit them.</p>
      </div></section>`,
      take: `<section class="band cream"><div class="wrap">
        <div class="head"><span class="kicker">Take it with you</span><h2>Download, print or ask</h2></div>
        <div class="grid g3">
          <div class="card pad"><span class="icon-box">${ic("download")}</span><h3 style="margin-top:12px">The spending record</h3><p class="small muted" style="margin-top:4px">Every record above, as a spreadsheet you can open in Excel or Google Sheets.</p><button class="btn primary block" style="margin-top:14px" data-csv>Download CSV</button></div>
          <div class="card pad"><span class="icon-box sky">${ic("printer")}</span><h3 style="margin-top:12px">This page</h3><p class="small muted" style="margin-top:4px">Print the summary and the record, or save them as a PDF.</p><button class="btn primary block" style="margin-top:14px" onclick="window.print()">Print or save as PDF</button></div>
          <div class="card pad"><span class="icon-box amber">${ic("mail")}</span><h3 style="margin-top:12px">A question about a record?</h3><p class="small muted" style="margin-top:4px">Email us the record number (the code in the second column) and we'll ask the group.</p><a class="btn primary block" style="margin-top:14px" href="mailto:${CONTACT}?subject=Spending%20record%20question">Email us</a></div>
        </div>
      </div></section>`,
    };
    const html =
      heroHtml(h, {
        actions: `<a class="btn gold lg" href="#/transparency/ledger">Jump to the spending record ${ic("arrow-down", "sm")}</a><button class="btn line-white lg" data-csv>${ic("download", "sm")} Download as CSV</button>`,
        stats: `<div>${count(T.raised_pesewas, "ghs")}<span>given, in ${plural(T.donations, "donation")}</span></div><div>${count(T.spent_pesewas, "ghs")}<span>spent and recorded</span></div><div>${count(T.spending_records)}<span>spending ${T.spending_records === 1 ? "record" : "records"}</span></div>`,
      }) + arrange("transparency", parts);
    return {
      html,
      mount(root) {
        const refresh = () => ((led.page = 1), ($("#lTable", root).innerHTML = tableHtml()), bindT());
        const bindT = () => {
          $$("[data-lp]", root).forEach((b) => (b.onclick = () => ((led.page = Number(b.dataset.lp)), ($("#lTable", root).innerHTML = tableHtml()), bindT())));
          $$("[data-led]", root).forEach((b) => (b.onclick = () => useModal(S.ledger.find((r) => r.id === b.dataset.led), S.ledger.find((r) => r.id === b.dataset.led).project)));
        };
        if ($("#lq", root)) {
          $("#lq", root).oninput = (e) => ((led.q = e.target.value), refresh());
          $("#lp", root).onchange = (e) => ((led.project = e.target.value), refresh());
          $("#lc", root).onchange = (e) => ((led.cat = e.target.value), refresh());
          $("#lr", root).onchange = (e) => ((led.range = e.target.value), refresh());
          bindT();
        }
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
      <div style="padding:20px;display:flex;flex-direction:column;gap:7px;flex:1">
        <div class="row" style="gap:8px"><span class="tag ${u.stage === "completed" ? "" : u.photo_path ? "amber" : "blue"}" style="font-size:11px;text-transform:uppercase">${kind}</span><span class="xs soft">${esc(u.community)} · ${day(u.date)}</span></div>
        <h3 style="font-size:16.5px;line-height:1.35">${esc(u.project)}</h3>
        <p class="small muted" style="flex:1">${esc(u.body)}</p>
        <p class="xs soft" style="border-top:1px solid var(--line);padding-top:10px">By ${esc(who(p) || "the student group")}</p>
      </div></a>`;
  };
  let heroTimer = null;
  async function stories() {
    const S = await site();
    const T = S.totals;
    const C = pageCms("stories");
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
        ${l.length > storyState.shown ? `<p class="center" style="margin-top:24px"><button class="btn outline" id="more">Show more stories</button></p>` : ""}`;
    };
    // The slideshow: the admins' pictures, else the groups' latest field photos.
    const own = (C.slides || []).map((x) => imgSrc(x.image || x)).filter(Boolean);
    const field = [...new Set([...S.updates.map((u) => u.photo_path), ...S.projects.map(coverOf)].filter(Boolean))].slice(0, 5).map(url);
    const slides = (own.length ? own : field.length >= 2 ? field : [IMG.hero, IMG.community, IMG.water, IMG.learn]).slice(0, 8);
    const sp = CMS.spotlight || {};
    const spot = {
      chip: sp.chip || "Spotlight",
      title: sp.title || (leadP ? leadP.title : ""),
      text: sp.text || (lead ? lead.body : ""),
      image: imgSrc(sp.image, lead && (lead.photo_path || coverOf(leadP || {})) ? url(lead.photo_path || coverOf(leadP)) : IMG.community),
      link: sp.link || (lead ? `#/project/${lead.project_id}` : "#/projects"),
      link_label: sp.link_label || "Read the full story",
      meta: sp.title ? "" : lead ? `${esc(lead.community)} · ${day(lead.date)}` : "",
    };
    const ba = S.projects
      .filter((p) => p.stage === "completed" && (p.photos || []).length + (p.cover_path ? 1 : 0) >= 2)
      .map((p) => ({ p, pics: [...new Set([p.cover_path, ...(p.photos || [])].filter(Boolean))] }))
      .filter((x) => x.pics.length >= 2)[0];
    const h = heroOf("stories", { kicker: "From the groups in the field", title: "Field stories and community updates", text: "Progress, photos and finished projects, posted by the student groups themselves.", image: IMG.hero });
    const parts = {
      spotlight: spot.title
        ? `<section class="band white"><div class="wrap spot">
          <div class="ph"><img src="${esc(spot.image)}" alt="" loading="lazy"></div>
          <div><span class="tag amber">${ic("star", "sm")} ${esc(spot.chip)}</span><h2>${titleHtml(spot.title)}</h2>${spot.meta ? `<div class="xs soft" style="margin-top:8px">${spot.meta}</div>` : ""}<p>${esc(excerpt(spot.text, 420))}</p>
          <a class="btn primary lg" style="margin-top:22px" href="${esc(spot.link)}">${esc(spot.link_label)} ${ic("arrow-right")}</a></div>
        </div></section>`
        : "",
      grid: `<section class="band mint"><div class="wrap">
        <div class="head"><span class="kicker">Latest from the field</span><h2>Every story, as the groups post it</h2><p>Filter by what you want to see.</p></div>
        <div class="pills" style="margin-bottom:24px" id="sKinds">${KINDS.map(([k, l]) => `<button class="pill ${storyState.cat === k ? "on" : ""}" data-k="${k}">${l}</button>`).join("")}</div>
        <div id="sGrid">${gridHtml()}</div>
      </div></section>`,
      beforeafter: ba
        ? `<section class="band white"><div class="wrap">
          <div class="head"><span class="kicker">Before and after</span><h2>${esc(ba.p.community || ba.p.title)}</h2><p>${esc(ba.p.title)}</p></div>
          <div class="grid g2">
            <div class="card" style="overflow:hidden"><div style="padding:12px 16px;font-weight:800">Before</div>${photo(ba.pics[0], ba.p.category, "r43")}</div>
            <div class="card" style="overflow:hidden"><div style="padding:12px 16px;font-weight:800">After</div>${photo(ba.pics[ba.pics.length - 1], ba.p.category, "r43")}</div>
          </div>
          <p class="center small muted" style="margin-top:14px">${ba.p.spent_pesewas ? `${GHS(ba.p.spent_pesewas)} spent, as recorded by the group.` : "Photos posted by the group."} <a href="#/project/${ba.p.id}">See the project</a></p></div></section>`
        : "",
      newsletter: `<section class="band white"><div class="wrap">
        <div class="green-panel news">
          <div><span class="icon-box" style="background:rgba(255,255,255,.15);color:#fff">${ic("mail")}</span><h3 style="font-size:28px;margin-top:14px">Hear about new stories</h3><p style="color:rgba(255,255,255,.8);margin-top:8px">Occasional round-ups of new projects, field photos and finished work. No spam, and you can leave any time.</p></div>
          <div><form id="sForm" novalidate><input class="input" id="sEmail" type="email" placeholder="Your email address" aria-label="Email"><button class="btn gold" type="submit">Keep me posted</button></form>
          <p class="xs" style="color:rgba(255,255,255,.65);margin-top:10px;padding-left:14px">${plural(T.communities, "community", "communities")} · ${plural(S.updates.length, "update")} so far</p></div>
        </div>
      </div></section>`,
    };
    const html =
      heroHtml(h, {
        cls: "tall",
        slides,
        actions: lead ? `<a class="btn gold lg" href="#/project/${lead.project_id}">Read the latest ${ic("arrow-right")}</a><a class="btn line-white lg" href="#/projects">See the projects</a>` : "",
        stats: `<div>${count(S.updates.length)}<span>updates</span></div><div>${count(T.communities)}<span>${T.communities === 1 ? "community" : "communities"}</span></div><div>${count(T.completed)}<span>completed</span></div>`,
      }) + arrange("stories", parts);
    return {
      html,
      mount(root) {
        const imgs = $$(".hero .slides img", root);
        const dots = $$("[data-slide-dot]", root);
        let i = 0;
        const show = (n) => {
          i = (n + imgs.length) % imgs.length;
          imgs.forEach((x, k) => x.classList.toggle("on", k === i));
          dots.forEach((x, k) => x.classList.toggle("on", k === i));
        };
        if (imgs.length > 1) {
          heroTimer = setInterval(() => show(i + 1), 3600);
          dots.forEach((d) => (d.onclick = () => (clearInterval(heroTimer), show(Number(d.dataset.slideDot)), (heroTimer = setInterval(() => show(i + 1), 3600)))));
        }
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
        if ($("#sForm", root)) signupForm($("#sForm", root), () => ({ kind: "stories", email: $("#sEmail", root).value }), "You're on the list. Thank you!");
      },
    };
  }
  const signupForm = (form, data, done) => {
    form.onsubmit = async (e) => {
      e.preventDefault();
      const d = data();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(d.email || "").trim())) return toast("Enter a valid email address.");
      if ((d.kind === "involved" || d.kind === "contact") && !String(d.name || "").trim()) return toast("Enter your name.");
      if (d.kind === "contact" && !String(d.message || "").trim()) return toast("Write your message.");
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
    const h = heroOf("about", { kicker: "About us", title: "From fieldwork findings to *real community action*", text: "The TTFPP App helps UDS students through the Third Trimester Field Practical Programme: surveys, analysis, reports and proposals. Then it gives the need each community ranks highest a public page, so people who want to help can see it, fund it and check how the money is used.", image: IMG.learn });
    const parts = {
      why: `<section class="band white"><div class="wrap cols-55">
        <div class="card" style="overflow:hidden;border-radius:24px"><div class="ph" style="height:380px"><img src="${IMG.hero}" alt="" loading="lazy"></div></div>
        <div>
          <span class="kicker">Why it exists</span>
          <h2 style="font-size:36px;margin-top:10px">A report shouldn't be where a community's need ends</h2>
          <p style="font-size:18px;font-weight:600;line-height:1.5;margin-top:16px">Every year, TTFPP students spend weeks learning what their host communities need. Too often, the report is handed in and the need stays where it was.</p>
          <p class="muted" style="margin-top:12px">The TTFPP App was started by a UDS student to change that. It makes the fieldwork itself easier: surveys that work offline, a group's figures in one place, and help writing the report. And it carries the work one step further: a Level 200 group's costed proposal for its community's top need becomes a fundraiser anyone can support, with the money going straight to the group and every spending shown in public.</p>
        </div>
      </div></section>`,
      who: `<section class="band mint"><div class="wrap">
        <div class="head"><span class="kicker">The team</span><h2>Who's behind it</h2></div>
        <div class="grid g2">
          <div class="card pad"><span class="icon-box">${ic("sprout")}</span><h3 style="margin-top:12px">${DEV}</h3><p class="muted" style="margin-top:8px">A one-person software startup in Tamale, founded by a student at the University for Development Studies. The founder designs, builds and runs The TTFPP App and ${BRAND}, with feedback from the students who use them.</p></div>
          <div class="card pad"><span class="icon-box amber">${ic("shield-check")}</span><h3 style="margin-top:12px">Independent, and open about it</h3><p class="muted" style="margin-top:8px">${BRAND} is not an official UDS or TTFPP website. The university runs the programme; the app is a tool students choose to use. Donations go straight to each group's account, and the app takes no share.</p></div>
        </div>
      </div></section>`,
      contact: `<section class="band white" id="contact"><div class="wrap">
        <div class="cols-75">
          <form class="card pad" id="cForm" novalidate>
            <span class="kicker">Contact us</span><h2 style="font-size:30px;margin-top:10px">Send us a message</h2><p class="muted" style="margin-top:6px">Questions about a project, a donation, the app or your data. We reply by email.</p>
            <div class="grid g2" style="gap:14px;margin-top:18px"><div class="field"><label for="cName">Your name</label><input class="input" id="cName" autocomplete="name" required></div>
            <div class="field" style="margin-top:0"><label for="cEmail">Your email</label><input class="input" id="cEmail" type="email" autocomplete="email" placeholder="you@example.com" required></div></div>
            <div class="field"><label for="cPhone">Phone number (optional)</label><input class="input" id="cPhone" type="tel" autocomplete="tel" placeholder="e.g. 024 123 4567"></div>
            <div class="field"><label for="cMsg">Your message</label><textarea class="input" id="cMsg" rows="5" required></textarea></div>
            <button class="btn primary lg" type="submit" style="margin-top:16px">Send message ${ic("send", "sm")}</button>
          </form>
          <div class="card pad" style="background:var(--cream);border-color:#f3e2bf">
            <h3>Other ways to reach us</h3>
            <ul class="checks" style="margin-top:12px">
              <li>${ic("mail")}<div><b>Email</b><div class="small muted"><a href="mailto:${CONTACT}">${CONTACT}</a></div></div></li>
              <li>${ic("map-pin")}<div><b>${DEV}</b><div class="small muted">Tamale, Northern Region, Ghana</div></div></li>
              <li>${ic("circle-question-mark")}<div><b>Common questions</b><div class="small muted"><a href="#/faq">Read the FAQ</a></div></div></li>
            </ul>
            ${T ? `<p class="small muted" style="border-top:1px solid #f3e2bf;margin-top:14px;padding-top:12px">${plural(T.projects, "project")} listed · ${plural(T.communities, "community", "communities")} · ${GHS(T.raised_pesewas)} given so far</p>` : ""}
          </div>
        </div>
      </div></section>`,
    };
    const html =
      heroHtml(h, {
        cls: "tall",
        actions: `<a class="btn gold lg" href="#/projects">Explore the projects ${ic("arrow-right")}</a><a class="btn line-white lg" href="#/about" id="toContact">Contact us</a>`,
        stats: `<div><b>Tamale</b><span>where it's built</span></div><div><b>2</b><span>levels: 100 and 200</span></div><div><b>GH₵0</b><span>our share of gifts</span></div>`,
      }) + arrange("about", parts);
    return {
      html,
      mount(root) {
        const tc = $("#toContact", root);
        if (tc) tc.onclick = (e) => (e.preventDefault(), $("#contact", root)?.scrollIntoView({ behavior: "smooth" }));
        const f = $("#cForm", root);
        if (f) signupForm(f, () => ({ kind: "contact", name: $("#cName", root).value, email: $("#cEmail", root).value, phone: $("#cPhone", root).value, message: $("#cMsg", root).value }), "Thank you! We'll reply by email soon.");
      },
    };
  }

  // ══ GET INVOLVED ═════════════════════════════════════════════════════
  const ROLES = [
    ["package", "Donate items", "Give what a project needs", "Cement, roofing sheets, books, desks, tools, seedlings or medical supplies. Tell us what you can give and we will match it to a group's budget and arrange delivery with them.", "Individuals and businesses", "amber"],
    ["handshake", "Partner with us", "Work with us as an organisation", "Companies, NGOs, alumni groups and foundations: match community donations, adopt a whole project, or support the projects in a district you care about.", "Organisations and businesses", "sky"],
  ];
  async function involved() {
    const S = await site().catch(() => null);
    const T = S ? S.totals : { projects: 0, communities: 0, fundraisers: 0, donations: 0 };
    const h = heroOf("involved", { kicker: "Help in other ways", title: "Get involved *beyond donations*", text: "Groups have the community's trust and a costed plan. What they often lack is the materials to build it, or a partner who can help fund the rest. That could be you.", image: IMG.community });
    const parts = {
      roles: `<section class="band white" id="roles"><div class="wrap">
        <div class="head"><span class="kicker">Ways to help</span><h2>Two ways to help</h2><p>Pick one. It fills in the form below.</p></div>
        <div class="grid g2">
          ${ROLES.map(([i, t, sub, d, chip, tone]) => `<button class="card way" data-role="${esc(t)}"><span class="icon-box ${tone}" style="width:58px;height:58px">${ic(i, "xl")}</span><h3>${t}</h3><div style="font-weight:700">${sub}</div><p class="muted">${d}</p><span class="tag plain" style="align-self:flex-start">${chip}</span><span class="go">${t === "Partner with us" ? "Partner with us" : "I'd like to give items"} ${ic("arrow-right", "sm")}</span></button>`).join("")}
        </div>
      </div></section>`,
      form: `<section class="band mint" id="form"><div class="wrap">
        <div class="head"><span class="kicker">Get in touch</span><h2>Tell us how you'd like to help</h2><p>Send your details and we will get back to you within 48 hours.</p></div>
        <div class="cols-75">
          <form class="card pad" id="iForm" novalidate>
            <h3>Expression of interest</h3>
            <div class="grid g2" style="gap:14px;margin-top:14px"><div class="field"><label for="iName">Full name</label><input class="input" id="iName" autocomplete="name" placeholder="e.g. Ama Boateng" required></div>
            <div class="field" style="margin-top:0"><label for="iPhone">Phone number</label><input class="input" id="iPhone" type="tel" autocomplete="tel" placeholder="e.g. 024 123 4567"></div></div>
            <div class="field"><label for="iEmail">Email address</label><input class="input" id="iEmail" type="email" autocomplete="email" placeholder="you@example.com" required></div>
            <div class="field"><label for="iRole">How you'd like to help</label><select class="select input" id="iRole">${ROLES.map((r) => `<option>${esc(r[1])}</option>`).join("")}<option>Something else</option></select></div>
            <div class="field"><label for="iRegion">Where you are</label><select class="select input" id="iRegion">${["Northern", "Savannah", "North East", "Upper East", "Upper West", "Bono, Bono East or Ahafo", "Ashanti", "Greater Accra", "Another region of Ghana", "Outside Ghana"].map((r) => `<option>${r}</option>`).join("")}</select></div>
            <div class="field"><label for="iMsg">What you'd like to give, or how you'd like to partner</label><textarea class="input" id="iMsg" rows="4" placeholder="e.g. 50 bags of cement for a classroom project, or your organisation and what it would like to support"></textarea></div>
            <label class="chip-check" style="margin-top:12px"><input type="checkbox" id="iOk"> I'm happy for ${BRAND} to contact me about this.</label>
            <button class="btn primary block lg" type="submit" style="margin-top:16px">Send</button>
          </form>
          <div class="card pad" style="background:var(--cream);border-color:#f3e2bf">
            <h3 style="color:var(--green)">What you can expect</h3>
            <ul class="checks" style="margin-top:12px">
              <li>${ic("receipt")}<div><b>An open spending record</b><div class="small muted">Every project you help shows what was spent, on what, and when.</div></div></li>
              <li>${ic("megaphone")}<div><b>Updates from the group</b><div class="small muted">Photos and progress posted by the students as the work goes on.</div></div></li>
              <li>${ic("users")}<div><b>Direct contact with the group</b><div class="small muted">We put you in touch with the students who know the community best.</div></div></li>
              <li>${ic("star")}<div><b>Thanks in public</b><div class="small muted">Donors appear on the project's supporters list, unless they give anonymously.</div></div></li>
            </ul>
            <p class="small muted" style="border-top:1px solid #f3e2bf;padding-top:12px;margin-top:12px">Questions? Write to <a href="mailto:${CONTACT}">${CONTACT}</a></p>
          </div>
        </div>
      </div></section>`,
    };
    const html =
      heroHtml(h, {
        actions: `<a class="btn gold lg" href="#/involved" id="toRoles">See the ways to help ${ic("arrow-right")}</a><a class="btn line-white lg" href="#/involved" id="toForm">Send us a message</a>`,
        stats: `<div>${count(T.projects)}<span>projects listed</span></div><div>${count(T.communities)}<span>${T.communities === 1 ? "community" : "communities"}</span></div><div>${count(T.fundraisers)}<span>${T.fundraisers === 1 ? "fundraiser" : "fundraisers"}</span></div>`,
      }) + arrange("involved", parts);
    return {
      html,
      mount(root) {
        const go = (id) => $(id, root)?.scrollIntoView({ behavior: "smooth" });
        $("#toRoles", root).onclick = (e) => (e.preventDefault(), go("#roles"));
        $("#toForm", root).onclick = (e) => (e.preventDefault(), go("#form"));
        const form = $("#iForm", root);
        const pick = (role) => {
          if (!form) return;
          $("#iRole", root).value = role;
          $$("[data-role]", root).forEach((b) => b.classList.toggle("on", b.dataset.role === role));
        };
        $$("[data-role]", root).forEach((b) => (b.onclick = () => (pick(b.dataset.role), go("#form"), setTimeout(() => $("#iName", root)?.focus(), 450))));
        if (!form) return;
        $("#iRole", root).onchange = (e) => pick(e.target.value);
        signupForm(
          form,
          () => ({ kind: "involved", name: $("#iName", root).value, email: $("#iEmail", root).value, phone: $("#iPhone", root).value, role: $("#iRole", root).value, region: $("#iRegion", root).value, message: $("#iMsg", root).value }),
          "Thank you! We'll get back to you within 48 hours.",
        );
        const sub = form.onsubmit;
        form.onsubmit = (e) => {
          if (!$("#iOk", root).checked) {
            e.preventDefault();
            return toast("Tick the box so we can contact you back.");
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
        "Read the text, add your photos and front matter.",
        "Export the report to share and print. Level 200 groups also write their proposal and budget here.",
      ],
    ],
  };
  async function download() {
    const S = await site().catch(() => null);
    const st = (S && S.settings) || {};
    const h = heroOf("download", { kicker: "For UDS students on the TTFPP", title: "Fieldwork made simple: *get The TTFPP App*", text: "Made for UDS Level 100 and Level 200 students on the Third Trimester Field Practical Programme. Fill your surveys offline, follow your group's progress, see your community's figures and build your report.", image: IMG.learn });
    const parts = {
      features: `<section class="band white"><div class="wrap">
        <div class="head"><span class="kicker">Inside the app</span><h2>Built for the realities of fieldwork</h2><p>Tools for surveying in the community and working as a group.</p></div>
        <div class="cols-55" style="align-items:center">
          <div class="grid g2">
            ${[
              ["wifi-off", "Surveys without a connection", "Household, school, health facility, business and chief surveys with no data. They send by themselves when you're back online.", ""],
              ["users", "Your whole group, in step", "See who has done what, what's left this week and how far the group has come.", "sky"],
              ["chart-column", "Your community in figures", "Population, water, schools, health and the economy, worked out from your group's surveys.", "amber"],
              ["file-text", "Help with your report", "Sections are written from your group's own survey data, then you export the report.", "clay"],
            ]
              .map(([i, t, d, tone]) => `<div class="card pad reveal"><span class="icon-box ${tone}">${ic(i)}</span><h3 style="margin-top:12px;font-size:16.5px">${t}</h3><p class="muted small" style="margin-top:6px">${d}</p></div>`)
              .join("")}
          </div>
          <div class="phones hide-sm">${phone("survey")}${phone("analysis")}</div>
        </div>
      </div></section>`,
      steps: `<section class="band mint"><div class="wrap">
        <div class="head"><span class="kicker">Get started</span><h2>Get started in three steps</h2><p>Set up your group before you leave for the community.</p></div>
        <div class="grid g3">
          ${[
            ["smartphone", "Download and join your group", "Install the app, sign in, and enter your level, campus and group number (for example Level 100, Group 12).", ""],
            ["clipboard-list", "Fill your surveys in the field", "Record what you find in households, schools and health facilities. No data needed: it sends when you're back online.", "amber"],
            ["file-text", "Build your report together", "When the data is in, generate your report sections, then export the report for submission.", "clay"],
          ]
            .map(([i, t, d, tone]) => `<div class="card step-card reveal"><div class="top"><span class="icon-box ${tone}" style="width:52px;height:52px">${ic(i, "lg")}</span><h3>${t}</h3></div><p class="muted small">${d}</p></div>`)
            .join("")}
        </div>
      </div></section>`,
      guides: `<section class="band white"><div class="wrap">
        <div class="head"><span class="kicker">Help</span><h2>Quick guides</h2><p>Short, step-by-step help for the things students ask about most.</p></div>
        <div class="grid g3">
          ${[
            ["setup", "home"],
            ["offline", "survey"],
            ["report", "report-export"],
          ]
            .map(([k, shot]) => `<button class="card" data-guide="${k}" style="overflow:hidden;text-align:left;padding:0;border:1px solid var(--line)"><div class="ph" style="height:180px;background:linear-gradient(135deg,var(--mint),#fff)"><img src="${SHOT(shot)}" alt="" style="object-fit:cover;object-position:top" loading="lazy"></div><div style="padding:18px"><h3>${GUIDES[k][0]}</h3><div class="small muted" style="margin-top:4px">Guide · ${GUIDES[k][1].length} steps</div></div></button>`)
            .join("")}
        </div>
      </div></section>`,
      help: `<section class="band tight white"><div class="wrap">
        <div class="help-band">
          <span class="icon-box" style="width:58px;height:58px">${ic("life-buoy", "lg")}</span>
          <div><h3 style="font-size:24px">Need help in the field?</h3><p class="muted" style="margin-top:6px">Email us with what you were doing and what you see, and we'll help you sort it out.</p></div>
          <a class="btn primary lg" href="mailto:${CONTACT}?subject=Help%20with%20The%20TTFPP%20App">${ic("mail")} Email support</a>
        </div>
      </div></section>`,
    };
    const html =
      heroHtml(h, {
        cls: "tall",
        actions: badges(st),
        stats: `<div><b>Android</b><span>${st.app_version ? `version ${esc(st.app_version)}` : "phones"}</span></div><div><b>Offline</b><span>surveys</span></div><div><b>L100 & L200</b><span>students</span></div>`,
        side: `<div class="phones">${phone("home")}${phone("report")}</div>`,
      }) + arrange("download", parts);
    return {
      html,
      mount(root) {
        bindBadges(root, st);
        $$("[data-guide]", root).forEach((b) => {
          const [t, steps] = GUIDES[b.dataset.guide];
          b.onclick = () => modal(t, `<ol style="margin:0;padding-left:20px;display:grid;gap:10px">${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><p class="xs soft" style="margin-top:16px">Still stuck? Email <a href="mailto:${CONTACT}">${CONTACT}</a>.</p>`);
        });
      },
    };
  }

  // ══ FAQ ══════════════════════════════════════════════════════════════
  const faqState = { cat: "All", q: "" };
  async function faq() {
    await site().catch(() => null);
    const all = FAQS();
    const cats = ["All", ...new Set(all.map((f) => f.c))];
    const list = () => all.filter((f) => (faqState.cat === "All" || f.c === faqState.cat) && (!faqState.q || (f.q + " " + f.a).toLowerCase().includes(faqState.q.toLowerCase())));
    const h = heroOf("faq", { kicker: "Help", title: "Questions, answers and policies", text: "Straight answers about the platform, where donations go, how projects are chosen and how to reach us.", image: IMG.water });
    const html =
      heroHtml(h, { cls: "short", actions: `<div class="search big" style="width:min(520px,100%)">${ic("search")}<input class="input" id="fq" placeholder="Search questions or policies…" value="${esc(faqState.q)}" aria-label="Search questions"></div>` }) +
      `<section class="band mint"><div class="wrap" style="max-width:900px">
      <div class="pills" style="margin-bottom:24px" id="fCats">${cats.map((c) => `<button class="pill ${faqState.cat === c ? "on" : ""}" data-c="${esc(c)}">${c === "All" ? `All questions (${all.length})` : esc(c)}</button>`).join("")}</div>
      <div id="fList">${faqHtml(list(), true)}</div>
    </div></section>
    <section class="band white"><div class="wrap">
      <div class="head"><span class="kicker">Policies</span><h2>Policies</h2><p>What we collect, the rules for using the app, and how to leave.</p></div>
      <div class="grid g3">
        ${[
          ["shield", "Privacy Policy", "What the app and this site collect, why, who sees it and how long it's kept.", ASSET + "privacy/", "Read the Privacy Policy", ""],
          ["file-text", "Terms of Service", "The rules for using the app, payments, donations and refunds.", ASSET + "terms/", "Read the Terms", "sky"],
          ["user-x", "Delete your account", "How to delete your account, in the app or by email, and what happens to your data.", ASSET + "delete-account/", "Delete an account", "clay"],
        ]
          .map(([i, t, d, hr, l, tone]) => `<div class="card pad"><span class="icon-box ${tone}">${ic(i)}</span><h3 style="margin-top:12px">${t}</h3><p class="muted small" style="margin-top:6px">${d}</p><a class="btn ghost" style="margin-top:8px" href="${hr}">${l} ${ic("arrow-right", "sm")}</a></div>`)
          .join("")}
      </div>
    </div></section>
    <section class="band cream"><div class="wrap">
      <div class="help-band" style="background:#fff">
        <span class="icon-box" style="width:58px;height:58px">${ic("mail", "lg")}</span>
        <div><h3 style="font-size:24px">Still have a question?</h3><p class="muted" style="margin-top:6px">Every message is read and answered. Write to ${CONTACT}.</p></div>
        <a class="btn primary lg" href="#/about" onclick="setTimeout(()=>document.getElementById('contact')?.scrollIntoView({behavior:'smooth'}),400)">Contact us</a>
      </div>
    </div></section>`;
    return {
      html,
      mount(root) {
        const refresh = () => (($("#fList", root).innerHTML = faqHtml(list(), true)), bindFaq(root));
        $("#fq", root).oninput = (e) => ((faqState.q = e.target.value), refresh());
        $$("#fCats .pill", root).forEach((b) => (b.onclick = () => ((faqState.cat = b.dataset.c), $$("#fCats .pill", root).forEach((x) => x.classList.toggle("on", x === b)), refresh())));
        bindFaq(root);
      },
    };
  }

  // ── router ───────────────────────────────────────────────────────────
  const PAGES = { "": home, what: home, map: home, projects, project: projectPage, give: givePage, receipt: receiptPage, transparency, stories, about, involved, download, faq };
  let seq = 0;
  const PAGE_TITLE = document.title;
  async function render() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [r, ...rest] = raw.split("/");
    const arg = rest.join("/");
    const fn = PAGES[r] || home;
    const root = $("#app");
    const n = ++seq;
    clearInterval(heroTimer);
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
    animate(root);
    // A section on its own page keeps that page's title (the one search engines show).
    if (r === (window.SITE_START || "") && !arg) document.title = PAGE_TITLE;
    else document.title = (r && r !== "what" && r !== "map" ? (TITLES[r] || "") + " · " : "") + BRAND;
    const anchor = r === "what" ? "about" : r === "map" ? "map" : r === "transparency" && arg === "ledger" ? "ledger" : null;
    if (anchor) setTimeout(() => $("#" + anchor)?.scrollIntoView({ behavior: "smooth" }), 60);
    else window.scrollTo(0, 0);
    setSolid();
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
          alternateName: ["TTFPP App", "TTFPP Companion", "TTFPP Impact"],
          operatingSystem: "Android",
          applicationCategory: "EducationalApplication",
          description: "The app for UDS students on the Third Trimester Field Practical Programme (TTFPP): offline surveys, group progress, analysis and reports.",
          downloadUrl: links[0],
          installUrl: st.play_url || links[0],
          ...(st.app_version ? { softwareVersion: st.app_version } : {}),
          offers: { "@type": "Offer", price: "0", priceCurrency: "GHS" },
          publisher: { "@type": "Organization", name: DEV },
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

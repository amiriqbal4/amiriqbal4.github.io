/* site.js: builds the page from the files in content/. */
(function () {
  "use strict";

  const SITE = window.SITE || {};
  const FILES = {
    settings: "content/settings.js", profile: "content/profile.js", news: "content/news.js",
    research: "content/research.js", publications: "content/publications.js",
    experience: "content/experience.js", education: "content/education.js",
    skills: "content/skills.js", awards: "content/awards.js",
  };
  const IS_PREVIEW = location.protocol === "file:" ||
    /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(location.hostname) ||
    location.pathname.indexOf("/code/ports/") === 0;
  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const notes = { errors: (window.__siteErrors || []).slice(), todo: [] };

  // ---------------------------------------------------------------- helpers
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const list = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => {
    u = String(u == null ? "" : u).trim();
    return /^(javascript|vbscript|data):/i.test(u) ? "" : u;
  };
  const isExternal = (u) => /^https?:\/\//i.test(u);
  const linkAttrs = (u) => `href="${esc(safeUrl(u))}"${isExternal(u) ? ' target="_blank" rel="noopener"' : ""}`;

  // Tiny formatter: **bold**, *italic*, [text](url)
  const md = (s) => esc(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => `<a ${linkAttrs(u.replace(/&amp;/g, "&"))}>${t}</a>`)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*]+?)\*/g, "$1<em>$2</em>");

  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtDate(d) {
    const s = String(d == null ? "" : d).trim();
    if (!s) return "";
    if (/^(present|now|current)$/i.test(s)) return "Present";
    const m = s.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/);
    if (!m) return esc(s);
    const mon = MONTHS[parseInt(m[2], 10) - 1] || "";
    return (m[3] ? `${mon} ${parseInt(m[3], 10)}, ` : `${mon} `) + m[1];
  }
  const range = (a, b) => [fmtDate(a), fmtDate(b)].filter(Boolean).join(" – ");
  const initials = (name) => (String(name || "").match(/\(([A-Z]{2,5})\)/) || [])[1] || String(name || "").replace(/\(.*?\)/g, "").split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w) && !/^(of|and|the|for|at|de)$/i.test(w))
    .map((w) => w[0].toUpperCase()).slice(0, 3).join("") || "•";

  // Icons (Feather-style line icons, MIT licence)
  const ICONS = {
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    scholar: '<path d="M22 9 12 4 2 9l10 5 10-5z"/><path d="M6 11v5c3 2.7 9 2.7 12 0v-5"/><line x1="22" y1="9" x2="22" y2="15"/>',
    github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    orcid: '<circle cx="12" cy="12" r="10"/><line x1="8.5" y1="10.5" x2="8.5" y2="16.5"/><line x1="8.5" y1="7.4" x2="8.5" y2="7.6"/><path d="M12 7.5h2.2a4.5 4.5 0 0 1 0 9H12z"/>',
    researchgate: '<circle cx="12" cy="12" r="10"/><path d="M9.5 16.5v-9H13a2.6 2.6 0 0 1 0 5.2H9.5m3.4 0 3 3.8"/>',
    youtube: '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/>',
    xlogo: '<path d="M4 4l7.4 9.9L4.5 20h1.7l6-5.3L16 20h4l-7.7-10.3L18.9 4h-1.7l-5.6 5L8 4z"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    play: '<polygon points="7 4 20 12 7 20 7 4" fill="currentColor"/>',
    video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    quote: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    award: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
    slides: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    arrow: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    left: '<polyline points="15 18 9 12 15 6"/>',
    right: '<polyline points="9 18 15 12 9 6"/>',
  };
  const icon = (name) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ""}</svg>`;

  // ----------------------------------------------------------- data checks
  Object.keys(FILES).forEach((key) => {
    if (SITE[key] === undefined) {
      notes.errors.push(`${FILES[key]} did not load. Look for a missing comma, quote or bracket near the last change you made in that file.`);
    }
  });

  const settings = Object.assign({
    sections: ["about", "news", "research", "publications", "experience", "education", "skills", "awards", "contact"],
    nav: null, titles: {}, intros: {}, highlightAuthors: [], accent: "", newsShown: 4, lastUpdated: "",
  }, SITE.settings || {});
  const profile = Object.assign({ name: "", links: {}, about: [], interests: [], highlights: [] }, SITE.profile || {});
  const research = list(SITE.research).filter(Boolean);
  const pubs = list(SITE.publications).filter(Boolean);
  const experience = list(SITE.experience).filter(Boolean);
  const education = list(SITE.education).filter(Boolean);
  const skills = list(SITE.skills).filter(Boolean);
  const awards = list(SITE.awards).filter(Boolean);
  const news = list(SITE.news).filter(Boolean);

  const DEFAULT_TITLES = {
    about: "About", news: "News", research: "Research", publications: "Publications", experience: "Experience",
    education: "Education", skills: "Skills", awards: "Honors & Awards", contact: "Contact",
  };
  const title = (s) => (settings.titles && settings.titles[s]) || DEFAULT_TITLES[s] || s;
  const intro = (s) => (settings.intros && settings.intros[s]) || "";

  const pubById = {};
  pubs.forEach((p, i) => {
    if (!p.id) { p.id = `pub${i + 1}`; notes.errors.push(`publications.js: entry ${i + 1} ("${String(p.title || "").slice(0, 40)}") has no id.`); }
    if (pubById[p.id]) notes.errors.push(`publications.js: the id "${p.id}" is used twice. Ids must be unique.`);
    pubById[p.id] = p;
  });
  const projectsByPub = {};
  research.forEach((r, i) => {
    if (!r.id) { r.id = `project-${i + 1}`; notes.errors.push(`research.js: entry ${i + 1} ("${String(r.title || "").slice(0, 40)}") has no id.`); }
    list(r.publications).forEach((pid) => {
      if (!pubById[pid] && SITE.publications !== undefined) notes.errors.push(`research.js: project "${r.id}" lists publication "${pid}", which is not in publications.js.`);
      (projectsByPub[pid] = projectsByPub[pid] || []).push(r);
    });
  });

  // ------------------------------------------------------------ counts
  const PEER_REVIEWED = ["journal", "conference", "workshop", "book-chapter"];
  const counts = {
    published: pubs.filter((p) => PEER_REVIEWED.includes(p.type)).length,
    underReview: pubs.filter((p) => p.type === "under-review").length,
    journals: pubs.filter((p) => p.type === "journal").length,
    conferences: pubs.filter((p) => p.type === "conference").length,
    projects: research.length,
  };
  const fill = (s) => String(s == null ? "" : s).replace(/\{(\w+)\}/g, (m, k) => (k in counts ? counts[k] : m));

  // ------------------------------------------------------------ media
  function youtubeId(u) { const m = String(u).match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([\w-]{11})/); return m ? m[1] : ""; }
  function vimeoId(u) { const m = String(u).match(/vimeo\.com\/(?:video\/)?(\d+)/); return m ? m[1] : ""; }
  // Start time from a YouTube link: ?t=4s, &t=1m30s, &start=90 (seconds)
  function youtubeStart(u) {
    const m = String(u).match(/[?&#](?:t|start)=([\dhms]+)/);
    if (!m) return 0;
    if (/^\d+$/.test(m[1])) return parseInt(m[1], 10);
    const part = (unit) => { const x = m[1].match(new RegExp(`(\\d+)${unit}`)); return x ? parseInt(x[1], 10) : 0; };
    return part("h") * 3600 + part("m") * 60 + part("s");
  }
  function normMedia(m) {
    if (!m) return null;
    if (typeof m === "string") m = { src: m };
    const src = safeUrl(m.src);
    if (!src) return null;
    let type = m.type;
    if (!type) {
      if (youtubeId(src) && /youtu/.test(src)) type = "youtube";
      else if (/vimeo\.com/.test(src)) type = "vimeo";
      else if (/\.(mp4|webm|m4v|mov|ogv)(\?|#|$)/i.test(src)) type = "video";
      else type = "image";
    }
    return Object.assign({}, m, { src, type });
  }
  // where: "card" (silent loop, click opens details) or "gallery" (full player)
  function mediaHTML(m, where, label) {
    const fit = m.fit === "contain" ? " fit-contain" : "";
    const alt = esc(m.alt || m.caption || label || "");
    // position: which part stays visible when a card crops the picture to 16:9, e.g. "center bottom" or "50% 85%"
    const pos = where === "card" && m.position ? ` style="object-position: ${esc(m.position)}"` : "";
    if (m.type === "image") {
      return `<img class="media-el${fit}" src="${esc(m.src)}" alt="${alt}" loading="lazy" decoding="async"${pos}>`;
    }
    if (m.type === "video") {
      const loop = m.loop !== false;
      const poster = m.poster ? ` poster="${esc(safeUrl(m.poster))}"` : "";
      if (where === "card" && (!loop || REDUCED_MOTION)) {
        return `<span class="media-video-still${fit}">${m.poster ? `<img class="media-el${fit}" src="${esc(safeUrl(m.poster))}" alt="${alt}" loading="lazy"${pos}>` : ""}<span class="play-badge">${icon("play")}</span></span>`;
      }
      const auto = loop && !REDUCED_MOTION;
      return `<video class="media-el${fit}" src="${esc(m.src)}"${poster} ${auto ? "data-autoplay muted loop" : "controls"} playsinline preload="${auto ? "metadata" : "none"}"${where === "gallery" && auto ? " controls" : ""} aria-label="${alt}"${pos}></video>`;
    }
    if (m.type === "youtube" || m.type === "vimeo") {
      const id = m.type === "youtube" ? youtubeId(m.src) : vimeoId(m.src);
      const thumb = m.poster ? safeUrl(m.poster) : m.type === "youtube" ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
      const start = m.type === "youtube" ? (m.start != null ? Number(m.start) || 0 : youtubeStart(m.src)) : 0;
      const embed = m.type === "youtube"
        ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${start > 0 ? `&start=${start}` : ""}`
        : `https://player.vimeo.com/video/${id}?autoplay=1`;
      const inner = `${thumb ? `<img class="media-el" src="${esc(thumb)}" alt="" loading="lazy"${pos}>` : ""}<span class="play-badge">${icon("play")}</span>`;
      if (where === "card") return `<span class="media-embed-still">${inner}</span>`;
      return `<button type="button" class="media-embed-still" data-embed="${esc(embed)}" aria-label="Play video${m.caption ? ": " + esc(m.caption) : ""}">${inner}</button>`;
    }
    return "";
  }

  // ------------------------------------------------------------ sections
  function sectionHead(id) {
    const i = intro(id);
    return `<header class="section-head"><h2 id="${id}-title">${esc(title(id))}</h2>${i ? `<p>${md(i)}</p>` : ""}</header>`;
  }
  const chips = (items, cls) => list(items).length ? `<ul class="chips ${cls || ""}">${list(items).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "";

  function socialLinks(extraClass) {
    const L = profile.links || {};
    const meta = [["scholar", "Google Scholar", "scholar"], ["linkedin", "LinkedIn", "linkedin"], ["github", "GitHub", "github"],
      ["orcid", "ORCID", "orcid"], ["researchgate", "ResearchGate", "researchgate"], ["youtube", "YouTube", "youtube"], ["x", "X", "xlogo"]];
    return meta.filter(([k]) => L[k]).map(([k, label, ic]) =>
      `<a class="btn btn-ghost ${extraClass || ""}" ${linkAttrs(L[k])}>${icon(ic)}<span>${label}</span></a>`).join("");
  }
  const cvButton = (cls) => profile.cv ? `<a class="btn ${cls}" data-cv ${linkAttrs(profile.cv)} download>${icon("download")}<span>Download CV</span></a>` : "";
  const emailButton = (cls) => profile.email ? `<a class="btn ${cls}" href="mailto:${esc(profile.email)}">${icon("mail")}<span>Email me</span></a>` : "";

  function renderAbout() {
    const p = profile;
    const cur = p.current || {};
    const curHTML = cur.role ? `<span class="hero-role">${esc(cur.role)}${cur.org ? ` · ${cur.url ? `<a ${linkAttrs(cur.url)}>${esc(cur.org)}</a>` : esc(cur.org)}` : ""}</span>` : "";
    const stats = list(p.highlights).length ? `<div class="container"><ul class="stats">${list(p.highlights).map((h) =>
      `<li><span class="stat-value">${esc(fill(h.value))}</span><span class="stat-label">${md(fill(h.label))}</span></li>`).join("")}</ul></div>` : "";
    return `<section id="about" class="section hero" aria-labelledby="about-name">
      <div class="container hero-grid">
        <div class="hero-text">
          ${p.headline ? `<p class="eyebrow">${esc(p.headline)}</p>` : ""}
          <h1 id="about-name">${esc(p.name)}${p.credentials ? `<span class="cred">, ${esc(p.credentials)}</span>` : ""}</h1>
          ${p.tagline ? `<p class="lead">${md(p.tagline)}</p>` : ""}
          ${p.status ? `<p class="status"><span class="status-dot" aria-hidden="true"></span>${esc(p.status)}</p>` : ""}
          <div class="cta">${cvButton("btn-primary")}${emailButton("btn-secondary")}${socialLinks()}</div>
        </div>
        <figure class="hero-photo">
          <div class="photo-frame"><img src="${esc(safeUrl(p.photo))}" alt="Portrait of ${esc(p.name)}" width="320" height="320"></div>
          <figcaption>${curHTML}${p.location ? `<span class="hero-loc">${icon("pin")}${esc(p.location)}</span>` : ""}</figcaption>
        </figure>
      </div>
      ${stats}
      <div class="container about-grid">
        <div class="about-bio">
          <h2 class="h-label">About</h2>
          ${list(p.about).map((t) => `<p>${md(t)}</p>`).join("")}
        </div>
        ${list(p.interests).length ? `<aside class="about-interests" aria-labelledby="interests-title"><h3 class="h-label" id="interests-title">Research interests</h3>${chips(p.interests, "chips-accent")}</aside>` : ""}
      </div>
    </section>`;
  }

  function renderNews() {
    if (!news.length) return "";
    const items = news.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const n = Math.max(1, settings.newsShown || 4);
    return `<section id="news" class="section" aria-labelledby="news-title"><div class="container">
      ${sectionHead("news")}
      <ol class="news">${items.map((it, i) => `<li${i >= n ? ' class="news-more" hidden' : ""}><time datetime="${esc(it.date)}">${fmtDate(it.date)}</time><p>${md(it.text)}</p></li>`).join("")}</ol>
      ${items.length > n ? `<button type="button" class="btn-text" data-news-toggle aria-expanded="false">Show all ${items.length} updates</button>` : ""}
    </div></section>`;
  }

  function projectCard(r) {
    const media = list(r.media).map(normMedia).filter(Boolean);
    const first = media[0];
    const illus = first && first.illustration ? '<span class="tag-illustration">Illustration</span>' : "";
    const more = media.length > 1 ? `<span class="media-count">${icon("image")}${media.length}</span>` : "";
    const links = list(r.links).filter((l) => l && l.url).map((l) => `<a class="btn-text" ${linkAttrs(l.url)}>${esc(l.label || "Link")}${icon("external")}</a>`).join("");
    const mediaLink = first ? `<a class="media" href="#project/${esc(r.id)}" aria-label="Open details: ${esc(r.title)}">${mediaHTML(first, "card", r.title)}${illus}${more}</a>` : "";
    // Featured cards show the whole picture with its caption, like a figure in a paper.
    const mediaBlock = r.featured && first
      ? `<figure class="media-col">${mediaLink}${first.caption ? `<figcaption class="media-caption">${md(first.caption)}</figcaption>` : ""}</figure>`
      : mediaLink;
    return `<article class="card project${r.featured ? " featured" : ""}" id="project-${esc(r.id)}">
      ${mediaBlock}
      <div class="card-body">
        <p class="meta">${[r.period, r.where].filter(Boolean).map(esc).join(" · ")}</p>
        <h3><a href="#project/${esc(r.id)}">${esc(r.title)}</a></h3>
        ${r.summary ? `<p class="summary">${md(r.summary)}</p>` : ""}
        ${r.impact ? `<p class="impact">${icon("award")}<span>${md(r.impact)}</span></p>` : ""}
        ${chips(r.tags)}
        <div class="card-actions"><a class="btn-text strong" href="#project/${esc(r.id)}">Details${media.length ? " & media" : ""}${icon("arrow")}</a>${links}</div>
      </div>
    </article>`;
  }

  function renderResearch() {
    if (!research.length) return "";
    return `<section id="research" class="section section-alt" aria-labelledby="research-title"><div class="container">
      ${sectionHead("research")}
      <div class="project-grid">${research.map(projectCard).join("")}</div>
    </div></section>`;
  }

  // ---------------------------------------------------------- publications
  const TYPE_LABELS = {
    journal: "Journal", conference: "Conference", workshop: "Workshop", "book-chapter": "Book chapter",
    "under-review": "Under review", preprint: "Preprint", thesis: "Thesis", patent: "Patent",
  };
  const normName = (s) => String(s).toLowerCase().replace(/[^a-z]/g, "");
  const ME = list(settings.highlightAuthors).map(normName);
  function authorsHTML(a) {
    return list(a).map((n) => {
      const clean = String(n).replace(/[*†‡]+$/, "");
      return ME.includes(normName(clean)) ? `<strong class="me">${esc(n)}</strong>` : esc(n);
    }).join(", ");
  }
  function venueHTML(p) {
    const parts = [];
    if (p.type === "thesis") parts.push(`Ph.D. dissertation, ${esc(p.venue || "")}`);
    else if (p.venue) parts.push(`<em>${esc(p.venue)}</em>`);
    if (p.volume) parts.push(`vol. ${esc(p.volume)}${p.issue ? `, no. ${esc(p.issue)}` : ""}`);
    if (p.article) parts.push(`art. ${esc(p.article)}`);
    if (p.pages) parts.push(`pp. ${esc(String(p.pages).replace(/-+/g, "–"))}`);
    if (p.location) parts.push(esc(p.location));
    if (p.year) parts.push(esc(p.year));
    return parts.join(", ");
  }
  function bibtex(p) {
    if (p.bibtex) return String(p.bibtex).trim();
    const kind = { journal: "article", conference: "inproceedings", workshop: "inproceedings", "book-chapter": "incollection", thesis: "phdthesis" }[p.type] || "unpublished";
    const authors = list(p.authors).map((a) => {
      const parts = String(a).replace(/[*†‡]+$/, "").trim().split(/\s+/);
      const last = parts.pop();
      return parts.length ? `${last}, ${parts.join(" ")}` : last;
    }).join(" and ");
    const f = [["title", `{${p.title}}`], ["author", authors]];
    if (kind === "article") f.push(["journal", p.venue]);
    else if (kind === "inproceedings" || kind === "incollection") f.push(["booktitle", p.venue]);
    else if (kind === "phdthesis") f.push(["school", p.venue]);
    else if (p.venue) f.push(["note", `${p.note ? p.note + ", " : ""}${p.venue}`]);
    f.push(["volume", p.volume], ["number", p.issue], ["pages", p.pages ? String(p.pages).replace(/[–-]+/g, "--") : p.article],
      ["address", p.location], ["year", p.year], ["doi", p.doi]);
    if (kind === "unpublished" && !p.venue) f.push(["note", p.note || "Manuscript"]);
    return `@${kind}{${p.id},\n${f.filter(([, v]) => v !== undefined && v !== null && String(v) !== "").map(([k, v]) => `  ${k.padEnd(7)} = {${v}}`).join(",\n")}\n}`;
  }
  function pubLinks(p) {
    const out = [];
    const add = (url, label, ic) => { if (url) out.push(`<a class="pill" ${linkAttrs(url)}>${icon(ic)}${label}</a>`); };
    if (p.doi) add(/^https?:/.test(p.doi) ? p.doi : `https://doi.org/${p.doi}`, "DOI", "link");
    add(p.pdf, "PDF", "file");
    if (p.arxiv) add(/^https?:/.test(p.arxiv) ? p.arxiv : `https://arxiv.org/abs/${p.arxiv}`, "arXiv", "file");
    add(p.video, "Video", "video");
    add(p.code, "Code", "code");
    add(p.slides, "Slides", "slides");
    add(p.poster, "Poster", "image");
    const projects = list(projectsByPub[p.id]);
    projects.forEach((r) => {
      const label = projects.length > 1 ? `Project: ${r.short || String(r.title).split(/\s+/).slice(0, 3).join(" ") + "…"}` : "Project";
      out.push(`<a class="pill" href="#project/${esc(r.id)}" title="${esc(r.title)}">${icon("arrow")}${esc(label)}</a>`);
    });
    out.push(`<button type="button" class="pill" data-bib="${esc(p.id)}" aria-expanded="false">${icon("quote")}BibTeX</button>`);
    return out.join("");
  }
  function pubItem(p, compact) {
    const badges = [];
    if (p.type === "under-review" || p.type === "preprint") badges.push(`<span class="badge badge-info">${esc(TYPE_LABELS[p.type])}</span>`);
    if (p.award) badges.push(`<span class="badge badge-gold">${icon("award")}${esc(p.award)}</span>`);
    if (p.note && p.type !== "under-review") badges.push(`<span class="badge">${esc(p.note)}</span>`);
    const thumb = !compact && p.thumbnail ? `<img class="pub-thumb" src="${esc(safeUrl(p.thumbnail))}" alt="" loading="lazy">` : "";
    const titleHTML = compact ? `<a href="#pub-${esc(p.id)}" data-goto-pub="${esc(p.id)}">${esc(p.title)}</a>` : esc(p.title);
    return `<li class="pub${thumb ? " has-thumb" : ""}"${compact ? "" : ` id="pub-${esc(p.id)}"`} data-type="${esc(p.type || "")}" data-selected="${p.selected ? "1" : "0"}">
      ${thumb}
      <div class="pub-body">
        <p class="pub-title">${titleHTML}</p>
        <p class="pub-authors">${authorsHTML(p.authors)}</p>
        <p class="pub-venue">${venueHTML(p)}</p>
        ${badges.length ? `<p class="pub-badges">${badges.join("")}</p>` : ""}
        ${compact ? "" : `<div class="pub-links">${pubLinks(p)}</div>
        <div class="bib" id="bib-${esc(p.id)}" hidden><pre>${esc(bibtex(p))}</pre><button type="button" class="pill" data-copy="bib-${esc(p.id)}">${icon("copy")}Copy</button></div>`}
      </div>
    </li>`;
  }
  function renderPublications() {
    if (!pubs.length) return "";
    const sorted = pubs.slice().sort((a, b) => (Number(b.year) || 0) - (Number(a.year) || 0));
    const years = [];
    sorted.forEach((p) => { if (!years.includes(p.year)) years.push(p.year); });
    const typesPresent = Object.keys(TYPE_LABELS).filter((t) => pubs.some((p) => p.type === t));
    const nSel = pubs.filter((p) => p.selected).length;
    const filters = [["all", "All", pubs.length]]
      .concat(nSel && nSel < pubs.length ? [["selected", "Selected", nSel]] : [])
      .concat(typesPresent.map((t) => [t, TYPE_LABELS[t], pubs.filter((p) => p.type === t).length]));
    return `<section id="publications" class="section" aria-labelledby="publications-title"><div class="container">
      ${sectionHead("publications")}
      <div class="filters-row">
        <div class="filters" role="group" aria-label="Filter publications">${filters.map(([k, label, n], i) =>
          `<button type="button" class="filter${i === 0 ? " active" : ""}" data-filter="${k}" aria-pressed="${i === 0}">${esc(label)} <span>${n}</span></button>`).join("")}</div>
        ${profile.links && profile.links.scholar ? `<a class="btn-text strong scholar-link" ${linkAttrs(profile.links.scholar)}>${icon("scholar")}All papers on Google Scholar${icon("external")}</a>` : ""}
      </div>
      ${years.map((y) => `<div class="pub-year" data-year="${esc(y)}"><h3>${esc(y || "Other")}</h3><ol class="pubs">${sorted.filter((p) => p.year === y).map((p) => pubItem(p)).join("")}</ol></div>`).join("")}
    </div></section>`;
  }

  // ------------------------------------------------------------ experience
  function logoHTML(logo, name) {
    return logo ? `<span class="tl-logo"><img src="${esc(safeUrl(logo))}" alt="" loading="lazy"></span>` : `<span class="tl-logo tl-initials" aria-hidden="true">${esc(initials(name))}</span>`;
  }
  function renderExperience() {
    if (!experience.length) return "";
    return `<section id="experience" class="section section-alt" aria-labelledby="experience-title"><div class="container">
      ${sectionHead("experience")}
      <ol class="timeline">${experience.map((e) => `<li class="tl-item">
        ${logoHTML(e.logo, e.org)}
        <div class="tl-card">
          <header class="tl-head">
            <div><h3>${esc(e.role)}</h3><p class="tl-org">${e.url ? `<a ${linkAttrs(e.url)}>${esc(e.org)}</a>` : esc(e.org)}${e.location ? ` <span class="muted">· ${esc(e.location)}</span>` : ""}</p></div>
            <p class="tl-dates">${range(e.start, e.end)}</p>
          </header>
          ${list(e.bullets).length ? `<ul class="bullets">${list(e.bullets).map((b) => `<li>${md(b)}</li>`).join("")}</ul>` : ""}
          ${chips(e.tags, "chips-small")}
        </div>
      </li>`).join("")}</ol>
    </div></section>`;
  }

  function renderEducation() {
    if (!education.length) return "";
    return `<section id="education" class="section" aria-labelledby="education-title"><div class="container">
      ${sectionHead("education")}
      <div class="edu-grid">${education.map((e) => `<article class="card edu">
        <div class="edu-top">${logoHTML(e.logo, e.school)}<p class="tl-dates">${range(e.start, e.end)}</p></div>
        <h3>${esc(e.degree)}${e.field ? ` in ${esc(e.field)}` : ""}</h3>
        <p class="tl-org">${e.url ? `<a ${linkAttrs(e.url)}>${esc(e.school)}</a>` : esc(e.school)}${e.location ? ` <span class="muted">· ${esc(e.location)}</span>` : ""}</p>
        ${e.thesis ? `<p class="edu-line"><span class="h-label">Dissertation</span><em>${md(e.thesis)}</em></p>` : ""}
        ${e.advisors ? `<p class="edu-line"><span class="h-label">Advisors</span>${md(e.advisors)}</p>` : ""}
        ${list(e.details).map((d) => `<p class="edu-line muted">${md(d)}</p>`).join("")}
        ${list(e.honors).length ? `<p class="pub-badges">${list(e.honors).map((h) => `<span class="badge badge-gold">${icon("award")}${esc(h)}</span>`).join("")}</p>` : ""}
      </article>`).join("")}</div>
    </div></section>`;
  }

  function renderSkills() {
    if (!skills.length) return "";
    return `<section id="skills" class="section section-alt" aria-labelledby="skills-title"><div class="container">
      ${sectionHead("skills")}
      <div class="skills-grid">${skills.map((g) => `<div class="skill-group"><h3 class="h-label">${esc(g.name)}</h3>${chips(g.items)}</div>`).join("")}</div>
    </div></section>`;
  }

  function renderAwards() {
    if (!awards.length) return "";
    return `<section id="awards" class="section" aria-labelledby="awards-title"><div class="container">
      ${sectionHead("awards")}
      <ol class="awards">${awards.map((a) => `<li><span class="award-year">${esc(a.year || "")}</span><div><p class="award-title">${md(a.title)}</p>${a.detail ? `<p class="muted">${md(a.detail)}</p>` : ""}</div></li>`).join("")}</ol>
    </div></section>`;
  }

  function renderContact() {
    const p = profile;
    return `<section id="contact" class="section section-alt" aria-labelledby="contact-title"><div class="container">
      <div class="contact-card">
        <div>
          <h2 id="contact-title">${esc(title("contact"))}</h2>
          ${p.contactText ? `<p>${md(p.contactText)}</p>` : ""}
          <p class="contact-lines">
            ${p.email ? `<a href="mailto:${esc(p.email)}">${icon("mail")}${esc(p.email)}</a>` : ""}
            ${p.phone ? `<a href="tel:${esc(String(p.phone).replace(/[^\d+]/g, ""))}">${icon("phone")}${esc(p.phone)}</a>` : ""}
            ${p.location ? `<span>${icon("pin")}${esc(p.location)}</span>` : ""}
          </p>
        </div>
        <div class="contact-actions">${emailButton("btn-primary")}${cvButton("btn-secondary")}${socialLinks()}</div>
      </div>
    </div></section>`;
  }

  const RENDER = {
    about: renderAbout, news: renderNews, research: renderResearch, publications: renderPublications,
    experience: renderExperience, education: renderEducation, skills: renderSkills, awards: renderAwards, contact: renderContact,
  };

  // ------------------------------------------------------------ project dialog
  function projectDialogHTML(r) {
    const media = list(r.media).map(normMedia).filter(Boolean);
    const related = list(r.publications).map((id) => pubById[id]).filter(Boolean);
    const links = list(r.links).filter((l) => l && l.url).map((l) => `<a class="pill" ${linkAttrs(l.url)}>${icon("external")}${esc(l.label || "Link")}</a>`).join("");
    return `<div class="dlg-inner">
      <header class="dlg-head">
        <div><p class="meta">${[r.period, r.where].filter(Boolean).map(esc).join(" · ")}</p><h2 id="dlg-title">${esc(r.title)}</h2></div>
        <button type="button" class="icon-btn" data-close aria-label="Close">${icon("close")}</button>
      </header>
      ${media.length ? `<div class="gallery" data-index="0">
        <div class="gallery-stage">${media.map((m, i) => `<figure class="gallery-item"${i ? " hidden" : ""}>
          <div class="gallery-media">${mediaHTML(m, "gallery", r.title)}${m.illustration ? '<span class="tag-illustration">Illustration</span>' : ""}</div>
          ${m.caption ? `<figcaption>${md(m.caption)}</figcaption>` : ""}</figure>`).join("")}
          ${media.length > 1 ? `<button type="button" class="gallery-nav prev" data-step="-1" aria-label="Previous">${icon("left")}</button><button type="button" class="gallery-nav next" data-step="1" aria-label="Next">${icon("right")}</button>` : ""}
        </div>
        ${media.length > 1 ? `<div class="gallery-thumbs">${media.map((m, i) => `<button type="button" class="thumb${i ? "" : " active"}" data-go="${i}" aria-label="Show item ${i + 1}">${m.type === "image" ? `<img src="${esc(m.src)}" alt="" loading="lazy">` : m.poster ? `<img src="${esc(safeUrl(m.poster))}" alt="" loading="lazy">` : m.type === "youtube" ? `<img src="https://i.ytimg.com/vi/${youtubeId(m.src)}/default.jpg" alt="" loading="lazy">` : icon("video")}</button>`).join("")}</div>` : ""}
      </div>` : ""}
      <div class="dlg-body">
        ${r.summary ? `<p class="lead-sm">${md(r.summary)}</p>` : ""}
        ${list(r.details).map((t) => `<p>${md(t)}</p>`).join("")}
        ${r.impact ? `<p class="impact">${icon("award")}<span>${md(r.impact)}</span></p>` : ""}
        ${list(r.highlights).length ? `<h3 class="h-label">Highlights</h3><ul class="bullets">${list(r.highlights).map((h) => `<li>${md(h)}</li>`).join("")}</ul>` : ""}
        ${chips(r.tags)}
        ${related.length ? `<h3 class="h-label">Related publications</h3><ol class="pubs compact">${related.map((p) => pubItem(p, true)).join("")}</ol>` : ""}
        ${links ? `<div class="pub-links">${links}</div>` : ""}
      </div>
    </div>`;
  }

  function setupGallery(root) {
    const g = $(".gallery", root);
    if (!g) return;
    const items = $$(".gallery-item", g);
    const thumbs = $$(".thumb", g);
    const show = (i) => {
      i = (i + items.length) % items.length;
      items.forEach((el, k) => {
        el.hidden = k !== i;
        if (k !== i) $$("video", el).forEach((v) => v.pause());
        if (k !== i) { const f = $("iframe", el); if (f) f.remove(); }
      });
      thumbs.forEach((t, k) => t.classList.toggle("active", k === i));
      g.dataset.index = i;
      $$("video[data-autoplay]", items[i]).forEach((v) => { v.muted = true; v.play().catch(() => {}); });
    };
    g.addEventListener("click", (e) => {
      const step = e.target.closest("[data-step]");
      const go = e.target.closest("[data-go]");
      const emb = e.target.closest("[data-embed]");
      if (step) show(Number(g.dataset.index) + Number(step.dataset.step));
      if (go) show(Number(go.dataset.go));
      if (emb) {
        const f = document.createElement("iframe");
        f.src = emb.dataset.embed;
        f.className = "media-el";
        f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        f.allowFullscreen = true;
        f.title = emb.getAttribute("aria-label") || "Video";
        emb.replaceWith(f);
      }
    });
    root.addEventListener("keydown", (e) => {
      if (items.length < 2 || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") show(Number(g.dataset.index) + 1);
      if (e.key === "ArrowLeft") show(Number(g.dataset.index) - 1);
    });
    show(0);
  }

  let dialog;
  function openProject(id) {
    const r = research.find((x) => x.id === id);
    if (!r || !dialog) return;
    dialog.innerHTML = projectDialogHTML(r);
    setupGallery(dialog);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  function closeProject() { if (dialog && dialog.open) dialog.close(); }

  function routeFromHash() {
    const m = location.hash.match(/^#project\/(.+)$/);
    if (m) openProject(decodeURIComponent(m[1]));
    else closeProject();
  }

  // ------------------------------------------------------------ page chrome
  function renderNav(sections) {
    const navItems = list(settings.nav && settings.nav.length ? settings.nav : sections.filter((s) => s !== "about"))
      .filter((s) => sections.includes(s));
    return `<div class="container nav-inner">
      <a class="brand" href="#about"><span class="brand-mark" aria-hidden="true">${esc(initials(profile.name))}</span><span class="brand-name">${esc(profile.name)}</span></a>
      <nav aria-label="Sections"><ul class="nav-links" id="nav-links">${navItems.map((s) => `<li><a href="#${s}" data-nav="${s}">${esc(s === "awards" ? title(s).replace(/^Honors\s*(&|and)\s*/i, "") : title(s))}</a></li>`).join("")}</ul></nav>
      <div class="nav-tools">
        ${profile.cv ? `<a class="btn btn-primary btn-sm nav-cv" data-cv ${linkAttrs(profile.cv)} download>${icon("download")}<span>CV</span></a>` : ""}
        <button type="button" class="icon-btn" id="theme-toggle" aria-label="Toggle dark mode">${icon("moon")}${icon("sun")}</button>
        <button type="button" class="icon-btn menu-btn" id="menu-toggle" aria-label="Menu" aria-expanded="false" aria-controls="nav-links">${icon("menu")}</button>
      </div>
    </div>`;
  }
  function renderFooter() {
    const year = new Date().getFullYear();
    return `<div class="container footer-inner">
      <p>© ${year} ${esc(profile.name)}${settings.lastUpdated ? ` · Last updated ${esc(settings.lastUpdated)}` : ""}</p>
      <p class="muted"><a href="#about">Back to top ↑</a></p>
    </div>`;
  }

  function structuredData() {
    const L = profile.links || {};
    const data = {
      "@context": "https://schema.org", "@type": "Person", name: profile.name,
      jobTitle: profile.current && profile.current.role, description: profile.tagline,
      email: profile.email ? `mailto:${profile.email}` : undefined,
      worksFor: profile.current && profile.current.org ? { "@type": "Organization", name: profile.current.org, url: profile.current.url } : undefined,
      alumniOf: education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.school })),
      address: profile.location ? { "@type": "PostalAddress", addressLocality: profile.location } : undefined,
      knowsAbout: list(profile.interests),
      sameAs: Object.values(L).filter((u) => /^https?:/.test(u)),
      url: location.origin + location.pathname,
    };
    const s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(data);
    document.head.appendChild(s);
  }

  // ------------------------------------------------------------ interactions
  function wire() {
    // theme
    const root = document.documentElement;
    const themeBtn = $("#theme-toggle");
    const syncTheme = () => themeBtn && themeBtn.setAttribute("aria-label", root.dataset.theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    syncTheme();
    themeBtn && themeBtn.addEventListener("click", () => {
      root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("theme", root.dataset.theme); } catch (e) { /* private mode */ }
      syncTheme();
    });

    // mobile menu
    const menuBtn = $("#menu-toggle");
    const navLinks = $("#nav-links");
    menuBtn && menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    navLinks && navLinks.addEventListener("click", (e) => {
      if (e.target.closest("a")) { navLinks.classList.remove("open"); menuBtn && menuBtn.setAttribute("aria-expanded", "false"); }
    });

    // shadow under the bar once scrolled
    const bar = $("#nav");
    const onScroll = () => bar && bar.classList.toggle("scrolled", window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // scrollspy
    if ("IntersectionObserver" in window) {
      const links = $$("[data-nav]");
      const spy = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.dataset.nav === en.target.id));
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      $$("main > section[id]").forEach((s) => spy.observe(s));
    }

    // news toggle
    const newsBtn = $("[data-news-toggle]");
    newsBtn && newsBtn.addEventListener("click", () => {
      const open = newsBtn.getAttribute("aria-expanded") !== "true";
      $$(".news-more").forEach((li) => { li.hidden = !open; });
      newsBtn.setAttribute("aria-expanded", String(open));
      newsBtn.textContent = open ? "Show fewer" : `Show all ${$$(".news li").length} updates`;
    });

    // publication filters
    $$(".filter").forEach((btn) => btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      $$(".filter").forEach((b) => { b.classList.toggle("active", b === btn); b.setAttribute("aria-pressed", String(b === btn)); });
      $$("#publications .pub").forEach((li) => {
        li.hidden = !(f === "all" || (f === "selected" ? li.dataset.selected === "1" : li.dataset.type === f));
      });
      $$(".pub-year").forEach((y) => { y.hidden = !$$(".pub:not([hidden])", y).length; });
    }));

    // BibTeX + copy (delegated, so it also works inside the dialog)
    document.addEventListener("click", (e) => {
      const bibBtn = e.target.closest("[data-bib]");
      if (bibBtn) {
        const box = document.getElementById(`bib-${bibBtn.dataset.bib}`);
        if (box) { box.hidden = !box.hidden; bibBtn.setAttribute("aria-expanded", String(!box.hidden)); }
      }
      const copyBtn = e.target.closest("[data-copy]");
      if (copyBtn) {
        const pre = $("pre", document.getElementById(copyBtn.dataset.copy));
        const text = pre ? pre.textContent : "";
        const done = () => { copyBtn.innerHTML = `${icon("check")}Copied`; setTimeout(() => { copyBtn.innerHTML = `${icon("copy")}Copy`; }, 1600); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, () => {});
        else { const r = document.createRange(); r.selectNodeContents(pre); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); try { document.execCommand("copy"); done(); } catch (err) { /* ignore */ } }
      }
      const gotoPub = e.target.closest("[data-goto-pub]");
      if (gotoPub) {
        e.preventDefault();
        const id = gotoPub.dataset.gotoPub;
        history.replaceState(null, "", "#publications");
        closeProject();
        const el = document.getElementById(`pub-${id}`);
        if (el && el.hidden) { const all = $('.filter[data-filter="all"]'); if (all) all.click(); }
        if (el) { el.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth", block: "center" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1800); }
      }
    });

    // dialog
    dialog = $("#project-dialog");
    if (dialog) {
      dialog.addEventListener("click", (e) => { if (e.target === dialog || e.target.closest("[data-close]")) closeProject(); });
      dialog.addEventListener("close", () => {
        $$("video", dialog).forEach((v) => v.pause());
        dialog.innerHTML = "";
        if (/^#project\//.test(location.hash)) history.replaceState(null, "", "#research");
      });
    }
    window.addEventListener("hashchange", routeFromHash);
    routeFromHash();

    // autoplay silent loops only while visible
    const vids = $$("main video[data-autoplay]");
    if ("IntersectionObserver" in window) {
      const vio = new IntersectionObserver((entries) => entries.forEach((en) => {
        const v = en.target;
        v.muted = true;
        if (en.isIntersecting) v.play().catch(() => {}); else v.pause();
      }), { threshold: 0.35 });
      vids.forEach((v) => vio.observe(v));
    }

    // CV file present?
    if (profile.cv && /^https?:$/.test(location.protocol) && !/^https?:\/\//.test(profile.cv)) {
      fetch(profile.cv, { method: "HEAD", cache: "no-store" }).then((r) => {
        if (!r.ok) cvMissing();
      }).catch(() => {});
    }
  }

  function cvMissing() {
    if (IS_PREVIEW) {
      notes.todo.unshift(`No CV file at <code>${esc(profile.cv)}</code>. Copy your PDF there (the CV buttons are hidden on the live site until you do).`);
      renderNotes();
    }
    $$("[data-cv]").forEach((a) => { if (!IS_PREVIEW) a.remove(); else a.classList.add("cv-missing"); });
  }

  // Owner-only checklist: shown in local preview, never on the live site.
  function collectTodo() {
    const L = profile.links || {};
    const missing = [["scholar", "Google Scholar"], ["linkedin", "LinkedIn"]].filter(([k]) => !L[k]).map(([, n]) => n);
    if (missing.length) notes.todo.push(`Add your ${missing.join(" and ")} link${missing.length > 1 ? "s" : ""} in <code>content/profile.js</code>.`);
    if (/profile\.svg$/.test(profile.photo || "")) notes.todo.push("Replace the placeholder portrait: put a square photo in <code>assets/img/</code> and set <code>photo</code> in <code>content/profile.js</code>.");
    const illus = research.reduce((n, r) => n + list(r.media).map(normMedia).filter((m) => m && m.illustration).length, 0);
    if (illus) notes.todo.push(`${illus} research media item${illus > 1 ? "s are" : " is an"} placeholder illustration${illus > 1 ? "s" : ""}. Swap in real photos or videos from your experiments (see the editing guide, section 6).`);
  }
  function renderNotes() {
    let box = $("#owner-notes");
    if (!notes.errors.length && !(IS_PREVIEW && notes.todo.length)) { if (box) box.remove(); return; }
    if (!IS_PREVIEW) { notes.errors.forEach((m) => console.error("[site]", m)); return; }
    if (!box) {
      box = document.createElement("aside");
      box.id = "owner-notes";
      box.setAttribute("aria-label", "Preview notes");
      document.body.appendChild(box);
    }
    box.innerHTML = `<header><strong>${notes.errors.length ? "Fix before publishing" : "Preview checklist"}</strong><span class="muted">only visible in local preview</span><button type="button" class="icon-btn" aria-label="Hide notes" data-hide-notes>${icon("close")}</button></header>
      ${notes.errors.length ? `<ul class="errors">${notes.errors.map((m) => `<li>${m.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</li>`).join("")}</ul>` : ""}
      ${notes.todo.length ? `<ul>${notes.todo.map((m) => `<li>${m}</li>`).join("")}</ul>` : ""}`;
    box.classList.toggle("has-errors", notes.errors.length > 0);
    $("[data-hide-notes]", box).addEventListener("click", () => box.remove());
  }

  // ------------------------------------------------------------ build
  function build() {
    if (settings.accent) document.documentElement.style.setProperty("--accent", settings.accent);
    const known = Object.keys(RENDER);
    list(settings.sections).forEach((s) => { if (!known.includes(s)) notes.errors.push(`settings.js: unknown section "${s}". Use one of: ${known.join(", ")}.`); });
    const sections = list(settings.sections).filter((s) => known.includes(s));
    const html = [];
    const rendered = [];
    sections.forEach((s) => {
      try {
        const out = RENDER[s]();
        if (out) { html.push(out); rendered.push(s); }
      } catch (err) {
        notes.errors.push(`Could not build the ${s} section: ${err.message}. Check ${FILES[s] || "content/" + s + ".js"}.`);
        console.error(err);
      }
    });
    $("#main").innerHTML = html.join("");
    $("#nav").innerHTML = renderNav(rendered);
    $("#footer").innerHTML = renderFooter();
    if (profile.name) document.title = document.title || profile.name;
    structuredData();
    wire();
    if (IS_PREVIEW) collectTodo();
    renderNotes();
    document.documentElement.classList.add("ready");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build);
  else build();
})();

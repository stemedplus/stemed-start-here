/* The Site Builder page: reads the form, asks builder.js for code, and fills in the copy cards. */
(function () {
  "use strict";
  const B = window.STEMEdBuilder;
  const form = document.getElementById("form");
  const KEY = "stemedplus-site-builder";
  const SWATCHES = ["#014704", "#7a1f2b", "#1d4e89", "#5b2a86", "#0f5c5c", "#8a4b08", "#2f3b45", "#a3195b"];
  const PICK_TEXT = {
    journal: "Like a magazine: your newest post leads, recent posts below, then a short about.",
    bulletin: "A welcome with buttons, then your news as cards, then what you do.",
    landmark: "Calm and centered: your name, a wide picture, and what you do.",
    bold: "A big welcome in your color, then cards that lead to your pages.",
  };

  /* Small drawings of each design. They use the chosen color through CSS variables. */
  const THUMB = {
    journal: '<rect x="70" y="8" width="60" height="6" rx="3" class="ink"/><rect x="50" y="18" width="100" height="3" rx="1.5" class="mute"/><rect x="10" y="30" width="105" height="56" rx="4" class="ph"/><rect x="124" y="42" width="66" height="7" rx="2" class="ink"/><rect x="124" y="53" width="56" height="4" rx="2" class="mute"/><rect x="124" y="60" width="60" height="4" rx="2" class="mute"/><rect x="10" y="94" width="28" height="18" rx="3" class="ph"/><rect x="42" y="98" width="50" height="4" rx="2" class="ink"/><rect x="104" y="94" width="28" height="18" rx="3" class="ph"/><rect x="136" y="98" width="50" height="4" rx="2" class="ink"/><rect x="0" y="118" width="200" height="22" class="tint"/>',
    bulletin: '<rect x="0" y="0" width="200" height="14" class="acc"/><rect x="0" y="14" width="200" height="56" class="tint"/><rect x="12" y="26" width="80" height="9" rx="2" class="ink"/><rect x="12" y="40" width="90" height="4" rx="2" class="mute"/><rect x="12" y="52" width="26" height="8" rx="4" class="acc"/><rect x="130" y="20" width="56" height="44" rx="4" class="ph"/><rect x="10" y="80" width="56" height="50" rx="4" class="card"/><rect x="72" y="80" width="56" height="50" rx="4" class="card"/><rect x="134" y="80" width="56" height="50" rx="4" class="card"/><rect x="10" y="80" width="56" height="22" rx="4" class="ph"/><rect x="72" y="80" width="56" height="22" rx="4" class="ph"/><rect x="134" y="80" width="56" height="22" rx="4" class="ph"/>',
    landmark: '<circle cx="100" cy="20" r="10" class="ph"/><rect x="55" y="36" width="90" height="10" rx="2" class="ink"/><rect x="70" y="50" width="60" height="4" rx="2" class="mute"/><rect x="88" y="58" width="24" height="7" rx="3.5" class="acc"/><rect x="10" y="72" width="180" height="30" rx="4" class="ph"/><rect x="14" y="110" width="12" height="2" class="acc"/><rect x="14" y="116" width="44" height="5" rx="2" class="ink"/><rect x="78" y="110" width="12" height="2" class="acc"/><rect x="78" y="116" width="44" height="5" rx="2" class="ink"/><rect x="142" y="110" width="12" height="2" class="acc"/><rect x="142" y="116" width="44" height="5" rx="2" class="ink"/>',
    bold: '<rect x="120" y="4" width="72" height="9" rx="4.5" class="card"/><rect x="0" y="18" width="200" height="58" class="grad"/><rect x="12" y="30" width="110" height="16" rx="2" fill="#fff"/><rect x="12" y="51" width="70" height="4" rx="2" fill="#fff" opacity=".85"/><rect x="12" y="61" width="24" height="8" rx="4" fill="#fff"/><rect x="10" y="84" width="56" height="50" rx="6" class="tint"/><rect x="72" y="84" width="56" height="50" rx="6" class="tint"/><rect x="134" y="84" width="56" height="50" rx="6" class="tint"/><rect x="15" y="89" width="46" height="22" rx="3" class="ph"/><rect x="77" y="89" width="46" height="22" rx="3" class="ph"/><rect x="139" y="89" width="46" height="22" rx="3" class="ph"/>',
  };

  const picks = document.getElementById("picks");
  picks.innerHTML = Object.entries(B.DESIGNS).map(([id, d], i) =>
    '<label class="pick"><input type="radio" name="design" value="' + id + '"' + (i === 0 ? " checked" : "") + '>' +
    '<svg viewBox="0 0 200 140" aria-hidden="true" focusable="false"><rect width="200" height="140" fill="#fff"/>' + THUMB[id] + "</svg>" +
    "<span><b>" + d.label + "</b>" + (d.blog ? ' <em class="tag">blog home</em>' : "") + "<br>" + PICK_TEXT[id] + "</span></label>").join("");

  /* Page choices: a checkbox for each kind of page, with its name, an opening sentence, and a count where it makes sense. */
  const DEFAULT_PAGES = ["about", "people", "research", "contact"];
  const COUNT_LABEL = {people: "How many people", publications: "How many entries", events: "How many events"};
  document.getElementById("pagePicks").innerHTML = Object.entries(B.PAGES).map(([id, pg]) =>
    '<div class="pp" data-page="' + id + '"><label><input type="checkbox" name="pg_' + id + '"' + (DEFAULT_PAGES.includes(id) ? " checked" : "") + ">" +
    "<span>" + pg.title + ' <span class="blurb">· ' + pg.blurb + "</span></span></label>" +
    '<div class="more"><label>Page name<input name="pt_' + id + '" value="' + pg.title + '" maxlength="40"></label>' +
    '<label>Opening sentence or two<textarea name="pd_' + id + '" rows="3" maxlength="400" placeholder="' + pg.blurb + '"></textarea></label>' +
    (COUNT_LABEL[id] ? "<label>" + COUNT_LABEL[id] + '<input name="pc_' + id + '" type="number" min="1" max="24" value="' + (pg.count || 3) + '"></label>' : "") +
    "</div></div>").join("");

  const sw = document.getElementById("swatches");
  sw.innerHTML = SWATCHES.map((c) => '<button type="button" data-c="' + c + '" style="background:' + c + '"><span class="sr">Use ' + c + "</span></button>").join("");

  /* ---------- reading and saving the form ---------- */
  function answers() {
    const f = new FormData(form);
    const a = {};
    for (const [k, v] of f.entries()) a[k] = String(v).trim();
    a.highlights = [0, 1, 2].map((i) => ({title: a["h" + i + "title"], text: a["h" + i + "text"], url: a["h" + i + "url"], image: a["h" + i + "image"]}))
      .filter((h) => h.title || h.text);
    a.pages = Object.keys(B.PAGES).filter((id) => f.get("pg_" + id)).map((id) => ({id, title: a["pt_" + id], desc: a["pd_" + id], count: a["pc_" + id]}));
    a.photos = [];
    for (let i = 0; i < 10; i++) a.photos.push({url: a["p" + i + "url"] || "", alt: a["p" + i + "alt"] || ""});
    return a;
  }
  function save() {
    const a = answers();
    a.savedPages = a.pages.map((p) => p.id);
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* storage may be off */ }
  }
  function restore() {
    let a = null;
    try { a = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { a = null; }
    if (!a) return;
    for (const el of form.elements) {
      if (el.type === "checkbox" && el.name.startsWith("pg_") && a.savedPages) { el.checked = a.savedPages.includes(el.name.slice(3)); continue; }
      if (!el.name || !(el.name in a)) continue;
      if (el.type === "radio") el.checked = el.value === a[el.name];
      else if (el.type === "checkbox") el.checked = a[el.name] === "on";
      else el.value = a[el.name];
    }
  }

  /* ---------- color ---------- */
  const colorInput = form.elements.color, colorText = form.elements.colorText;
  function setColor(c, from) {
    if (!/^#[0-9a-fA-F]{6}$/.test(c)) return;
    if (from !== "picker") colorInput.value = c.toLowerCase();
    if (from !== "text") colorText.value = c.toLowerCase();
  }
  colorInput.addEventListener("input", () => setColor(colorInput.value, "picker"));
  colorText.addEventListener("input", () => {
    let v = colorText.value.trim();
    if (v && v[0] !== "#") v = "#" + v;
    setColor(v, "text");
  });
  sw.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-c]");
    if (b) { setColor(b.dataset.c); refresh(); }
  });

  /* ---------- output ---------- */
  const LABEL = {header: "Header", footer: "Footer", home: "Home page", page: "Page layout", single: "Post layout", commons: "STEMEd+ footer", bar: "STEMEd+ header"};
  // "Copy footer", but keep the capitals in "STEMEd+".
  const copyLabel = (k) => "Copy " + (/^STEMEd\+/.test(LABEL[k]) ? LABEL[k] : LABEL[k].toLowerCase());
  const cards = {};
  document.querySelectorAll(".card[data-out]").forEach((el) => {
    const k = el.dataset.out;
    el.innerHTML = '<div class="head"><span class="num" aria-hidden="true">&lt;/&gt;</span><div class="t"><h4>' + LABEL[k] +
      '</h4><p class="count"></p></div><button class="copy" type="button">' + copyLabel(k) + "</button></div>" +
      "<details><summary>Show the code</summary><pre><code></code></pre></details>";
    cards[k] = el;
    el.querySelector(".copy").addEventListener("click", () => copy(k, el));
  });
  let current = {};
  function copy(k, el) { return copyText(current[k] || "", el, copyLabel(k)); }
  async function copyText(text, el, label) {
    const b = el.querySelector(".copy");
    try { await navigator.clipboard.writeText(text); b.textContent = "Copied ✓"; b.classList.add("done"); }
    catch (e) {
      const d = el.querySelector("details"); d.open = true;
      const r = document.createRange(); r.selectNodeContents(d.querySelector("code"));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      b.textContent = "Selected: press Ctrl/⌘+C";
    }
    setTimeout(() => { b.textContent = label; b.classList.remove("done"); }, 2500);
  }

  function refresh() {
    const a = answers();
    const design = B.DESIGNS[a.design] ? a.design : "journal";
    document.querySelectorAll("[data-for]").forEach((el) => { el.hidden = !el.dataset.for.split(" ").includes(design); });
    const count = parseInt(a.photoCount, 10) || 0;
    document.getElementById("photoRows").hidden = !count;
    document.querySelectorAll(".photo[data-n]").forEach((el) => { el.hidden = +el.dataset.n >= count; });
    const c = B.colors(a.color);
    const root = document.documentElement.style;
    root.setProperty("--acc", c.accent); root.setProperty("--deep", c.deep);
    root.setProperty("--tint", c.tint); root.setProperty("--soft", c.soft);
    const note = document.getElementById("contrastNote");
    if (c.accent.toLowerCase() !== String(a.color).toLowerCase()) {
      note.innerHTML = 'White text is hard to read on that color, so we will use a darker shade, <b style="color:' + c.accent + '">' + c.accent + "</b>.";
    } else note.textContent = "White text reads clearly on this color.";

    const name = a.siteName || "";
    form.elements.siteName.setAttribute("aria-invalid", name ? "false" : "true");
    current = B.build(a);
    current.commons = B.commonsFooter();
    current.bar = B.commonsBar();
    for (const [k, el] of Object.entries(cards)) {
      const code = current[k] || "";
      el.querySelector("code").textContent = code;
      const n = (code.match(/<!-- wp:/g) || []).length;
      el.querySelector(".count").textContent = n + " blocks";
    }
    document.querySelectorAll(".pp").forEach((el) => { el.querySelector(".more").hidden = !el.querySelector("input[type=checkbox]").checked; });
    document.getElementById("pageLinks").innerHTML = current.pages.map((p) => '<option value="/' + p.slug + '/">' + B.esc(p.title) + "</option>").join("") +
      (a.email ? '<option value="mailto:' + B.escAttr(a.email) + '">Email ' + B.esc(a.email) + "</option>" : "");
    renderPages(current.pages);
    const link = document.getElementById("previewLink");
    const stamp = ++previewStamp;
    B.previewUrl(current, a).then((u) => { if (stamp === previewStamp) link.href = u; });
    document.getElementById("previewNote").textContent = name ? "" : "Tip: add your site name first, so the preview shows it.";
    save();
  }

  let previewStamp = 0;
  /* One copy card per chosen page, with the title to type and its menu order. */
  function renderPages(pages) {
    const box = document.getElementById("pageCards");
    document.getElementById("pagesStep").hidden = !pages.length;
    box.innerHTML = pages.map((p, i) => '<div class="card pagecard" data-i="' + i + '"><div class="head"><span class="num" aria-hidden="true">' + p.order +
      '</span><div class="t"><h4>' + B.esc(p.title) + " <span>· title: <b>" + B.esc(p.title) + "</b> · order: <b>" + p.order + "</b> · address: /" + p.slug + '/</span></h4><p class="count">' +
      (p.code.match(/<!-- wp:/g) || []).length + ' blocks</p></div><button class="copy" type="button">Copy ' + B.esc(p.title) + " page</button></div>" +
      "<details><summary>Show the code</summary><pre><code></code></pre></details></div>").join("");
    box.querySelectorAll(".pagecard").forEach((el) => {
      const p = pages[+el.dataset.i];
      el.querySelector("code").textContent = p.code;
      el.querySelector(".copy").addEventListener("click", () => copyText(p.code, el, "Copy " + p.title + " page"));
    });
  }

  /* Fill the three "what we do" sections from the chosen pages. */
  document.getElementById("fillFromPages").addEventListener("click", () => {
    const pages = answers().pages.filter((p) => p.id !== "about" && p.id !== "contact");
    const use = pages.length >= 3 ? pages : answers().pages;
    use.slice(0, 3).forEach((p, i) => {
      const pg = B.PAGES[p.id];
      form.elements["h" + i + "title"].value = p.title || pg.title;
      form.elements["h" + i + "text"].value = p.desc || pg.blurb;
      form.elements["h" + i + "url"].value = "/" + B.slugOf(p.title || pg.title) + "/";
    });
    refresh();
  });

  let t;
  form.addEventListener("input", () => { clearTimeout(t); t = setTimeout(refresh, 150); });
  form.addEventListener("change", refresh);
  form.addEventListener("submit", (e) => e.preventDefault());
  document.getElementById("reset").addEventListener("click", () => {
    if (!confirm("Clear the form and start over?")) return;
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    form.reset(); setColor("#014704"); refresh();
  });

  restore();
  refresh();
  // Use the current STEMEd+ menu, read live from stemedplus-theme, so what people copy is never a day behind.
  if (B.liveMenu) B.liveMenu().then((changed) => { if (changed) refresh(); });
})();

// Group Builder page: the form, the live output, the group picture, and saving answers in this browser.
(function () {
  "use strict";
  var G = window.GroupText, $ = function (id) { return document.getElementById(id); };
  var KEY = "stemedplus-group-builder";
  var COLORS = ["#014704", "#18453b", "#1f5f8b", "#5b3a8c", "#993319", "#a36b00", "#2f6f6a", "#3a463a"];
  // Fallback if the Groups board's list can't be read: the shared STEMEd+ disciplines.
  var FIELDS = ["Agriculture", "Astronomy & Space Science", "Bioscience", "Chemistry", "Computing", "Earth Science", "Engineering",
    "Environmental Science", "Health Education", "History & Philosophy of Science", "Human Dimensions", "Learning Science",
    "Mathematics", "Physics", "Science & Health Communication", "Science Education", "STEAM: Arts+STEM"];
  var TOPICS = [];
  var state = {kind: "practice", privacy: "public", fields: [], topics: [], color: COLORS[0]};

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }

  function copyBtn(get, label) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "copy"; b.textContent = "Copy"; b.setAttribute("aria-label", "Copy " + label);
    b.addEventListener("click", function () {
      navigator.clipboard.writeText(get()).then(function () { b.textContent = "Copied ✓"; b.classList.add("done"); },
        function () { b.textContent = "Select and press Ctrl/⌘+C"; });
      setTimeout(function () { b.textContent = "Copy"; b.classList.remove("done"); }, 2200);
    });
    return b;
  }

  // ---------- form ----------
  function radios(boxId, items, key, describe) {
    var box = $(boxId); box.innerHTML = "";
    Object.keys(items).forEach(function (k) {
      var l = document.createElement("label"); l.className = "opt";
      l.innerHTML = '<input type="radio" name="' + key + '" value="' + k + '"><span><b>' + esc(items[k].label) + "</b>" +
        (describe ? "<small>" + esc(items[k].about) + "</small>" : "") + "</span>";
      var input = l.querySelector("input"); input.checked = state[key] === k;
      input.addEventListener("change", function () { state[key] = k; if (key === "kind") placeholder(); update(); });
      box.appendChild(l);
    });
  }
  function chips(boxId, labels, key) {
    var box = $(boxId); box.innerHTML = "";
    labels.forEach(function (t) {
      var l = document.createElement("label"); l.className = "chip";
      l.innerHTML = '<input type="checkbox" value="' + esc(t) + '"><span>' + esc(t) + "</span>";
      var input = l.querySelector("input"); input.checked = state[key].indexOf(t) >= 0;
      input.addEventListener("change", function () {
        state[key] = state[key].filter(function (x) { return x !== t; });
        if (input.checked) state[key].push(t);
        update();
      });
      box.appendChild(l);
    });
  }
  function placeholder() { $("what").placeholder = "for example: We " + (G.KINDS[state.kind] || G.KINDS.other).what + "."; }

  // ---------- picture ----------
  var cv = $("avatar"), ctx = cv.getContext("2d"), pic = {img: null, zoom: 1, x: 0.5, y: 0.5};
  function draw() {
    ctx.clearRect(0, 0, 600, 600);
    if (pic.img) {
      var side = Math.min(pic.img.width, pic.img.height) / pic.zoom;
      var sx = Math.max(0, Math.min(pic.img.width - side, pic.x * pic.img.width - side / 2));
      var sy = Math.max(0, Math.min(pic.img.height - side, pic.y * pic.img.height - side / 2));
      ctx.drawImage(pic.img, sx, sy, side, side, 0, 0, 600, 600);
      return;
    }
    ctx.fillStyle = state.color; ctx.fillRect(0, 0, 600, 600);
    // A soft ring motif, so the picture isn't flat.
    ctx.strokeStyle = "rgba(255,255,255,.14)"; ctx.lineWidth = 26;
    [190, 250, 310].forEach(function (r) { ctx.beginPath(); ctx.arc(520, 80, r, 0, Math.PI * 2); ctx.stroke(); });
    var t = ($("initials").value.trim() || G.initials($("name").value) || "+").toUpperCase().slice(0, 4);
    var size = t.length <= 2 ? 250 : t.length === 3 ? 190 : 150;
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = "800 " + size + "px Manrope, system-ui, sans-serif";
    ctx.fillText(t, 300, 316);
  }
  function swatches() {
    var box = $("swatches"); box.innerHTML = "";
    COLORS.forEach(function (c) {
      var b = document.createElement("button"); b.type = "button"; b.className = "sw"; b.style.background = c;
      b.setAttribute("role", "radio"); b.setAttribute("aria-label", "Color " + c); b.setAttribute("aria-checked", String(state.color === c));
      b.addEventListener("click", function () { state.color = c; pic.img = null; $("zoomrow").hidden = true; swatches(); update(); });
      box.appendChild(b);
    });
  }
  $("img").addEventListener("change", function (e) {
    var f = e.target.files[0]; if (!f) return;
    createImageBitmap(f, {imageOrientation: "from-image"}).then(function (bmp) {
      pic.img = bmp; pic.zoom = 1; pic.x = 0.5; pic.y = 0.5; $("zoom").value = 1; $("zoomrow").hidden = false; draw();
    }, function () { alert("That image couldn't be read. Try a JPEG or PNG."); });
  });
  $("zoom").addEventListener("input", function (e) { pic.zoom = +e.target.value; draw(); });
  var drag = null;
  cv.addEventListener("pointerdown", function (e) { if (!pic.img) return; drag = {x: e.clientX, y: e.clientY, px: pic.x, py: pic.y}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var scale = Math.min(pic.img.width, pic.img.height) / pic.zoom / cv.clientWidth;
    pic.x = Math.max(0, Math.min(1, drag.px - (e.clientX - drag.x) * scale / pic.img.width));
    pic.y = Math.max(0, Math.min(1, drag.py - (e.clientY - drag.y) * scale / pic.img.height));
    draw();
  });
  cv.addEventListener("pointerup", function () { drag = null; });
  $("dl").addEventListener("click", function () {
    cv.toBlob(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(b);
      a.download = (G.initials($("name").value) || "group").toLowerCase() + "-group-picture.png"; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, "image/png");
  });

  // ---------- output ----------
  function answers() {
    return {name: $("name").value, who: $("who").value, what: $("what").value, site: $("site").value,
      lead: $("lead").value, email: $("email").value, kind: state.kind, privacy: state.privacy,
      fields: state.fields, topics: state.topics, color: state.color, initials: $("initials").value};
  }
  function block(title, note, text, opts) {
    opts = opts || {};
    var sec = document.createElement("section"); sec.className = "card field";
    sec.innerHTML = '<div class="top"><h3>' + esc(title) + "</h3></div>" + (note ? '<p class="note">' + note + "</p>" : "");
    var pre = document.createElement(opts.input ? "input" : "div");
    if (opts.input) { pre.className = "line"; pre.value = text; pre.readOnly = true; }
    else { pre.className = "box"; pre.textContent = text; }
    sec.querySelector(".top").appendChild(copyBtn(function () { return opts.input ? pre.value : pre.textContent; }, title));
    sec.appendChild(pre);
    return sec;
  }
  function update() {
    var a = answers(), r = G.compose(a), out = $("out");
    out.innerHTML = "";
    var nameSec = block("Group name", "Paste into <b>Group Name</b>.", r.name, {input: true});
    if (r.nameNotes.length) nameSec.insertAdjacentHTML("beforeend", '<ul class="tips">' + r.nameNotes.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>");
    out.appendChild(nameSec);
    out.appendChild(block("Description", "Paste into <b>Group Description</b>. Edit freely: it's what people read before they join.", r.description));
    out.appendChild(block("Welcome post: title", "For your first forum post.", r.welcomeTitle, {input: true}));
    out.appendChild(block("Welcome post: message", "Post it once a few people have joined, or right away so the group isn't empty.", r.welcome));
    $("s-privacy").textContent = r.privacy; $("s-invite").textContent = r.invite;
    $("s-hidden").hidden = !r.hidden;
    $("name-hint").innerHTML = r.nameNotes.length ? esc(r.nameNotes[0]) : "A short, plain name people would search for. Spell out acronyms.";
    $("initials").placeholder = r.initials || "ABC";
    draw();
    try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) { /* private mode */ }
  }

  function load() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { saved = null; }
    if (saved) {
      ["name", "who", "what", "site", "lead", "email", "initials"].forEach(function (k) { $(k).value = saved[k] || ""; });
      ["kind", "privacy", "color"].forEach(function (k) { if (saved[k]) state[k] = saved[k]; });
      state.fields = saved.fields || []; state.topics = saved.topics || [];
    }
  }

  function start() {
    load();
    radios("kinds", G.KINDS, "kind", false);
    radios("privacy", G.PRIVACY, "privacy", true);
    chips("fields", FIELDS, "fields"); chips("topics", TOPICS, "topics");
    $("topics").closest("fieldset").hidden = !TOPICS.length;
    swatches(); placeholder();
    $("form").addEventListener("input", function (e) { if (e.target.type !== "file" && e.target.type !== "range") update(); });
    $("reset").addEventListener("click", function () {
      if (!confirm("Clear your answers and start over?")) return;
      try { localStorage.removeItem(KEY); } catch (e) { /* nothing to clear */ }
      location.reload();
    });
    update();
    // The Groups board lists the current fields and topics; use them when it answers.
    // The Lists board moved from /stemed-groups/ to /stemed-lists/; the old address is tried if the new one isn't up.
    var getList = function (u) { return fetch(u, {cache: "no-cache"}).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); };
    getList("https://stemedplus.github.io/stemed-lists/groups.json").catch(function () { return getList("https://stemedplus.github.io/stemed-groups/groups.json"); }).then(function (d) {
      if (Array.isArray(d.disciplines) && d.disciplines.length) FIELDS = d.disciplines;
      if (Array.isArray(d.topics)) TOPICS = d.topics.map(function (t) { return t.label; }).filter(Boolean);
      chips("fields", FIELDS, "fields"); chips("topics", TOPICS, "topics");
      $("topics").closest("fieldset").hidden = !TOPICS.length;
    }).catch(function () { /* keep the built-in fields */ });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  }
  start();
})();

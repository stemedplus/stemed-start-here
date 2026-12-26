// Add a Work helper page: looks the work up, then shows each KC Works field with a Copy button.
(function () {
  "use strict";
  var W = window.WorkMeta, P = window.PaperParse, $ = function (id) { return document.getElementById(id); };
  var VENDOR = "../profile-helper/vendor/";   // the same pdf.js and JSZip the Profile Helper uses
  var KC_NEW = "https://works.hcommons.org/uploads/new?community=stemedplus&page=1";
  // The subcollections taking deposits, published daily by the STEMEd+ Library.
  var COLLECTIONS = "https://stemedplus.github.io/stemed-library/collections.json";
  var collections = [], wanted = new URLSearchParams(location.search).get("collection") || "";
  function kcLink(slug) { return "https://works.hcommons.org/uploads/new?community=" + encodeURIComponent(slug || "stemedplus") + "&page=1"; }
  function chosenCollection() {
    var slug = $("coll").value;
    return collections.filter(function (c) { return c.slug === slug; })[0] || null;
  }
  function setCollectionLinks() {
    var c = chosenCollection();
    $("kc-link").href = kcLink(c && c.slug); $("kc-link-2").href = kcLink(c && c.slug);
    $("kc-chosen").textContent = c ? c.title : "STEMEd+ Commons";
    if (current) current.collection = c;
  }
  var current = null; // the looked-up record

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
  function status(msg, kind) {
    var el = $("status");
    el.className = "status" + (kind ? " " + kind : "");
    el.innerHTML = msg || "";
    el.hidden = !msg;
  }
  function getJSON(url) {
    return fetch(url, {headers: {Accept: "application/json"}}).then(function (r) {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }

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

  // ---------- lookups ----------
  // Keep the DOI's slash as is: Crossref refuses "%2F".
  function encDoi(doi) { return encodeURIComponent(doi).replace(/%2F/gi, "/"); }
  function byDoi(doi) {
    var enc = encDoi(doi);
    function datacite() {
      return getJSON("https://api.datacite.org/dois/" + enc).then(function (d) {
        return d && d.data ? W.fromDataCite(d.data.attributes) : null;
      });
    }
    return getJSON("https://api.crossref.org/works/" + enc).then(function (j) {
      return j && j.message ? W.fromCrossref(j.message) : datacite();
    }, datacite).then(function (rec) {
      if (!rec) return null;
      return getJSON("https://api.openalex.org/works/doi:" + enc).then(function (w) { return W.mergeOpenAlex(rec, w); },
        function () { return rec; });
    });
  }
  function byPubMed(kind, id) {
    var q = kind === "pmid" ? "EXT_ID:" + id + " AND SRC:MED" : "PMCID:" + id;
    return getJSON("https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=lite&query=" + encodeURIComponent(q))
      .then(function (j) {
        var hit = j && j.resultList && j.resultList.result && j.resultList.result[0];
        if (hit && hit.doi) return byDoi(hit.doi);
        return null;
      });
  }
  function byIsbn(isbn) {
    return getJSON("https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=ISBN:" + isbn).then(function (j) {
      var b = j && j["ISBN:" + isbn];
      return getJSON("https://api.crossref.org/works?rows=5&filter=isbn:" + isbn).then(function (c) {
        var items = (c && c.message && c.message.items || []).filter(function (m) { return /book|monograph/.test(m.type) && !/chapter|part|section/.test(m.type); });
        if (items.length) {
          var rec = W.fromCrossref(items[0]);
          if (b && !rec.place) rec.place = (b.publish_places && b.publish_places[0] && b.publish_places[0].name) || "";
          if (b && b.number_of_pages) rec.totalPages = String(b.number_of_pages);
          return rec;
        }
        return b ? W.fromOpenLibrary(b, isbn) : null;
      }, function () { return b ? W.fromOpenLibrary(b, isbn) : null; });
    });
  }
  function search(text) {
    var url = "https://api.crossref.org/works?rows=5&select=DOI,title,author,issued,container-title,publisher,type,score&query.bibliographic=" +
      encodeURIComponent(text.slice(0, 400));
    return getJSON(url).then(function (j) { return (j && j.message && j.message.items) || []; });
  }

  // ---------- flow ----------
  function find(e) {
    if (e) e.preventDefault();
    var raw = $("q").value;
    var p = W.parseInput(raw);
    $("cands").hidden = true; $("results").hidden = true;
    if (p.kind === "empty") { status("Paste a DOI, a link, an ISBN, or a full citation first.", "warn"); return; }
    if (p.kind === "badIsbn") { status("<b>" + esc(p.value) + "</b> looks like an ISBN, but one of its digits is off. Check it against the book's copyright page.", "warn"); return; }
    if (p.kind === "tooShort") { status("That's too short to search for. Paste the whole citation, or the DOI.", "warn"); return; }
    status("Looking it up…", "busy");
    $("go").disabled = true;
    var job;
    if (p.kind === "doi") job = byDoi(p.value).then(function (rec) { return rec || Promise.reject(new Error("nodoi")); });
    else if (p.kind === "pmid" || p.kind === "pmcid") job = byPubMed(p.kind, p.value).then(function (rec) { return rec || Promise.reject(new Error("nopm")); });
    else if (p.kind === "isbn") job = byIsbn(p.value).then(function (rec) { return rec || Promise.reject(new Error("noisbn")); });
    else if (p.kind === "url") job = Promise.reject(new Error("nourl"));
    else job = search(p.value).then(function (items) { showCandidates(items); return null; });
    job.then(function (rec) { if (rec) show(rec); }, function (err) {
      var m = {
        nodoi: "We couldn't find <b>" + esc(p.value) + "</b> at Crossref or DataCite. Check the DOI, or paste the full citation instead.",
        nopm: "We found no DOI for that PubMed record. Paste the citation, or the DOI from the article page.",
        noisbn: "No book with ISBN <b>" + esc(p.value) + "</b> was found. Check the number, or paste the citation.",
        nourl: "That link has no DOI in it. Open the page, look for the DOI (it starts with <b>10.</b>), and paste that. Or paste the full citation."
      }[err.message] || "The lookup didn't work (" + esc(err.message) + "). Check your connection and try again.";
      status(m, "warn");
    }).then(function () { $("go").disabled = false; });
  }

  function showCandidates(items) {
    var box = $("cand-list");
    box.innerHTML = "";
    if (!items.length) { status("No matches. Try the DOI, or check the citation for typos.", "warn"); return; }
    status("");
    items.forEach(function (m) {
      var c = W.candidateLine(m);
      var li = document.createElement("li");
      li.innerHTML = '<button type="button" class="cand"><b>' + esc(c.title) + "</b><span>" +
        esc([c.who, c.year, c.where].filter(Boolean).join(" · ")) + "</span><small>" + esc(c.type) + " · DOI " + esc(c.doi) + "</small></button>";
      li.querySelector("button").addEventListener("click", function () { $("q").value = "https://doi.org/" + c.doi; find(); });
      box.appendChild(li);
    });
    $("cands").hidden = false;
    $("cands").querySelector("h2").focus();
  }

  // ---------- reading the work's own file (in the browser; nothing is uploaded) ----------
  function loadScript(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = function () { fail(new Error("Couldn't load " + src)); };
      document.head.appendChild(s);
    });
  }
  function readDocx(buf) {
    return (window.JSZip ? Promise.resolve() : loadScript(VENDOR + "jszip.min.js")).then(function () {
      return window.JSZip.loadAsync(buf);
    }).then(function (zip) {
      var doc = zip.file("word/document.xml");
      if (!doc) throw new Error("notdocx");
      return doc.async("string");
    }).then(P.docxLines);
  }
  function readPptx(buf) {
    return (window.JSZip ? Promise.resolve() : loadScript(VENDOR + "jszip.min.js")).then(function () {
      return window.JSZip.loadAsync(buf);
    }).then(function (zip) {
      var slides = Object.keys(zip.files).filter(function (n) { return /^ppt\/slides\/slide\d+\.xml$/.test(n); })
        .sort(function (a, b) { return +a.match(/\d+/)[0] - +b.match(/\d+/)[0]; }).slice(0, 60);
      if (!slides.length) throw new Error("notpptx");
      return Promise.all(slides.map(function (n) { return zip.file(n).async("string"); }));
    }).then(function (xmls) {
      return [].concat.apply([], xmls.map(function (x, i) { return P.slideLines(x, i + 1); }));
    });
  }
  function readPdf(buf) {
    return import(new URL(VENDOR + "pdf.min.mjs", document.baseURI).href).then(function (pdfjs) {
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(VENDOR + "pdf.worker.min.mjs", document.baseURI).href;
      return pdfjs.getDocument({data: buf, isEvalSupported: false}).promise;
    }).then(function (pdf) {
      var n = Math.min(pdf.numPages, 40), pages = [];
      function page(i) {
        return pdf.getPage(i).then(function (pg) {
          var width = pg.getViewport({scale: 1}).width;
          return pg.getTextContent().then(function (tc) {
            pages.push({i: i, width: width, items: tc.items.filter(function (it) { return it.str && it.str.trim(); }).map(function (it) {
              var font = it.fontName + " " + ((tc.styles[it.fontName] || {}).fontFamily || "");
              return {x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || it.height || 10, s: it.str, bold: /bold|black|heavy|semibold/i.test(font)};
            })});
          });
        });
      }
      var chain = Promise.resolve();
      for (var i = 1; i <= n; i++) chain = chain.then(page.bind(null, i));
      return chain.then(function () {
        var lines = pdfLines(pages);
        // Page shapes say a lot: one very large page is a poster; several landscape pages are usually slides.
        return pdf.getPage(1).then(function (pg) {
          var v = pg.getViewport({scale: 1});
          lines.meta = {pages: pdf.numPages, w: v.width, h: v.height};
          return lines;
        });
      });
    });
  }
  // Text items -> lines, reading a two-column page left column first.
  function pdfLines(pages) {
    var sizes = {};
    pages.forEach(function (p) { p.items.forEach(function (it) { var k = Math.round(it.h); sizes[k] = (sizes[k] || 0) + it.s.length; }); });
    var body = +Object.keys(sizes).sort(function (a, b) { return sizes[b] - sizes[a]; })[0] || 10;
    var out = [];
    pages.forEach(function (p) {
      // Tiny raised marks (author numbers, footnote marks) are not part of the text.
      var items = p.items.filter(function (it) { return !(it.h < body * 0.8 && it.s.trim().length <= 3); });
      var lines = [];
      items.forEach(function (it) {
        var line = lines.filter(function (l) { return Math.abs(l.y - it.y) < Math.max(it.h, l.h) * 0.6; })[0];
        if (!line) { line = {y: it.y, h: it.h, items: []}; lines.push(line); }
        line.items.push(it); line.h = Math.max(line.h, it.h);
      });
      // Split each line where there is a wide gap: that's the gap between columns.
      var segs = [];
      lines.forEach(function (l) {
        l.items.sort(function (a, b) { return a.x - b.x; });
        var cur = null;
        l.items.forEach(function (it) {
          if (cur && it.x - cur.end > l.h * 2) { segs.push(cur); cur = null; }
          if (!cur) cur = {x: it.x, y: l.y, h: 0, text: "", end: it.x, bold: true};
          cur.text += (cur.text && it.x - cur.end > l.h * 0.15 && !/\s$/.test(cur.text) ? " " : "") + it.s;
          cur.end = it.x + it.w; cur.h = Math.max(cur.h, it.h); cur.bold = cur.bold && it.bold;
        });
        if (cur) segs.push(cur);
      });
      var mid = p.width / 2;
      var right = segs.filter(function (sg) { return sg.x >= mid * 0.95; });
      var twoCol = right.length >= segs.length * 0.25;
      var byY = function (a, b) { return b.y - a.y; };
      var ordered = twoCol ? segs.filter(function (sg) { return sg.x < mid * 0.95; }).sort(byY).concat(right.sort(byY)) : segs.sort(byY);
      ordered.forEach(function (sg) { out.push({text: sg.text, size: Math.round(sg.h * 2) / 2, bold: sg.bold, page: p.i}); });
    });
    return out;
  }
  var READABLE = {pdf: 40, docx: 40, pptx: 80, tex: 10, txt: 10, md: 10};   // file types we read, and the most MB we'll read
  function readPaper() {
    var file = $("paper").files[0];
    if (!file) return;
    $("cands").hidden = true; $("results").hidden = true;
    var name = file.name, ext = (name.split(".").pop() || "").toLowerCase();
    // Recordings, images, data, models, or a file too big to read: start from its name and kind.
    if (!READABLE[ext] || file.size > READABLE[ext] * 1024 * 1024) {
      show(P.fromFileName(name));
      if (READABLE[ext]) status("That file is too big to read here, so the title comes from its file name. Check it, and fill in the rest.", "warn");
      else if (/^(doc|ppt|rtf|odt|odp|pages|key)$/.test(ext)) status("We can't read ." + esc(ext) + " files here, so the title comes from the file name. Save a copy as Word (.docx), PowerPoint (.pptx) or PDF to fill in more.", "warn");
      $("paper").value = "";
      return;
    }
    status("Reading " + esc(name) + "… (in your browser; nothing is uploaded)", "busy");
    var job = ext === "tex" ? file.text().then(function (src) { return P.fromTex(src, name); }) :
      (ext === "txt" || ext === "md") ? file.text().then(P.textLines) :
      file.arrayBuffer().then(function (buf) { return ext === "pdf" ? readPdf(buf) : ext === "pptx" ? readPptx(buf) : readDocx(buf); });
    job.then(function (lines) {
      var rec = Array.isArray(lines) ? (lines.length ? P.fromPaper(lines, name) : null) : lines;
      if (!rec) throw new Error("empty");
      if (ext === "tex" && !rec.title) throw new Error("notex");
      if (!rec.title) { rec.title = P.titleFromName(name); rec.titleFromName = !!rec.title; }
      if (!rec.title) throw new Error("notitle");
      var meta = lines && lines.meta;
      if (meta && !/poster/i.test(rec.type)) {
        if (meta.pages === 1 && Math.max(meta.w, meta.h) > 1190) rec.type = "presentation-conferencePoster";
        else if (meta.pages >= 3 && meta.w > meta.h && !rec.abstract) rec.type = "presentation-slides";
      }
      show(rec);
      if (rec.foundDoi) status("This file mentions a DOI, <b>" + esc(rec.foundDoi) + "</b>. If that's the DOI of this work (not of something it cites), " +
        '<a href="#" id="use-doi">look it up instead</a> for the most exact details.', "warn");
      var u = $("use-doi");
      if (u) u.addEventListener("click", function (e) { e.preventDefault(); $("q").value = rec.foundDoi; find(); window.scrollTo(0, 0); });
    }).catch(function (err) {
      var m = {
        empty: "We couldn't find any text in that file. If it's a scan, it has no text to read: use a PDF saved from your word processor instead.",
        notitle: "We read the file but couldn't tell which line is the title. Check that it starts with the title, or fill the fields in by hand.",
        notpptx: "That doesn't look like a PowerPoint file. Save it again as .pptx, or as a PDF.",
        notdocx: "That doesn't look like a Word file. Save it again as .docx, or as a PDF.",
        notex: "We couldn't find a \\title in that LaTeX file. Choose the main .tex file (the one with \\begin{document}), or a PDF of the work."
      }[err.message] || "We couldn't read that file (" + esc(err.message) + "). Try saving it as a PDF from your word processor.";
      status(m, "warn");
    }).then(function () { $("paper").value = ""; });
  }

  function show(rec) {
    current = rec;
    current.collection = chosenCollection();
    status("");
    $("type").value = W.TYPES[rec.type] ? rec.type : "textDocument-other";
    render();
    $("results").hidden = false;
    $("found").focus();
  }

  function render() {
    var form = W.toForm(current);
    $("found").textContent = form.title || "Your work";
    $("eyebrow").textContent = current.fromFile ? "From your file" : "We found your work";
    var SRC = {Crossref: "Crossref, where publishers register their articles and books", DataCite: "DataCite, where repositories such as Zenodo and arXiv register their work",
      "Open Library": "Open Library, a public catalog of books"};
    $("found-src").textContent = current.fromFile ?
      (current.titleFromName ?
        "There's no text to read from this file, so the title comes from its name (" + current.fileName + ") and the type from what kind of file it is. Check both, and fill in the rest. " :
        "Read from " + current.fileName + ", here in your browser: the file wasn't uploaded anywhere. Reading a file is never perfect, so check each field before you paste it" +
        (/\.pdf$/i.test(current.fileName) ? " (a Word, LaTeX or PowerPoint file reads more accurately than a PDF, if you have one). " : ". ")) +
        "Our guess for the resource type is \u201c" + (W.TYPES[current.type] || "Other") + "\u201d. KC Works has 78 types, so choose the right one here." :
      (current.doi ? "DOI " + current.doi + ". " : "") + "Details come from " + (SRC[current.source] || current.source) +
      ". Publishers sometimes make mistakes, so read each field before you paste it.";
    var out = $("out"); out.innerHTML = "";
    form.pages.forEach(function (pg) {
      var sec = document.createElement("section");
      sec.className = "card";
      sec.innerHTML = '<h2><span class="stepno">' + pg.step + "</span>" + esc(pg.name) + "</h2>";
      pg.fields.forEach(function (fld) {
        var d = document.createElement("div");
        d.className = "field" + (fld.empty ? " empty" : "") + (fld.manual ? " manual" : "");
        var top = document.createElement("div"); top.className = "top";
        top.innerHTML = "<h3>" + esc(fld.label) + "</h3>";
        if (fld.value && !fld.people) top.appendChild(copyBtn(function () { return fld.value; }, fld.label));
        d.appendChild(top);
        if (fld.note) { var n = document.createElement("p"); n.className = "note"; n.textContent = fld.note; d.appendChild(n); }
        if (fld.people) d.appendChild(peopleTable(fld.people, fld.label));
        else if (fld.value) { var b = document.createElement("div"); b.className = "box" + (fld.long ? " long" : ""); b.textContent = fld.value; d.appendChild(b); }
        sec.appendChild(d);
      });
      out.appendChild(sec);
    });
    var all = $("copy-all-slot"); all.innerHTML = "";
    var b = copyBtn(function () { return W.summaryText(W.toForm(current)); }, "everything as text");
    b.textContent = "Copy everything as text"; b.classList.add("wide");
    b.addEventListener("click", function () { setTimeout(function () { b.textContent = "Copy everything as text"; }, 2300); });
    all.appendChild(b);
  }

  function peopleTable(rows, label) {
    var wrap = document.createElement("div"); wrap.className = "people";
    rows.forEach(function (r, i) {
      var card = document.createElement("div"); card.className = "person";
      var h = document.createElement("p"); h.className = "pn"; h.textContent = (i + 1) + ". " + (r["Family name"] ? r["Family name"] + (r["Given name(s)"] ? ", " + r["Given name(s)"] : "") : r["Organization name"]);
      card.appendChild(h);
      var dl = document.createElement("dl");
      Object.keys(r).forEach(function (k) {
        if (!r[k]) return;
        var dt = document.createElement("dt"); dt.textContent = k;
        var dd = document.createElement("dd");
        var span = document.createElement("span"); span.textContent = r[k];
        dd.appendChild(span);
        if (k !== "Role") dd.appendChild(copyBtn(function () { return r[k]; }, k + " for " + label + " " + (i + 1)));
        dl.appendChild(dt); dl.appendChild(dd);
      });
      card.appendChild(dl);
      wrap.appendChild(card);
    });
    return wrap;
  }

  // ---------- setup ----------
  // All of KC Works' resource types, grouped as KC Works groups them.
  var sel = $("type"), groups = {};
  Object.keys(W.TYPES).forEach(function (id) {
    var g = id.split("-")[0];
    if (!groups[g]) { groups[g] = document.createElement("optgroup"); groups[g].label = W.GROUPS[g] || g; sel.appendChild(groups[g]); }
    var o = document.createElement("option"); o.value = id; o.textContent = W.TYPES[id]; groups[g].appendChild(o);
  });
  sel.addEventListener("change", function () { if (current) { current.type = sel.value; render(); } });
  $("form").addEventListener("submit", find);
  $("paper").addEventListener("change", readPaper);
  $("kc-link").href = KC_NEW; $("kc-link-2").href = KC_NEW;
  // The collection menu: if the list can't be read, the menu just offers the STEMEd+ Library.
  $("coll").addEventListener("change", function () { setCollectionLinks(); if (current) render(); });
  getJSON(COLLECTIONS).then(function (list) {
    collections = (list || []).filter(function (c) { return c && c.slug && c.title; });
    collections.forEach(function (c) {
      var o = document.createElement("option"); o.value = c.slug; o.textContent = c.title; $("coll").appendChild(o);
    });
    if (wanted && collections.some(function (c) { return c.slug === wanted; })) $("coll").value = wanted;
    setCollectionLinks();
    if (current) render();
  }, function () {});
  Array.prototype.forEach.call(document.querySelectorAll("[data-try]"), function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); $("q").value = a.getAttribute("data-try"); find(); });
  });
  $("again").addEventListener("click", function () { $("paper").value = ""; $("q").value = ""; $("results").hidden = true; $("cands").hidden = true; status(""); current = null; $("q").focus(); });
  var pre = new URLSearchParams(location.search).get("q");
  if (pre) { $("q").value = pre; find(); }
})();

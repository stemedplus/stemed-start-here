// Add a Work helper page: looks the work up, then shows each KC Works field with a Copy button.
(function () {
  "use strict";
  var W = window.WorkMeta, $ = function (id) { return document.getElementById(id); };
  var KC_NEW = "https://works.hcommons.org/uploads/new?community=stemedplus&page=1";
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

  function show(rec) {
    current = rec;
    status("");
    $("type").value = W.TYPES[rec.type] ? rec.type : "textDocument-other";
    render();
    $("results").hidden = false;
    $("found").focus();
  }

  function render() {
    var form = W.toForm(current);
    $("found").textContent = form.title || "Your work";
    var SRC = {Crossref: "Crossref, where publishers register their articles and books", DataCite: "DataCite, where repositories such as Zenodo and arXiv register their work",
      "Open Library": "Open Library, a public catalog of books"};
    $("found-src").textContent = (current.doi ? "DOI " + current.doi + ". " : "") + "Details come from " + (SRC[current.source] || current.source) +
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
  var sel = $("type");
  Object.keys(W.TYPES).forEach(function (id) {
    var o = document.createElement("option"); o.value = id; o.textContent = W.TYPES[id]; sel.appendChild(o);
  });
  sel.addEventListener("change", function () { if (current) { current.type = sel.value; render(); } });
  $("form").addEventListener("submit", find);
  $("kc-link").href = KC_NEW; $("kc-link-2").href = KC_NEW;
  Array.prototype.forEach.call(document.querySelectorAll("[data-try]"), function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); $("q").value = a.getAttribute("data-try"); find(); });
  });
  $("again").addEventListener("click", function () { $("q").value = ""; $("results").hidden = true; $("cands").hidden = true; status(""); current = null; $("q").focus(); });
  var pre = new URLSearchParams(location.search).get("q");
  if (pre) { $("q").value = pre; find(); }
})();

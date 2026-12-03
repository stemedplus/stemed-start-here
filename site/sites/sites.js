// STEMEd+ Sites board: cards from sites.json (written daily by scripts/sites_index.py), with search and field filters.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var data = {sites: [], topics: []}, field = "";
  var COLORS = ["teal", "green", "blue", "indigo", "purple", "amber", "orange", "red", "gray"];
  var MOTIFS = ["cells", "contours", "network", "tiles", "waves"];

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (text != null) e.textContent = text;
    return e;
  }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  // A site with no picture gets one of the site builder's placeholders, the same one every day.
  function placeholder(name) { var h = hash(name); return "../build/placeholders/" + COLORS[h % COLORS.length] + "-" + MOTIFS[(h >> 4) % MOTIFS.length] + ".svg"; }
  function topicLabel(id) { var t = (data.topics || []).filter(function (x) { return x.id === id; })[0]; return t ? t.label : id; }
  function when(d) {
    if (!d) return "";
    var t = new Date(d + "T12:00:00Z");
    return isNaN(t) ? d : t.toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"});
  }
  function ext(href, text, cls) {
    var a = el("a", {href: href, target: "_blank", rel: "noopener", "class": cls || ""}, text);
    a.appendChild(el("span", {"class": "vh"}, " (opens in a new tab)"));
    return a;
  }

  function card(s) {
    var li = el("li", {"class": "card"});
    var fig = el("a", {"class": "pic", href: s.url, target: "_blank", rel: "noopener", tabindex: "-1", "aria-hidden": "true"});
    var img = el("img", {src: s.picture || placeholder(s.name), alt: "", loading: "lazy"});
    img.onerror = function () { img.onerror = null; img.src = placeholder(s.name); };
    fig.appendChild(img);
    li.appendChild(fig);
    var body = el("div", {"class": "body"});
    var top = el("div", {"class": "top"});
    if (s.icon) { var ic = el("img", {"class": "icon", src: s.icon, alt: "", loading: "lazy"}); ic.onerror = function () { ic.remove(); }; top.appendChild(ic); }
    top.appendChild(el("h3", null, s.name));
    body.appendChild(top);
    if (s.about) body.appendChild(el("p", {"class": "about"}, s.about));
    var tags = (s.d || []).concat((s.p || []).map(topicLabel));
    if (tags.length) { var ul = el("ul", {"class": "tags", "aria-label": "Fields and topics"}); tags.forEach(function (t) { ul.appendChild(el("li", null, t)); }); body.appendChild(ul); }
    if (s.post && s.post.title) {
      var p = el("p", {"class": "post"}); p.appendChild(el("span", null, "Latest: "));
      p.appendChild(ext(s.post.url, s.post.title)); if (s.post.date) p.appendChild(el("span", {"class": "date"}, " · " + when(s.post.date)));
      body.appendChild(p);
    }
    var acts = el("div", {"class": "acts"});
    acts.appendChild(ext(s.url, "Visit site →", "act"));
    if (s.group) acts.appendChild(ext(s.group.url, "Join the group", "act ghost"));
    body.appendChild(acts);
    if (s.active) body.appendChild(el("p", {"class": "active"}, "Updated " + when(s.active)));
    li.appendChild(body);
    return li;
  }

  function filters() {
    var counts = {};
    data.sites.forEach(function (s) { (s.d || []).forEach(function (d) { counts[d] = (counts[d] || 0) + 1; }); });
    var box = $("filters"); box.innerHTML = "";
    var names = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); });
    box.hidden = !names.length;
    [""].concat(names).forEach(function (d) {
      var b = el("button", {type: "button", "aria-pressed": String(field === d)}, d ? d + " (" + counts[d] + ")" : "All fields");
      b.addEventListener("click", function () { field = d; filters(); draw(); });
      box.appendChild(b);
    });
  }

  function draw() {
    var words = norm($("q").value).split(" ").filter(Boolean);
    var shown = data.sites.filter(function (s) {
      if (field && (s.d || []).indexOf(field) < 0) return false;
      var hay = norm([s.name, s.about, (s.d || []).join(" "), (s.p || []).map(topicLabel).join(" "), s.url].join(" "));
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
    var ul = $("cards"); ul.innerHTML = "";
    shown.forEach(function (s) { ul.appendChild(card(s)); });
    var n = data.sites.length;
    $("lead").textContent = shown.length === n ? n + " sites, most recently updated first."
      : shown.length + " of " + n + " sites" + (field ? " in " + field : "") + (words.length ? " matching “" + $("q").value.trim() + "”" : "") + ".";
    if (!shown.length && n) ul.appendChild(el("li", {"class": "empty"}, "No sites match. Try another word, or show all fields."));
  }

  $("q").addEventListener("input", draw);
  fetch("sites.json", {cache: "no-cache"}).then(function (r) { return r.json(); }).then(function (d) {
    data = d; data.sites = d.sites || [];
    filters(); draw();
    var day = (d.generated || "").slice(0, 10);
    $("updated").textContent = (day ? "Site list updated " + when(day) + " from stemedplus.org." : "")
      + (d.status && d.status.ok === false ? " Today's update didn't finish, so this is the last good list." : "");
  }).catch(function () {
    $("lead").innerHTML = 'The site list couldn\'t be loaded. Please try again later, or browse <a href="https://stemedplus.org/sites/">all sites on stemedplus.org</a>.';
  });
})();

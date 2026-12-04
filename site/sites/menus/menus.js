// STEMEd+ menu check: sorts the STEMEd+ sites by which STEMEd+ menu their home page carries.
// The data is ../sites.json (scripts/sites_index.py records each site's "menu"). The current menu's
// fingerprint is read live from stemedplus-theme through the Site Builder's code, so a menu change shows
// here at once; if that can't be read, the fingerprint saved with sites.json is used.
(function () {
  "use strict";
  var B = window.STEMEdBuilder;
  var $ = function (s) { return document.querySelector(s); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }

  /** "current", "older", "undated", or "none" for one site, given the current fingerprint. */
  function status(site, current) {
    var m = site.menu;
    if (!m || !m.stemed) return "none";
    if (!m.versions || !m.versions.length) return "undated";
    return m.versions.every(function (v) { return v === current; }) ? "current" : "older";
  }

  function table(sites, kind) {
    if (!sites.length) return '<p class="empty">None.</p>';
    var rows = sites.map(function (s) {
      var contact = s.group ? '<a href="' + esc(s.group.url) + '">' + esc(s.group.name) + "</a>" : "";
      var stamp = kind === "older" ? '<td class="stamp">' + esc((s.menu.versions || []).join(", ")) + "</td>" : "";
      return '<tr><td class="name"><a href="' + esc(s.url) + '">' + esc(s.name) + "</a></td><td>" + esc(s.active || "") + "</td><td>" + contact + "</td>" + stamp + "</tr>";
    }).join("");
    return "<table><thead><tr><th>Site</th><th>Last active</th><th>STEMEd+ group</th>" + (kind === "older" ? "<th>Menu it has</th>" : "") +
      "</tr></thead><tbody>" + rows + "</tbody></table>";
  }

  function render(data, current, live) {
    var groups = {current: [], older: [], undated: [], none: []};
    (data.sites || []).forEach(function (s) { groups[status(s, current)].push(s); });
    var labels = {older: "older menu", undated: "made before dating", current: "up to date", none: "no STEMEd+ bar"};
    $("#tally").innerHTML = ["older", "undated", "current", "none"].map(function (k) {
      return '<li><a href="#' + k + '"><b>' + groups[k].length + "</b>" + labels[k] + "</a></li>";
    }).join("");
    Object.keys(groups).forEach(function (k) {
      $('[data-list="' + k + '"]').innerHTML = table(groups[k], k);
      $('[data-n="' + k + '"]').textContent = "(" + groups[k].length + ")";
    });
    $("#checked").textContent = "Sites checked " + String(data.generated || "").slice(0, 10) + " (every day). Current STEMEd+ menu: " +
      current + (live ? ", read just now from the shared STEMEd+ theme." : ", as of that check.");
    if (data.status && data.status.ok === false) {
      var n = $("#note"); n.hidden = false;
      n.textContent = "The last daily check couldn't read every site, so this list may be a little behind.";
    }
  }

  fetch("../sites.json", {cache: "no-cache"}).then(function (r) { return r.json(); }).then(function (data) {
    var saved = data.menu_version || (B ? B.menuVersion() : "");
    render(data, saved, false);
    if (B && B.liveMenu) B.liveMenu().then(function (changed) { render(data, B.menuVersion(), true); });
  }).catch(function () {
    var n = $("#note"); n.hidden = false; n.textContent = "The site list couldn't be loaded. Try again in a minute.";
  });

  if (typeof module !== "undefined") module.exports = {status: status};
})();

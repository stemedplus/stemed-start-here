// Add a Work helper: reads the title, authors, abstract, keywords and funding from a paper that
// isn't published yet, so the KC Works fields can be filled from the paper itself.
// Pure functions only (no network, no page), so tests can run them in Node. The page reads the
// file in the browser (pdf.js for PDF, JSZip for Word) and hands this module a list of lines:
//   {text, size, bold, style, page}   size = font size (PDF points, or Word size); style = Word paragraph style
// Nothing here sends the paper anywhere.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PaperParse = factory();
})(this, function () {
  "use strict";

  var INSTITUTION = /(universit|college|institute|school|academy|polytechnic|laborator|center|centre|foundation|department|faculty|hospital|museum|agency|ministry|inc\.|ltd|corporation|district|council)/i;
  var ABSTRACT = /^\s*(abstract|summary)\b\s*[:.\-–—]?\s*/i;
  var KEYWORDS = /^\s*(key\s?words?|index terms|keyphrases)\b\s*[:.\-–—]?\s*/i;
  var STOP = /^\s*((\d+|[IVX]+)\.?\s+)?(introduction|background|key\s?words?|index terms|literature review|theoretical framework|methods?|purpose|context|overview)\b/i;
  var NOT_A_NAME = /\b(abstract|keywords?|introduction|correspond|e-?mail|received|accepted|draft|preprint|manuscript|under review|submitted|running head|version|copyright|journal|volume|page|figure|table)\b/i;
  var PARTICLES = /^(van|von|de|del|della|der|den|di|da|du|la|le|bin|ibn|al|el|dos|das|st\.?)$/i;
  var DEGREES = /,?\s*\b(ph\.?\s?d|ed\.?\s?d|m\.?\s?d|m\.?\s?s|m\.?\s?a|m\.?\s?ed|b\.?\s?s|b\.?\s?a|jr|sr|ii|iii)\.?(?=$|[\s,])/gi;

  function clean(s) { return String(s == null ? "" : s).replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim(); }
  function uniq(a) { var seen = {}; return a.filter(function (x) { var k = String(x).toLowerCase(); if (!x || seen[k]) return false; seen[k] = 1; return true; }); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  // The usual body size: the size most text is set in.
  function bodySize(lines) {
    var count = {};
    lines.forEach(function (l) { if (l.size) { var k = Math.round(l.size * 2) / 2; count[k] = (count[k] || 0) + l.text.length; } });
    var best = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; })[0];
    return best ? +best : 0;
  }

  // ---------- title ----------
  // Word: the Title style, else the first big or bold line. PDF: the biggest text on the first page.
  function findTitle(lines, body) {
    var first = lines.filter(function (l) { return (l.page || 1) === 1; }).slice(0, 40);
    var junk = function (t) { return /^(preprint|draft|manuscript|running head|under review|submitted|arxiv|doi|https?:|page \d|\d+$)/i.test(t) || t.length < 4 || /@/.test(t); };
    var styled = first.filter(function (l) { return /^title$/i.test(l.style || ""); });
    var pick = [];
    if (styled.length) pick = styled;
    else {
      var cands = first.filter(function (l) { return l.size && !junk(l.text); });
      var max = Math.max.apply(null, cands.map(function (l) { return l.size; }).concat([0]));
      if (max && body && max >= body * 1.15) {
        var i = first.indexOf(cands.filter(function (l) { return l.size === max; })[0]);
        // A title can wrap over several lines of the same size.
        for (var j = i; j < first.length && first[j].size === max && pick.length < 4; j++) pick.push(first[j]);
      } else {
        var h = first.filter(function (l) { return (/^heading ?1$/i.test(l.style || "") || l.bold) && !junk(l.text) && l.text.length < 250; })[0] ||
          first.filter(function (l) { return !junk(l.text) && l.text.length > 10 && l.text.length < 250; })[0];
        if (h) pick = [h];
      }
    }
    var title = clean(pick.map(function (l) { return l.text; }).join(" ")).replace(/[*†‡§¹²³⁴⁵⁶⁷⁸⁹⁰]+$/, "");
    var subtitle = "";
    var m = title.match(/^(.{8,}?):\s+(.{4,})$/);
    if (m) { title = m[1]; subtitle = m[2]; }
    return {title: title, subtitle: subtitle, end: pick.length ? lines.indexOf(pick[pick.length - 1]) : -1};
  }

  // ---------- authors ----------
  function splitName(raw) {
    var s = clean(raw.replace(/[*†‡§¶#¹²³⁴⁵⁶⁷⁸⁹⁰]+/g, "").replace(/(\D)\d+(,\d+)*$/, "$1").replace(DEGREES, ""));
    if (/,/.test(s) && s.split(",").length === 2 && !/\s/.test(s.split(",")[0].trim())) {
      var parts = s.split(","); return {given: clean(parts[1]), family: clean(parts[0])};
    }
    var w = s.split(" ").filter(Boolean);
    if (w.length < 2) return null;
    var cut = w.length - 1;
    while (cut > 1 && PARTICLES.test(w[cut - 1])) cut--;
    return {given: w.slice(0, cut).join(" "), family: w.slice(cut).join(" ")};
  }
  function looksLikeName(t) {
    var s = clean(t.replace(/[*†‡§¶#\d¹²³⁴⁵⁶⁷⁸⁹⁰,]+/g, " ").replace(DEGREES, " "));
    var w = s.split(" ").filter(Boolean);
    if (w.length < 2 || w.length > 5 || NOT_A_NAME.test(s) || INSTITUTION.test(s)) return false;
    return w.every(function (x) { return /^[A-ZÀ-ÖØ-Þ][\p{L}'’.-]*$/u.test(x) || PARTICLES.test(x) || /^[A-Z]\.$/.test(x); });
  }
  function namesIn(line) {
    var t = clean(line.replace(/\s+(and|&)\s+/gi, ", ").replace(/;/g, ","));
    // "Doe, J." style lists would be split wrongly by commas: only accept full names here.
    return t.split(/\s*,\s*/).map(clean).filter(Boolean);
  }
  function findAuthors(lines, from, to) {
    var people = [], affiliations = [], orcids = [];
    for (var i = from; i < to; i++) {
      var t = lines[i].text;
      (t.match(/\d{4}-\d{4}-\d{4}-\d{3}[\dX]/g) || []).forEach(function (o) { orcids.push(o); });
      if (/@|orcid|https?:|correspond/i.test(t)) continue;
      if (INSTITUTION.test(t) && t.length < 200) { affiliations.push(clean(t.replace(/^[\d*†‡§a-z]{1,2}\s+(?=[A-Z])/, ""))); continue; }
      var parts = namesIn(t);
      var names = parts.filter(looksLikeName);
      if (names.length && names.length >= parts.length / 2) {
        names.forEach(function (n) { var p = splitName(n); if (p) people.push(p); });
      }
    }
    affiliations = uniq(affiliations);
    var creators = people.map(function (p, k) {
      return {given: p.given, family: p.family, name: "", role: "Author",
        orcid: orcids.length === people.length ? orcids[k] : "",
        affiliation: affiliations.length === 1 ? affiliations[0] : ""};
    });
    return {creators: creators, affiliations: affiliations};
  }

  // ---------- abstract and keywords ----------
  function findAbstract(lines, body, start) {
    for (var i = Math.max(start, 0); i < Math.min(lines.length, start + 120); i++) {
      var t = lines[i].text;
      if (!ABSTRACT.test(t)) continue;
      var out = [clean(t.replace(ABSTRACT, ""))].filter(Boolean);
      for (var j = i + 1; j < lines.length && out.join(" ").length < 4000; j++) {
        var l = lines[j];
        var heading = (body && l.size >= body * 1.15) || /^heading/i.test(l.style || "") || (l.bold && l.text.length < 60 && out.length);
        if (STOP.test(l.text) || (heading && out.length)) break;
        out.push(l.text);
      }
      // Join lines; mend words broken with a hyphen at the end of a line.
      var text = out.join("\n").replace(/(\p{Ll})-\n(\p{Ll})/gu, "$1$2").replace(/\n/g, " ");
      return {abstract: clean(text), at: i};
    }
    return {abstract: "", at: -1};
  }
  function findKeywords(lines) {
    for (var i = 0; i < lines.length; i++) {
      if (!KEYWORDS.test(lines[i].text)) continue;
      var text = lines[i].text.replace(KEYWORDS, "");
      // Keyword lists sometimes wrap onto a second line.
      if (lines[i + 1] && !STOP.test(lines[i + 1].text) && /[,;·•]\s*$|^[^.]{0,80}$/.test(text) && lines[i + 1].text.length < 120 && !/[.]$/.test(text)) text += " " + lines[i + 1].text;
      return uniq(text.split(/\s*[;,·•|]\s*/).map(function (k) { return clean(k).replace(/\.$/, ""); })
        .filter(function (k) { return k.length > 1 && k.length < 60; })).slice(0, 12);
    }
    return [];
  }

  // ---------- funding (common U.S. patterns) ----------
  function findFunding(all) {
    var out = [], seen = {};
    function add(funder, award) { var k = funder + "|" + award; if (!seen[k]) { seen[k] = 1; out.push({funder: funder, award: award}); } }
    // Look a little way past each mention: "Grant No. DRL-2321946" has a full stop in it.
    var nsf = /(National Science Foundation|\bNSF\b)[\s\S]{0,160}/g, m;
    while ((m = nsf.exec(all))) {
      (m[0].match(/\b(?:[A-Z]{3,4}[- ]?)?\d{7}\b/g) || []).forEach(function (a) { add("U.S. National Science Foundation", a.replace(/^([A-Z]{3,4})[- ]?/, "$1-")); });
    }
    (all.match(/\b[RKUPTF]\d{2}\s?[A-Z]{2}\d{6}\b/g) || []).forEach(function (a) { add("National Institutes of Health", a.replace(/\s/, "")); });
    (all.match(/\bR\d{3}[A-Z]\d{6}\b/g) || []).forEach(function (a) { add("Institute of Education Sciences", a); });
    if (!out.length && /(National Science Foundation|\bNSF\b)/.test(all) && /(supported|funded|grant|award)/i.test(all)) add("U.S. National Science Foundation", "");
    return out;
  }

  function findDoi(text) {
    var m = String(text).match(/\b10\.\d{4,9}\/[^\s"<>()]+[^\s"<>().,;]/);
    return m ? m[0] : "";
  }

  // ---------- one record, in the shape workmeta.js uses ----------
  function fromPaper(lines, fileName) {
    lines = (lines || []).map(function (l) { return {text: clean(l.text), size: l.size || 0, bold: !!l.bold, style: l.style || "", page: l.page || 1}; })
      .filter(function (l) { return l.text; });
    var body = bodySize(lines);
    var t = findTitle(lines, body);
    var abs = findAbstract(lines, body, t.end + 1);
    var authorsEnd = abs.at > 0 ? abs.at : Math.min(lines.length, t.end + 15);
    var au = findAuthors(lines, t.end + 1, authorsEnd);
    var all = lines.map(function (l) { return l.text; }).join(" ");
    // The work's own DOI sits near the top (above the abstract), not in the references.
    var top = lines.slice(0, abs.at > 0 ? abs.at + 1 : Math.min(lines.length, 30)).map(function (l) { return l.text; }).join(" ");
    var english = (all.match(/\b(the|and|of|to|in|that|is)\b/gi) || []).length > all.split(/\s+/).length * 0.05;
    return {
      source: "your file", fromFile: true, fileName: fileName || "", doi: "", foundDoi: findDoi(top),
      type: "textDocument-preprint", title: t.title, subtitle: t.subtitle, date: today(),
      abstract: abs.abstract, container: "", volume: "", issue: "", pages: "", publisher: "", place: "",
      issn: [], isbn: [], url: "", language: english ? "English" : "", keywords: findKeywords(lines), subjects: [],
      creators: au.creators, editors: [], funding: findFunding(all), license: null, licenseNote: "",
      edition: "", event: null, institution: "", series: "", movedOrgs: [], affiliations: au.affiliations
    };
  }

  // ---------- Word: document.xml -> lines ----------
  function docxLines(xml) {
    var out = [];
    var styles = {Title: 26};
    (String(xml).match(/<w:p[ >][\s\S]*?<\/w:p>/g) || []).forEach(function (p) {
      var style = (p.match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || "";
      var size = 0, bold = true, text = "";
      (p.match(/<w:r[ >][\s\S]*?<\/w:r>/g) || []).forEach(function (r) {
        if (/<w:vertAlign w:val="superscript"/.test(r)) return;   // author markers, footnote numbers
        // Take the text between <w:t> and </w:t> (Word escapes any < or > inside it), rather than stripping tags.
        var t = "", m, re = /<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>|<w:tab\/>/g;
        while ((m = re.exec(r))) t += m[1] === undefined ? " " : m[1];
        if (!t) return;
        var sz = +((r.match(/<w:sz w:val="(\d+)"/) || [])[1] || 0) / 2;
        if (sz > size) size = sz;
        if (!/<w:b\/>|<w:b w:val="(1|true)"\/>/.test(r)) bold = false;
        text += t;
      });
      text = text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
      if (!clean(text)) return;
      if (!size && /^title$/i.test(style)) size = styles.Title;
      out.push({text: text, size: size, bold: bold && text.length < 200, style: style.replace(/([a-z])(\d)/i, "$1 $2"), page: out.length < 60 ? 1 : 2});
    });
    return out;
  }

  // Plain text: one line per line; the first page is the first 60 lines.
  function textLines(text) {
    return String(text).split(/\r?\n/).map(function (t, i) { return {text: t, size: 0, page: i < 60 ? 1 : 2}; });
  }

  // ---------- LaTeX: read the commands themselves ----------
  // \title, \author (\and, \\, commas), \affil/\affiliation/\institute, the abstract environment,
  // \keywords or a keyword environment, and funding from \thanks, \funding or an acknowledgments section.
  var ACCENTS = {"'": {a: "á", e: "é", i: "í", o: "ó", u: "ú", y: "ý", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú", c: "ć", n: "ń", s: "ś", z: "ź"},
    "`": {a: "à", e: "è", i: "ì", o: "ò", u: "ù", A: "À", E: "È"}, '"': {a: "ä", e: "ë", i: "ï", o: "ö", u: "ü", A: "Ä", O: "Ö", U: "Ü"},
    "^": {a: "â", e: "ê", i: "î", o: "ô", u: "û"}, "~": {n: "ñ", a: "ã", o: "õ", N: "Ñ"}, "c": {c: "ç", C: "Ç", s: "ş"}, "v": {c: "č", s: "š", z: "ž", r: "ř", C: "Č", S: "Š", Z: "Ž"}};
  // The text inside the braces that follow position i (which points at "{"), allowing nested braces.
  function braced(src, i) {
    if (src[i] !== "{") return null;
    var depth = 0;
    for (var j = i; j < src.length; j++) {
      if (src[j] === "\\") { j++; continue; }
      if (src[j] === "{") depth++;
      else if (src[j] === "}" && --depth === 0) return {text: src.slice(i + 1, j), end: j + 1};
    }
    return null;
  }
  // Every argument of \name{...} (skipping [options]).
  function args(src, name) {
    var out = [], re = new RegExp("\\\\" + name + "\\*?\\s*(\\[[^\\]]*\\])?\\s*(?=\\{)", "g"), m;
    while ((m = re.exec(src))) { var b = braced(src, m.index + m[0].length); if (b) { out.push(b.text); re.lastIndex = b.end; } }
    return out;
  }
  function env(src, name) {
    var m = src.match(new RegExp("\\\\begin\\{" + name + "\\}(?:\\[[^\\]]*\\])?([\\s\\S]*?)\\\\end\\{" + name + "\\}"));
    return m ? m[1] : "";
  }
  function dropCmd(src, name) {   // remove \name{...} with its argument
    var out = "", i = 0, re = new RegExp("\\\\" + name + "\\*?\\s*(\\[[^\\]]*\\])?\\s*(?=\\{)", "g"), m;
    while ((m = re.exec(src))) { var b = braced(src, m.index + m[0].length); if (!b) break; out += src.slice(i, m.index); i = b.end; re.lastIndex = b.end; }
    return out + src.slice(i);
  }
  function texText(t) {
    t = String(t || "");
    ["thanks", "footnote", "inst", "affil", "affiliation", "orcid", "email", "textsuperscript", "footnotemark", "label", "cite", "citep", "citet", "ref"].forEach(function (c) { t = dropCmd(t, c); });
    t = t.replace(/\\([`'"^~cv])\s*\{?\s*\\?([A-Za-z])\}?/g, function (all, acc, ch) { return (ACCENTS[acc] || {})[ch] || ch; })
      .replace(/\\ss\b/g, "ß").replace(/\\o\b/g, "ø").replace(/\\aa\b/g, "å")
      .replace(/\$\^\{?[^$]*\}?\$/g, "").replace(/\$([^$]*)\$/g, "$1")
      .replace(/\\(&|%|\$|#|_)/g, "$1").replace(/---/g, "—").replace(/--/g, "–").replace(/``|''/g, '"')
      .replace(/\\\\(\[[^\]]*\])?/g, "\n").replace(/~/g, " ")
      .replace(/\\[a-zA-Z]+\*?(\[[^\]]*\])?\s*/g, "").replace(/[{}]/g, "");
    return t.split("\n").map(function (l) { return clean(l).replace(/\s+([.,;:)])/g, "$1"); }).filter(Boolean).join("\n");
  }
  function fromTex(src, fileName) {
    src = String(src || "").replace(/(^|[^\\])%.*$/gm, "$1");   // comments
    var doc = src.split(/\\begin\{document\}/)[1] || src;
    var title = texText((args(src, "title")[0] || "").replace(/\\\\/g, " "));
    var subtitle = texText(args(src, "subtitle")[0] || "");
    if (!subtitle) { var m = title.match(/^(.{8,}?):\s+(.{4,})$/); if (m) { title = m[1]; subtitle = m[2]; } }
    var affiliations = [].concat(args(src, "affil"), args(src, "affiliation"), args(src, "institute"), args(src, "address"))
      .map(function (a) { return texText(a).replace(/\n/g, ", "); }).filter(Boolean);
    var people = [], orcids = [];
    args(src, "author").forEach(function (block) {
      (block.match(/\d{4}-\d{4}-\d{4}-\d{3}[\dX]/g) || []).forEach(function (o) { orcids.push(o); });
      // In \author{A \and B}, lines after "\\" are often the affiliation: keep the first line of each part.
      block.split(/\\and\b|\\AND\b/).forEach(function (part) {
        var lines = texText(part).split("\n");
        lines.slice(1).forEach(function (l) { if (INSTITUTION.test(l)) affiliations.push(l); });
        namesIn(lines[0] || "").forEach(function (n) { var sp = splitName(n); if (sp && looksLikeName(n)) people.push(sp); });
      });
    });
    affiliations = uniq(affiliations);
    var abstract = texText(env(doc, "abstract") || (args(src, "abstract")[0] || "")).replace(/\n/g, " ");
    var kw = args(src, "keywords")[0] || env(doc, "keywords") || env(doc, "keyword") || args(src, "keyword")[0] || "";
    var keywords = uniq(texText(kw.replace(/\\sep\b/g, ",")).split(/\s*[;,·•\n]\s*/).map(function (k) { return k.replace(/\.$/, ""); })
      .filter(function (k) { return k.length > 1 && k.length < 60; })).slice(0, 12);
    var ack = (doc.match(/\\(?:section|subsection)\*?\{(?:acknowledge?ments?|funding)\}([\s\S]{0,1500})/i) || [])[1] || "";
    var fundText = texText([].concat(args(src, "thanks"), args(src, "funding"), [env(doc, "acknowledgments"), env(doc, "acknowledgements"), ack]).join(" "));
    var all = texText(doc);
    var english = (all.match(/\b(the|and|of|to|in|that|is)\b/gi) || []).length > all.split(/\s+/).length * 0.05;
    var top = texText(src.split(/\\begin\{abstract\}/)[0]);
    return {
      source: "your file", fromFile: true, fileName: fileName || "", doi: "", foundDoi: findDoi(top),
      type: "textDocument-preprint", title: title, subtitle: subtitle, date: today(),
      abstract: clean(abstract), container: "", volume: "", issue: "", pages: "", publisher: "", place: "",
      issn: [], isbn: [], url: "", language: english ? "English" : "", keywords: keywords, subjects: [],
      creators: people.map(function (pp, k) {
        return {given: pp.given, family: pp.family, name: "", role: "Author", orcid: orcids.length === people.length ? orcids[k] : "",
          affiliation: affiliations.length === 1 ? affiliations[0] : ""};
      }),
      editors: [], funding: findFunding(fundText || all), license: null, licenseNote: "",
      edition: "", event: null, institution: "", series: "", movedOrgs: [], affiliations: affiliations
    };
  }

  return {fromPaper: fromPaper, fromTex: fromTex, docxLines: docxLines, textLines: textLines, findFunding: findFunding, splitName: splitName, findDoi: findDoi};
});

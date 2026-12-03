/* STEMEd+ Profile Helper: sort a CV into the sections of a Knowledge Commons profile.
   Runs entirely in the browser. Input is a list of blocks read from the CV:
     {kind: "p", text, level}   level 1-2 = heading (from Word heading styles or large PDF text), 0 = text
     {kind: "table", rows: [[cell, ...], ...]}
   plus the text of the page header (where many CVs put the name). Nothing here sends data anywhere. */
(function (root) {
  "use strict";

  var SECTIONS = [
    ["education", /^(education|degrees?|academic (background|preparation|training)|education (and|&) training|training)$/],
    ["positions", /^((current |academic |professional |research |faculty |prior |previous )*(positions?|appointments?|employment|experience|work experience|professional experience|academic appointments|employment history|career))$/],
    ["publications", /(publications?|scholarly (products|works|output)|journal articles?|peer[- ]reviewed|refereed|books?( and book chapters)?|book chapters?|articles|proceedings|selected works)/],
    ["talks", /(presentations?|talks?|seminars?|keynotes?|public speaking|invited lectures?|lectures)/],
    ["projects", /(grants?|funded projects|funding|research support|projects|fellowships)/],
    ["memberships", /^((professional |society |current )*(memberships?|affiliations|organizations|societies)( and (affiliations|memberships|societies))?)$/],
    ["interests", /^((research |teaching |academic )?(interests|areas of (interest|expertise)|expertise|specializations?|keywords))$/],
    ["statement", /^((research |professional |personal |teaching )?(statement|summary|profile|overview|bio|biography|about( me)?))$/]
  ];
  // Headings that end a section without starting one we use.
  var OTHER = /(awards?|honou?rs|service|teaching|courses|mentoring|advising|students|qualifications|partnerships|metrics|media|press|outreach|skills|languages|references|leadership|committees|reviewing|editorial|curriculum|other products|workshops|impact|certifications?|table of contents)/;

  var MONTHS = {jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11};
  var DEGREES = [
    [/\b(ph\.?\s?d\.?|doctor of philosophy|dphil)\b/i, "PhD", 5],
    [/\b(ed\.?\s?d\.?|doctor of education)\b/i, "EdD", 5],
    [/\b(m\.?d\.?|j\.?d\.?|d\.?sc\.?|psy\.?d\.?|dr\.?p\.?h\.?)\b/, null, 5],
    [/\b(m\.?\s?ed\.?|master of education)\b/i, "MEd", 3],
    [/\b(m\.?\s?a\.?t\.?)\b/, "MAT", 3],
    [/\b(m\.?\s?s\.?c?\.?|master of science)\b/, "MS", 3],
    [/\b(m\.?\s?a\.?|master of arts)\b/, "MA", 3],
    [/\b(m\.?\s?p\.?h\.?|m\.?\s?b\.?a\.?|m\.?\s?f\.?a\.?|m\.?\s?eng\.?|master of [a-z ]+)\b/i, null, 3],
    [/\b(b\.?\s?s\.?c?\.?|bachelor of science)\b/, "BS", 1],
    [/\b(b\.?\s?a\.?|bachelor of arts)\b/, "BA", 1],
    [/\b(bachelor of [a-z ]+|b\.?\s?ed\.?|b\.?\s?eng\.?)\b/i, null, 1]
  ];
  var INSTITUTION = /(universit|college|institute|school|academy|polytechnic|conservatory|museum|laborator|center|centre|foundation|agency|survey|department|smithsonian)/i;

  function clean(s) {
    return String(s || "").replace(/ /g, " ").replace(/[ \t]*\t[ \t]*/g, "\t").replace(/ {2,}/g, " ").replace(/ +([,;])/g, "$1").trim();
  }

  function headingKey(text) {
    var t = clean(text).toLowerCase()
      .replace(/\(.*?\)/g, " ")          // "(selected)", "(postgraduate only)", "(140)"
      .replace(/^[\divx]+[.)]\s*/, "")   // "1. ", "IV) "
      .replace(/[:.]+$/, "").replace(/\s+/g, " ").trim();
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i][1].test(t)) return SECTIONS[i][0];
    if (OTHER.test(t)) return "other";
    return null;
  }

  // A short, unpunctuated line in capitals or ending with a count often marks a heading in PDFs.
  function looksLikeHeading(text) {
    var t = clean(text);
    if (!t || t.length > 70 || /[.;]$/.test(t) && !/\)\.?$/.test(t)) return false;
    var letters = t.replace(/\(.*?\)/g, " ").replace(/\b(and|of|the|for|in|or)\b/g, " ").replace(/[^A-Za-z]/g, "");
    return letters.length >= 6 && !/\t/.test(t) && !/\d/.test(t.replace(/\(.*?\)/g, "")) && letters === letters.toUpperCase();
  }

  // ---- dates ----------------------------------------------------------------
  function datesIn(text) {
    var out = [], m, re = /\b(?:(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(?:(\d{1,2})(?:st|nd|rd|th)?[-–,\s]+)?)?((?:19|20)\d{2})\b/gi;
    while ((m = re.exec(text))) {
      var month = m[1] ? MONTHS[m[1].toLowerCase()] : null;
      out.push({year: +m[3], month: month, day: m[2] ? +m[2] : null});
    }
    // Numeric dates such as 10/1/26-9/30/29 (grant tables).
    re = /\b(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/g;
    while ((m = re.exec(text))) {
      var y = +m[3]; if (y < 100) y += 2000;
      out.push({year: y, month: +m[1] - 1, day: +m[2]});
    }
    return out;
  }
  function lastDate(text) {
    var d = datesIn(text);
    if (/\b(present|current|ongoing|now)\b/i.test(text)) return {year: 9999, month: 11, day: 31};
    return d.length ? d[d.length - 1] : null;
  }
  function onOrAfter(d, today) {
    if (!d) return false;
    if (d.year !== today.getFullYear()) return d.year > today.getFullYear();
    if (d.month === null) return false;   // a year alone is not enough to call a talk upcoming
    if (d.month !== today.getMonth()) return d.month > today.getMonth();
    return d.day === null || d.day >= today.getDate();
  }

  // ---- reading the CV into sections ------------------------------------------
  function sectionsOf(blocks) {
    var out = {}, other = [], current = null, sub = null;
    function add(key, item) {
      if (!key) return;
      if (key === "other") { if (other.length) other[other.length - 1].items.push(item); return; }
      (out[key] = out[key] || []).push(item);
    }
    blocks.forEach(function (b) {
      if (b.kind === "table") { add(current, {table: b.rows, sub: sub}); return; }
      var text = clean(b.text);
      if (!text) return;
      var key = headingKey(text);
      var isHeading = b.level > 0 || (looksLikeHeading(text) && key);
      // A heading for a section we use starts it, at any level ("Funded projects", "Publications").
      if (isHeading && key && key !== "other" && key === current) { sub = text; return; }   // "Publications (140)" inside Publications
      if (isHeading && key && key !== "other") { current = key; sub = null; return; }
      if (isHeading && b.level !== 2 && (b.level === 1 || key !== null || current === null)) {
        current = "other"; sub = null;
        other.push({heading: text, items: []});
        return;
      }
      var short = text.length < 80 && text.split(/\s+/).length <= 10 && !/[:;]./.test(text) && !/[.,;]$/.test(text) && !/\d{4}/.test(text.replace(/\(\d+\)/g, ""));
      if (isHeading || (key && key !== "other" && short)) {
        // A subheading inside a section: it can move us into a section we use
        // ("Publications (140)" under "Scholarly products") or just label the group.
        // Subheadings inside sections we don't use ("Mentoring") never move us.
        if (key && key !== "other" && key !== current && current !== "publications" && current !== "other") current = key;
        sub = text; return;
      }
      // Short label lines such as "In Review/Revision" group the entries under them.
      if (current === "publications" && text.length < 60 && !/\d{4}/.test(text) && !/[.,;]$/.test(text) && text.split(/\s+/).length <= 6) { sub = text; return; }
      add(current, {text: text, sub: sub});
    });
    return {sections: out, other: other};
  }

  // ---- tables (grants and the like) ------------------------------------------
  function dedupe(row) {
    var out = [];
    row.forEach(function (c) { c = clean(c).replace(/\t+/g, " "); if (!out.length || out[out.length - 1] !== c) out.push(c); });
    return out;
  }
  function tableEntries(rows, today) {
    var header = null, group = "", items = [];
    rows.forEach(function (raw) {
      var row = dedupe(raw);
      if (row.length === 1) { group = row[0]; return; }   // "Active grants (9)", "Completed grants"
      var low = row.map(function (c) { return c.toLowerCase(); });
      if (!header && low.some(function (c) { return /^(title|project)/.test(c); })) { header = low; return; }
      if (!header) return;
      function col(re) { for (var i = 0; i < header.length; i++) if (re.test(header[i])) return row[i] || ""; return ""; }
      var title = col(/^(title|project)/).replace(/^\d+\.\s*/, "");
      if (!title) return;
      var agency = col(/(agency|sponsor|funder|institution|source)/);
      var dates = col(/^dates?$/) || col(/date/);
      var role = col(/role/).split(";")[0];
      var end = lastDate(dates);
      var active = /\b(active|current|ongoing)\b/i.test(group) || (!/(completed|past|prior|previous)/i.test(group) && end && onOrAfter(end, today));
      var bits = [agency, role].filter(Boolean).join(", ");
      items.push({text: title + (bits ? " (" + bits + ")" : ""), active: !!active, end: end});
    });
    return items;
  }

  // ---- the pieces of the profile ---------------------------------------------
  function entriesText(list) {
    return (list || []).filter(function (e) { return e.text; }).map(function (e) { return e.text.replace(/\t+/g, "  "); });
  }

  function parseEducation(list) {
    return (list || []).filter(function (e) { return e.text; }).map(function (e) { return e.text; }).map(function (t) {
      var degree = null, rank = 0;
      for (var i = 0; i < DEGREES.length; i++) {
        var m = t.match(DEGREES[i][0]);
        if (m) { degree = DEGREES[i][1] || m[0].replace(/\s+/g, ""); rank = DEGREES[i][2]; break; }
      }
      var years = datesIn(t), parts = t.split(/\t+|\s*[,;–—]\s*|\s+-\s+/).map(clean).filter(Boolean);
      var inst = parts.filter(function (p) { return INSTITUTION.test(p); })[0] || "";
      var field = "", inMatch = t.match(/\bin ([A-Z][^,;\t(]+)/);
      if (inMatch) field = clean(inMatch[1]);
      else {
        field = parts.filter(function (p) {
          return p !== inst && !/^(19|20)\d{2}$/.test(p) && !DEGREES.some(function (d) { return d[0].test(p); }) && !/^[A-Z][a-z]+,? [A-Z]{2}$/.test(p);
        })[0] || "";
      }
      field = field.replace(/^(dual )?majors? in /i, "").replace(/\s*\(.*$/, "");
      return {text: t.replace(/\s*\t+\s*/g, ", ").replace(/,\s*,/g, ","), degree: degree, rank: rank, institution: inst, field: field, year: years.length ? years[0].year : null};
    });
  }

  function currentRole(header, sections) {
    // An explicit "Current position: Professor, Michigan State University." line wins.
    var m = header.match(/current (?:position|title|appointment)s?\s*:\s*([^.\n]+)/i);
    var text = m ? m[1] : "";
    if (!text) {
      var cur = entriesText(sections.positions).filter(function (t) { return /\b(present|current)\b/i.test(t); });
      // Prefer an academic title over a side role such as "Director" of a project.
      cur.sort(function (a, b) { return score(b) - score(a); });
      text = (cur[0] || entriesText(sections.positions)[0] || "").replace(/^[^\t]*\t/, "");
      text = text.replace(/^\s*(?:[A-Za-z]+\.?\s+)?(?:19|20)\d{2}\s*[-–—]\s*(?:present|current|(?:19|20)\d{2})\s*/i, "");
    }
    if (!text) return {title: "", institution: ""};
    var parts = text.split(/\s*,\s*/).map(clean).filter(Boolean);
    var title = parts[0] || "";
    var inst = "";
    for (var i = parts.length - 1; i > 0; i--) if (/(universit|college|institute|school|museum|smithsonian|foundation|laborator)/i.test(parts[i])) { inst = parts[i]; break; }
    return {title: title.replace(/[.;]$/, ""), institution: inst.replace(/[.;]$/, "")};
    function score(t) {
      return (/\bprofessor\b/i.test(t) ? 4 : 0) + (/\b(lecturer|scientist|researcher|teacher|educator|instructor|curator)\b/i.test(t) ? 3 : 0) + (/(universit|college)/i.test(t) ? 1 : 0);
    }
  }

  function interestsFrom(header, sections, blocks) {
    var src = entriesText(sections.interests).join("; ");
    if (!src) {
      var all = [header].concat(blocks.filter(function (b) { return b.kind === "p"; }).map(function (b) { return clean(b.text); }));
      for (var i = 0; i < all.length && !src; i++) {
        var m = all[i].match(/(?:research interests|areas of (?:interest|expertise)|interests|keywords|expertise)\s*(?:in|:)\s*(.+)/i);
        if (m && m[1].length < 400) src = m[1];
      }
    }
    if (!src) return [];
    return src.replace(/\.$/, "").split(/\s*[;,]\s*/)
      .map(function (s) { return clean(s).replace(/^(and|&)\s+/i, "").replace(/\.$/, ""); })
      .filter(function (s) { return s && s.length < 60; })
      .slice(0, 8);
  }

  var SOCIAL = [
    ["orcid", /\b(\d{4}-\d{4}-\d{4}-\d{3}[\dX])\b/, function (m) { return "https://orcid.org/" + m[1]; }],
    ["github", /github\.com\/([A-Za-z0-9-]+)/i, function (m) { return m[1]; }],
    ["linkedin", /linkedin\.com\/in\/([A-Za-z0-9_-]+)/i, function (m) { return "https://www.linkedin.com/in/" + m[1]; }],
    ["bluesky", /(?:bsky\.app\/profile\/)?\b([A-Za-z0-9-]+\.bsky\.social)\b/i, function (m) { return "@" + m[1]; }],
    ["mastodon", /(@[A-Za-z0-9_]+@[A-Za-z0-9.-]+\.[a-z]{2,})/, function (m) { return m[1]; }],
    ["twitter", /(?:twitter|x)\.com\/([A-Za-z0-9_]+)/i, function (m) { return "@" + m[1]; }],
    ["facebook", /facebook\.com\/([A-Za-z0-9.]+)/i, function (m) { return "https://www.facebook.com/" + m[1]; }]
  ];
  function socialFrom(text) {
    var out = {};
    SOCIAL.forEach(function (s) { var m = text.match(s[1]); if (m) out[s[0]] = s[2](m); });
    return out;
  }
  function emailFrom(text) {
    var m = text.replace(/\s*(?:\(at\)|\[at\])\s*/gi, "@").match(/[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/i);
    return m ? m[0].replace(/\.$/, "") : "";
  }
  function websiteFrom(text) {
    // Leave email addresses out first, so their domains aren't taken for a website.
    text = text.replace(/\s*(?:\(at\)|\[at\])\s*/gi, "@").replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, " ");
    var urls = text.match(/\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|edu|net|io|info|me|ac\.[a-z]{2}|[a-z]{2})(?:\/[^\s,;)]*)?/gi) || [];
    var skip = /(orcid|github|linkedin|bsky|twitter|x\.com|facebook|scholar\.google|doi\.org|@)/i;
    for (var i = 0; i < urls.length; i++) {
      var u = urls[i].replace(/[.,]$/, "");
      if (!skip.test(u) && !/^[^/]*@/.test(u)) return /^https?:/.test(u) ? u : "https://" + u;
    }
    return "";
  }

  function nameFrom(headerText, topLines) {
    var lines = [clean(headerText)].concat(topLines).map(clean).filter(Boolean);
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].split(/\t|\s{2,}|\s[|•·]\s/)[0].replace(/,?\s*(ph\.?\s?d\.?|ed\.?\s?d\.?)$/i, "");
      if (l.length < 50 && !/[@:\d]/.test(l) && /^[A-Z][\w.'’-]*(\s+[A-Z][\w.'’-]*){1,4}$/.test(l) && !/curriculum vitae|resume|cv\b/i.test(l)) return l;
    }
    return "";
  }

  // ---- the About draft --------------------------------------------------------
  function article(word) { return /^(hono|[aeiou]|[AEIOU])/.test(word) && !/^(uni|one|eu)/i.test(word) ? "an" : "a"; }
  function the(inst) { return /^(university of|college of|institute of|ohio state|state university of)/i.test(inst) ? "the " + inst : inst; }
  function list(items) {
    if (items.length < 2) return items.join("");
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }
  function aboutDraft(r) {
    var s = [];
    if (r.title) {
      var t = r.title.charAt(0).toLowerCase() === r.title.charAt(0) ? r.title : r.title;
      s.push("I am " + article(t) + " " + t + (r.institution ? " at " + the(r.institution) : "") + ".");
    }
    var d = r.highestDegree;
    if (d && d.degree) {
      s.push("I hold " + article(d.degree) + " " + d.degree + (d.field ? " in " + d.field : "") +
        (d.institution ? " from " + the(d.institution) : "") + (d.year ? " (" + d.year + ")" : "") + ".");
    }
    if (r.interests && r.interests.length) {
      var lower = r.interests.map(function (i) { return /^[A-Z]{2,}|^[A-Z][a-z]+ [A-Z]/.test(i) ? i : i.charAt(0).toLowerCase() + i.slice(1); });
      s.push("My interests include " + list(lower) + ".");
    }
    return s.join(" ");
  }

  // ---- everything together ----------------------------------------------------
  function parse(doc, today) {
    today = today || new Date();
    var blocks = doc.blocks || [];
    var firstHeading = blocks.findIndex(function (b) { return b.kind === "p" && (b.level > 0 || (looksLikeHeading(b.text) && headingKey(b.text))); });
    var top = blocks.slice(0, firstHeading < 0 ? 8 : firstHeading).filter(function (b) { return b.kind === "p"; }).map(function (b) { return clean(b.text); });
    var headerText = [clean(doc.header || "")].concat(top).join("\n");
    var s = sectionsOf(blocks.slice(firstHeading < 0 ? 0 : firstHeading));
    var sec = s.sections;

    var education = parseEducation(sec.education);
    var highest = education.slice().sort(function (a, b) { return b.rank - a.rank || (b.year || 0) - (a.year || 0); })[0] || null;
    var role = currentRole(headerText, sec);

    var talks = entriesText(sec.talks).filter(function (t) {
      return /\b(forthcoming|upcoming|accepted|to be presented|scheduled)\b/i.test(t) || onOrAfter(lastDate(t), today) && lastDate(t).year !== 9999;
    });

    var projects = [], pastProjects = [];
    (sec.projects || []).forEach(function (e) {
      if (e.table) tableEntries(e.table, today).forEach(function (p) { (p.active ? projects : pastProjects).push(p.text); });
      else if (e.text && !/^(us)?\$|^funded projects are|^\(\d\)/i.test(e.text)) {
        var end = lastDate(e.text);
        (end && onOrAfter(end, today) ? projects : pastProjects).push(e.text.replace(/\t+/g, "  "));
      }
    });

    // A grant table in a PDF comes apart into column fragments; don't offer those as projects.
    var projLines = (sec.projects || []).filter(function (e) { return e.text; });
    var fragments = projLines.filter(function (e) { return /\t/.test(e.text) || /^[a-z]/.test(e.text); }).length;
    var projectsUnreadable = !(sec.projects || []).some(function (e) { return e.table; }) && projLines.length > 4 && fragments > projLines.length / 2;
    if (projectsUnreadable) { projects = []; pastProjects = []; }

    var pubs = (sec.publications || []).filter(function (e) {
      return e.text && e.text.length > 30 && !/^(trainees|notes?)\b|^\*+\s/i.test(e.text) && !/(in review|in revision|in preparation|submitted)/i.test(e.sub || "");
    }).map(function (e) { return e.text.replace(/^\d+[.)]\s*/, "").replace(/^\*+/, "").replace(/\t+/g, " "); });

    var r = {
      name: nameFrom(doc.header || "", top),
      title: role.title,
      institution: role.institution,
      website: websiteFrom(headerText),
      email: emailFrom(headerText),
      social: socialFrom(headerText + "\n" + blocks.slice(0, 40).map(function (b) { return b.text || ""; }).join("\n")),
      education: education.map(function (e) { return e.text.replace(/\t+/g, "  "); }),
      highestDegree: highest,
      talks: talks,
      projects: projects.length ? projects : pastProjects.slice(0, 10),
      projectsAreCurrent: projects.length > 0,
      projectsUnreadable: projectsUnreadable,
      publications: pubs,
      memberships: entriesText(sec.memberships),
      interests: interestsFrom(headerText, sec, blocks),
      statement: entriesText(sec.statement).join(" "),
      other: s.other.filter(function (o) { return o.items.some(function (i) { return i.text; }); })
        .map(function (o) { return {heading: o.heading, items: entriesText(o.items)}; }),
      found: Object.keys(sec)
    };
    r.about = r.statement || aboutDraft(r);
    r.aboutIsDraft = !r.statement;
    return r;
  }

  var api = {parse: parse, aboutDraft: aboutDraft, headingKey: headingKey, datesIn: datesIn};
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CVParse = api;
})(this);

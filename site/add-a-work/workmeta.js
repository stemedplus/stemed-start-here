// Add a Work helper: turns a DOI, link, ISBN, or citation into the fields of the KC Works
// "Add a work" form. Pure functions only (no network, no page), so tests can run them in Node.
// Field names and resource types follow KC Works' own deposit form
// (MESH-Research/knowledge-commons-works: site/kcworks/config/deposit_form_layout.py and
// deposit_form_mods.py, app_data/vocabularies/resource_types.yaml and licenses.csv).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.WorkMeta = factory();
})(this, function () {
  "use strict";

  // ---------- resource types (id -> label shown in KC Works) ----------
  // Every KC Works resource type (works.hcommons.org/api/vocabularies/resourcetypes, 78 in December 2026), grouped.
  var TYPES = {
    "textDocument-abstract": "Abstract",
    "textDocument-bibliography": "Bibliography",
    "textDocument-blogPost": "Blog post",
    "textDocument-book": "Book",
    "textDocument-bookSection": "Book section",
    "textDocument-conferenceProceeding": "Conference proceeding",
    "textDocument-proceedingsPaper": "Conference proceedings paper",
    "textDocument-dataManagementPlan": "Data management plan",
    "textDocument-editorial": "Editorial",
    "textDocument-essay": "Essay",
    "textDocument-interviewTranscript": "Interview transcript",
    "textDocument-journal": "Journal",
    "textDocument-journalArticle": "Journal article",
    "textDocument-legalComment": "Legal comment",
    "textDocument-legalResponse": "Legal response",
    "textDocument-magazineArticle": "Magazine article",
    "textDocument-monograph": "Monograph",
    "textDocument-musicalNotation": "Musical notation",
    "textDocument-newspaperArticle": "Newspaper article",
    "textDocument-onlinePublication": "Online publication",
    "textDocument-poeticWork": "Poetic work",
    "textDocument-preprint": "Preprint",
    "textDocument-proposal": "Proposal",
    "textDocument-report": "Report",
    "textDocument-review": "Review",
    "textDocument-documentation": "Technical documentation",
    "textDocument-technicalStandard": "Technical standard",
    "textDocument-thesis": "Thesis or dissertation",
    "textDocument-whitePaper": "White paper",
    "textDocument-workingPaper": "Working paper",
    "textDocument-other": "Other text document",
    "textDocument": "Text Document",
    "presentation-conferencePaper": "Conference paper",
    "presentation-conferencePoster": "Conference poster",
    "presentation-presentationText": "Presentation text",
    "presentation-slides": "Slides",
    "presentation-other": "Other presentation material",
    "presentation": "Presentation",
    "instructionalResource-curriculum": "Curriculum",
    "instructionalResource-lessonPlan": "Lesson plan",
    "instructionalResource-syllabus": "Syllabus",
    "instructionalResource-other": "Other instructional resource",
    "instructionalResource": "Instructional resource",
    "image-chart": "Chart or graph",
    "image-diagram": "Diagram",
    "image-figure": "Figure",
    "image-map": "Map",
    "image-photograph": "Photograph",
    "image-visualArt": "Visual art",
    "image-other": "Other image",
    "image": "Image",
    "audiovisual-audioRecording": "Audio recording",
    "audiovisual-documentary": "Documentary",
    "audiovisual-interviewRecording": "Interview recording",
    "audiovisual-musicalRecording": "Musical recording",
    "audiovisual-performance": "Performance",
    "audiovisual-podcastEpisode": "Podcast episode",
    "audiovisual-videoRecording": "Video recording",
    "audiovisual-other": "Other audiovisual material",
    "audiovisual": "Audiovisual",
    "dataset": "Dataset",
    "software-3DModel": "3D Model",
    "software-application": "Application",
    "software-computationalModel": "Computational model",
    "software-computationalNotebook": "Computational notebook",
    "software-service": "Software service",
    "software-other": "Other software resource",
    "software": "Software",
    "other-catalog": "Catalog",
    "other-collection": "Collection",
    "other-event": "Event",
    "other-interactiveResource": "Interactive resource",
    "other-notes": "Notes",
    "other-patent": "Patent",
    "other-peerReview": "Peer review",
    "other-physicalObject": "Physical object",
    "other-workflow": "Workflow",
    "other": "Other"
  };
  var GROUPS = {textDocument: "Text Document", presentation: "Presentation", image: "Image",
    audiovisual: "Audiovisual", instructionalResource: "Instructional resource", other: "Other",
    dataset: "Dataset", software: "Software"};

  var CROSSREF_TYPES = {
    "journal-article": "textDocument-journalArticle", "book": "textDocument-book", "monograph": "textDocument-book",
    "edited-book": "textDocument-book", "reference-book": "textDocument-book", "book-set": "textDocument-book",
    "book-chapter": "textDocument-bookSection", "book-section": "textDocument-bookSection",
    "book-part": "textDocument-bookSection", "reference-entry": "textDocument-bookSection",
    "proceedings-article": "textDocument-proceedingsPaper", "proceedings": "textDocument-conferenceProceeding",
    "posted-content": "textDocument-preprint", "report": "textDocument-report", "report-component": "textDocument-report",
    "dissertation": "textDocument-thesis", "dataset": "dataset", "peer-review": "other-peerReview",
    "standard": "textDocument-technicalStandard", "journal": "textDocument-journal", "journal-issue": "textDocument-journal"
  };
  var DATACITE_TYPES = {
    Dataset: "dataset", Software: "software", ComputationalNotebook: "software", Preprint: "textDocument-preprint",
    JournalArticle: "textDocument-journalArticle", DataPaper: "textDocument-journalArticle", Book: "textDocument-book",
    BookChapter: "textDocument-bookSection", ConferencePaper: "presentation-conferencePaper",
    ConferenceProceeding: "textDocument-conferenceProceeding", Dissertation: "textDocument-thesis",
    Report: "textDocument-report", Image: "image", Audiovisual: "audiovisual-videoRecording",
    Sound: "audiovisual-audioRecording", PeerReview: "other-peerReview", Standard: "textDocument-technicalStandard",
    Workflow: "other-workflow", Text: "textDocument-other", Journal: "textDocument-journal"
  };

  // Label of the title field, by type (deposit_form_mods.py).
  var TITLE_LABELS = {
    "textDocument-journalArticle": "Article title", "textDocument-magazineArticle": "Article title",
    "textDocument-newspaperArticle": "Article title", "textDocument-book": "Book title",
    "textDocument-bookSection": "Chapter/section title", "textDocument-preprint": "Preprint title",
    "textDocument-report": "Report title", "textDocument-thesis": "Thesis/dissertation title",
    "textDocument-proceedingsPaper": "Paper title", "presentation-conferencePaper": "Paper title",
    "textDocument-conferenceProceeding": "Proceedings title", "textDocument-review": "Review title",
    "textDocument-editorial": "Editorial title", "textDocument-technicalStandard": "Standard title",
    "textDocument-workingPaper": "Title"
  };

  // ---------- licenses (licenses.csv titles) ----------
  var CC = {by: "Attribution", "by-sa": "Attribution Share Alike", "by-nd": "Attribution No Derivatives",
    "by-nc": "Attribution Non Commercial", "by-nc-sa": "Attribution Non Commercial Share Alike",
    "by-nc-nd": "Attribution Non Commercial No Derivatives"};
  var CC_PORT = {"1.0": "Generic", "2.0": "Generic", "2.5": "Generic", "3.0": "Unported", "4.0": "International"};
  function licenseFrom(text) {
    var s = String(text || "").toLowerCase();
    if (/publicdomain\/zero|\bcc0\b|cc-zero/.test(s)) return {id: "cc0-1.0", title: "Creative Commons Zero v1.0 Universal"};
    var m = s.match(/creativecommons\.org\/licenses\/(by(?:-nc)?(?:-sa|-nd)?|by-nd-nc)\/(\d\.\d)/) ||
      s.match(/\bcc[- ](by(?:-nc)?(?:-sa|-nd)?)[- ](\d\.\d)\b/);
    if (m) {
      var kind = m[1] === "by-nd-nc" ? "by-nc-nd" : m[1], ver = m[2];
      if (CC[kind] && CC_PORT[ver]) return {id: "cc-" + kind + "-" + ver, title: "Creative Commons " + CC[kind] + " " + ver + " " + CC_PORT[ver]};
    }
    if (/\bmit license\b|^mit$/.test(s)) return {id: "mit", title: "MIT License"};
    if (/apache(-| license )2\.0/.test(s)) return {id: "apache-2.0", title: "Apache License 2.0"};
    return null;
  }

  // ---------- languages (ISO 639-1 -> name to type into the Languages field) ----------
  var LANGS = {en: "English", es: "Spanish", fr: "French", de: "German", pt: "Portuguese", it: "Italian", nl: "Dutch",
    zh: "Chinese", ja: "Japanese", ko: "Korean", ar: "Arabic", ru: "Russian", tr: "Turkish", pl: "Polish", sv: "Swedish",
    no: "Norwegian", nb: "Norwegian Bokmål", da: "Danish", fi: "Finnish", el: "Greek", he: "Hebrew", hi: "Hindi",
    id: "Indonesian", ms: "Malay", vi: "Vietnamese", th: "Thai", uk: "Ukrainian", cs: "Czech", hu: "Hungarian",
    ro: "Romanian", ca: "Catalan", fa: "Persian", sw: "Swahili", af: "Afrikaans", ig: "Igbo", yo: "Yoruba", zu: "Zulu"};
  function langName(code) {
    var c = String(code || "").toLowerCase().split(/[-_]/)[0];
    return LANGS[c] || "";
  }

  // ---------- input ----------
  var DOI_RE = /\b(10\.\d{4,9}\/[^\s"<>]+)/i;
  function cleanDoi(d) {
    d = decodeURIComponent(String(d)).trim().replace(/[.,;:)\]}>'"]+$/, "");
    d = d.replace(/\/(full|abstract|pdf|epdf|html|meta)$/i, "");
    return d;
  }
  function isbnOk(digits) {
    var i, sum = 0;
    if (digits.length === 13) {
      for (i = 0; i < 13; i++) sum += (+digits[i]) * (i % 2 ? 3 : 1);
      return sum % 10 === 0;
    }
    if (digits.length === 10) {
      for (i = 0; i < 10; i++) sum += (digits[i].toUpperCase() === "X" ? 10 : +digits[i]) * (10 - i);
      return sum % 11 === 0;
    }
    return false;
  }
  function parseInput(raw) {
    var s = String(raw || "").trim();
    if (!s) return {kind: "empty"};
    var m;
    if ((m = s.match(/arxiv\.org\/(?:abs|pdf)\/([0-9]{4}\.[0-9]{4,5}|[a-z\-]+(?:\.[A-Z]{2})?\/[0-9]{7})/i)) ||
        (m = s.match(/^arxiv:\s*([0-9]{4}\.[0-9]{4,5}|[a-z\-]+\/[0-9]{7})/i)))
      return {kind: "doi", value: "10.48550/arXiv." + m[1].replace(/v\d+$/, ""), via: "arXiv"};
    if ((m = s.match(DOI_RE))) return {kind: "doi", value: cleanDoi(m[1])};
    if ((m = s.match(/zenodo\.org\/(?:records?|deposit)\/(\d+)/i))) return {kind: "doi", value: "10.5281/zenodo." + m[1], via: "Zenodo"};
    if ((m = s.match(/pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)/i)) || (m = s.match(/^pmid:?\s*(\d{4,9})$/i))) return {kind: "pmid", value: m[1]};
    if ((m = s.match(/(?:pmc\.ncbi\.nlm\.nih\.gov\/articles\/|ncbi\.nlm\.nih\.gov\/pmc\/articles\/)(PMC\d+)/i)) || (m = s.match(/^(PMC\d+)$/i)))
      return {kind: "pmcid", value: m[1].toUpperCase()};
    var isbnLike = s.replace(/^isbn(?:-1[03])?:?\s*/i, "");
    var digits = isbnLike.replace(/[\s-]/g, "");
    if (/^[0-9]{9}[0-9Xx]$|^97[89][0-9]{10}$/.test(digits))
      return isbnOk(digits) ? {kind: "isbn", value: digits.toUpperCase()} : {kind: "badIsbn", value: isbnLike};
    if (/^https?:\/\//i.test(s) && !/\s/.test(s)) return {kind: "url", value: s};
    if (s.length < 12) return {kind: "tooShort"};
    return {kind: "citation", value: s};
  }

  // ---------- helpers ----------
  function first(a) { return Array.isArray(a) ? (a[0] || "") : (a || ""); }
  function clean(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  function stripTags(html) {
    var s = String(html || "");
    s = s.replace(/<(?:jats:)?title[^>]*>([\s\S]*?)<\/(?:jats:)?title>/gi, "\n$1\n");
    s = s.replace(/<\/(?:jats:)?p>|<br\s*\/?>/gi, "\n");
    // Remove tags until none are left (a tag hidden inside another, "<<b>script>", comes back after one pass), and
    // decode &amp; last, so "&amp;lt;" becomes the text "&lt;" rather than "<" (CodeQL: multi-character sanitization,
    // double unescaping). The result is only ever shown as text.
    var before;
    do { before = s; s = s.replace(/<[^<>]*>/g, ""); } while (s !== before);
    s = s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
    return s.split("\n").map(clean).filter(Boolean).join("\n\n");
  }
  function datePartsToString(dp) {
    var p = dp && dp["date-parts"] && dp["date-parts"][0];
    if (!p || !p[0]) return "";
    return [String(p[0])].concat(p.slice(1).map(function (n) { return n < 10 ? "0" + n : String(n); })).join("-");
  }
  function orcidId(s) { var m = String(s || "").match(/(\d{4}-\d{4}-\d{4}-\d{3}[\dX])/i); return m ? m[1].toUpperCase() : ""; }
  function tidyAffiliation(s) { return clean(s).replace(/[;,]\s*(and)?\s*$/i, "").replace(/^[a-z](?=[A-Z])/, ""); }
  function pages(p) { return clean(p).replace(/\s*[-–—]\s*/, "–"); }
  function uniq(a) { var seen = {}; return a.filter(function (x) { var k = String(x).toLowerCase(); if (!x || seen[k]) return false; seen[k] = 1; return true; }); }
  function isbnFormat(a) { return uniq((a || []).map(function (x) { return String(x).replace(/[^0-9Xx]/g, ""); })); }
  function looksLikeTdm(url) { return /\/tdm|text-and-data|vor$|\/am$|elsevier\.com\/(?:tdm|open-access\/userlicense)|onlinelibrary\.wiley\.com\/termsAndConditions|doi\.wiley\.com\/10\.1002\/tdm|springer(nature)?\.com\/(?:tdm|gp\/)|acs\.org\/page\/policy|iop\.org\/page\/copyright|oup\.com\/journals\/pages\/open_access/i.test(url); }

  var INSTITUTION = /\b(universit(y|é|à|ät|at|ade|ad|eit)|college|institut(e|o)?|school of|department of|dept\.? of|faculty of|polytechnic|politécnico|hochschule|academy of sciences|laboratory|national lab)\b/i;
  function looksLikeInstitution(name) { return INSTITUTION.test(String(name || "")); }

  function person(given, family, name, extra) {
    var p = {given: clean(given), family: clean(family), name: clean(name), orcid: "", affiliation: "", role: "Author"};
    if (!p.family && !p.given && p.name) p.organization = true;
    for (var k in extra || {}) p[k] = extra[k];
    return p;
  }

  // ---------- sources -> one shared record ----------
  function fromCrossref(m) {
    var type = CROSSREF_TYPES[m.type] || "textDocument-other";
    if (m.type === "posted-content" && m.subtype && m.subtype !== "preprint") type = "textDocument-other";
    var rec = {source: "Crossref", doi: m.DOI || "", type: type,
      title: clean(first(m.title)), subtitle: clean(first(m.subtitle)),
      date: datePartsToString(m.issued) || datePartsToString(m["published-print"]) || datePartsToString(m["published-online"]),
      abstract: stripTags(m.abstract), container: clean(first(m["container-title"])),
      volume: clean(m.volume), issue: clean(m.issue), pages: pages(m.page || m["article-number"] || ""),
      publisher: clean(m.publisher), place: clean(m["publisher-location"]),
      issn: uniq(m.ISSN || []), isbn: isbnFormat(m.ISBN), url: m.resource && m.resource.primary ? m.resource.primary.URL : "",
      language: langName(m.language), keywords: [], subjects: uniq(m.subject || []),
      creators: [], editors: [], funding: [], license: null, licenseNote: "",
      edition: clean(m["edition-number"]), event: m.event ? {name: clean(m.event.name), place: clean(m.event.location)} : null,
      institution: m.institution ? clean(first(m.institution).name || "") : "", series: ""};
    if (rec.type === "textDocument-book" && rec.container) { rec.series = rec.container; rec.container = ""; }
    if (rec.type === "textDocument-preprint" && !rec.container && m["group-title"]) rec.container = clean(m["group-title"]);
    // Some publishers put an author's institution in the author list as if it were an
    // organization. Move it to the next person's affiliation and say so.
    var pendingInst = "";
    rec.movedOrgs = [];
    (m.author || []).forEach(function (a) {
      if (!a.given && !a.family && looksLikeInstitution(a.name)) {
        rec.movedOrgs.push(clean(a.name)); pendingInst = clean(a.name); return;
      }
      var p = person(a.given, a.family, a.name, {orcid: orcidId(a.ORCID),
        affiliation: tidyAffiliation((a.affiliation && a.affiliation[0] && a.affiliation[0].name) || "")});
      if (pendingInst && !p.organization) { if (!p.affiliation) p.affiliation = pendingInst; pendingInst = ""; }
      rec.creators.push(p);
    });
    (m.editor || []).forEach(function (a) {
      rec.editors.push(person(a.given, a.family, a.name, {orcid: orcidId(a.ORCID), role: "Editor",
        affiliation: tidyAffiliation((a.affiliation && a.affiliation[0] && a.affiliation[0].name) || "")}));
    });
    (m.funder || []).forEach(function (f) {
      var awards = (f.award || []).filter(Boolean);
      if (!awards.length) rec.funding.push({funder: clean(f.name), award: ""});
      awards.forEach(function (a) { rec.funding.push({funder: clean(f.name), award: clean(a)}); });
    });
    (m.license || []).some(function (l) { var lic = licenseFrom(l.URL); if (lic) rec.license = lic; return !!lic; });
    if (!rec.license && (m.license || []).length && !(m.license || []).every(function (l) { return looksLikeTdm(l.URL); }))
      rec.licenseNote = (m.license || []).map(function (l) { return l.URL; }).join(", ");
    return rec;
  }

  function fromDataCite(a) {
    var types = a.types || {};
    var type = DATACITE_TYPES[types.resourceTypeGeneral] || "other";
    if (type === "textDocument-other" && /article/i.test(types.resourceType || "")) type = "textDocument-journalArticle";
    var title = "", subtitle = "";
    (a.titles || []).forEach(function (t) {
      if (!t.titleType && !title) title = t.title;
      else if (t.titleType === "Subtitle" && !subtitle) subtitle = t.title;
    });
    var issued = "";
    (a.dates || []).forEach(function (d) { if (d.dateType === "Issued" && !issued) issued = d.date; });
    var available = "";
    (a.dates || []).forEach(function (d) { if (d.dateType === "Available" && !available) available = d.date; });
    var date = clean(issued || available || a.publicationYear || "").slice(0, 10);
    if (/^\d{4}$/.test(date) && /^\d{4}-\d{2}/.test(available) && available.slice(0, 4) === date) date = available.slice(0, 10);
    var abstract = "";
    (a.descriptions || []).forEach(function (d) { if (d.descriptionType === "Abstract" && !abstract) abstract = d.description; });
    var pub = typeof a.publisher === "object" && a.publisher ? a.publisher.name : a.publisher;
    var rec = {source: "DataCite", doi: a.doi, type: type, title: clean(title), subtitle: clean(subtitle), date: date,
      abstract: stripTags(abstract), container: clean(a.container && a.container.title), volume: clean(a.container && a.container.volume),
      issue: clean(a.container && a.container.issue), pages: "", publisher: clean(pub), place: "", issn: [], isbn: [],
      url: a.url || "", language: langName(a.language), keywords: [], subjects: [], creators: [], editors: [], funding: [],
      license: null, licenseNote: "", edition: "", event: null, institution: "", series: "", version: clean(a.version)};
    if (type === "textDocument-preprint" && !rec.container && rec.publisher) rec.container = rec.publisher;
    (a.subjects || []).forEach(function (s) {
      var t = clean(s.subject);
      if (!t) return;
      if (/^FOS: /.test(t)) rec.subjects.push(t.replace(/^FOS: /, ""));
      else if (!s.subjectScheme || s.subjectScheme === "keyword") rec.keywords.push(t);
      else rec.subjects.push(t.replace(/\s*\([a-z\-]+\.[A-Z]{2}\)$/, ""));
    });
    rec.subjects = uniq(rec.subjects); rec.keywords = uniq(rec.keywords);
    function dcPerson(c, role) {
      var org = c.nameType === "Organizational";
      var p = org ? person("", "", c.name, {role: role}) :
        person(c.givenName || (c.name || "").split(",")[1], c.familyName || (c.name || "").split(",")[0], "", {role: role});
      (c.nameIdentifiers || []).forEach(function (n) { if (/orcid/i.test(n.nameIdentifierScheme || "") && !p.orcid) p.orcid = orcidId(n.nameIdentifier); });
      var af = (c.affiliation || [])[0];
      p.affiliation = tidyAffiliation(typeof af === "string" ? af : (af && af.name) || "");
      return p;
    }
    (a.creators || []).forEach(function (c) { rec.creators.push(dcPerson(c, "Author")); });
    (a.contributors || []).forEach(function (c) { if (c.contributorType === "Editor") rec.editors.push(dcPerson(c, "Editor")); });
    (a.fundingReferences || []).forEach(function (f) { rec.funding.push({funder: clean(f.funderName), award: clean(f.awardNumber)}); });
    (a.rightsList || []).some(function (r) {
      var lic = licenseFrom((r.rightsIdentifier ? "cc " + r.rightsIdentifier.replace(/^cc-/, "") : "") + " " + (r.rightsUri || "") + " " + (r.rights || ""));
      if (lic) rec.license = lic; return !!lic;
    });
    if (!rec.license && (a.rightsList || []).length) rec.licenseNote = clean((a.rightsList[0].rights || "") + " " + (a.rightsList[0].rightsUri || ""));
    (a.relatedIdentifiers || []).forEach(function (r) { if (r.relationType === "IsPartOf" && r.relatedIdentifierType === "ISSN") rec.issn.push(r.relatedIdentifier); });
    return rec;
  }

  function fromOpenLibrary(b, isbn) {
    var rec = {source: "Open Library", doi: "", type: "textDocument-book", title: clean(b.title), subtitle: clean(b.subtitle),
      date: "", abstract: "", container: "", volume: "", issue: "", pages: "", publisher: clean(b.publishers && b.publishers[0] && b.publishers[0].name),
      place: clean(b.publish_places && b.publish_places[0] && b.publish_places[0].name), issn: [],
      isbn: isbnFormat([].concat((b.identifiers && b.identifiers.isbn_13) || [], (b.identifiers && b.identifiers.isbn_10) || [], [isbn])),
      url: b.url || "", language: "", keywords: [], subjects: uniq((b.subjects || []).slice(0, 8).map(function (s) { return clean(s.name); })),
      creators: (b.authors || []).map(function (a) {
        var parts = clean(a.name).split(" ");
        return person(parts.slice(0, -1).join(" "), parts.slice(-1)[0], "", {});
      }), editors: [], funding: [], license: null, licenseNote: "", edition: "", event: null, institution: "", series: "",
      totalPages: b.number_of_pages ? String(b.number_of_pages) : ""};
    var y = String(b.publish_date || "").match(/\d{4}/);
    rec.date = y ? y[0] : "";
    return rec;
  }

  // OpenAlex fills gaps: abstract, ORCIDs, clean affiliations, language, keywords, topic.
  function abstractFromIndex(inv) {
    if (!inv) return "";
    var words = [];
    Object.keys(inv).forEach(function (w) { inv[w].forEach(function (i) { words[i] = w; }); });
    return clean(words.join(" "));
  }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]/g, ""); }
  function mergeOpenAlex(rec, w) {
    if (!w) return rec;
    if (!rec.abstract) rec.abstract = abstractFromIndex(w.abstract_inverted_index);
    if (!rec.language) rec.language = langName(w.language);
    if (!rec.date && w.publication_date) rec.date = w.publication_date;
    var auths = w.authorships || [];
    rec.creators.forEach(function (p, i) {
      var match = null;
      auths.forEach(function (a) {
        var dn = a.author && a.author.display_name || "";
        if (!match && p.family && norm(dn).slice(-norm(p.family).length) === norm(p.family)) match = a;
      });
      if (!match && auths.length === rec.creators.length) match = auths[i];
      if (!match) return;
      if (!p.orcid) p.orcid = orcidId(match.author && match.author.orcid);
      var inst = match.institutions && match.institutions[0] && match.institutions[0].display_name;
      if (inst) p.affiliation = inst;
    });
    if (!rec.creators.length && auths.length && rec.type !== "textDocument-book") {
      auths.forEach(function (a) {
        var parts = clean(a.author && a.author.display_name).split(" ");
        rec.creators.push(person(parts.slice(0, -1).join(" "), parts.slice(-1)[0], "", {orcid: orcidId(a.author && a.author.orcid),
          affiliation: (a.institutions && a.institutions[0] && a.institutions[0].display_name) || ""}));
      });
    }
    var kw = (w.keywords || []).filter(function (k) { return (k.score == null || k.score >= 0.5); }).map(function (k) { return clean(k.display_name); });
    rec.keywords = uniq(rec.keywords.concat(kw)).slice(0, 8);
    var t = w.primary_topic;
    if (t) rec.subjects = uniq(rec.subjects.concat([t.subfield && t.subfield.display_name, t.display_name].filter(Boolean)));
    if (!rec.license && w.best_oa_location && w.best_oa_location.license) rec.license = licenseFrom("cc " + String(w.best_oa_location.license).replace(/^cc-/, ""));
    return rec;
  }

  // ---------- the record -> KC Works form, page by page ----------
  function nameLine(p) {
    if (p.organization) return p.name + " (organization)";
    return [p.family + (p.given ? ", " + p.given : ""), p.role].join(" · ");
  }
  function personRows(list) {
    return list.map(function (p) {
      return p.organization ? {"Organization name": p.name, "Role": p.role} :
        {"Family name": p.family, "Given name(s)": p.given, "ORCID": p.orcid, "Affiliation": p.affiliation, "Role": p.role};
    });
  }
  function f(label, value, extra) {
    var o = {label: label, value: value == null ? "" : String(value)};
    for (var k in extra || {}) o[k] = extra[k];
    return o;
  }

  // What to upload for a work read from a file: one copy anyone can open, plus the editable original.
  function uploadNote(rec) {
    var ext = String(rec.fileName || "").split(".").pop().toLowerCase();
    var paper = /^(docx?|tex|pdf|txt|md|odt|rtf)$/.test(ext) && /^textDocument|^presentation-(conferencePaper|presentationText)/.test(rec.type);
    var slides = /^(pptx?|key|odp)$/.test(ext) || /^presentation-(slides|conferencePoster)/.test(rec.type);
    return (paper ? "Upload two files: a PDF, so anyone can read it, and your Word or LaTeX file (for LaTeX, the .tex file, or a .zip with its figures and .bib), so the work can be updated and built on later." :
      slides ? "Upload two files when you can: a PDF, so anyone can view it, and the original (PowerPoint, Keynote or the poster's source file), so it can be updated and reused." :
      "Upload the work itself, and the editable original too if there is one (for example a spreadsheet as well as a CSV, or a project file as well as an exported image or video), so it can be updated and reused.") +
      " This helper can't attach files.";
  }

  function toForm(rec) {
    var type = TYPES[rec.type] ? rec.type : "textDocument-other";
    var group = GROUPS[type.split("-")[0]] || "";
    var typeLabel = TYPES[type];
    var journalLike = /journalArticle|preprint|magazineArticle|newspaperArticle|review|editorial/.test(type);
    var chapterLike = /bookSection|proceedingsPaper/.test(type);
    var bookLike = type === "textDocument-book" || type === "textDocument-conferenceProceeding";
    var fullTitle = rec.title + (rec.subtitle && rec.title.indexOf(rec.subtitle) < 0 ? ": " + rec.subtitle : "");
    var primary = rec.creators.length ? rec.creators : (bookLike ? rec.editors : []);
    var others = rec.creators.length ? rec.editors : [];
    var pagesOut = [];

    // 1. Files and Rights
    var lic = rec.license ? rec.license.title : "";
    pagesOut.push({step: 1, name: "Files and Rights", fields: [
      f("Resource Type", group && group !== typeLabel ? group + " → " + typeLabel : typeLabel,
        {note: "Pick this in the Resource Type menu first: it changes the rest of the form."}),
      f("Licenses", lic, {empty: !lic, note: rec.fromFile ? "You choose. If the work isn't published yet, you usually still hold the copyright, so you can pick an open license such as CC BY 4.0 (others may reuse it with credit). If you've signed a publishing agreement, check what it allows first." :
        lic ? "This license is in the publisher's or repository's record." :
        (rec.licenseNote ? "The record lists a license we can't match: " + rec.licenseNote + ". Check it before choosing." :
          "No open license is listed. If the publisher holds the copyright, check your publishing agreement: you may only be allowed to share the accepted manuscript."),
        }),
      f("File Upload", "", {note: rec.fromFile ? uploadNote(rec) :
        "Upload your own copy of the work (PDF or other file). This helper can't attach files.", manual: true})
    ]});

    // 2. Basics
    pagesOut.push({step: 2, name: "Basics", fields: [
      f("Digital Object Identifier", rec.doi, {note: rec.doi ? "Answer Yes to “Does your work already have a DOI?” and paste this." :
        "No DOI found. Answer No and KC Works will make one for you.", empty: !rec.doi}),
      f(TITLE_LABELS[type] || "Title", fullTitle),
      f("Publication Dates", rec.date, {note: rec.fromFile ? "Today's date, for sharing it now (YYYY-MM-DD). Change it if the work came out earlier." :
        "Year, month and day as KC Works expects (YYYY-MM-DD). A year alone is fine."}),
      f("Abstract and Descriptions", rec.abstract, {long: true, empty: !rec.abstract,
        note: rec.abstract ? (rec.fromFile ? "Read from your file. Check where it starts and stops." : "") :
          (rec.fromFile ? "Nothing to copy from the file. Write a short description of the work: it is what people see in search results." :
            "No abstract in the record. Write a short summary: it is what people see in search results.")})
    ]});

    // 3. Contributors & Funding
    var contrib = [
      f("Primary Contributors", primary.map(nameLine).join("\n"), {people: personRows(primary), long: true, empty: !primary.length,
        note: (rec.fromFile ? (rec.creators.length ? "Names read from your file: check spelling, order, and that nobody is missing. " : "Add the creators yourself: we couldn't read names from this file. ") : "") +
          "Add each person with + Add contributor, in this order. Type the family name first; KC Works may suggest a match with the same ORCID." +
          (rec.fromFile && (rec.affiliations || []).length > 1 ? " The file lists these affiliations: " + rec.affiliations.join("; ") + ". Add each to the right person." : "") +
          ((rec.movedOrgs || []).length ? " The publisher's record also lists " + rec.movedOrgs.join(" and ") +
            " as an author. That is almost certainly an affiliation, so it is shown as one here. If it really is an author (a group or organization), add it back." : "")})
    ];
    if (others.length) contrib.push(f("Other Contributors", others.map(nameLine).join("\n"), {people: personRows(others), long: true}));
    contrib.push(f("Funding and Awards", rec.funding.map(function (x) { return x.funder + (x.award ? " — award " + x.award : ""); }).join("\n"),
      {long: rec.funding.length > 1, empty: !rec.funding.length, note: rec.funding.length ? "Search for the funder by name, then add the award number." +
        (rec.fromFile ? " Found in your file: check the award numbers." : "") :
        (rec.fromFile ? "No funding found in the file. If the work was funded, add the funder and award number." : "No funding listed in the record.")}));
    pagesOut.push({step: 3, name: "Contributors & Funding", fields: contrib});

    // 4. Details (named per type in KC Works)
    var details = [];
    var detailsName = "Details";
    if (journalLike) {
      detailsName = type === "textDocument-preprint" ? "Preprint Details" : "Journal Details";
      details.push(f(type === "textDocument-magazineArticle" ? "Magazine/periodical title" : type === "textDocument-newspaperArticle" ? "Newspaper name" :
        type === "textDocument-preprint" ? "Journal title (the preprint server)" : "Journal title", rec.container));
      details.push(f("Volume", rec.volume), f("Issue", rec.issue), f("Article pages", rec.pages), f("Publisher", rec.publisher));
    } else if (chapterLike) {
      detailsName = type === "textDocument-proceedingsPaper" ? "Paper Details" : "Book section details";
      if (rec.event && rec.event.name) details.push(f("Event title", rec.event.name), f("Event location", rec.event.place));
      details.push(f("Book title", rec.container), f("Section pages", rec.pages), f("Publisher", rec.publisher),
        f("ISBN", rec.isbn.join("\n")), f("Place of publication", rec.place), f("Edition", rec.edition));
    } else if (bookLike) {
      detailsName = "Publication Details";
      details.push(f("Publisher", rec.publisher), f("ISBN", rec.isbn.join("\n")), f("Place of publication", rec.place),
        f("Edition", rec.edition), f("Total pages", rec.totalPages), f("Series", rec.series));
    } else if (type === "textDocument-report" || type === "textDocument-workingPaper") {
      detailsName = type === "textDocument-report" ? "Report Details" : "Paper Details";
      details.push(f("Publisher", rec.publisher), f("Location", rec.place), f("Series", rec.container || rec.series), f("Sponsoring institution", rec.institution));
    } else if (type === "textDocument-thesis") {
      detailsName = "Dissertation Details";
      details.push(f("University", rec.institution || rec.publisher), f("Publisher", rec.publisher));
    } else if (type === "dataset" || type === "software") {
      detailsName = type === "dataset" ? "Dataset Details" : "Software details";
      details.push(f("Publisher", rec.publisher), f("Version", rec.version));
    } else {
      details.push(f("Publisher", rec.publisher), f("Place of publication", rec.place));
    }
    details.push(f("Languages", rec.language, {note: rec.language ? "Start typing and pick it from the list." : "", empty: !rec.language}));
    var ids = [];
    if (rec.issn.length) ids.push("ISSN: " + rec.issn.join(", "));
    if (rec.url && rec.doi && !/doi\.org/.test(rec.url)) ids.push("URL: " + rec.url);
    else if (rec.url && !rec.doi) ids.push("URL: " + rec.url);
    if (ids.length) details.push(f("URLs and Other Identifiers", ids.join("\n"), {long: ids.length > 1}));
    pagesOut.push({step: 4, name: detailsName, fields: details.filter(function (x) { return x.value || x.empty || x.manual; })});

    // 5. Make It Findable
    pagesOut.push({step: 5, name: "Make It Findable", fields: [
      rec.collection && rec.collection.title ?
        f("Community submission", rec.collection.title, {note: "Choose " + rec.collection.title + ". The Open Add a work button above already picks it for you. Works in this collection also appear in the STEMEd+ Library."}) :
        f("Community submission", "STEMEd+ Commons", {note: "Choose STEMEd+ Commons so the work joins the STEMEd+ Library."}),
      f("Subjects", rec.subjects.slice(0, 6).join("\n"), {long: true, empty: !rec.subjects.length,
        note: "KC Works picks subjects from its own list. Search for these words and choose the closest match."}),
      f("User-defined Keywords", rec.keywords.join(", "), {empty: !rec.keywords.length, note: rec.keywords.length ? "Add each one separately." : "Add a few words people would search for."})
    ]});

    // drop truly empty, non-flagged fields
    pagesOut.forEach(function (pg) { pg.fields = pg.fields.filter(function (x) { return x.value || x.empty || x.manual; }); });
    return {type: type, typeLabel: typeLabel, title: fullTitle, pages: pagesOut};
  }

  function summaryText(form) {
    var out = [];
    form.pages.forEach(function (pg) {
      out.push(pg.step + ". " + pg.name.toUpperCase());
      pg.fields.forEach(function (x) { if (x.value) out.push(x.label + ":\n" + x.value); });
      out.push("");
    });
    return out.join("\n").trim() + "\n";
  }

  // Short line for a search candidate.
  function candidateLine(m) {
    var who = (m.author || []).slice(0, 3).map(function (a) { return clean(a.family || a.name); }).join(", ") + ((m.author || []).length > 3 ? " et al." : "");
    var year = (datePartsToString(m.issued) || "").slice(0, 4);
    return {doi: m.DOI, title: clean(first(m.title)) || "(untitled)", who: who, year: year, where: clean(first(m["container-title"]) || m.publisher || ""),
      type: TYPES[CROSSREF_TYPES[m.type]] || m.type};
  }

  return {parseInput: parseInput, fromCrossref: fromCrossref, fromDataCite: fromDataCite, fromOpenLibrary: fromOpenLibrary,
    mergeOpenAlex: mergeOpenAlex, toForm: toForm, summaryText: summaryText, candidateLine: candidateLine,
    licenseFrom: licenseFrom, stripTags: stripTags, abstractFromIndex: abstractFromIndex, TYPES: TYPES, GROUPS: GROUPS};
});

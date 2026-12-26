// Checks the Add a Work helper's logic (site/add-a-work/workmeta.js) against saved records.
const assert = require("assert");
const path = require("path");
const W = require("../site/add-a-work/workmeta.js");
const fx = (n) => require(path.join(__dirname, "fixtures", "add_work", n + ".json"));
const field = (form, step, label) => {
  const pg = form.pages.find((p) => p.step === step);
  const f = pg && pg.fields.find((x) => x.label === label);
  return f;
};
const val = (form, step, label) => { const f = field(form, step, label); return f ? f.value : undefined; };

// ---------- reading what people paste ----------
assert.deepStrictEqual(W.parseInput("10.1073/pnas.1319030111"), {kind: "doi", value: "10.1073/pnas.1319030111"});
assert.strictEqual(W.parseInput("https://doi.org/10.1073/pnas.1319030111.").value, "10.1073/pnas.1319030111");
assert.strictEqual(W.parseInput("doi:10.1002/sce.21234").value, "10.1002/sce.21234");
assert.strictEqual(W.parseInput("https://onlinelibrary.wiley.com/doi/full/10.1002/tea.21234").value, "10.1002/tea.21234");
assert.strictEqual(W.parseInput("https://www.tandfonline.com/doi/abs/10.1080/09500693.2020.1234567").value, "10.1080/09500693.2020.1234567");
assert.strictEqual(W.parseInput("https://journals.sagepub.com/doi/pdf/10.3102/0013189X20912345").value, "10.3102/0013189X20912345");
assert.strictEqual(W.parseInput("Smith, J. (2020). A title. Journal, 3(2), 1-9. https://doi.org/10.1234/abc.567)").value, "10.1234/abc.567");
assert.strictEqual(W.parseInput("https://arxiv.org/abs/1706.03762v7").value, "10.48550/arXiv.1706.03762");
assert.strictEqual(W.parseInput("arXiv:2101.00001").value, "10.48550/arXiv.2101.00001");
assert.strictEqual(W.parseInput("https://zenodo.org/records/23141990").value, "10.5281/zenodo.23141990");
assert.deepStrictEqual(W.parseInput("https://pubmed.ncbi.nlm.nih.gov/24821756/"), {kind: "pmid", value: "24821756"});
assert.deepStrictEqual(W.parseInput("PMID: 24821756"), {kind: "pmid", value: "24821756"});
assert.deepStrictEqual(W.parseInput("https://pmc.ncbi.nlm.nih.gov/articles/PMC4060654/"), {kind: "pmcid", value: "PMC4060654"});
assert.deepStrictEqual(W.parseInput("ISBN 978-3-030-24012-7"), {kind: "isbn", value: "9783030240127"});
assert.deepStrictEqual(W.parseInput("0-306-40615-2"), {kind: "isbn", value: "0306406152"});
assert.strictEqual(W.parseInput("978-3-030-24012-8").kind, "badIsbn", "an ISBN with a wrong check digit is caught");
assert.strictEqual(W.parseInput("https://example.edu/my-paper").kind, "url");
assert.strictEqual(W.parseInput("Freeman et al. 2014 active learning PNAS").kind, "citation");
assert.strictEqual(W.parseInput("   ").kind, "empty");
assert.strictEqual(W.parseInput("PNAS").kind, "tooShort");

// ---------- licenses ----------
assert.deepStrictEqual(W.licenseFrom("https://creativecommons.org/licenses/by/4.0/"), {id: "cc-by-4.0", title: "Creative Commons Attribution 4.0 International"});
assert.strictEqual(W.licenseFrom("http://creativecommons.org/licenses/by-nc-sa/3.0/").title, "Creative Commons Attribution Non Commercial Share Alike 3.0 Unported");
assert.strictEqual(W.licenseFrom("https://creativecommons.org/publicdomain/zero/1.0/").id, "cc0-1.0");
assert.strictEqual(W.licenseFrom("cc by-nd 4.0").id, "cc-by-nd-4.0");
assert.strictEqual(W.licenseFrom("http://www.springer.com/tdm"), null);

// ---------- a journal article (Crossref + OpenAlex) ----------
let rec = W.mergeOpenAlex(W.fromCrossref(fx("article")), fx("openalex"));
let form = W.toForm(rec);
assert.strictEqual(form.type, "textDocument-journalArticle");
assert.deepStrictEqual(form.pages.map((p) => p.name), ["Files and Rights", "Basics", "Contributors & Funding", "Journal Details", "Make It Findable"]);
assert.strictEqual(val(form, 1, "Resource Type"), "Text Document → Journal article");
assert.strictEqual(val(form, 2, "Digital Object Identifier"), "10.1073/pnas.1319030111");
assert.strictEqual(val(form, 2, "Article title"), "Active learning increases student performance in science, engineering, and mathematics");
assert.strictEqual(val(form, 2, "Publication Dates"), "2014-05-12");
assert.ok(val(form, 2, "Abstract and Descriptions").startsWith("Significance\n\nThe President’s Council"), "JATS abstract becomes plain text");
const people = field(form, 3, "Primary Contributors").people;
assert.strictEqual(people.length, 3);
assert.deepStrictEqual(people[0], {"Family name": "Freeman", "Given name(s)": "Scott", "ORCID": "0000-0003-0988-1900", "Affiliation": "University of Washington", "Role": "Author"});
assert.strictEqual(people[2]["Affiliation"], "Department of Biology, University of Washington, Seattle, WA 98195", "messy Crossref affiliation is tidied");
assert.strictEqual(val(form, 4, "Journal title"), "Proceedings of the National Academy of Sciences");
assert.strictEqual(val(form, 4, "Volume"), "111");
assert.strictEqual(val(form, 4, "Issue"), "23");
assert.strictEqual(val(form, 4, "Article pages"), "8410–8415");
assert.strictEqual(val(form, 4, "Languages"), "English");
assert.strictEqual(val(form, 4, "URLs and Other Identifiers"), "ISSN: 0027-8424, 1091-6490");
assert.strictEqual(val(form, 5, "Community submission"), "STEMEd+ Commons");
assert.strictEqual(val(form, 5, "User-defined Keywords"), "active learning, traditional lecturing, undergraduate STEM education");
assert.strictEqual(val(form, 5, "Subjects"), "Education\nInnovative Teaching Methods");
assert.ok(field(form, 1, "Licenses").empty, "no open license: flagged to check");

// ---------- a book chapter ----------
rec = W.fromCrossref(fx("chapter"));
form = W.toForm(rec);
assert.strictEqual(form.type, "textDocument-bookSection");
assert.strictEqual(val(form, 1, "Resource Type"), "Text Document → Book section");
assert.strictEqual(val(form, 2, "Chapter/section title"), "Interdisciplinary Approaches in Computer Science Teaching: Foundations, Integration, and Transformation of Education");
assert.strictEqual(form.pages[3].name, "Book section details");
assert.strictEqual(val(form, 4, "Book title"), "Pedagogical Innovations in Computer Science Education");
assert.strictEqual(val(form, 4, "Section pages"), "43–72");
assert.strictEqual(val(form, 4, "ISBN"), "9798337365466\n9798337365480");
assert.strictEqual(val(form, 4, "Languages"), "", "unknown language code 'ng' is dropped");
assert.strictEqual(field(form, 3, "Primary Contributors").people[0].ORCID, "0000-0002-2722-4755");

// ---------- an edited book: editors become the primary contributors ----------
rec = W.fromCrossref(fx("book"));
form = W.toForm(rec);
assert.strictEqual(form.type, "textDocument-book");
assert.strictEqual(form.pages[3].name, "Publication Details");
assert.strictEqual(val(form, 3, "Primary Contributors"), "Prain, Vaughan · Editor\nHand, Brian · Editor");
assert.strictEqual(field(form, 3, "Other Contributors"), undefined);
assert.strictEqual(val(form, 4, "Series"), "Contemporary Trends and Issues in Science Education");
assert.strictEqual(val(form, 4, "Place of publication"), "Cham");
assert.strictEqual(val(form, 2, "Publication Dates"), "2019");
assert.ok(!/record lists a license/.test(field(form, 1, "Licenses").note), "publisher TDM links are not treated as licenses");

// ---------- an open article with funding and an organization as author ----------
rec = W.fromCrossref(fx("oa_article"));
form = W.toForm(rec);
assert.strictEqual(val(form, 1, "Licenses"), "Creative Commons Attribution Non Commercial No Derivatives 4.0 International");
assert.strictEqual(val(form, 3, "Funding and Awards"), "National Science Foundation — award DUE-1234567\nNational Science Foundation — award DRL-7654321\nSpencer Foundation");
assert.deepStrictEqual(field(form, 3, "Primary Contributors").people[0], {"Organization name": "STEM Ed Collaborative", "Role": "Author"});
assert.strictEqual(val(form, 2, "Publication Dates"), "2023-07");

// ---------- an institution listed as an author (Oceanography, 10.5670/oceanog.2024.114) ----------
rec = W.fromCrossref(fx("affiliation_as_author"));
form = W.toForm(rec);
let ppl = field(form, 3, "Primary Contributors").people;
assert.strictEqual(ppl.length, 3, "the university is not an author");
assert.strictEqual(ppl[0]["Family name"], "Rosa Marín");
assert.strictEqual(ppl[0]["Affiliation"], "University of South Florida", "it becomes the next person's affiliation");
assert.ok(field(form, 3, "Primary Contributors").note.includes("also lists University of South Florida as an author"));
rec = W.mergeOpenAlex(W.fromCrossref(fx("affiliation_as_author")), fx("affiliation_as_author_openalex"));
ppl = W.toForm(rec).pages[2].fields[0].people;
assert.deepStrictEqual(ppl.map((p) => p["Affiliation"]), ["University of South Florida St. Petersburg", "Montclair State University", "Michigan State University"]);
// A real group author stays an author.
assert.deepStrictEqual(field(W.toForm(W.fromCrossref(fx("oa_article"))), 3, "Primary Contributors").people[0], {"Organization name": "STEM Ed Collaborative", "Role": "Author"});

// ---------- an arXiv preprint (DataCite) ----------
rec = W.fromDataCite(fx("arxiv"));
form = W.toForm(rec);
assert.strictEqual(form.type, "textDocument-preprint");
assert.strictEqual(form.pages[3].name, "Preprint Details");
assert.strictEqual(val(form, 2, "Preprint title"), "Attention Is All You Need");
assert.strictEqual(val(form, 2, "Publication Dates"), "2017-06");
assert.strictEqual(val(form, 2, "Abstract and Descriptions"), "The dominant sequence transduction models are based on complex recurrent networks.");
assert.strictEqual(val(form, 4, "Journal title (the preprint server)"), "arXiv");
assert.strictEqual(val(form, 5, "Subjects"), "Computation and Language\nComputer and information sciences");
assert.ok(/arxiv\.org\/licenses/.test(field(form, 1, "Licenses").note), "unmatched license is named for checking");

// ---------- a Zenodo dataset (DataCite) ----------
rec = W.fromDataCite(fx("dataset"));
form = W.toForm(rec);
assert.strictEqual(form.type, "dataset");
assert.strictEqual(val(form, 1, "Resource Type"), "Dataset");
assert.strictEqual(form.pages[3].name, "Dataset Details");
assert.strictEqual(val(form, 1, "Licenses"), "Creative Commons Attribution 4.0 International");
assert.deepStrictEqual(field(form, 3, "Primary Contributors").people[0], {"Family name": "Borja Cao Romero", "Given name(s)": "Rene Enrique", "ORCID": "0000-0001-2345-678X", "Affiliation": "Example University", "Role": "Author"});
assert.strictEqual(val(form, 3, "Funding and Awards"), "National Science Foundation — award 2226271");
assert.strictEqual(val(form, 4, "Languages"), "Spanish");
assert.strictEqual(val(form, 5, "User-defined Keywords"), "classroom observation, STEM");

// ---------- changing the type re-lays out the form ----------
rec.type = "textDocument-report";
assert.strictEqual(W.toForm(rec).pages[3].name, "Report Details");

// ---------- everything as text ----------
const txt = W.summaryText(W.toForm(W.fromCrossref(fx("article"))));
assert.ok(txt.startsWith("1. FILES AND RIGHTS\nResource Type:\nText Document → Journal article"), txt.slice(0, 80));
assert.ok(txt.includes("2. BASICS\nDigital Object Identifier:\n10.1073/pnas.1319030111"));

// ---------- search candidates ----------
const c = W.candidateLine(fx("article"));
assert.strictEqual(c.who, "Freeman, Eddy, McDonough");
assert.strictEqual(c.year, "2014");
assert.strictEqual(c.type, "Journal article");

assert.strictEqual(W.abstractFromIndex({b: [1], a: [0], c: [2]}), "a b c");
console.log("add a work: ok");

// ---------- reading an unpublished paper (paperparse.js) ----------
{
  const P = require("../site/add-a-work/paperparse.js");
  const L = (text, size, extra) => Object.assign({text, size: size || 11, page: 1}, extra || {});
  // A PDF's lines, as the page hands them over: a big title over two lines, authors, affiliations, abstract, keywords.
  const pdf = [
    L("Preprint – not peer reviewed", 9),
    L("Noticing Student Thinking: How Novice Teachers", 18, {bold: true}), L("Learn to Respond During Science Discussions", 18, {bold: true}),
    L("Maria Gonzalez, David K. Chen, and Aisha Rahman*"),
    L("Michigan State University, East Lansing, MI, USA", 9),
    L("* Corresponding author: arahman@msu.edu", 9),
    L("Abstract", 11, {bold: true}),
    L("This study examines how novice science teachers learn to notice student thinking. We identify three patterns of respon-"),
    L("siveness during whole-class discussions."),
    L("Keywords: teacher noticing; responsive teaching; science discussions"),
    L("1. Introduction", 13, {bold: true}),
    L("Responsive teaching matters (Smith, 2020, https://doi.org/10.1002/sce.21234).", 11, {page: 1}),
    L("This material is based upon work supported by the National Science Foundation under Grant No. DRL-2321946.", 11, {page: 9})
  ];
  const rec = P.fromPaper(pdf, "paper.pdf");
  assert.strictEqual(rec.title, "Noticing Student Thinking");
  assert.strictEqual(rec.subtitle, "How Novice Teachers Learn to Respond During Science Discussions");
  assert.deepStrictEqual(rec.creators.map((c) => [c.given, c.family]), [["Maria", "Gonzalez"], ["David K.", "Chen"], ["Aisha", "Rahman"]]);
  assert.ok(rec.creators.every((c) => c.affiliation === "Michigan State University, East Lansing, MI, USA"), "one affiliation goes to everyone");
  assert.strictEqual(rec.abstract, "This study examines how novice science teachers learn to notice student thinking. We identify three patterns of responsiveness during whole-class discussions.",
    "the abstract stops at Keywords, and a word broken over two lines is mended");
  assert.deepStrictEqual(rec.keywords, ["teacher noticing", "responsive teaching", "science discussions"]);
  assert.deepStrictEqual(rec.funding, [{funder: "U.S. National Science Foundation", award: "DRL-2321946"}], "the full stop in 'Grant No.' doesn't hide the award");
  assert.strictEqual(rec.foundDoi, "", "a DOI the paper only cites, below the abstract, isn't taken for the paper's own");
  assert.strictEqual(rec.type, "textDocument-preprint");
  assert.strictEqual(rec.language, "English");
  assert.match(rec.date, /^\d{4}-\d{2}-\d{2}$/);

  // It becomes the same KC Works fields as a looked-up record, with notes for a paper read from a file.
  const form = W.toForm(rec);
  assert.strictEqual(val(form, 2, "Preprint title"), "Noticing Student Thinking: How Novice Teachers Learn to Respond During Science Discussions");
  assert.match(field(form, 1, "Licenses").note, /usually still hold the copyright/);
  assert.match(field(form, 2, "Abstract and Descriptions").note, /Read from your file/);
  assert.match(field(form, 3, "Primary Contributors").note, /Names read from your file/);
  assert.strictEqual(val(form, 3, "Funding and Awards"), "U.S. National Science Foundation — award DRL-2321946");

  // A DOI printed at the top of the first page is offered as a better way in.
  assert.strictEqual(P.fromPaper([L("Title of a Posted Paper Here", 18), L("Ana Lopez"), L("https://doi.org/10.31219/osf.io/abc12", 9), L("Abstract"), L("Short.")]).foundDoi, "10.31219/osf.io/abc12");

  // Word: the Title style, superscript author marks dropped, two affiliations listed rather than guessed.
  const xml = '<w:body>' +
    '<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr><w:r><w:t>Belonging and Persistence Among First-Generation Engineering Students</w:t></w:r></w:p>' +
    '<w:p><w:r><w:t>Lena Hoffmann</w:t></w:r><w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:t>1</w:t></w:r><w:r><w:t xml:space="preserve"> &amp; Grace van der Berg</w:t></w:r><w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:t>2</w:t></w:r></w:p>' +
    '<w:p><w:r><w:t>1 Purdue University, West Lafayette, IN</w:t></w:r></w:p>' +
    '<w:p><w:r><w:t>2 Delft University of Technology, Netherlands</w:t></w:r></w:p>' +
    '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Abstract</w:t></w:r></w:p>' +
    '<w:p><w:r><w:t>We test whether belonging mediates persistence for first-generation students.</w:t></w:r></w:p>' +
    '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Introduction</w:t></w:r></w:p>' +
    '<w:p><w:r><w:t>Funded by the Institute of Education Sciences (R305A210123).</w:t></w:r></w:p></w:body>';
  const d = P.fromPaper(P.docxLines(xml), "paper.docx");
  assert.strictEqual(d.title, "Belonging and Persistence Among First-Generation Engineering Students");
  assert.deepStrictEqual(d.creators.map((c) => [c.given, c.family, c.affiliation]), [["Lena", "Hoffmann", ""], ["Grace", "van der Berg", ""]]);
  assert.deepStrictEqual(d.affiliations, ["Purdue University, West Lafayette, IN", "Delft University of Technology, Netherlands"]);
  assert.strictEqual(d.abstract, "We test whether belonging mediates persistence for first-generation students.");
  assert.deepStrictEqual(d.funding, [{funder: "Institute of Education Sciences", award: "R305A210123"}]);
  assert.match(field(W.toForm(d), 3, "Primary Contributors").note, /Purdue University.*Delft/);

  // Names: particles stay with the family name; degrees and marks are dropped.
  assert.deepStrictEqual(P.splitName("Ludwig van Beethoven, PhD"), {given: "Ludwig", family: "van Beethoven"});
  assert.deepStrictEqual(P.splitName("Rahman, Aisha"), {given: "Aisha", family: "Rahman"});
}

// ---------- LaTeX, and choosing a subcollection ----------
{
  const P = require("../site/add-a-work/paperparse.js");
  const tex = String.raw`\documentclass{article}
% \title{An old title left in a comment}
\title{Modeling Climate Feedbacks in High School Physics:\\ A Design Study}
\author{Jos\'e Mart\'{\i}nez\thanks{Corresponding author. Supported by the National Science Foundation under Grant No.~DRL-2226271.} \and Hannah M\"uller \and Wei Zhang}
\affil{University of Michigan, Ann Arbor, MI}
\begin{document}
\maketitle
\begin{abstract}
We report a design study in which students built computational models of climate feedbacks over 3--4 weeks~\cite{lee2020}. Students' models improved.
\end{abstract}
\keywords{climate education; computational modeling; physics}
\section{Introduction}
As shown in https://doi.org/10.1002/sce.21234, models help.
\end{document}`;
  const r = P.fromTex(tex, "paper.tex");
  assert.strictEqual(r.title, "Modeling Climate Feedbacks in High School Physics", "a commented-out \\title is ignored");
  assert.strictEqual(r.subtitle, "A Design Study");
  assert.deepStrictEqual(r.creators.map((c) => [c.given, c.family, c.affiliation]),
    [["José", "Martínez", "University of Michigan, Ann Arbor, MI"], ["Hannah", "Müller", "University of Michigan, Ann Arbor, MI"], ["Wei", "Zhang", "University of Michigan, Ann Arbor, MI"]],
    "accents are turned into letters, \\thanks is dropped from the name, one \\affil goes to everyone");
  assert.strictEqual(r.abstract, "We report a design study in which students built computational models of climate feedbacks over 3–4 weeks. Students' models improved.");
  assert.deepStrictEqual(r.keywords, ["climate education", "computational modeling", "physics"]);
  assert.deepStrictEqual(r.funding, [{funder: "U.S. National Science Foundation", award: "DRL-2226271"}], "funding found in \\thanks");
  assert.strictEqual(r.foundDoi, "", "a DOI cited in the body isn't the paper's own");

  // A LaTeX or Word paper: upload both the PDF and the source file.
  const form = W.toForm(r);
  assert.match(field(form, 1, "File Upload").note, /a PDF.*and your Word or LaTeX file/);

  // A chosen subcollection becomes the community to submit to.
  r.collection = {slug: "humetainstrumentlibrary", title: "HuMeta Instrument Library"};
  const f2 = W.toForm(r);
  assert.strictEqual(val(f2, 5, "Community submission"), "HuMeta Instrument Library");
  assert.match(field(f2, 5, "Community submission").note, /also appear in the STEMEd\+ Library/);
  assert.strictEqual(val(W.toForm(Object.assign({}, r, {collection: null})), 5, "Community submission"), "STEMEd+ Commons");
}

// ---------- any kind of work, not just papers ----------
{
  const P = require("../site/add-a-work/paperparse.js");
  assert.strictEqual(Object.keys(W.TYPES).length, 78, "all of KC Works' resource types");
  assert.ok(W.TYPES["textDocument-poeticWork"] && W.TYPES["image-visualArt"] && W.TYPES["instructionalResource-lessonPlan"]);

  // The type from the kind of file.
  const t = (n) => P.typeFromName(n);
  assert.strictEqual(t("talk.pptx"), "presentation-slides");
  assert.strictEqual(t("stream data.xlsx"), "dataset");
  assert.strictEqual(t("analysis.ipynb"), "software-computationalNotebook");
  assert.strictEqual(t("interview.mp3"), "audiovisual-audioRecording");
  assert.strictEqual(t("demo.MOV"), "audiovisual-videoRecording");
  assert.strictEqual(t("bridge.stl"), "software-3DModel");
  assert.strictEqual(t("paper.docx"), "", "a Word file could be anything: its text decides");

  // A file with no text to read: title from its name, type from its kind, a poster by name.
  const img = P.fromFileName("2026_Spring-Field_Trip_photo_FINAL (2).jpg");
  assert.strictEqual(img.title, "Spring Field Trip photo");
  assert.strictEqual(img.type, "image-photograph");
  assert.ok(img.titleFromName && img.fromFile);
  assert.strictEqual(P.fromFileName("NARST poster.pdf").type, "presentation-conferencePoster");
  const imgForm = W.toForm(img);
  assert.match(field(imgForm, 3, "Primary Contributors").note, /couldn't read names/);
  assert.match(field(imgForm, 1, "File Upload").note, /editable original/);

  // A Word lesson plan without an abstract is a lesson plan, not a preprint.
  const lp = P.fromPaper([
    {text: "Exploring Buoyancy with Clay Boats", size: 20, style: "Title"},
    {text: "Ana Lopez"},
    {text: "Grade level: 6–8"},
    {text: "Learning objectives: Students will be able to explain why boats float."}], "buoyancy.docx");
  assert.strictEqual(lp.type, "instructionalResource-lessonPlan");
  assert.deepStrictEqual(lp.creators.map((c) => c.family), ["Lopez"]);
  // A paper that mentions learning objectives but has an abstract is still a preprint.
  assert.strictEqual(P.fromPaper([{text: "A Study of Lessons", size: 20, style: "Title"}, {text: "Abstract"},
    {text: "We studied learning objectives in 40 classrooms."}], "study.docx").type, "textDocument-preprint");

  // PowerPoint: the title placeholder of slide 1 is the title, the subtitle holds the names, other slides follow.
  const s1 = '<p:sld><p:cSld><p:spTree>' +
    '<p:sp><p:nvSpPr><p:nvPr><p:ph type="ctrTitle"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>Teaching Evolution</a:t></a:r></a:p><a:p><a:r><a:t>with Local Fossils</a:t></a:r></a:p></p:txBody></p:sp>' +
    '<p:sp><p:nvSpPr><p:nvPr><p:ph type="subTitle" idx="1"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>Rosa Diaz and Tom Becker</a:t></a:r></a:p><a:p><a:r><a:t>Field Museum of Natural History</a:t></a:r></a:p></p:txBody></p:sp>' +
    '</p:spTree></p:cSld></p:sld>';
  const s2 = '<p:sld><p:cSld><p:spTree><p:sp><p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>Acknowledgments</a:t></a:r></a:p></p:txBody></p:sp>' +
    '<p:sp><p:txBody><a:p><a:r><a:t>Supported by NSF award 2148290.</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>';
  const deck = P.fromPaper(P.slideLines(s1, 1).concat(P.slideLines(s2, 2)), "evolution talk.pptx");
  assert.strictEqual(deck.title, "Teaching Evolution with Local Fossils");
  assert.strictEqual(deck.type, "presentation-slides");
  assert.deepStrictEqual(deck.creators.map((c) => [c.given, c.family, c.affiliation]),
    [["Rosa", "Diaz", "Field Museum of Natural History"], ["Tom", "Becker", "Field Museum of Natural History"]]);
  assert.deepStrictEqual(deck.funding, [{funder: "U.S. National Science Foundation", award: "2148290"}]);
  assert.match(field(W.toForm(deck), 1, "File Upload").note, /PowerPoint, Keynote/);
}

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

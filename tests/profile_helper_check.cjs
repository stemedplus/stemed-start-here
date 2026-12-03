// Checks the Profile Helper's CV sorting on a made-up CV (no real person's data).
const assert = require("assert");
const CV = require("../site/profile-helper/cvparse.js");
const P = (text, level = 0) => ({kind: "p", text, level});
const doc = {
  header: "Alex Rivera",
  blocks: [
    P("Department of Science Education, Lakeside University · arivera (at) lakeside.edu · alexrivera.org · https://orcid.org/0000-0002-1234-567X"),
    P("Current Position: Associate Professor, Lakeside University."),
    P("Research interests: teacher learning; informal STEM learning; assessment"),
    P("EDUCATION", 1),
    P("Ph.D., 2014\tUniversity of Michigan, Science Education"),
    P("B.S., 2007\tOberlin College, Biology"),
    P("APPOINTMENTS", 1),
    P("2020-present\tAssociate Professor, Lakeside University"),
    P("PUBLICATIONS", 1),
    P("In Review"),
    P("Rivera, A., 2026, A paper still under review that should be left out of the list: Journal X."),
    P("Peer-Reviewed Articles (2)"),
    P("*Rivera, A.t, Chen, B., 2025, Teachers noticing student thinking in middle school science: Journal of Science Teacher Education, 36(2), 1-20."),
    P("Rivera, A., 2022, Museums as places to learn about climate: Journal of Museum Education, 47(1), 10-22."),
    P("FUNDED PROJECTS", 1),
    {kind: "table", rows: [["Active grants", "Active grants", "Active grants"], ["Title", "Agency", "Dates"],
      ["1. Noticing in Science Classrooms", "NSF DRK-12", "9/1/25-8/31/29"]]},
    P("INVITED TALKS", 1),
    P("Learning to notice, State Science Teachers Association (Oct. 3, 2099)."),
    P("Learning to notice, Lakeside University (Mar. 2, 2019)."),
    P("PROFESSIONAL MEMBERSHIPS", 1),
    P("National Association for Research in Science Teaching"),
    P("AWARDS", 1),
    P("2023\tEarly Career Award, Some Society"),
  ],
};
const r = CV.parse(doc, new Date(2026, 11, 1));
assert.strictEqual(r.name, "Alex Rivera");
assert.strictEqual(r.title, "Associate Professor");
assert.strictEqual(r.institution, "Lakeside University");
assert.strictEqual(r.social.orcid, "https://orcid.org/0000-0002-1234-567X");
assert.strictEqual(r.email, "arivera@lakeside.edu");
assert.strictEqual(r.website, "https://alexrivera.org");
assert.deepStrictEqual(r.education, ["Ph.D., 2014, University of Michigan, Science Education", "B.S., 2007, Oberlin College, Biology"]);
assert.strictEqual(r.publications.length, 2, JSON.stringify(r.publications));
assert.ok(r.publications[0].startsWith("Rivera, A.t, Chen") || r.publications[0].startsWith("Rivera, A., Chen") || r.publications[0].startsWith("Rivera"));
assert.deepStrictEqual(r.projects, ["Noticing in Science Classrooms (NSF DRK-12)"]);
assert.deepStrictEqual(r.talks, ["Learning to notice, State Science Teachers Association (Oct. 3, 2099)."]);
assert.deepStrictEqual(r.memberships, ["National Association for Research in Science Teaching"]);
assert.deepStrictEqual(r.interests, ["teacher learning", "informal STEM learning", "assessment"]);
assert.strictEqual(r.about,
  "I am an Associate Professor at Lakeside University. I hold a PhD in Science Education from the University of Michigan (2014). " +
  "My interests include teacher learning, informal STEM learning and assessment.");
assert.deepStrictEqual(r.other.map((o) => o.heading), ["AWARDS"]);
// Missing pieces leave their sentence out rather than inventing anything.
assert.strictEqual(CV.aboutDraft({title: "Teacher", institution: "", highestDegree: null, interests: []}), "I am a Teacher.");
console.log("profile helper: ok");

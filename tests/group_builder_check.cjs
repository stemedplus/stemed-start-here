// Checks the Group Builder's text (site/group-builder/grouptext.js).
const assert = require("assert");
const G = require("../site/group-builder/grouptext.js");

const r = G.compose({name: "Introductory Chemistry Teaching Circle", kind: "course", privacy: "private",
  who: "Instructors and researchers in introductory chemistry.", what: "", fields: ["Chemistry"], topics: ["Formal education"],
  site: "https://chemcircle.stemedplus.org/", lead: "Ana Ruiz", email: "ana@state.edu"});
assert.ok(r.description.startsWith("Introductory Chemistry Teaching Circle is a STEMEd+ group for instructors and researchers in introductory chemistry. We use it to share teaching materials"), r.description);
assert.ok(r.description.includes("Fields: Chemistry. Topics: Formal education."));
assert.ok(r.description.includes("click Request Membership") && r.description.includes("Our website: https://chemcircle.stemedplus.org/"));
assert.ok(r.description.endsWith("Questions? Contact Ana Ruiz (ana@state.edu)."));
assert.strictEqual(r.privacy, "Private"); assert.strictEqual(r.invite, "Organizers and moderators");
assert.strictEqual(r.welcomeTitle, "Welcome to Introductory Chemistry Teaching Circle!");
assert.ok(r.welcome.includes("- Share an activity that went well, and why.") && r.welcome.endsWith("Ana Ruiz"));
assert.strictEqual(r.initials, "ICT");
assert.deepStrictEqual(r.nameNotes, []);

// Their own "what" is used, without a doubled "We use it to".
const own = G.compose({name: "X Lab", who: "our lab", what: "We share data and drafts.", kind: "project", privacy: "public"});
assert.ok(own.description.includes("We use it to share data and drafts."), own.description);
assert.ok(own.description.includes("Any STEMEd+ member can join"));

// Name tips.
assert.ok(G.nameNotes("GER PER CER Network")[0].includes("GER, PER and CER"));
assert.ok(G.nameNotes("x".repeat(70))[0].includes("60 characters"));
assert.deepStrictEqual(G.nameNotes("STEM Teaching Circle"), []);
assert.strictEqual(G.initials("The Society of Chemistry"), "SC");
assert.strictEqual(G.compose({privacy: "hidden"}).hidden, true);
console.log("group builder: ok");

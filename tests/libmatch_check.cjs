// Checks the Profile Helper's STEMEd+ Library matching (site/profile-helper/libmatch.js) on made-up records.
const assert = require("assert");
const L = require("../site/profile-helper/libmatch.js");
const works = [
  {t: "The Geoscience Concept Inventory: Application of Rasch Analysis to Concept Inventory Development", y: "2006", u: "u1", d: "10.1/a", a: [["Rivera", "Alex"], ["Chen", "B"]]},
  {t: "Drawing-to-Assess: Reliability and Validity of Drawing Analysis", y: "2026", u: "u2", d: "", a: [["Rivera", "A. C."]]},
  {t: "Unrelated poster", y: "2025", u: "u3", d: "", a: [["Rivera", "Maria"]]},
  {t: "Someone else entirely", y: "2025", u: "u4", d: "", a: [["Chen", "Bo"]]},
];
assert.deepStrictEqual(L.parseName("Dr. Alex C. Rivera, Ph.D."), {family: "rivera", initial: "a"});
const mine = L.worksBy("Dr. Alex C. Rivera, Ph.D.", works);
assert.deepStrictEqual(mine.map((w) => w.u), ["u1", "u2"], "same family name and first initial only");
const pubs = [
  "Rivera, A., Chen, B., 2006, The Geoscience Concept Inventory: Application of Rasch Analysis to Concept Inventory Development: Journal X.",
  "Rivera, A., 2022, Museums as places to learn about climate.",
];
const r = L.annotate(pubs, mine);
assert.strictEqual(r.linked[0].work.u, "u1", "a publication matches its deposit");
assert.strictEqual(r.linked[1].work, null, "no false match");
assert.deepStrictEqual(r.unmatched.map((w) => w.u), ["u2"]);
assert.deepStrictEqual(L.projectWorks("Drawing to Assess: drawing analysis reliability, NSF, 2024-2027", mine).map((w) => w.u), ["u2"]);
assert.deepStrictEqual(L.projectWorks("Climate literacy in museums, NSF, 2020", mine), []);
console.log("libmatch: all checks passed");

// Checks What to Send Us (site/send-us/topics.js) against the STEMEd+ menu.
const assert = require("assert");
const S = require("../site/send-us/topics.js");
const fs = require("fs");
// The menu as the Site Builder holds it (synced from stemedplus-theme/menu.json).
const src = fs.readFileSync(__dirname + "/../site/build/builder.js", "utf8");
const MENU = JSON.parse(src.match(/const COMMONS_MENU = (\{.*\});/)[1]);

// Ids are unique and every topic has a contact form topic and at least one required detail.
const ids = S.TOPICS.map(t => t.id);
assert.strictEqual(new Set(ids).size, ids.length, "duplicate topic ids");
S.TOPICS.forEach(t => {
  assert.ok(t.form && t.label && t.group, t.id);
  assert.ok(t.fields.some(f => f.required), t.id + " has no required detail");
});

// Every Opportunities link in the Share menu has a topic for it.
const share = MENU.items.find(i => i.label === "Share");
const opps = share.groups.find(g => g.heading === "Opportunities").links;
opps.forEach(l => assert.ok(S.TOPICS.some(t => t.board === l.url), "no topic for " + l.label + " (" + l.url + ")"));

// The organization card asks for what People to Meet shows.
const org = S.find("org");
assert.deepStrictEqual(org.fields.filter(f => f.required).map(f => f.key), ["name", "lead", "open", "contact"]);
assert.deepStrictEqual(org.fields.filter(f => !f.required).map(f => f.key), ["offer", "need", "tags", "website", "logo"]);

// The message lists what was filled in and names what is still missing.
const r = S.compose("org", {name: "Society for Physics Education", lead: " Ana Ruiz ", open: "", contact: "https://spe.org/contact"});
assert.strictEqual(r.text, "Add your organization to People to Meet\nOrganization name: Society for Physics Education\nLead's name: Ana Ruiz\nContact link: https://spe.org/contact");
assert.deepStrictEqual(r.missing, ["What you're open to"]);
assert.strictEqual(S.compose("nope", {}), null);

// The contact form's topics: one each, organization cards first.
const opts = S.formOptions();
assert.strictEqual(new Set(opts).size, opts.length);
assert.strictEqual(opts[0], "Add my organization to People to Meet");
assert.ok(opts.includes("STEMEd+ Talks & Seminars: share a talk or a series"));
assert.ok(opts.includes("STEMEd+ Jobs: post a position or suggest a job board"));
assert.ok(S.find("conference").note.includes("for-profit"));
console.log("send us: ok (" + S.TOPICS.length + " topics, " + opts.length + " form topics)");

// Topics are grouped by type: every topic's group is listed, in order, and no group is empty.
const names = S.GROUPS.map(g => g.name);
S.TOPICS.forEach(t => assert.ok(names.includes(t.group), t.id + " is in an unlisted group: " + t.group));
names.forEach(n => assert.ok(S.TOPICS.some(t => t.group === n), "empty group " + n));
// Writing STEMEd+ into a proposal has its own contact form topic, next to partnering.
const prop = S.find("proposal");
assert.strictEqual(prop.form, "I'm writing STEMEd+ into a proposal");
assert.strictEqual(opts.indexOf(prop.form) + 1, opts.indexOf("I want to collaborate or partner with STEMEd+ Commons"));
assert.deepStrictEqual(prop.fields.filter(f => f.required).map(f => f.key), ["name", "org", "funder", "level"]);
console.log("send us groups: ok (" + names.length + " groups)");

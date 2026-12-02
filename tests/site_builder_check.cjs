// Checks the Site Builder's code generator (site/build/builder.js) without WordPress.
// WordPress itself is the real test: see RUNBOOK.md, "Changing a Site Builder design".
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const B = require("../site/build/builder.js");

const PLACEHOLDERS = path.join(__dirname, "..", "site", "build", "placeholders");
const full = {
  siteName: "Lab <script>alert(1)</script> & Co", tagline: "Earth & people", intro: "We study \"places\".",
  color: "#7a1f2b", button1Text: "Join", button1Url: "javascript:alert(1)", button2Text: "Research", button2Url: "/research/",
  email: "lab@example.edu", address: "East Lansing", maintainer: "A. Rivera", institution: "Lakeside University",
  highlights: [{title: "One", text: "First", url: "example.org/x"}, {title: "Two", text: "Second"}, {title: "Three", text: "Third"}],
};

function blocksBalance(code) {
  const opened = (code.match(/<!-- wp:[a-z][a-z0-9/-]*(?: \{.*?\})? -->/g) || []).length;
  const closed = (code.match(/<!-- \/wp:[a-z][a-z0-9/-]* -->/g) || []).length;
  return opened === closed;
}

for (const design of Object.keys(B.DESIGNS)) {
  for (const answers of [Object.assign({design}, full), {design}]) {
    const out = B.build(answers);
    const parts = ["header", "footer", "home", "page"].concat(B.DESIGNS[design].blog ? ["single"] : []);
    assert.deepStrictEqual(Object.keys(out).sort(), parts.sort(), design + ": the right pieces");
    for (const [name, code] of Object.entries(out)) {
      const where = design + " " + name;
      assert.ok(blocksBalance(code), where + ": every block that opens also closes");
      assert.ok(!/undefined|NaN|\[object Object\]/.test(code), where + ": no leftover values");
      assert.ok(!/<script/i.test(code), where + ": user text is escaped");
      assert.ok(!/javascript:/i.test(code), where + ": unsafe links are dropped");
      for (const m of code.matchAll(/placeholders\/([a-z]+-[a-z]+\.svg)/g)) {
        assert.ok(fs.existsSync(path.join(PLACEHOLDERS, m[1])), where + ": placeholder " + m[1] + " exists");
      }
    }
    assert.ok(out.footer.includes("National Science Foundation"), design + ": footer keeps the STEMEd+ credit");
    assert.ok(out.header.includes("stemedplus-commons-logo.png"), design + ": header keeps the STEMEd+ bar");
    assert.ok(out.header.includes("wp:page-list"), design + ": the menu lists pages on its own");
  }
}

// Photo collage: the chosen number of photos, own photos with their descriptions, placeholders for the rest.
for (const design of Object.keys(B.DESIGNS)) {
  for (const n of [4, 6, 8, 10]) {
    const out = B.build({design, photoCount: String(n), photos: [{url: "https://example.org/river.jpg", alt: "Students at a river"}]});
    const grid = out.home.slice(out.home.indexOf('"columnCount":4'));
    assert.strictEqual((grid.match(/<!-- wp:image /g) || []).length >= n, true, design + " " + n + " photos");
    assert.ok(out.home.includes('src="https://example.org/river.jpg" alt="Students at a river"'), design + ": own photo and its description");
  }
  assert.ok(!B.build({design, photoCount: "0"}).home.includes('"columnCount":4'), design + ": no collage unless asked");
}

// Colors: the site color is darkened until white text reads on it.
for (const c of ["#ffee58", "#9cc09c", "#87ceeb", "#ffffff", "#014704"]) {
  assert.ok(B.contrast(B.readable(c), "#ffffff") >= 4.5, c + " is made readable");
}
assert.strictEqual(B.readable("#014704"), "#014704", "a dark color is left alone");
assert.strictEqual(B.family("#7a1f2b"), "red");
assert.strictEqual(B.family("#1d4e89"), "blue");
assert.strictEqual(B.family("#014704"), "green");
assert.strictEqual(B.family("#444444"), "gray");

// Links
assert.strictEqual(B.safeUrl("example.org/page"), "https://example.org/page");
assert.strictEqual(B.safeUrl("me@example.org"), "mailto:me@example.org");
assert.strictEqual(B.safeUrl("/research/"), "/research/");
assert.strictEqual(B.safeUrl("javascript:alert(1)"), "");

// The preview link carries the code to WordPress Playground.
const answers = Object.assign({design: "bulletin"}, full, {siteName: "Laboratorio Ñandú"});
const url = B.previewUrl(B.build(answers), answers);
assert.ok(url.startsWith("https://playground.wordpress.net/#"));
const blueprint = JSON.parse(Buffer.from(url.split("#")[1], "base64").toString("binary"));
const data = JSON.parse(Buffer.from(blueprint.steps[0].code.match(/base64_decode\('([^']+)'\)/)[1], "base64").toString("binary"));
assert.strictEqual(data.name, "Laboratorio Ñandú");
assert.ok(data.blog);
assert.ok(url.length < 200000, "the preview link stays a reasonable size");

console.log("site builder: all checks passed");

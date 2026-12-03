/* Profile Helper: find a person's deposits in the STEMEd+ Library (library.json, saved daily from
 * KC Works) and match them to the Publications and Projects read from their CV. Runs in the browser.
 */
(function (root) {
  "use strict";
  const STOP = new Set("a an and the of in on for to with from by at as or into about its their our is are be using via toward towards".split(" "));
  const DEGREES = /\b(dr|prof|professor|ph\s*d|phd|ed\s*d|edd|md|ms|m\s*s|ma|m\s*a|bs|b\s*s|ba|b\s*a|mph|msc|bsc|jr|sr|ii|iii|iv)\b\.?/gi;

  function norm(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, " ").trim();
  }
  const words = (s) => norm(s).split(" ").filter((w) => w.length > 2 && !STOP.has(w));

  /** Family name and first initial from a CV name ("Dr. Julie C. Libarkin, Ph.D." -> libarkin, j). */
  function parseName(name) {
    const clean = String(name || "").split(",")[0].replace(/\(.*?\)/g, " ").replace(DEGREES, " ")
      .replace(/[^A-Za-z\u00C0-\u024F' -]+/g, " ").trim();
    const names = clean.split(/\s+/).filter(Boolean);
    if (!names.length) return null;
    return {family: norm(names[names.length - 1]), initial: norm(names[0])[0] || ""};
  }

  /** Library works with this person among the authors. */
  function worksBy(name, works) {
    const p = parseName(name);
    if (!p || !p.family) return [];
    return (works || []).filter((w) => (w.a || []).some(([family, given]) => {
      const f = norm(family);
      const fam = f === p.family || f.split(" ").includes(p.family);
      const g = norm(given);
      return fam && (!g || !p.initial || g[0] === p.initial);
    }));
  }

  /** Does a CV line describe this work? The work's title must appear, nearly whole, in the line. */
  function matches(line, work) {
    const L = norm(line), T = norm(work.t);
    if (!T) return false;
    if (T.length >= 12 && L.includes(T)) return true;
    const tw = words(work.t);
    if (tw.length < 3) return false;
    const lw = new Set(words(line));
    const hit = tw.filter((w) => lw.has(w)).length;
    return hit / tw.length >= 0.8;
  }

  /** For each CV line, the matching work (or null); and the person's works matched by no line. */
  function annotate(lines, mine) {
    const used = new Set();
    const linked = (lines || []).map((line) => {
      const w = mine.find((x) => !used.has(x) && matches(line, x));
      if (w) used.add(w);
      return {text: line, work: w || null};
    });
    return {linked, unmatched: mine.filter((w) => !used.has(w))};
  }

  /** Projects: a work belongs to a project when most of the project's key words are in the work's title. */
  function projectWorks(project, mine) {
    const pw = words(String(project).replace(/\b(19|20)\d{2}\b.*$/, ""));
    if (pw.length < 2) return [];
    return mine.filter((w) => {
      const tw = new Set(words(w.t));
      return pw.filter((x) => tw.has(x)).length / pw.length >= 0.6;
    });
  }

  const api = {norm, parseName, worksBy, matches, annotate, projectWorks};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.LibMatch = api;
})(typeof window !== "undefined" ? window : this);

/* STEMEd+ Site Builder: turns the form's answers into WordPress block code to paste.
 *
 * Everything here runs in the visitor's browser; nothing is sent anywhere.
 * build(answers) returns {header, footer, home, page, single?} as block markup for
 * Twenty Twenty-Five on Knowledge Commons (WordPress 7). Each design is a function below.
 *
 * Block markup must match what WordPress itself would save, or the editor reports
 * "unexpected content". The helpers (group, heading, paragraph...) follow core's save
 * output; tests/site_builder_check.cjs checks the structure, and the RUNBOOK says how to
 * re-check a design in WordPress Playground after changing it.
 */
(function (root) {
  "use strict";

  const BASE = "https://stemedplus.github.io/stemed-start-here/";
  const LOGO = BASE + "stemedplus-commons-logo.png";
  // Same families as scripts/make_placeholders.py
  const FAMILIES = {red: 355, orange: 22, amber: 42, green: 140, teal: 178, blue: 212, indigo: 245, purple: 285};

  /* ---------- colors ---------- */
  function hexToRgb(hex) {
    const h = String(hex || "").trim().replace(/^#/, "");
    const f = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
    if (!/^[0-9a-fA-F]{6}$/.test(f)) return null;
    return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  }
  const toHex = (rgb) => "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => toHex(hexToRgb(a).map((v, i) => v + (hexToRgb(b)[i] - v) * t));
  function luminance(hex) {
    return hexToRgb(hex).map((v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  }
  function contrast(a, b) {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
    return (x + 0.05) / (y + 0.05);
  }
  /** Darken a color step by step until white text reads on it (4.5:1). */
  function readable(hex) {
    let c = toHex(hexToRgb(hex));
    for (let i = 0; i < 20 && contrast(c, "#ffffff") < 4.5; i++) c = mix(c, "#000000", 0.08);
    return c;
  }
  function hsl(hex) {
    const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) return [0, 0, l];
    const s = d / (1 - Math.abs(2 * l - 1));
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, s, l];
  }
  /** The placeholder family closest to the site color. */
  function family(hex) {
    const [h, s] = hsl(hex);
    if (s < 0.15) return "gray";
    let best = "gray", dist = 999;
    for (const [name, fh] of Object.entries(FAMILIES)) {
      const d = Math.min(Math.abs(h - fh), 360 - Math.abs(h - fh));
      if (d < dist) { dist = d; best = name; }
    }
    return best;
  }
  function colors(accent) {
    const a = readable(accent);
    return {
      accent: a,
      deep: mix(a, "#000000", 0.35),
      tint: mix(a, "#ffffff", 0.93),
      soft: mix(a, "#ffffff", 0.82),
      line: "#e4e6e4",
      ink: "#16191a",
      muted: "#5b6260",
    };
  }

  /* ---------- text ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const escAttr = (s) => esc(s).replace(/"/g, "&quot;");
  function safeUrl(u) {
    const s = String(u || "").trim();
    if (!s) return "";
    if (/^(https?:|mailto:|\/|#)/i.test(s)) return s;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "mailto:" + s;
    if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(s)) return "https://" + s;
    return "";
  }

  /* ---------- block markup ---------- */
  function json(attrs) {
    if (!attrs || !Object.keys(attrs).length) return "";
    return " " + JSON.stringify(attrs)
      .replace(/--/g, "\\u002d\\u002d").replace(/</g, "\\u003c").replace(/>/g, "\\u003e")
      .replace(/&/g, "\\u0026").replace(/\\"/g, "\\u0022");
  }
  const open = (name, attrs) => "<!-- wp:" + name + json(attrs) + " -->";
  const close = (name) => "<!-- /wp:" + name + " -->";
  const selfClosing = (name, attrs) => "<!-- wp:" + name + json(attrs) + " /-->";
  const join = (parts) => parts.filter(Boolean).join("\n\n");

  const PRESET = /^var:preset\|([a-z-]+)\|(.+)$/;
  const cssValue = (v) => {
    const m = PRESET.exec(String(v));
    return m ? "var(--wp--preset--" + m[1] + "--" + m[2] + ")" : String(v);
  };

  /** Inline CSS and class names for a block's style attribute, as core's style engine makes them. */
  function styleOf(attrs, opts) {
    const o = opts || {};
    const st = attrs.style || {};
    const css = [], cls = [];
    const c = st.color || {};
    if (attrs.textColor) cls.push("has-" + attrs.textColor + "-color", "has-text-color");
    else if (c.text) { css.push("color:" + c.text); cls.push("has-text-color"); }
    if (attrs.backgroundColor) cls.push("has-" + attrs.backgroundColor + "-background-color", "has-background");
    else if (c.background) { css.push("background-color:" + c.background); cls.push("has-background"); }
    if (c.gradient) { css.push("background:" + c.gradient); if (!cls.includes("has-background")) cls.push("has-background"); }
    if (st.elements && st.elements.link && !o.skipLink) cls.push("has-link-color");
    const b = st.border || {};
    if (b.color && !o.skipBorder) { css.push("border-color:" + b.color); cls.push("has-border-color"); }
    if (b.width && !o.skipBorder) css.push("border-width:" + b.width);
    if (b.style && !o.skipBorder) css.push("border-style:" + b.style);
    if (b.radius && !o.skipRadius) {
      if (typeof b.radius === "object") {
        for (const [k, p] of [["topLeft", "top-left"], ["topRight", "top-right"], ["bottomLeft", "bottom-left"], ["bottomRight", "bottom-right"]]) if (b.radius[k]) css.push("border-" + p + "-radius:" + b.radius[k]);
      } else css.push("border-radius:" + b.radius);
    }
    for (const side of ["top", "right", "bottom", "left"]) {
      const s = b[side];
      if (s && !o.skipBorder) for (const k of ["color", "style", "width"]) if (s[k]) css.push("border-" + side + "-" + k + ":" + cssValue(s[k]));
    }
    const sp = st.spacing || {};
    for (const kind of ["margin", "padding"]) {
      const box = sp[kind];
      if (box && !(kind === "padding" && o.skipPadding)) for (const side of ["top", "right", "bottom", "left"]) if (box[side] != null) css.push(kind + "-" + side + ":" + cssValue(box[side]));
    }
    const dim = st.dimensions || {};
    if (dim.minHeight) css.push("min-height:" + dim.minHeight);
    // A background image (style.background) is not saved in the markup: WordPress adds it when the page is shown.
    if (st.shadow) css.push("box-shadow:" + st.shadow);
    const t = st.typography || {};
    if (attrs.fontSize) cls.push("has-" + attrs.fontSize + "-font-size");
    else if (t.fontSize && !o.skipFontSize) css.push("font-size:" + t.fontSize);
    if (attrs.fontFamily) cls.push("has-" + attrs.fontFamily + "-font-family");
    for (const [k, p] of [["fontStyle", "font-style"], ["fontWeight", "font-weight"], ["letterSpacing", "letter-spacing"], ["lineHeight", "line-height"], ["textTransform", "text-transform"]]) {
      if (t[k] != null && !o.skipTypography) css.push(p + ":" + t[k]);
    }
    return {css: css.join(";"), cls};
  }
  function htmlAttrs(base, extra, s) {
    const cls = [base].concat(extra || [], s.cls).filter(Boolean);
    return ' class="' + cls.join(" ") + '"' + (s.css ? ' style="' + s.css + '"' : "");
  }

  /* Static blocks. Each takes block attributes and returns markup. */
  function group(attrs, inner, tag) {
    const a = Object.assign({}, attrs);
    const t = tag || "div";
    if (t !== "div") a.tagName = t;
    const s = styleOf(a);
    const extra = [];
    if (a.align) extra.push("align" + a.align);
    if (a.className) extra.push(a.className);
    return open("group", a) + "\n<" + t + htmlAttrs("wp-block-group", extra, s) + ">" + join(inner) + "</" + t + ">\n" + close("group");
  }
  function heading(text, attrs) {
    const a = Object.assign({}, attrs || {});
    const level = a.level || 2;
    const s = styleOf(a);
    const extra = [];
    if (a.textAlign) extra.push("has-text-align-" + a.textAlign);
    if (a.className) extra.push(a.className);
    return open("heading", a) + "\n<h" + level + htmlAttrs("wp-block-heading", extra, s) + ">" + text + "</h" + level + ">\n" + close("heading");
  }
  function paragraph(text, attrs) {
    const a = Object.assign({}, attrs || {});
    const s = styleOf(a);
    const extra = [];
    if (a.align) extra.push("has-text-align-" + a.align);
    if (a.className) extra.push(a.className);
    const at = htmlAttrs("", extra, s).replace(' class=""', "");
    return open("paragraph", a) + "\n<p" + at + ">" + text + "</p>\n" + close("paragraph");
  }
  function buttons(list, attrs) {
    const a = Object.assign({}, attrs || {});
    const inner = list.filter(Boolean).map((b) => button(b));
    if (!inner.length) return "";
    const s = styleOf(a);
    const extra = [];
    if (a.className) extra.push(a.className);
    return open("buttons", a) + "\n<div" + htmlAttrs("wp-block-buttons", extra, s) + ">" + inner.join("\n\n") + "</div>\n" + close("buttons");
  }
  /** b = {text, url, bg, color, outline, radius} */
  function button(b) {
    const a = {};
    const style = {};
    if (b.outline) a.className = "is-style-outline";
    if (b.color || b.bg) style.color = Object.assign({}, b.bg ? {background: b.bg} : {}, b.color ? {text: b.color} : {});
    if (b.radius) style.border = {radius: b.radius};
    if (Object.keys(style).length) a.style = style;
    const s = styleOf(a);
    const linkCls = ["wp-block-button__link"].concat(s.cls, ["wp-element-button"]);
    const href = safeUrl(b.url);
    const wrapCls = ["wp-block-button"].concat(b.outline ? ["is-style-outline"] : []);
    return open("button", a) + '\n<div class="' + wrapCls.join(" ") + '"><a class="' + linkCls.join(" ") + '"' +
      (href ? ' href="' + escAttr(href) + '"' : "") + (s.css ? ' style="' + s.css + '"' : "") + ">" + esc(b.text) + "</a></div>\n" + close("button");
  }
  /** An image with a fixed aspect ratio, cropped to fill. */
  function image(src, alt, attrs) {
    const a = Object.assign({sizeSlug: "large"}, attrs || {});
    if (!a.aspectRatio) a.aspectRatio = "4/3";
    a.scale = "cover";
    const radius = a.style && a.style.border && a.style.border.radius;
    const figCls = ["wp-block-image", "size-" + a.sizeSlug];
    if (a.align) figCls.push("align" + a.align);
    if (radius) figCls.push("has-custom-border");
    if (a.className) figCls.push(a.className);
    if (a.width) figCls.push("is-resized");
    const imgStyle = (radius ? "border-radius:" + radius + ";" : "") + "aspect-ratio:" + a.aspectRatio + ";object-fit:cover" + (a.width ? ";width:" + a.width : "");
    return open("image", a) + '\n<figure class="' + figCls.join(" ") + '"><img src="' + escAttr(src) + '" alt="' + escAttr(alt || "") + '" style="' + imgStyle + '"/></figure>\n' + close("image");
  }
  function columns(cols, attrs) {
    const a = Object.assign({}, attrs || {});
    const s = styleOf(a, {skipPadding: false});
    const extra = [];
    if (a.verticalAlignment) extra.push("are-vertically-aligned-" + a.verticalAlignment);
    if (a.align) extra.push("align" + a.align);
    return open("columns", a) + "\n<div" + htmlAttrs("wp-block-columns", extra, s) + ">" + cols.join("\n\n") + "</div>\n" + close("columns");
  }
  function column(inner, attrs) {
    const a = Object.assign({}, attrs || {});
    const s = styleOf(a);
    const extra = [];
    if (a.verticalAlignment) extra.push("is-vertically-aligned-" + a.verticalAlignment);
    let css = s.css;
    if (a.width) css = (css ? css + ";" : "") + "flex-basis:" + a.width;
    return open("column", a) + "\n<div" + htmlAttrs("wp-block-column", extra, {cls: s.cls, css}) + ">" + join(inner) + "</div>\n" + close("column");
  }
  function spacer(h) {
    return open("spacer", {height: h}) + '\n<div style="height:' + h + '" aria-hidden="true" class="wp-block-spacer"></div>\n' + close("spacer");
  }
  function separator(color, attrs) {
    const a = Object.assign({}, attrs || {});
    a.style = Object.assign({}, a.style || {}, {color: {background: color}});
    const extra = [];
    if (a.align) extra.push("align" + a.align);
    if (a.className) extra.push(a.className);
    const css = "background-color:" + color + ";color:" + color + (a.style.spacing && a.style.spacing.margin ? ";" + ["top", "bottom"].filter((k) => a.style.spacing.margin[k]).map((k) => "margin-" + k + ":" + cssValue(a.style.spacing.margin[k])).join(";") : "");
    return open("separator", a) + '\n<hr class="' + ["wp-block-separator", "has-text-color", "has-alpha-channel-opacity", "has-background"].concat(extra).join(" ") + '" style="' + css + '"/>\n' + close("separator");
  }

  /* ---------- shared pieces ---------- */
  const pad = (top, sides, bottom) => ({top: top, bottom: bottom == null ? top : bottom, left: sides, right: sides});
  const S = (n) => "var:preset|spacing|" + n;

  /** The thin STEMEd+ Commons bar at the very top. Same on every site. */
  // The shared STEMEd+ menu (stemedplus-theme's menu.json), kept in step by scripts/sync_footer.py, like the footer.
  const COMMONS_MENU = {"items": [{"label": "Why STEMEd+?", "url": "https://stemedplus.github.io/stemed-start-here/"}, {"label": "Find", "groups": [{"heading": "Careers & Learning", "links": [{"label": "Jobs", "url": "https://stemedplus.github.io/stemed-jobs/"}, {"label": "Graduate Programs", "url": "https://stemedplus.github.io/stem-ed-research-programs/"}, {"label": "Professional Development", "url": "https://stemedplus.github.io/stemed-professional-development/"}, {"label": "Where to Publish", "url": "https://stemedplus.github.io/STEMEd-Digest/publish.html"}]}, {"heading": "Research & Funding", "links": [{"label": "Funding", "url": "https://stemedplus.github.io/stemed-funding/"}, {"label": "Funded Projects", "url": "https://stemedplus.github.io/stemed-funded-projects/"}, {"label": "Awards", "url": "https://stemedplus.github.io/stemed-awards/"}, {"label": "Digest", "url": "https://stemedplus.github.io/STEMEd-Digest/"}, {"label": "Conferences", "url": "https://stemedplus.github.io/stemed-conferences/"}, {"label": "Talks & Seminars", "url": "https://stemedplus.github.io/stemed-talks/"}, {"label": "Deadlines", "url": "https://stemedplus.github.io/stemed-deadlines/"}]}, {"heading": "People & Communities", "links": [{"label": "STEMEd+ People to Meet", "url": "https://stemedplus.github.io/stemed-collaborators/"}, {"label": "STEMEd+ Lists to Join", "url": "https://stemedplus.github.io/stemed-lists/"}, {"label": "STEMEd+ Sites to Explore", "url": "https://stemedplus.github.io/stemed-start-here/sites/"}]}, {"heading": "Library", "links": [{"label": "STEMEd+ Library", "url": "https://works.hcommons.org/collections/stemedplus/records?q=&l=list&p=1&s=10&sort=newest"}, {"label": "HuMeta Library", "url": "https://stemedplus.github.io/humeta-library/"}, {"label": "Digital Tools", "url": "https://stemedplus.github.io/stemed-digital-tools/"}]}]}, {"label": "Build", "groups": [{"heading": "For You & Your Team", "links": [{"label": "Describe Your Study with HuMeta", "url": "https://stemedplus.org/humeta/"}, {"label": "Set Up Your STEMEd+ Profile", "url": "https://stemedplus.github.io/stemed-start-here/profile-helper/"}, {"label": "Create a STEMEd+ Site", "url": "https://stemedplus.github.io/stemed-start-here/build/"}, {"label": "Create a STEMEd+ List", "url": "https://stemedplus.github.io/stemed-start-here/group-builder/"}, {"label": "Request a STEMEd+ Collection", "url": "https://stemedplus.github.io/stemed-start-here/send-us/?topic=collection"}]}]}, {"label": "Share", "groups": [{"heading": "Your Work", "links": [{"label": "Register Your Study", "url": "https://stemedplus.org/humeta/"}, {"label": "Add a Work to the STEMEd+ Library", "url": "https://stemedplus.github.io/stemed-start-here/add-a-work/"}, {"label": "Share Your Talk", "url": "https://stemedplus.github.io/stemed-start-here/send-us/?topic=talk"}]}, {"heading": "Opportunities", "links": [{"label": "Post a Job", "url": "https://stemedplus.github.io/stemed-jobs/#add"}, {"label": "Share a Funding Opportunity", "url": "https://stemedplus.github.io/stemed-funding/#add"}, {"label": "Add a Conference", "url": "https://stemedplus.github.io/stemed-conferences/#add"}, {"label": "Add a Professional Development Program", "url": "https://stemedplus.github.io/stemed-professional-development/#add"}, {"label": "Add a Graduate Program", "url": "https://stemedplus.github.io/stem-ed-research-programs/#add"}, {"label": "Suggest a Journal", "url": "https://stemedplus.github.io/STEMEd-Digest/publish.html#add"}, {"label": "Suggest a Digital Tool", "url": "https://stemedplus.github.io/stemed-digital-tools/#add"}, {"label": "Suggest a Federal Program", "url": "https://stemedplus.github.io/stemed-funded-projects/#add"}]}]}, {"label": "About", "url": "https://stemedplus.org/about/", "groups": [{"heading": "Who We Are", "links": [{"label": "About STEMEd+", "url": "https://stemedplus.org/about/"}, {"label": "Vision & Research", "url": "https://stemedplus.org/vision-research/"}, {"label": "HuMeta", "url": "https://stemedplus.org/humeta/"}, {"label": "Governance", "url": "https://stemedplus.org/governance/"}, {"label": "Partner with Us", "url": "https://stemedplus.org/collaborate/"}, {"label": "Open by Design", "url": "https://stemedplus.github.io/stemed-start-here/open/"}]}, {"heading": "Get Help", "links": [{"label": "Not Sure Where to Start?", "url": "https://stemedplus.github.io/stemed-start-here/doors/"}, {"label": "FAQ", "url": "https://stemedplus.org/stemed-commons-frequently-asked-questions/"}, {"label": "Help & Support", "url": "https://support.hcommons.org/"}, {"label": "What to Send Us", "url": "https://stemedplus.github.io/stemed-start-here/send-us/"}, {"label": "Contact Us", "url": "https://stemedplus.org/contact-us/"}]}, {"heading": "Policies", "links": [{"label": "Terms of Service", "url": "https://about.hcommons.org/terms-of-service/", "new_tab": true}, {"label": "Privacy Statement", "url": "https://stemedplus.org/privacy/"}, {"label": "Guidelines for Use", "url": "https://about.hcommons.org/guidelines-for-use/", "new_tab": true}]}]}, {"label": "Join STEMEd+", "url": "https://stemedplus.org/join-stemed/", "button": true}]};

  // The footer's site-map pieces, written by scripts/sync_footer.py so the page builds the same markup as Python.
  const FOOTER_PARTS = {"navOpen": "<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n", "navClose": "\n<!-- /wp:navigation -->", "heading": "<!-- wp:heading {\"level\":3,\"style\":{\"typography\":{\"fontSize\":\"16px\",\"fontWeight\":\"800\",\"textTransform\":\"uppercase\",\"letterSpacing\":\"0.08em\"},\"color\":{\"text\":\"#0f1a0f\"},\"spacing\":{\"margin\":{\"top\":\"0\",\"bottom\":\"4px\"}}}} -->\n<h3 class=\"wp-block-heading has-text-color\" style=\"color:#0f1a0f;margin-top:0;margin-bottom:4px;font-size:16px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase\">{}</h3>\n<!-- /wp:heading -->", "group": "<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">{}</p>\n<!-- /wp:paragraph -->", "logo": "<!-- wp:image {\"width\":\"110px\",\"sizeSlug\":\"full\",\"linkDestination\":\"custom\"} -->\n<figure class=\"wp-block-image size-full is-resized\"><a href=\"https://stemedplus.org/\"><img src=\"https://stemedplus.github.io/stemed-start-here/stemedplus-commons-logo.png\" alt=\"STEMEd+ Commons\" style=\"width:110px\"/></a></figure>\n<!-- /wp:image -->", "columnsOpen": "<!-- wp:columns {\"align\":\"wide\",\"style\":{\"spacing\":{\"blockGap\":{\"left\":\"var:preset|spacing|40\"}}}} -->\n<div class=\"wp-block-columns alignwide\">", "columnsClose": "<!-- /wp:columns -->"};
  const MENU_URL = "https://raw.githubusercontent.com/stemedplus/stemedplus-theme/main/menu.json";
  let menuNow = COMMONS_MENU;   // the menu in use: the built-in copy, or the live one once liveMenu() has read it
  let footerNow = null;         // the footer rebuilt from the live menu; null means the built-in COMMONS_FOOTER

  /** A short fingerprint of the menu (FNV-1a over the UTF-8 of its items as compact JSON). The STEMEd+ bar and
   *  footer carry it as the class "stemedplus-menu-<fingerprint>", so scripts/sites_index.py, which computes the
   *  same fingerprint, can tell which sites have an older menu. */
  function fingerprint(text) {
    const bytes = typeof TextEncoder !== "undefined" ? new TextEncoder().encode(text) : Buffer.from(text, "utf8");
    let h = 0x811c9dc5;
    for (const b of bytes) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function menuVersion() { return fingerprint(JSON.stringify(menuNow.items)); }
  function menuClass() { return "stemedplus-menu-" + menuVersion(); }

  // Python's json.dumps spacing, so the site map matches scripts/sync_footer.py exactly.
  function pyJson(o) { return "{" + Object.keys(o).map((k) => JSON.stringify(k) + ": " + JSON.stringify(o[k])).join(", ") + "}"; }
  function escText(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function mapLink(item) {
    const attrs = {label: item.label, url: item.url, kind: "custom"};
    if (item.new_tab) attrs.opensInNewTab = true;
    attrs.isTopLevelLink = true;
    return "<!-- wp:navigation-link " + pyJson(attrs) + " /-->";
  }
  function mapNav(items) { return FOOTER_PARTS.navOpen + items.map(mapLink).join("\n\n") + FOOTER_PARTS.navClose; }
  function mapColumn(parts) { return '<!-- wp:column -->\n<div class="wp-block-column">' + parts.join("\n\n") + "</div>\n<!-- /wp:column -->"; }
  /** The footer's site map from a menu: the same as site_map() in scripts/sync_footer.py. */
  function siteMap(menu) {
    const items = menu.items || [];
    const cols = [mapColumn([FOOTER_PARTS.logo, mapNav(items.filter((i) => i.url && !i.groups))])];
    for (const item of items) {
      const groups = (item.groups || []).filter((g) => g.links && g.links.length);
      if (!groups.length) continue;
      const parts = [FOOTER_PARTS.heading.replace("{}", escText(item.label))];
      for (const g of groups) {
        if (groups.length > 1 && g.heading) parts.push(FOOTER_PARTS.group.replace("{}", escText(g.heading)));
        parts.push(mapNav(g.links));
      }
      cols.push(mapColumn(parts));
    }
    return FOOTER_PARTS.columnsOpen + cols.join("\n\n") + "</div>\n" + FOOTER_PARTS.columnsClose;
  }
  function footerFor(menu) {
    const f = COMMONS_FOOTER, start = f.indexOf(FOOTER_PARTS.columnsOpen), end = f.indexOf(FOOTER_PARTS.columnsClose);
    if (start < 0 || end < 0) return null;
    return f.slice(0, start) + siteMap(menu) + f.slice(end + FOOTER_PARTS.columnsClose.length);
  }
  const httpsUrl = (u) => typeof u === "string" && /^(https:\/\/|mailto:)/.test(u);
  function validMenu(m) {
    return !!(m && Array.isArray(m.items) && m.items.length && m.items.every((i) => i && typeof i.label === "string" &&
      (i.url === undefined || httpsUrl(i.url)) && (i.groups === undefined || (Array.isArray(i.groups) && i.groups.every((g) =>
        g && Array.isArray(g.links) && g.links.every((l) => l && typeof l.label === "string" && httpsUrl(l.url)))))));
  }
  /** Use this menu for the header and footer. False (and nothing changes) if it isn't a menu or is the same one. */
  function useMenu(menu) {
    if (!validMenu(menu) || JSON.stringify(menu.items) === JSON.stringify(menuNow.items)) return false;
    const footer = footerFor(menu);
    if (!footer) return false;
    menuNow = {items: menu.items};
    footerNow = footer;
    return true;
  }
  /** Read the current menu from stemedplus-theme, so what people copy is never behind a rebuild. Resolves to true
   *  when the menu changed; on any problem it keeps the built-in copy and resolves to false. */
  function liveMenu() {
    if (typeof fetch !== "function") return Promise.resolve(false);
    return fetch(MENU_URL, {cache: "no-cache"}).then((r) => (r.ok ? r.json() : null)).then((m) => useMenu(m)).catch(() => false);
  }

  /** One menu link, or a dropdown of links. */
  function menuLink(l) { return selfClosing("navigation-link", {label: l.label, url: l.url, kind: "custom", isTopLevelLink: true}); }
  function submenu(label, url, inner) {
    const attrs = {label, kind: "custom"};
    if (url) attrs.url = url;
    return open("navigation-submenu", attrs) + "\n" + inner.join("\n\n") + "\n" + close("navigation-submenu");
  }
  /** The menu the way stemedplus.org shows it: top-level links, and dropdowns with a level per group (a group
   *  with one link, or a menu with one group, shows its links directly). */
  function commonsMenu() {
    return menuNow.items.map((item) => {
      const groups = (item.groups || []).filter((g) => g.links && g.links.length);
      if (!groups.length) return menuLink(item);
      const inner = groups.length === 1 ? groups[0].links.map(menuLink)
        : groups.map((g) => g.links.length === 1 || !g.heading ? g.links.map(menuLink).join("\n\n") : submenu(g.heading, "", g.links.map(menuLink)));
      return submenu(item.label, item.url || "", inner);
    });
  }

  function commonsBar() {
    return group({
      className: menuClass(),
      style: {spacing: {padding: pad("6px", S(30)), blockGap: "18px", margin: {top: "0", bottom: "0"}},
        border: {bottom: {color: "#e3e6e3", style: "solid", width: "1px"}}, typography: {fontSize: "13px"}},
      backgroundColor: "base", layout: {type: "flex", flexWrap: "wrap", justifyContent: "space-between"},
    }, [
      group({style: {spacing: {blockGap: "18px"}}, layout: {type: "flex", flexWrap: "wrap"}}, [
        open("image", {width: "72px", sizeSlug: "full", linkDestination: "custom"}) +
          '\n<figure class="wp-block-image size-full is-resized"><a href="https://stemedplus.org/"><img src="' + LOGO + '" alt="STEMEd+ Commons" style="width:72px"/></a></figure>\n' + close("image"),
        open("navigation", {overlayMenu: "mobile", openSubmenusOnClick: true, style: {typography: {fontSize: "13px", fontWeight: "500"}, color: {text: "#4a564a"}, spacing: {blockGap: "18px"}}, layout: {type: "flex", flexWrap: "wrap"}}) + "\n" +
          commonsMenu().join("\n\n") + "\n" + close("navigation"),
      ]),
      selfClosing("loginout", {style: {typography: {fontSize: "13px"}}}),
    ]);
  }

  /** The site's page menu: lists published pages on its own. */
  function pageMenu(o) {
    const style = {typography: Object.assign({fontWeight: o.weight || "500"}, o.size ? {fontSize: o.size} : {}), spacing: {blockGap: o.gap || "32px"}};
    if (o.color) style.color = {text: o.color};
    const attrs = {overlayMenu: "mobile", style, layout: {type: "flex", justifyContent: o.justify || "right", flexWrap: "wrap"}};
    if (o.overlayBackground) { attrs.customOverlayBackgroundColor = o.overlayBackground; attrs.customOverlayTextColor = o.overlayText || "#ffffff"; }
    return open("navigation", attrs) + "\n" + selfClosing("page-list") + "\n" + close("navigation");
  }

  function siteTitle(o) {
    const t = {fontWeight: o.weight || "700", letterSpacing: o.tracking || "-0.01em", lineHeight: "1.1"};
    if (o.size) t.fontSize = o.size;
    const st = {typography: t};
    if (o.color) st.elements = {link: {color: {text: o.color}}};
    return selfClosing("site-title", {level: 0, style: st});
  }

  /** The STEMEd+ credit line and site map, kept from the original shared footer. */
  function commonsFooter() {
    const cls = menuClass();
    return (footerNow || COMMONS_FOOTER).replace(/^<!-- wp:group \{/, '<!-- wp:group {"className":"' + cls + '",')
      .replace('<div class="wp-block-group ', '<div class="wp-block-group ' + cls + " ");
  }

  /** A short bar in the site color, above a heading. */
  function accentBar(color, centered) {
    return group({style: {spacing: {margin: {bottom: S(20)}}}, layout: Object.assign({type: "flex", flexWrap: "nowrap"}, centered ? {justifyContent: "center"} : {})}, [
      group({style: {layout: {selfStretch: "fixed", flexSize: "48px"}, dimensions: {minHeight: "4px"}, border: {radius: "2px"}, color: {background: color}}, layout: {type: "default"}}, []),
    ]);
  }

  /* ---------- placeholders ---------- */
  function ph(ctx, motif) {
    return ctx.placeholderBase + ctx.family + "-" + motif + ".svg";
  }
  /** A user's image if given, otherwise a placeholder. */
  function img(ctx, url, motif) {
    const u = safeUrl(url);
    return u && /^https?:/i.test(u) ? u : ph(ctx, motif);
  }

  /* ---------- content helpers ---------- */
  function ctaButtons(ctx, style) {
    const {c, a} = ctx;
    const list = [];
    const primary = style === "light" ? {bg: "#ffffff", color: c.deep} : {bg: c.accent, color: "#ffffff"};
    if (a.button1Text) list.push(Object.assign({text: a.button1Text, url: a.button1Url, radius: ctx.radius.button}, primary));
    if (a.button2Text) list.push(style === "light"
      ? {text: a.button2Text, url: a.button2Url, outline: true, color: "#ffffff", radius: ctx.radius.button}
      : {text: a.button2Text, url: a.button2Url, outline: true, color: c.accent, radius: ctx.radius.button});
    return list;
  }
  function highlights(a) {
    const list = (a.highlights || []).filter((h) => h && (h.title || h.text));
    return list.length ? list : [
      {title: "[What you do, in a few words]", text: "[One or two sentences about this part of your work.]"},
      {title: "[A second thing you do]", text: "[One or two sentences about this part of your work.]"},
      {title: "[A third thing you do]", text: "[One or two sentences about this part of your work.]"},
    ];
  }
  const MOTIFS = ["cells", "waves", "network", "tiles", "contours", "cells"];

  /** A query loop of recent posts. */
  function postsQuery(id, opts, template) {
    const q = {perPage: opts.perPage, pages: 0, offset: opts.offset || 0, postType: "post", order: "desc", orderBy: "date", author: "", search: "", exclude: [], sticky: "", inherit: false};
    const attrs = {queryId: id, query: q};
    if (opts.align) attrs.align = opts.align;
    const pt = {};
    if (opts.grid) pt.layout = {type: "grid", columnCount: opts.grid};
    const parts = [
      open("post-template", pt) + "\n" + template + "\n" + close("post-template"),
    ];
    if (opts.paginate) {
      parts.push(open("query-pagination", {layout: {type: "flex", justifyContent: "center"}}) + "\n" +
        selfClosing("query-pagination-previous") + "\n\n" + selfClosing("query-pagination-numbers") + "\n\n" + selfClosing("query-pagination-next") + "\n" + close("query-pagination"));
    }
    if (opts.empty) {
      parts.push(open("query-no-results") + "\n" + paragraph(esc(opts.empty), {style: {color: {text: "#5b6260"}}}) + "\n" + close("query-no-results"));
    }
    const cls = ["wp-block-query"].concat(opts.align ? ["align" + opts.align] : []);
    return open("query", attrs) + '\n<div class="' + cls.join(" ") + '">' + join(parts) + "</div>\n" + close("query");
  }
  /** A post's featured image over a placeholder, so posts without one still look finished. */
  function postImage(ctx, motif, height, radius) {
    return group({
      style: {dimensions: {minHeight: height}, background: {backgroundImage: {url: ph(ctx, motif), source: "file"}, backgroundSize: "cover", backgroundPosition: "50% 50%"},
        border: {radius: radius}, spacing: {padding: {top: "0", bottom: "0", left: "0", right: "0"}}},
      layout: {type: "default"},
    }, [selfClosing("post-featured-image", {isLink: true, height: height, style: {border: {radius: radius}}})]);
  }
  const postDate = (color) => selfClosing("post-date", {style: {typography: {fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: "600"}, color: {text: color}}});

  /* ---------- footers ---------- */
  function siteFooter(ctx, variant) {
    const {c, a} = ctx;
    const dark = variant === "color";
    const fg = dark ? "#ffffff" : c.ink;
    const sub = dark ? mix(c.deep, "#ffffff", 0.8) : c.muted;
    const linkColor = dark ? "#ffffff" : c.accent;
    const contact = [];
    if (a.email) contact.push('<a href="' + escAttr(safeUrl(a.email)) + '">' + esc(a.email) + "</a>");
    if (a.address) contact.push(esc(a.address));
    const cols = [
      column([
        siteTitle({size: "1.35rem", color: fg}),
        a.tagline ? paragraph(esc(a.tagline), {style: {color: {text: sub}, typography: {fontSize: "0.95rem"}}}) : "",
      ], {width: "50%"}),
      column([
        heading("Contact", {level: 2, style: {typography: {fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: "700"}, color: {text: sub}}}),
        paragraph(contact.length ? contact.join("<br>") : "[Your email or address]", {style: {typography: {fontSize: "0.95rem"}}}),
      ]),
      a.maintainer ? column([
        heading("About this site", {level: 2, style: {typography: {fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: "700"}, color: {text: sub}}}),
        paragraph("Maintained by " + esc(a.maintainer) + (a.institution ? " at " + esc(a.institution) : "") + ".", {style: {typography: {fontSize: "0.95rem"}}}),
      ]) : "",
    ].filter(Boolean);
    return group({
      style: {spacing: {padding: pad(S(60), S(50), S(50)), margin: {top: "0", bottom: "0"}},
        color: dark ? {background: c.deep, text: fg} : {background: "#ffffff", text: fg},
        border: dark ? undefined : {top: {color: c.line, style: "solid", width: "1px"}},
        elements: {link: {color: {text: linkColor}}}},
      layout: {type: "constrained", contentSize: "1180px"},
    }, [columns(cols, {style: {spacing: {blockGap: {left: S(50)}}}})]);
  }

  /* ---------- page templates ---------- */
  function pageTemplate(ctx, centered) {
    const {c} = ctx;
    return join([
      selfClosing("template-part", {slug: "header"}),
      group({tagName: "main", style: {spacing: {margin: {top: "0"}, padding: {top: S(50), bottom: S(70)}}}, layout: {type: "constrained"}}, [
        selfClosing("post-featured-image", {aspectRatio: "21/9", align: "wide", style: {border: {radius: ctx.radius.image}}}),
        selfClosing("post-title", Object.assign({level: 1, style: {typography: {fontWeight: "700", letterSpacing: "-0.02em"}, spacing: {margin: {top: S(40)}}}}, centered ? {textAlign: "center"} : {})),
        accentBar(c.accent, centered),
        selfClosing("post-content", {align: "full", layout: {type: "constrained"}}),
      ], "main"),
      selfClosing("template-part", {slug: "footer"}),
    ]);
  }
  function singleTemplate(ctx) {
    const {c} = ctx;
    return join([
      selfClosing("template-part", {slug: "header"}),
      group({tagName: "main", style: {spacing: {margin: {top: "0"}, padding: {top: S(60), bottom: S(70)}}}, layout: {type: "constrained"}}, [
        postDate(c.accent),
        selfClosing("post-title", {level: 1, style: {typography: {fontWeight: "700", letterSpacing: "-0.02em", lineHeight: "1.1"}}}),
        group({style: {spacing: {blockGap: "8px"}, typography: {fontSize: "0.9rem"}, color: {text: c.muted}}, layout: {type: "flex", flexWrap: "wrap"}}, [
          paragraph("By"),
          selfClosing("post-author-name"),
        ]),
        selfClosing("post-featured-image", {aspectRatio: "16/9", align: "wide", style: {border: {radius: ctx.radius.image}, spacing: {margin: {top: S(40), bottom: S(40)}}}}),
        selfClosing("post-content", {align: "full", layout: {type: "constrained"}}),
        separator(c.line, {style: {spacing: {margin: {top: S(50), bottom: S(30)}}}}),
        group({layout: {type: "flex", justifyContent: "space-between", flexWrap: "wrap"}}, [
          selfClosing("post-navigation-link", {type: "previous", showTitle: true, arrow: "arrow"}),
          selfClosing("post-navigation-link", {showTitle: true, arrow: "arrow"}),
        ]),
      ], "main"),
      selfClosing("template-part", {slug: "footer"}),
    ]);
  }

  /* ================= the four designs ================= */
  const DESIGNS = {};

  /* 1. Journal: a blog-first home page. Centered name, latest post up top, a list of
        recent posts, and a short "about" band. Modeled on publictheology.com. */
  DESIGNS.journal = {
    label: "Journal", blog: true,
    blurb: "Blog first. Your newest post leads the page, with recent posts below.",
    header(ctx) {
      const {c} = ctx;
      return join([commonsBar(), group({
        style: {spacing: {padding: pad(S(40), S(30), S(20)), blockGap: S(20), margin: {top: "0", bottom: "0"}},
          border: {bottom: {color: c.line, style: "solid", width: "1px"}}, color: {background: "#ffffff"}},
        layout: {type: "flex", orientation: "vertical", justifyContent: "center"},
      }, [
        group({style: {spacing: {blockGap: "12px"}}, layout: {type: "flex", flexWrap: "nowrap", justifyContent: "center"}}, [
          selfClosing("site-logo", {width: 44, shouldSyncIcon: true, style: {border: {radius: "999px"}}}),
          siteTitle({size: "clamp(1.5rem, 3vw, 2rem)", color: c.ink}),
        ]),
        pageMenu({justify: "center", size: "0.95rem", gap: "32px", color: c.ink}),
      ])]);
    },
    home(ctx) {
      const {c, a} = ctx;
      const lead = columns([
        column([postImage(ctx, "contours", "420px", ctx.radius.image)], {width: "58%"}),
        column([
          selfClosing("post-title", {level: 2, isLink: true, style: {typography: {fontSize: "clamp(1.8rem, 3.2vw, 2.6rem)", fontWeight: "700", lineHeight: "1.1", letterSpacing: "-0.02em"}, elements: {link: {color: {text: c.ink}}}}}),
          selfClosing("post-excerpt", {excerptLength: 32, moreText: "", style: {typography: {fontSize: "1.1rem"}, color: {text: c.muted}}}),
          postDate(c.muted),
        ], {verticalAlignment: "center"}),
      ], {verticalAlignment: "center", style: {spacing: {blockGap: {left: S(50)}}}});
      const row = group({style: {spacing: {blockGap: S(30)}}, layout: {type: "flex", flexWrap: "nowrap", verticalAlignment: "top"}}, [
        group({style: {dimensions: {minHeight: "120px"}, layout: {selfStretch: "fixed", flexSize: "180px"}, background: {backgroundImage: {url: ph(ctx, "waves"), source: "file"}, backgroundSize: "cover", backgroundPosition: "50% 50%"}, border: {radius: ctx.radius.image}}, layout: {type: "default"}},
          [selfClosing("post-featured-image", {isLink: true, height: "120px", style: {border: {radius: ctx.radius.image}}})]),
        group({style: {spacing: {blockGap: "8px"}}, layout: {type: "flex", orientation: "vertical"}}, [
          selfClosing("post-title", {level: 3, isLink: true, style: {typography: {fontSize: "1.2rem", fontWeight: "700", lineHeight: "1.25"}, elements: {link: {color: {text: c.ink}}}}}),
          postDate(c.muted),
        ]),
      ]);
      return join([
        group({align: "wide", style: {spacing: {padding: {top: S(60), bottom: S(40)}, blockGap: S(40)}}, layout: {type: "default"}}, [
          heading(esc(a.latestHeading || "Latest"), {level: 2, style: {typography: {fontSize: "1rem", textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: "800"}}}),
          postsQuery(1, {perPage: 1, offset: 0, empty: "New posts will appear here."}, lead),
          separator(c.line, {align: "wide"}),
          postsQuery(2, {perPage: 6, offset: 1, grid: 2, paginate: true}, row),
        ]),
        collage(ctx),
        aboutBand(ctx, "tiles"),
      ]);
    },
    footer(ctx) { return join([siteFooter(ctx, "light"), commonsFooter()]); },
  };

  /* 2. Bulletin: a welcome up top, then news cards. Modeled on cantomensurable.hcommons.org. */
  DESIGNS.bulletin = {
    label: "Bulletin", blog: true,
    blurb: "A welcome and buttons up top, then your news as a grid of cards.",
    header(ctx) {
      const {c} = ctx;
      return join([commonsBar(), group({
        style: {spacing: {padding: pad(S(20), S(30)), margin: {top: "0", bottom: "0"}},
          color: {background: c.accent, text: "#ffffff"}, elements: {link: {color: {text: "#ffffff"}}}},
        layout: {type: "flex", flexWrap: "wrap", justifyContent: "space-between"},
      }, [
        group({style: {spacing: {blockGap: "12px"}}, layout: {type: "flex", flexWrap: "nowrap"}}, [
          selfClosing("site-logo", {width: 44, shouldSyncIcon: true}),
          siteTitle({size: "1.35rem", color: "#ffffff"}),
        ]),
        pageMenu({justify: "right", size: "0.95rem", gap: "28px", weight: "600", color: "#ffffff", overlayBackground: c.accent}),
      ])]);
    },
    home(ctx) {
      const {c, a} = ctx;
      const card = group({
        style: {border: {radius: ctx.radius.card, color: c.line, width: "1px"}, spacing: {padding: {top: "0", bottom: S(30), left: "0", right: "0"}, blockGap: S(20)}, color: {background: "#ffffff"}},
        layout: {type: "default"},
      }, [
        group({style: {dimensions: {minHeight: "200px"}, background: {backgroundImage: {url: ph(ctx, "cells"), source: "file"}, backgroundSize: "cover", backgroundPosition: "50% 50%"}, border: {radius: {topLeft: ctx.radius.card, topRight: ctx.radius.card}}}, layout: {type: "default"}},
          [selfClosing("post-featured-image", {isLink: true, height: "200px", style: {border: {radius: {topLeft: ctx.radius.card, topRight: ctx.radius.card}}}})]),
        group({style: {spacing: {padding: {left: S(30), right: S(30)}, blockGap: "10px"}}, layout: {type: "default"}}, [
          postDate(c.accent),
          selfClosing("post-title", {level: 3, isLink: true, style: {typography: {fontSize: "1.3rem", fontWeight: "700", lineHeight: "1.25"}, elements: {link: {color: {text: c.ink}}}}}),
          selfClosing("post-excerpt", {excerptLength: 20, moreText: "", style: {color: {text: c.muted}, typography: {fontSize: "0.95rem"}}}),
        ]),
      ]);
      return join([
        group({align: "full", style: {spacing: {padding: pad(S(70), S(50), S(70))}, color: {background: c.tint}}, layout: {type: "constrained", contentSize: "1180px"}}, [
          columns([
            column([
              a.tagline ? paragraph(esc(a.tagline), {style: {typography: {fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "0.12em", fontWeight: "700"}, color: {text: c.accent}}}) : "",
              heading(esc(a.siteName || "[Your site name]"), {level: 1, style: {typography: {fontSize: "clamp(2.4rem, 5vw, 3.6rem)", fontWeight: "800", lineHeight: "1.05", letterSpacing: "-0.03em"}}}),
              paragraph(esc(a.intro || "[Two or three sentences about who you are and what this site offers.]"), {style: {typography: {fontSize: "1.2rem", lineHeight: "1.6"}, color: {text: c.muted}}}),
              buttons(ctaButtons(ctx), {style: {spacing: {margin: {top: S(30)}}}}),
            ], {width: "58%", verticalAlignment: "center"}),
            column([image(img(ctx, a.heroImage, "network"), a.heroAlt || "", {aspectRatio: "1", style: {border: {radius: ctx.radius.image}}})], {verticalAlignment: "center"}),
          ], {verticalAlignment: "center", style: {spacing: {blockGap: {left: S(60)}}}}),
        ]),
        group({align: "wide", style: {spacing: {padding: {top: S(60), bottom: S(40)}, blockGap: S(40)}}, layout: {type: "default"}}, [
          group({style: {border: {bottom: {color: c.accent, style: "solid", width: "2px"}}, spacing: {padding: {bottom: "12px"}}}, layout: {type: "flex", justifyContent: "space-between"}}, [
            heading(esc(a.latestHeading || "Latest news"), {level: 2, style: {typography: {fontSize: "1.6rem", fontWeight: "800", letterSpacing: "-0.01em"}}}),
          ]),
          postsQuery(1, {perPage: 6, grid: 3, paginate: true, empty: "News will appear here."}, card),
        ]),
        collage(ctx),
        highlightBand(ctx, false),
      ]);
    },
    footer(ctx) { return join([siteFooter(ctx, "color"), commonsFooter()]); },
  };

  /* 3. Landmark: a calm, centered home page with a grid of what you do.
        Modeled on hierotopoi.hcommons.org. */
  DESIGNS.landmark = {
    label: "Landmark", blog: false,
    blurb: "Calm and centered: a big name, a short welcome, and a grid of what you do.",
    header(ctx) {
      const {c} = ctx;
      return join([commonsBar(), group({
        style: {spacing: {padding: pad(S(30), S(50)), margin: {top: "0", bottom: "0"}}, color: {background: "#ffffff"}},
        layout: {type: "flex", flexWrap: "wrap", justifyContent: "space-between"},
      }, [
        group({style: {spacing: {blockGap: "12px"}}, layout: {type: "flex", flexWrap: "nowrap"}}, [
          selfClosing("site-logo", {width: 40, shouldSyncIcon: true}),
          siteTitle({size: "1.15rem", color: c.ink, weight: "800", tracking: "0.04em"}),
        ]),
        pageMenu({justify: "right", size: "1.1rem", gap: "36px", weight: "500", color: c.ink}),
      ])]);
    },
    home(ctx) {
      const {c, a} = ctx;
      const tiles = highlights(a).map((h, i) => group({style: {spacing: {blockGap: "12px"}}, layout: {type: "default"}}, [
        accentBar(c.accent),
        heading(esc(h.title), {level: 3, style: {typography: {fontSize: "1.3rem", fontWeight: "700", lineHeight: "1.25"}}}),
        paragraph(esc(h.text), {style: {color: {text: c.muted}, typography: {fontSize: "1rem", lineHeight: "1.6"}}}),
        h.url ? paragraph('<a href="' + escAttr(safeUrl(h.url)) + '">' + esc(h.linkText || "Learn more") + " →</a>") : "",
      ]));
      return join([
        group({align: "wide", style: {spacing: {padding: {top: S(70), bottom: S(60)}, blockGap: S(30)}}, layout: {type: "constrained", contentSize: "760px"}}, [
          image(img(ctx, a.logoImage, "contours"), "", {aspectRatio: "1", width: "160px", align: "center", style: {border: {radius: "999px"}}}),
          heading(esc(a.siteName || "[Your site name]"), {level: 1, textAlign: "center", style: {typography: {fontSize: "clamp(2.6rem, 6vw, 4.4rem)", fontWeight: "700", lineHeight: "1.02", letterSpacing: "-0.02em"}}}),
          paragraph(esc(a.tagline || "[One line that says what you study or do]"), {align: "center", style: {typography: {fontSize: "1.25rem", lineHeight: "1.5"}, color: {text: c.muted}}}),
          buttons(ctaButtons(ctx), {layout: {type: "flex", justifyContent: "center"}, style: {spacing: {margin: {top: S(30)}}}}),
        ]),
        photoCount(a) ? collage(ctx) : image(img(ctx, a.heroImage, "waves"), a.heroAlt || "", {aspectRatio: "21/9", align: "wide", style: {border: {radius: ctx.radius.image}}}),
        group({align: "wide", style: {spacing: {padding: {top: S(70), bottom: S(40)}, blockGap: S(30)}}, layout: {type: "constrained", contentSize: "720px"}}, [
          heading(esc(a.whatHeading || "What we do"), {level: 2, textAlign: "center", style: {typography: {fontSize: "clamp(1.8rem, 3vw, 2.4rem)", fontWeight: "700", letterSpacing: "-0.01em"}}}),
          paragraph(esc(a.intro || "[Two or three sentences about who you are and what this site offers.]"), {align: "center", style: {typography: {fontSize: "1.15rem", lineHeight: "1.65"}, color: {text: c.muted}}}),
        ]),
        group({align: "wide", style: {spacing: {padding: {bottom: S(70)}, blockGap: S(60)}}, layout: {type: "grid", columnCount: 3, minimumColumnWidth: "16rem"}}, tiles),
        contactBand(ctx, "tint"),
      ]);
    },
    footer(ctx) { return join([siteFooter(ctx, "light"), commonsFooter()]); },
  };

  /* 4. Bold: a big color welcome, then cards. Modeled on questhumanitiesatplay.hcommons.org. */
  DESIGNS.bold = {
    label: "Bold", blog: false,
    blurb: "A big welcome in your color, then cards that lead to your pages.",
    header(ctx) {
      const {c} = ctx;
      return join([commonsBar(), group({
        style: {spacing: {padding: pad(S(20), S(50)), margin: {top: "0", bottom: "0"}}, color: {background: "#ffffff"}},
        layout: {type: "flex", flexWrap: "wrap", justifyContent: "space-between"},
      }, [
        group({style: {spacing: {blockGap: "12px"}}, layout: {type: "flex", flexWrap: "nowrap"}}, [
          selfClosing("site-logo", {width: 52, shouldSyncIcon: true}),
          siteTitle({size: "1.3rem", color: c.deep, weight: "800"}),
        ]),
        group({style: {spacing: {padding: pad("12px", "28px")}, border: {radius: "999px", color: c.line, width: "1px"}, shadow: "0 6px 24px rgba(0,0,0,0.08)", color: {background: "#ffffff"}}, layout: {type: "flex", flexWrap: "nowrap"}},
          [pageMenu({justify: "right", size: "0.95rem", gap: "26px", weight: "700", color: c.deep})]),
      ])]);
    },
    home(ctx) {
      const {c, a} = ctx;
      const cards = highlights(a).map((h, i) => group({
        style: {spacing: {padding: pad(S(30), S(30)), blockGap: S(20)}, border: {radius: ctx.radius.card}, color: {background: c.tint}},
        layout: {type: "default"},
      }, [
        image(img(ctx, h.image, MOTIFS[i % MOTIFS.length]), "", {aspectRatio: "16/10", style: {border: {radius: ctx.radius.image}}}),
        heading(esc(h.title), {level: 3, style: {typography: {fontSize: "1.35rem", fontWeight: "800", lineHeight: "1.2"}, color: {text: c.deep}}}),
        paragraph(esc(h.text), {style: {color: {text: c.muted}, typography: {fontSize: "1rem", lineHeight: "1.6"}}}),
        h.url ? paragraph('<a href="' + escAttr(safeUrl(h.url)) + '">' + esc(h.linkText || "Learn more") + " ↗</a>", {style: {typography: {fontWeight: "700"}}}) : "",
      ]));
      return join([
        group({align: "full", style: {spacing: {padding: pad("clamp(80px, 12vw, 180px)", S(50)), margin: {top: "0"}},
          color: {gradient: "linear-gradient(135deg," + c.accent + " 0%," + c.deep + " 100%)", text: "#ffffff"}},
          layout: {type: "constrained", contentSize: "1180px"}}, [
          heading(esc(a.siteName || "[Your site name]"), {level: 1, style: {typography: {fontSize: "clamp(3rem, 8vw, 6.5rem)", fontWeight: "800", lineHeight: "0.95", letterSpacing: "-0.04em"}, color: {text: "#ffffff"}}}),
          paragraph(esc(a.tagline || "[One line that says what you study or do]"), {style: {typography: {fontSize: "clamp(1.2rem, 2vw, 1.6rem)", fontWeight: "600"}, color: {text: "#ffffff"}}}),
          buttons(ctaButtons(ctx, "light"), {style: {spacing: {margin: {top: S(40)}}}}),
        ]),
        group({align: "wide", style: {spacing: {padding: {top: S(70), bottom: S(50)}, blockGap: S(40)}}, layout: {type: "default"}}, [
          group({style: {spacing: {blockGap: S(30)}}, layout: {type: "grid", columnCount: 3, minimumColumnWidth: "16rem"}}, cards),
        ]),
        collage(ctx),
        aboutBand(ctx, "contours", true),
        contactBand(ctx, "color"),
      ]);
    },
    footer(ctx) { return join([siteFooter(ctx, "light"), commonsFooter()]); },
  };

  /* ---------- bands shared by several designs ---------- */
  function aboutBand(ctx, motif, plain) {
    const {c, a} = ctx;
    return group({align: "full", style: {spacing: {padding: pad(S(70), S(50), S(70)), margin: {top: "0"}}, color: {background: plain ? "#ffffff" : c.tint}}, layout: {type: "constrained", contentSize: "1180px"}}, [
      columns([
        column([image(img(ctx, a.aboutImage, motif), a.aboutAlt || "", {aspectRatio: "4/3", style: {border: {radius: ctx.radius.image}}})], {width: "45%", verticalAlignment: "center"}),
        column([
          heading(esc(a.aboutHeading || ("About " + (a.siteName || "us"))), {level: 2, style: {typography: {fontSize: "clamp(1.8rem, 3vw, 2.4rem)", fontWeight: "800", letterSpacing: "-0.02em", lineHeight: "1.1"}}}),
          paragraph(esc(a.intro || "[Two or three sentences about who you are and what this site offers.]"), {style: {typography: {fontSize: "1.15rem", lineHeight: "1.65"}, color: {text: c.muted}}}),
          buttons(ctaButtons(ctx), {style: {spacing: {margin: {top: S(30)}}}}),
        ], {verticalAlignment: "center"}),
      ], {verticalAlignment: "center", style: {spacing: {blockGap: {left: S(60)}}}}),
    ]);
  }
  function highlightBand(ctx) {
    const {c, a} = ctx;
    const tiles = highlights(a).map((h) => group({style: {spacing: {padding: pad(S(30), S(30)), blockGap: "10px"}, border: {radius: ctx.radius.card}, color: {background: "#ffffff"}}, layout: {type: "default"}}, [
      heading(esc(h.title), {level: 3, style: {typography: {fontSize: "1.2rem", fontWeight: "800"}, color: {text: c.deep}}}),
      paragraph(esc(h.text), {style: {color: {text: c.muted}, typography: {fontSize: "1rem", lineHeight: "1.6"}}}),
      h.url ? paragraph('<a href="' + escAttr(safeUrl(h.url)) + '">' + esc(h.linkText || "Learn more") + " →</a>") : "",
    ]));
    return group({align: "full", style: {spacing: {padding: pad(S(70), S(50), S(70)), margin: {top: "0"}}, color: {background: c.tint}}, layout: {type: "constrained", contentSize: "1180px"}}, [
      heading(esc(a.whatHeading || "What we do"), {level: 2, style: {typography: {fontSize: "1.6rem", fontWeight: "800"}}}),
      group({style: {spacing: {blockGap: S(30)}}, layout: {type: "grid", columnCount: 3, minimumColumnWidth: "16rem"}}, tiles),
    ]);
  }
  /* Photo collage: a mosaic on a four-column grid. Each layout lists [columns, rows] per photo. */
  const MOSAICS = {
    4: [[2, 2], [1, 1], [1, 1], [2, 1]],
    6: [[2, 1], [1, 1], [1, 1], [1, 1], [1, 1], [2, 1]],
    8: [[2, 2], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [2, 1], [1, 1]],
    10: [[2, 2], [1, 1], [1, 1], [1, 1], [1, 1], [1, 1], [2, 1], [1, 1], [2, 1], [2, 1]],
  };
  const COLLAGE_MOTIFS = ["contours", "cells", "waves", "network", "tiles"];
  function photoCount(a) {
    const n = parseInt(a.photoCount, 10);
    return MOSAICS[n] ? n : 0;
  }
  function collage(ctx, opts) {
    const {c, a} = ctx;
    const n = photoCount(a);
    if (!n) return "";
    const photos = a.photos || [];
    const cells = MOSAICS[n].map(([cols, rows], i) => {
      const p = photos[i] || {};
      const own = safeUrl(p.url);
      const src = own && /^https?:/i.test(own) ? own : ph(ctx, COLLAGE_MOTIFS[(i + (ctx.family.length % 5)) % 5]);
      // Each cell is 4:3; a cell two columns wide or two rows tall keeps that shape per column and row.
      const [w, h] = [cols * 4, rows * 3];
      const g = (x, y) => (y ? g(y, x % y) : x);
      const d = g(w, h);
      const attrs = {aspectRatio: (w / d) + "/" + (h / d), style: {border: {radius: "8px"}, layout: {columnSpan: cols, rowSpan: rows}}};
      return image(src, src === own ? (p.alt || "") : "", attrs);
    });
    return group({align: opts && opts.align || "wide", style: {spacing: {padding: {top: S(60), bottom: S(60)}, blockGap: S(30)}}, layout: {type: "default"}}, [
      a.photosHeading ? heading(esc(a.photosHeading), {level: 2, style: {typography: {fontSize: "clamp(1.6rem, 3vw, 2.2rem)", fontWeight: "800", letterSpacing: "-0.01em"}}}) : "",
      group({style: {spacing: {blockGap: "10px"}}, layout: {type: "grid", columnCount: 4, minimumColumnWidth: "10rem"}}, cells),
    ]);
  }

  function contactBand(ctx, variant) {
    const {c, a} = ctx;
    const dark = variant === "color";
    const email = a.email ? [{text: "Email " + a.email, url: a.email, bg: dark ? "#ffffff" : c.accent, color: dark ? c.deep : "#ffffff", radius: ctx.radius.button}] : [];
    return group({align: "full", style: {spacing: {padding: pad(S(70), S(50), S(70)), margin: {top: "0"}}, color: dark ? {background: c.deep, text: "#ffffff"} : {background: c.tint}}, layout: {type: "constrained", contentSize: "760px"}}, [
      heading(esc(a.contactHeading || "Get in touch"), {level: 2, textAlign: "center", style: {typography: {fontSize: "clamp(1.8rem, 3vw, 2.4rem)", fontWeight: "800"}}}),
      a.contactText ? paragraph(esc(a.contactText), {align: "center", style: {typography: {fontSize: "1.15rem"}}}) : "",
      buttons(email, {layout: {type: "flex", justifyContent: "center"}}),
    ]);
  }

  /* ---------- preview ---------- */
  /** ASCII-only JSON, so the preview link survives base64 in any browser. */
  const asciiJson = (v) => JSON.stringify(v).replace(/[\u007f-\uffff]/g, (ch) => "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0"));
  function b64(str) {
    if (typeof btoa === "function") return btoa(str);
    return Buffer.from(str, "binary").toString("base64");
  }
  /** Raw DEFLATE, as a binary string: the browser's CompressionStream, or Node's zlib in the tests. */
  async function deflateRaw(text) {
    if (typeof CompressionStream === "function") {
      const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw"));
      const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
      let out = "";
      for (let i = 0; i < bytes.length; i += 8192) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
      return out;
    }
    return require("zlib").deflateRawSync(Buffer.from(text, "binary")).toString("binary");
  }
  /**
   * A link that opens a throwaway WordPress site (WordPress Playground) with this site's
   * header, footer, home page, and templates, plus sample pages and posts to show them off.
   */
  async function previewUrl(out, answers) {
    const a = answers || {};
    // The site's code is compressed so the link stays short enough for every browser.
    const data = b64(await deflateRaw(asciiJson({out, name: a.siteName || "Your site", blog: !!(DESIGNS[a.design] || {}).blog})));
    const php = "<?php require '/wordpress/wp-load.php';\n" +
      "$d=json_decode(gzinflate(base64_decode('" + data + "')),true); $o=$d['out'];\n" +
      "function sb_save($type,$slug,$content,$area=null){ $q=get_posts(['post_type'=>$type,'name'=>$slug,'post_status'=>'any','numberposts'=>1]);\n" +
      " $arr=['post_type'=>$type,'post_name'=>$slug,'post_title'=>ucfirst($slug),'post_status'=>'publish','post_content'=>wp_slash($content)];\n" +
      " if($q){$arr['ID']=$q[0]->ID; wp_update_post($arr);} else { $id=wp_insert_post($arr); wp_set_post_terms($id,[get_stylesheet()],'wp_theme'); if($area) wp_set_post_terms($id,[$area],'wp_template_part_area'); } }\n" +
      "sb_save('wp_template_part','header',$o['header'],'header'); sb_save('wp_template_part','footer',$o['footer'],'footer');\n" +
      "sb_save('wp_template','page',$o['page']); if(isset($o['single'])) sb_save('wp_template','single',$o['single']);\n" +
      "foreach(get_posts(['post_type'=>['post','page'],'numberposts'=>-1,'post_status'=>'any']) as $p) wp_delete_post($p->ID,true);\n" +
      "$text='<!-- wp:paragraph --><p>This is sample text, so you can see how your pages will look. Your own words go here.</p><!-- /wp:paragraph -->';\n" +
      "$home=wp_insert_post(['post_title'=>'Home','post_type'=>'page','post_status'=>'publish','menu_order'=>0,'post_content'=>wp_slash($o['home']),'page_template'=>'page-no-title']);\n" +
      "if($o['pages']) foreach($o['pages'] as $p) wp_insert_post(['post_title'=>$p['title'],'post_name'=>$p['slug'],'post_type'=>'page','post_status'=>'publish','menu_order'=>$p['order'],'post_content'=>wp_slash($p['code'])]);\n" +
      "else foreach(['About','Research','People','Contact'] as $i=>$t) wp_insert_post(['post_title'=>$t,'post_type'=>'page','post_status'=>'publish','menu_order'=>$i+1,'post_content'=>$text]);\n" +
      "if($d['blog']) foreach(['A sample post: field notes','A sample post: a new paper','A sample post: welcome, new members','A sample post: workshop recap','A sample post: data release','A sample post: seminar series','A sample post: looking back'] as $i=>$t) wp_insert_post(['post_title'=>$t,'post_status'=>'publish','post_content'=>$text,'post_date'=>date('Y-m-d H:i:s',time()-($i+1)*259200)]);\n" +
      "update_option('show_on_front','page'); update_option('page_on_front',$home); update_option('blogname',$d['name']); update_option('blogdescription','');";
    const blueprint = {landingPage: "/", preferredVersions: {wp: "7.0", php: "8.3"}, steps: [{step: "runPHP", code: php}]};
    return "https://playground.wordpress.net/#" + b64(asciiJson(blueprint));
  }


  /* ================= other pages ================= */
  /* Each page type makes the body of one page. The page layout (template) adds the header,
     the featured image, the title, and the footer around it. Bracketed text is for the owner
     to replace in WordPress. */
  function slugOf(title) {
    return String(title || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "page";
  }
  const smallCaps = (color) => ({typography: {fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.1em", fontWeight: "700"}, color: {text: color}});
  const h2 = (text) => heading(text, {level: 2, style: {typography: {fontSize: "clamp(1.5rem, 2.6vw, 2rem)", fontWeight: "800", letterSpacing: "-0.01em"}}});
  const h3 = (text, color) => heading(text, {level: 3, style: Object.assign({typography: {fontSize: "1.25rem", fontWeight: "800", lineHeight: "1.25"}}, color ? {color: {text: color}} : {})});
  const body = (ctx, text) => paragraph(text, {style: {color: {text: ctx.c.muted}, typography: {fontSize: "1rem", lineHeight: "1.65"}}});
  const linkLine = (text, url) => paragraph('<a href="' + escAttr(safeUrl(url) || "#") + '">' + esc(text) + " →</a>", {style: {typography: {fontWeight: "700"}}});
  function lead(ctx, page) {
    return paragraph(esc(page.desc || page.blurb), {style: {typography: {fontSize: "clamp(1.15rem, 1.6vw, 1.35rem)", lineHeight: "1.6"}, color: {text: ctx.c.ink}}});
  }
  const wideSection = (inner, extra) => group(Object.assign({align: "wide", style: {spacing: {padding: {top: S(50), bottom: S(30)}, blockGap: S(30)}}, layout: {type: "default"}}, extra || {}), inner);
  const grid3 = (items, min) => group({style: {spacing: {blockGap: S(30)}}, layout: {type: "grid", columnCount: 3, minimumColumnWidth: min || "16rem"}}, items);
  function tintCard(ctx, inner) {
    return group({style: {spacing: {padding: pad(S(30), S(30)), blockGap: "12px"}, border: {radius: ctx.radius.card}, color: {background: ctx.c.tint}}, layout: {type: "default"}}, inner);
  }
  function ctaBand(ctx, title, text, btn) {
    const {c} = ctx;
    return group({align: "wide", style: {spacing: {padding: pad(S(50), S(50)), margin: {top: S(50)}, blockGap: S(20)}, border: {radius: ctx.radius.card}, color: {background: c.deep, text: "#ffffff"}, elements: {link: {color: {text: "#ffffff"}}}}, layout: {type: "constrained", contentSize: "680px"}}, [
      heading(title, {level: 2, textAlign: "center", style: {typography: {fontSize: "clamp(1.5rem, 2.6vw, 2rem)", fontWeight: "800"}, color: {text: "#ffffff"}}}),
      text ? paragraph(text, {align: "center", style: {typography: {fontSize: "1.1rem"}}}) : "",
      btn ? buttons([{text: btn.text, url: btn.url, bg: "#ffffff", color: c.deep, radius: ctx.radius.button}], {layout: {type: "flex", justifyContent: "center"}}) : "",
    ]);
  }
  const contactUrl = (ctx) => (ctx.a.email ? safeUrl(ctx.a.email) : (ctx.pageUrl("contact") || "/contact/"));

  const PAGES = {
    about: {title: "About", blurb: "Who we are, why we do this work, and how we work together.",
      make(ctx, page) {
        const {a} = ctx;
        return join([
          lead(ctx, page),
          wideSection([columns([
            column([image(ph(ctx, "contours"), "", {aspectRatio: "4/3", style: {border: {radius: ctx.radius.image}}})], {width: "45%"}),
            column([h2("[Our story]"), body(ctx, "[How the group started, what question brought you together, and what you hope to change.]"),
              body(ctx, "[Who you work with: communities, schools, museums, agencies, other researchers.]")], {verticalAlignment: "center"}),
          ], {verticalAlignment: "center", style: {spacing: {blockGap: {left: S(50)}}}})]),
          wideSection([h2("[What guides our work]"), grid3(["[Value one]", "[Value two]", "[Value three]"].map((t) => tintCard(ctx, [h3(t, ctx.c.deep), body(ctx, "[A sentence about what this means in practice.]")])))]),
          ctaBand(ctx, "Work with us", "[Who should get in touch, and why.]", {text: "Get in touch", url: contactUrl(ctx)}),
        ]);
      }},
    people: {title: "People", blurb: "The people behind our work: faculty, staff, students, and partners.", count: 6,
      make(ctx, page) {
        const n = Math.max(1, Math.min(24, parseInt(page.count, 10) || 6));
        const motifs = ["cells", "contours", "network", "waves", "tiles"];
        const cards = Array.from({length: n}, (_, i) => group({style: {spacing: {blockGap: "8px"}}, layout: {type: "flex", orientation: "vertical", justifyContent: "center"}}, [
          image(ph(ctx, motifs[i % 5]), "", {aspectRatio: "1", width: "160px", align: "center", style: {border: {radius: "999px"}}}),
          heading("[Name]", {level: 3, textAlign: "center", style: {typography: {fontSize: "1.2rem", fontWeight: "800"}}}),
          paragraph(i === 0 ? "[Director]" : "[Role]", {align: "center", style: smallCaps(ctx.c.accent)}),
          paragraph("[One or two sentences about their work and interests.]", {align: "center", style: {color: {text: ctx.c.muted}, typography: {fontSize: "0.95rem"}}}),
          paragraph('<a href="https://stemedplus.profile.hcommons.org/members/">STEMEd+ profile</a>', {align: "center", style: {typography: {fontSize: "0.95rem", fontWeight: "700"}}}),
        ]));
        return join([
          lead(ctx, page),
          wideSection([group({style: {spacing: {blockGap: S(50)}}, layout: {type: "grid", columnCount: 3, minimumColumnWidth: "14rem"}}, cards)]),
          ctaBand(ctx, "Join us", "[Who you are looking for: students, postdocs, collaborators.]", {text: ctx.pageUrl("join-us") ? "Opportunities" : "Get in touch", url: ctx.pageUrl("join-us") || contactUrl(ctx)}),
        ]);
      }},
    research: {title: "Research", blurb: "The questions we ask, the projects we run, and what we are learning.",
      make(ctx, page) {
        const areas = ["[Project or theme one]", "[Project or theme two]", "[Project or theme three]"];
        const motifs = ["network", "waves", "cells"];
        return join([
          lead(ctx, page),
          ...areas.map((t, i) => wideSection([columns([
            column([image(ph(ctx, motifs[i]), "", {aspectRatio: "4/3", style: {border: {radius: ctx.radius.image}}})], {width: "45%"}),
            column([paragraph("[Funded by … / years]", {style: smallCaps(ctx.c.accent)}), h2(t),
              body(ctx, "[The question, who you work with, and what you have found so far. Two to four sentences.]"),
              linkLine("Papers and data in the STEMEd+ Library", "https://works.hcommons.org/collections/stemedplus/")], {verticalAlignment: "center"}),
          ].map((col, k, arr) => (i % 2 ? arr[1 - k] : col)), {verticalAlignment: "center", style: {spacing: {blockGap: {left: S(50)}}}})])),
        ]);
      }},
    publications: {title: "Publications", blurb: "Our papers, presentations, data, and other work, with links to read them.", count: 5,
      make(ctx, page) {
        const n = Math.max(1, Math.min(30, parseInt(page.count, 10) || 5));
        const items = Array.from({length: n}, () => group({style: {spacing: {padding: {left: S(20), top: "4px", bottom: "4px"}, blockGap: "6px"}, border: {left: {color: ctx.c.accent, style: "solid", width: "3px"}}}, layout: {type: "default"}}, [
          paragraph("[Authors] ([Year]). <strong>[Title of the work]</strong>. <em>[Journal or venue]</em>.", {style: {typography: {fontSize: "1rem", lineHeight: "1.6"}}}),
          paragraph('<a href="https://works.hcommons.org/collections/stemedplus/">[Read it: DOI or STEMEd+ Library link]</a>', {style: {typography: {fontSize: "0.95rem"}}}),
        ]));
        return join([
          lead(ctx, page),
          wideSection([h2("[Recent work]"), group({style: {spacing: {blockGap: S(30)}}, layout: {type: "default"}}, items)], {layout: {type: "constrained", contentSize: "820px"}}),
          ctaBand(ctx, "Everything in one place", "Deposit your work in the STEMEd+ Library to give it a lasting DOI, then link your collection here.", {text: "Open the STEMEd+ Library", url: "https://works.hcommons.org/collections/stemedplus/"}),
        ]);
      }},
    teaching: {title: "Teaching", blurb: "Courses, teaching materials, and ways we support learners.",
      make(ctx, page) { return cardsPage(ctx, page, "[Course or material]", "[Who it is for and what learners do. One or two sentences.]", "Syllabus or materials"); }},
    resources: {title: "Resources", blurb: "Tools, guides, data, and materials others can use.",
      make(ctx, page) {
        return join([
          cardsPage(ctx, page, "[Resource name]", "[What it is and how someone could use it.]", "Open the resource"),
          wideSection([body(ctx, 'Made a free simulation, lab, or data tool? <a href="https://stemedplus.github.io/stemed-digital-tools/#add">Suggest it for STEMEd+ Digital Tools</a>. Deposit guides and materials in the <a href="https://stemedplus.github.io/stemed-start-here/add-a-work/">STEMEd+ Library</a> to give them a lasting DOI.')], {layout: {type: "constrained", contentSize: "820px"}}),
        ]);
      }},
    events: {title: "Events", blurb: "Talks, workshops, and gatherings, and how to join them.", count: 3,
      make(ctx, page) {
        const n = Math.max(1, Math.min(20, parseInt(page.count, 10) || 3));
        const rows = Array.from({length: n}, () => group({style: {spacing: {padding: pad(S(20), S(20)), blockGap: S(30)}, border: {radius: ctx.radius.card, color: ctx.c.line, width: "1px"}}, layout: {type: "flex", flexWrap: "nowrap", verticalAlignment: "center"}}, [
          group({style: {layout: {selfStretch: "fixed", flexSize: "96px"}, spacing: {padding: pad("14px", "8px"), blockGap: "0"}, border: {radius: "12px"}, color: {background: ctx.c.accent, text: "#ffffff"}}, layout: {type: "flex", orientation: "vertical", justifyContent: "center"}}, [
            paragraph("[MON]", {align: "center", style: {typography: {fontSize: "0.8rem", fontWeight: "700", letterSpacing: "0.1em"}}}),
            paragraph("[12]", {align: "center", style: {typography: {fontSize: "2rem", fontWeight: "800", lineHeight: "1"}}}),
          ]),
          group({style: {spacing: {blockGap: "6px"}}, layout: {type: "default"}}, [
            h3("[Event title]"),
            paragraph("[Time] · [Place or online]", {style: {color: {text: ctx.c.muted}, typography: {fontSize: "0.95rem"}}}),
            paragraph('<a href="#">[Register or learn more]</a>', {style: {typography: {fontSize: "0.95rem", fontWeight: "700"}}}),
          ]),
        ]));
        return join([
          lead(ctx, page),
          wideSection([h2("Upcoming"), group({style: {spacing: {blockGap: S(20)}}, layout: {type: "default"}}, rows)], {layout: {type: "constrained", contentSize: "820px"}}),
          wideSection([h2("Past events"), body(ctx, "[Links to recordings, slides, or notes. Recordings and slides can go in the STEMEd+ Library.]")], {layout: {type: "constrained", contentSize: "820px"}}),
          ctaBand(ctx, "Share your talks with STEMEd+", "List your seminars, webinars, and graduate defenses on STEMEd+ Talks & Seminars, where people across STEMEd+ find them and add them to their calendars. Recordings can go in the STEMEd+ Library with a DOI.", {text: "Share a talk", url: "https://stemedplus.github.io/stemed-start-here/send-us/?topic=talk"}),
        ]);
      }},
    "join-us": {title: "Join Us", blurb: "Openings for students, postdocs, and collaborators, and how to get involved.",
      make(ctx, page) {
        const roles = [["Prospective students", "[What students do here, and how to apply.]"], ["Postdocs and staff", "[Current openings, or how to ask about future ones.]"], ["Collaborators and partners", "[The kinds of partnerships you welcome.]"]];
        return join([
          lead(ctx, page),
          wideSection([grid3(roles.map(([t, d], i) => tintCard(ctx, [image(ph(ctx, ["tiles", "cells", "network"][i]), "", {aspectRatio: "16/10", style: {border: {radius: ctx.radius.image}}}), h3(t, ctx.c.deep), body(ctx, d)])))]),
          wideSection([body(ctx, 'Have an opening? <a href="https://stemedplus.github.io/stemed-jobs/#add">Post it on STEMEd+ Jobs</a>, and <a href="https://stemedplus.github.io/stem-ed-research-programs/#add">add your graduate program</a>, so people across STEMEd+ can find them.')], {layout: {type: "constrained", contentSize: "820px"}}),
          ctaBand(ctx, "Interested?", "[What to send: a short note about your interests, a CV, or a question.]", {text: "Get in touch", url: contactUrl(ctx)}),
        ]);
      }},
    contact: {title: "Contact", blurb: "How to reach us, and where to find us.",
      make(ctx, page) {
        const {a} = ctx;
        const col = (label, html) => column([paragraph(label, {style: smallCaps(ctx.c.muted)}), paragraph(html, {style: {typography: {fontSize: "1.1rem", lineHeight: "1.6"}}})]);
        return join([
          lead(ctx, page),
          wideSection([columns([
            col("Email", a.email ? '<a href="' + escAttr(safeUrl(a.email)) + '">' + esc(a.email) + "</a>" : "[your email]"),
            col("Where we are", a.address ? esc(a.address) : "[building, campus, city]"),
            col("On STEMEd+", '<a href="https://stemedplus.org/stemed-groups/">[Our STEMEd+ group]</a>'),
          ], {style: {spacing: {blockGap: {left: S(50)}}}})]),
          wideSection([image(ph(ctx, "contours"), "", {aspectRatio: "21/9", style: {border: {radius: ctx.radius.image}}})]),
        ]);
      }},
  };
  function cardsPage(ctx, page, title, text, linkText) {
    const motifs = ["cells", "waves", "network", "tiles", "contours", "cells"];
    const cards = motifs.map((m) => tintCard(ctx, [image(ph(ctx, m), "", {aspectRatio: "16/10", style: {border: {radius: ctx.radius.image}}}), h3(title, ctx.c.deep), body(ctx, text), paragraph('<a href="#">' + esc(linkText) + " →</a>", {style: {typography: {fontWeight: "700"}}})]));
    return join([lead(ctx, page), wideSection([grid3(cards)])]);
  }

  /* ---------- public ---------- */
  function build(answers, options) {
    const a = Object.assign({}, answers || {});
    const design = DESIGNS[a.design] || DESIGNS.journal;
    const c = colors(a.color || "#014704");
    const ctx = {
      a, c, design,
      family: family(c.accent),
      placeholderBase: (options && options.placeholderBase) || BASE + "build/placeholders/",
      radius: {image: "10px", card: "16px", button: "999px"},
    };
    const chosen = (a.pages || []).filter((p) => p && PAGES[p.id]).map((p) => {
      const title = String(p.title || PAGES[p.id].title).trim() || PAGES[p.id].title;
      return Object.assign({}, p, {title, slug: slugOf(title), blurb: PAGES[p.id].blurb});
    });
    ctx.pageUrl = (id) => { const p = chosen.find((x) => x.id === id); return p ? "/" + p.slug + "/" : ""; };
    const out = {
      header: design.header(ctx),
      footer: design.footer(ctx),
      home: design.home(ctx),
      page: pageTemplate(ctx, a.design === "landmark"),
    };
    if (design.blog) out.single = singleTemplate(ctx);
    out.pages = chosen.map((p, i) => ({id: p.id, title: p.title, slug: p.slug, order: i + 1, code: PAGES[p.id].make(ctx, p)}));
    return out;
  }

  // The STEMEd+ Commons credit line and site map: the same on every site. Edit with care.
  const COMMONS_FOOTER = "<!-- wp:group {\"style\":{\"spacing\":{\"padding\":{\"top\":\"var:preset|spacing|30\",\"bottom\":\"var:preset|spacing|30\",\"left\":\"var:preset|spacing|30\",\"right\":\"var:preset|spacing|30\"}},\"color\":{\"background\":\"#f4f6f4\",\"text\":\"#4a564a\"}},\"layout\":{\"type\":\"constrained\",\"contentSize\":\"900px\"}} -->\n<div class=\"wp-block-group has-text-color has-background\" style=\"color:#4a564a;background-color:#f4f6f4;padding-top:var(--wp--preset--spacing--30);padding-right:var(--wp--preset--spacing--30);padding-bottom:var(--wp--preset--spacing--30);padding-left:var(--wp--preset--spacing--30)\"><!-- wp:paragraph {\"align\":\"center\",\"style\":{\"typography\":{\"fontSize\":\"13px\"}}} -->\n<p class=\"has-text-align-center\" style=\"font-size:13px\">This site is part of <a href=\"https://stemedplus.org/\">STEMEd+ Commons</a>, a Commons within <a href=\"https://hcommons.org/\">Knowledge Commons</a>. STEMEd+ Commons brings together teachers, researchers, and learning professionals from every field to share work, find each other, and build what comes next. This material is based upon work supported by the National Science Foundation under grants <a href=\"https://www.nsf.gov/awardsearch/show-award/?AWD_ID=2226271\">OAC-2226271</a>, <a href=\"https://www.nsf.gov/awardsearch/show-award/?AWD_ID=2321946\">DRL-2321946</a>, <a href=\"https://www.nsf.gov/awardsearch/show-award/?AWD_ID=2531819\">OAC-2531819</a> and by Michigan State University through the <a href=\"https://research.msu.edu/find-funding/msu-funding-opportunities/jenison-support\">Jenison Fund</a>.</p>\n<!-- /wp:paragraph --></div>\n<!-- /wp:group -->\n\n<!-- wp:group {\"style\":{\"spacing\":{\"padding\":{\"top\":\"var:preset|spacing|30\",\"bottom\":\"var:preset|spacing|40\",\"left\":\"var:preset|spacing|30\",\"right\":\"var:preset|spacing|30\"},\"margin\":{\"top\":\"0\",\"bottom\":\"0\"}},\"border\":{\"top\":{\"color\":\"#e3e6e3\",\"style\":\"solid\",\"width\":\"1px\"}},\"color\":{\"background\":\"#f4f6f4\",\"text\":\"#4a564a\"}},\"fontFamily\":\"manrope\",\"layout\":{\"type\":\"constrained\"}} -->\n<div class=\"wp-block-group has-text-color has-background has-manrope-font-family\" style=\"border-top-color:#e3e6e3;border-top-style:solid;border-top-width:1px;color:#4a564a;background-color:#f4f6f4;margin-top:0;margin-bottom:0;padding-top:var(--wp--preset--spacing--30);padding-right:var(--wp--preset--spacing--30);padding-bottom:var(--wp--preset--spacing--40);padding-left:var(--wp--preset--spacing--30)\"><!-- wp:columns {\"align\":\"wide\",\"style\":{\"spacing\":{\"blockGap\":{\"left\":\"var:preset|spacing|40\"}}}} -->\n<div class=\"wp-block-columns alignwide\"><!-- wp:column -->\n<div class=\"wp-block-column\"><!-- wp:image {\"width\":\"110px\",\"sizeSlug\":\"full\",\"linkDestination\":\"custom\"} -->\n<figure class=\"wp-block-image size-full is-resized\"><a href=\"https://stemedplus.org/\"><img src=\"https://stemedplus.github.io/stemed-start-here/stemedplus-commons-logo.png\" alt=\"STEMEd+ Commons\" style=\"width:110px\"/></a></figure>\n<!-- /wp:image -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"Why STEMEd+?\", \"url\": \"https://stemedplus.github.io/stemed-start-here/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Join STEMEd+\", \"url\": \"https://stemedplus.org/join-stemed/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation --></div>\n<!-- /wp:column -->\n\n<!-- wp:column -->\n<div class=\"wp-block-column\"><!-- wp:heading {\"level\":3,\"style\":{\"typography\":{\"fontSize\":\"16px\",\"fontWeight\":\"800\",\"textTransform\":\"uppercase\",\"letterSpacing\":\"0.08em\"},\"color\":{\"text\":\"#0f1a0f\"},\"spacing\":{\"margin\":{\"top\":\"0\",\"bottom\":\"4px\"}}}} -->\n<h3 class=\"wp-block-heading has-text-color\" style=\"color:#0f1a0f;margin-top:0;margin-bottom:4px;font-size:16px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase\">Find</h3>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">Careers &amp; Learning</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"Jobs\", \"url\": \"https://stemedplus.github.io/stemed-jobs/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Graduate Programs\", \"url\": \"https://stemedplus.github.io/stem-ed-research-programs/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Professional Development\", \"url\": \"https://stemedplus.github.io/stemed-professional-development/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Where to Publish\", \"url\": \"https://stemedplus.github.io/STEMEd-Digest/publish.html\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation -->\n\n<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">Research &amp; Funding</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"Funding\", \"url\": \"https://stemedplus.github.io/stemed-funding/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Funded Projects\", \"url\": \"https://stemedplus.github.io/stemed-funded-projects/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Awards\", \"url\": \"https://stemedplus.github.io/stemed-awards/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Digest\", \"url\": \"https://stemedplus.github.io/STEMEd-Digest/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Conferences\", \"url\": \"https://stemedplus.github.io/stemed-conferences/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Talks & Seminars\", \"url\": \"https://stemedplus.github.io/stemed-talks/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Deadlines\", \"url\": \"https://stemedplus.github.io/stemed-deadlines/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation -->\n\n<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">People &amp; Communities</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"STEMEd+ People to Meet\", \"url\": \"https://stemedplus.github.io/stemed-collaborators/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"STEMEd+ Lists to Join\", \"url\": \"https://stemedplus.github.io/stemed-lists/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"STEMEd+ Sites to Explore\", \"url\": \"https://stemedplus.github.io/stemed-start-here/sites/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation -->\n\n<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">Library</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"STEMEd+ Library\", \"url\": \"https://works.hcommons.org/collections/stemedplus/records?q=&l=list&p=1&s=10&sort=newest\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"HuMeta Library\", \"url\": \"https://stemedplus.github.io/humeta-library/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Digital Tools\", \"url\": \"https://stemedplus.github.io/stemed-digital-tools/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation --></div>\n<!-- /wp:column -->\n\n<!-- wp:column -->\n<div class=\"wp-block-column\"><!-- wp:heading {\"level\":3,\"style\":{\"typography\":{\"fontSize\":\"16px\",\"fontWeight\":\"800\",\"textTransform\":\"uppercase\",\"letterSpacing\":\"0.08em\"},\"color\":{\"text\":\"#0f1a0f\"},\"spacing\":{\"margin\":{\"top\":\"0\",\"bottom\":\"4px\"}}}} -->\n<h3 class=\"wp-block-heading has-text-color\" style=\"color:#0f1a0f;margin-top:0;margin-bottom:4px;font-size:16px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase\">Build</h3>\n<!-- /wp:heading -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"Describe Your Study with HuMeta\", \"url\": \"https://stemedplus.org/humeta/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Set Up Your STEMEd+ Profile\", \"url\": \"https://stemedplus.github.io/stemed-start-here/profile-helper/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Create a STEMEd+ Site\", \"url\": \"https://stemedplus.github.io/stemed-start-here/build/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Create a STEMEd+ List\", \"url\": \"https://stemedplus.github.io/stemed-start-here/group-builder/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Request a STEMEd+ Collection\", \"url\": \"https://stemedplus.github.io/stemed-start-here/send-us/?topic=collection\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation --></div>\n<!-- /wp:column -->\n\n<!-- wp:column -->\n<div class=\"wp-block-column\"><!-- wp:heading {\"level\":3,\"style\":{\"typography\":{\"fontSize\":\"16px\",\"fontWeight\":\"800\",\"textTransform\":\"uppercase\",\"letterSpacing\":\"0.08em\"},\"color\":{\"text\":\"#0f1a0f\"},\"spacing\":{\"margin\":{\"top\":\"0\",\"bottom\":\"4px\"}}}} -->\n<h3 class=\"wp-block-heading has-text-color\" style=\"color:#0f1a0f;margin-top:0;margin-bottom:4px;font-size:16px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase\">Share</h3>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">Your Work</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"Register Your Study\", \"url\": \"https://stemedplus.org/humeta/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Add a Work to the STEMEd+ Library\", \"url\": \"https://stemedplus.github.io/stemed-start-here/add-a-work/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Share Your Talk\", \"url\": \"https://stemedplus.github.io/stemed-start-here/send-us/?topic=talk\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation -->\n\n<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">Opportunities</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"Post a Job\", \"url\": \"https://stemedplus.github.io/stemed-jobs/#add\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Share a Funding Opportunity\", \"url\": \"https://stemedplus.github.io/stemed-funding/#add\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Add a Conference\", \"url\": \"https://stemedplus.github.io/stemed-conferences/#add\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Add a Professional Development Program\", \"url\": \"https://stemedplus.github.io/stemed-professional-development/#add\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Add a Graduate Program\", \"url\": \"https://stemedplus.github.io/stem-ed-research-programs/#add\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Suggest a Journal\", \"url\": \"https://stemedplus.github.io/STEMEd-Digest/publish.html#add\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Suggest a Digital Tool\", \"url\": \"https://stemedplus.github.io/stemed-digital-tools/#add\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Suggest a Federal Program\", \"url\": \"https://stemedplus.github.io/stemed-funded-projects/#add\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation --></div>\n<!-- /wp:column -->\n\n<!-- wp:column -->\n<div class=\"wp-block-column\"><!-- wp:heading {\"level\":3,\"style\":{\"typography\":{\"fontSize\":\"16px\",\"fontWeight\":\"800\",\"textTransform\":\"uppercase\",\"letterSpacing\":\"0.08em\"},\"color\":{\"text\":\"#0f1a0f\"},\"spacing\":{\"margin\":{\"top\":\"0\",\"bottom\":\"4px\"}}}} -->\n<h3 class=\"wp-block-heading has-text-color\" style=\"color:#0f1a0f;margin-top:0;margin-bottom:4px;font-size:16px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase\">About</h3>\n<!-- /wp:heading -->\n\n<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">Who We Are</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"About STEMEd+\", \"url\": \"https://stemedplus.org/about/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Vision & Research\", \"url\": \"https://stemedplus.org/vision-research/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"HuMeta\", \"url\": \"https://stemedplus.org/humeta/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Governance\", \"url\": \"https://stemedplus.org/governance/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Partner with Us\", \"url\": \"https://stemedplus.org/collaborate/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Open by Design\", \"url\": \"https://stemedplus.github.io/stemed-start-here/open/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation -->\n\n<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">Get Help</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"Not Sure Where to Start?\", \"url\": \"https://stemedplus.github.io/stemed-start-here/doors/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"FAQ\", \"url\": \"https://stemedplus.org/stemed-commons-frequently-asked-questions/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Help & Support\", \"url\": \"https://support.hcommons.org/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"What to Send Us\", \"url\": \"https://stemedplus.github.io/stemed-start-here/send-us/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Contact Us\", \"url\": \"https://stemedplus.org/contact-us/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation -->\n\n<!-- wp:paragraph {\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"700\"},\"color\":{\"text\":\"#014704\"},\"spacing\":{\"margin\":{\"top\":\"14px\",\"bottom\":\"6px\"}}}} -->\n<p class=\"has-text-color\" style=\"color:#014704;margin-top:14px;margin-bottom:6px;font-size:14px;font-weight:700\">Policies</p>\n<!-- /wp:paragraph -->\n\n<!-- wp:navigation {\"overlayMenu\":\"never\",\"style\":{\"typography\":{\"fontSize\":\"14px\",\"fontWeight\":\"500\",\"lineHeight\":\"1.4\"},\"color\":{\"text\":\"#33402f\"},\"spacing\":{\"blockGap\":\"6px\"}},\"layout\":{\"type\":\"flex\",\"orientation\":\"vertical\"}} -->\n<!-- wp:navigation-link {\"label\": \"Terms of Service\", \"url\": \"https://about.hcommons.org/terms-of-service/\", \"kind\": \"custom\", \"opensInNewTab\": true, \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Privacy Statement\", \"url\": \"https://stemedplus.org/privacy/\", \"kind\": \"custom\", \"isTopLevelLink\": true} /-->\n\n<!-- wp:navigation-link {\"label\": \"Guidelines for Use\", \"url\": \"https://about.hcommons.org/guidelines-for-use/\", \"kind\": \"custom\", \"opensInNewTab\": true, \"isTopLevelLink\": true} /-->\n<!-- /wp:navigation --></div>\n<!-- /wp:column --></div>\n<!-- /wp:columns --></div>\n<!-- /wp:group -->";
  const api = {build, previewUrl, DESIGNS, PAGES, slugOf, colors, contrast, readable, family, safeUrl, esc, commonsFooter, commonsBar,
    useMenu, liveMenu, menuVersion, fingerprint, MENU_URL};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.STEMEdBuilder = api;
})(typeof window !== "undefined" ? window : this);

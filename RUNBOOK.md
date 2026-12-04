# Runbook: Start Here (Why STEMEd+?)

This site uses the shared STEMEd+ look. For how every board works and the common fixes, see the [stemedplus-theme runbook](https://github.com/stemedplus/stemedplus-theme/blob/main/RUNBOOK.md).

| | |
|---|---|
| **Site** | stemedplus.github.io/stemed-start-here (also `/open/`, Open by Design) |
| **Repository** | stemedplus/stemed-start-here |
| **Updates** | On push, daily at 10:17 UTC (to pick up theme changes and the member count), and by hand (`publish.yml`) |
| **Content** | Hand-written HTML in `site/`; images and logos live here too. Each run also refreshes `site/members.json`, the STEMEd+ member count shown on the stemedplus.org homepage. |

Edit the page in `site/` and push. The STEMEd+ logo used by the menu bar on every site is served from here, so keep `site/stemedplus-commons-logo.png` and `-white.png` in place.

## Profile Helper (`site/profile-helper/`)

- **Library links missing or stale:** check the "Refresh the STEMEd+ Library list" step in the
  latest Publish run. Run `python scripts/library_index.py` locally to rebuild `library.json`.
- **A wrong Library link:** matching needs the same family name and first initial, plus most of the
  title's key words. Tighten `matches` or `projectWorks` in `libmatch.js` and add the case to
  `tests/libmatch_check.cjs`.
- **Checks:** `python -m unittest discover -s tests -v` (the Node checks are skipped without Node).

## Add a Work Helper (`site/add-a-work/`)

- **A field name no longer matches KC Works:** KC Works renamed or moved a field. Compare with
  `deposit_form_layout.py` and `deposit_form_mods.py` in MESH-Research/knowledge-commons-works, then
  change the labels in `toForm()` in `workmeta.js` and the matching lines in `tests/add_work_check.cjs`.
- **"We couldn't find that DOI" for a DOI that works at doi.org:** it is registered somewhere other
  than Crossref or DataCite (for example mEDRA or JaLC). Ask for the citation instead, or add that
  agency's API to `byDoi()` in `app.js`.
- **A lookup stops working for everyone:** open the browser console on the page. The services are
  called directly from the browser, so a service that stops sending CORS headers, or changes its
  address, shows up there. Crossref needs the DOI's slash left as `/`, not `%2F`.
- **An institution shows up as an author** (or a real group author goes missing): publishers sometimes
  put an affiliation in the author list. Names that look like an institution (`INSTITUTION` in
  `workmeta.js`) are moved to the next person's affiliation, with a note on the page. Adjust that
  pattern if a real group author is being dropped.
- **Wrong resource type:** people can change it on the page. To change the default, edit
  `CROSSREF_TYPES` or `DATACITE_TYPES` in `workmeta.js`.
- **Checks:** `python -m unittest discover -s tests -v`.

## Keeping STEMEd+ menus current (Site Builder, menu check)

- **The Site Builder is always current.** In people's browsers it reads stemedplus-theme's `menu.json` live and
  rebuilds the STEMEd+ bar and footer site map from it (`liveMenu()` in `site/build/builder.js`). Its built-in
  copy (`COMMONS_MENU`, `COMMONS_FOOTER`, `FOOTER_PARTS`, written by `scripts/sync_footer.py` at every publish)
  is only the fallback if GitHub can't be reached. `tests/test_sync_footer.py` checks that the browser and
  Python build the same footer.
- **Sites made earlier don't change by themselves.** What owners paste is a copy. The bar and footer carry the
  class `stemedplus-menu-<fingerprint>` (a fingerprint of the menu), and the daily Sites board refresh records
  what each site's home page has. **site/sites/menus/** lists the sites with an older menu, the ones made before
  the stamps, and the ones that are current. After a menu change, every site moves to "older" until its owner
  follows [Update your STEMEd+ header and footer](site/build/index.html#update); send them that link.
- **A warning on the Publish run** ("STEMEd+ look not refreshed" or "Site Builder menu not updated") means the
  theme couldn't be fetched or synced. The page still published with the last copies. Re-run Publish.

## Site Builder (`site/build/`)

The builder writes WordPress block code for Twenty Twenty-Five, the theme every STEMEd+ site uses. Block code has to match, character for character, what WordPress itself would save; if it does not, the site owner sees "This block contains unexpected or invalid content" in the editor. So check any change to `builder.js` in WordPress, not just in the tests:

1. Run the tests: `python -m unittest discover -s tests -v`.
2. Fill in the form on the page and click **Preview my site**. Look at the home page, an inside page, and (for Journal and Bulletin) a post.
3. In the preview, open **Edit Page** on the home page, and **Appearance → Editor → Patterns → Header** and **Footer**. No block should show a warning. If one does, its "Attempt recovery" message shows what WordPress expected; change `builder.js` to match.
4. Check the version: Knowledge Commons ran WordPress 7.0 when this was built, and the preview link asks Playground for 7.0. When Knowledge Commons upgrades, change `wp: "7.0"` in `previewUrl()` and check each design again.

**If someone reports a broken block:** ask which design and which piece (header, footer, home, page, post), preview the same design, and follow step 3.

**Placeholder pictures** are served from this site, so a change here changes every site still using them. To change a pattern or color, edit `scripts/make_placeholders.py`, run it, and commit the new files. Keep the file names; sites link to them.

**The shared STEMEd+ part of the footer** (credit line and site map) is the `COMMONS_FOOTER` text near the bottom of `builder.js`. The site map, and the STEMEd+ menu in the header's STEMEd+ bar (`COMMONS_MENU`, shown as dropdowns like stemedplus.org's header), follow the shared menu (stemedplus-theme's `menu.json`) by themselves: the Publish workflow runs `scripts/sync_footer.py` after fetching the theme, so a menu change reaches the footer people paste on the next publish. To update the copy in the repository too, run `python scripts/sync_footer.py ../stemedplus-theme/menu.json`. The credit line is edited by hand in `builder.js`.

_Written November 2026. Review with the yearly December review._

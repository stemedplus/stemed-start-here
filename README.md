# STEMEd+ Commons: Why STEMEd+?

The **Why STEMEd+?** page for [STEMEd+ Commons](https://stemedplus.org/), linked from the menu on every
STEMEd+ site: https://stemedplus.github.io/stemed-start-here/

The homepage shows what you can do on STEMEd+. This page says why it exists and why to take part:

1. **Ours, not mine.** The mission, with Join and a link to the homepage.
2. **Why we built this.** Scattered, locked away, lost.
3. **What we're building.** Open access, open scholarship, open infrastructure, and why the plus.
4. **Who it's for.** You belong here: teachers, researchers, and learning professionals from every field.
5. **Why take part.** What you get, and what you give.
6. **Where we're headed.** Peer review, humane metrics, communities with a say.
7. **Who's behind it.** NSF, Knowledge Commons and GitHub, the Advisory Board and User Advisory Committee.
8. **Your first three steps,** with a first link for each role.
9. **Other community resources.** Useful projects run by others.
10. **Collaborate with us.** Writing STEMEd+ into a grant: guided onboarding and co-design.

## Editing

Everything is in `site/index.html`, as plain HTML. The design lives on the STEMEd+ design canvas
(board 1); copy changes there into this file. The green band, menu, and footer come from
[stemedplus-theme](https://github.com/stemedplus/stemedplus-theme) and are refreshed on every publish.

## Member count

`site/members.json` holds the number of STEMEd+ Commons members and the date it was counted, for the
member-count block on the stemedplus.org homepage. The Publish workflow runs every day and
refreshes it first with `scripts/member_count.py`, which counts members through the STEMEd+ Commons
[Profiles API](https://stemedplus.profile.hcommons.org/api/v1/members/). The API lists 20 members a
page with a link to the next page and no total, so the script follows the pages to the end and
counts distinct usernames. Only the number and the date are kept, nothing about any member. If the
API can't be read, stops part way, or the total looks wrong (less than half the last one), the last
good number stays. The homepage block shows the number typed into it until the file loads.
Tests: `python -m unittest discover -s tests -v`.

## Profile Helper

`site/profile-helper/` turns a CV (and, if they like, a photo) into pieces to paste into a STEMEd+
profile. Everything is read in the browser; nothing is uploaded. Up top are Name, Title,
Institutional affiliation, Website and LinkedIn, with the other links in a box that opens. A note
with the Knowledge Commons logo (`kc-logo.png`) warns that the profile page carries the Knowledge
Commons name. The photo is cropped square and saved as a 640px JPEG to upload on the Edit page.

Publications and Projects are matched against the STEMEd+ Library (`libmatch.js`): a CV line that
matches a deposit by the same person (same family name and first initial) gets a link to it, and
their other deposits are listed to add. KC Works doesn't allow the helper to ask it directly, so the
Publish workflow saves the list every day to `site/profile-helper/library.json` with
`scripts/library_index.py` (titles, years, types, links, DOIs and author names only). If KC Works
can't be read, or the list shrinks to less than half, the last good list stays.

## Add a Work Helper

`site/add-a-work/` helps people deposit a work in the STEMEd+ Library. They paste a DOI, a link, an
ISBN, or a citation, and get every field of the KC Works **Add a work** form, page by page, with a
Copy button for each. Everything runs in the browser; the page only asks the public lookup services:

- **DOIs** (and links with a DOI in them): Crossref first, then DataCite (Zenodo, arXiv, OSF, data
  repositories). OpenAlex then fills in what those miss: abstract, ORCIDs, clean affiliations,
  language, keywords, and a topic to search the Subjects list with.
- **arXiv and Zenodo links** are turned into their DOIs; **PubMed and PMC links** are looked up in
  Europe PMC for the DOI; **ISBNs** in Crossref, then Open Library.
- **Citations** are searched in Crossref, and the five closest matches are shown to pick from.

`workmeta.js` holds the logic (reading the input, and turning each service's record into the form);
`app.js` does the lookups and the page. The field names, the five form pages, the resource types,
and the license titles are copied from KC Works itself (MESH-Research/knowledge-commons-works:
`site/kcworks/config/deposit_form_layout.py`, `deposit_form_mods.py`, and `app_data/vocabularies/`),
so they match what people see. Tests: `tests/add_work_check.cjs`, with real records saved in
`tests/fixtures/add_work/`.

## STEMEd+ Sites board

`site/sites/` lists the websites built on STEMEd+ Commons, as cards with a picture, a short description, fields
and topics, the latest post, and the site's STEMEd+ group. People can search the cards and filter them by field.
The list (`site/sites/sites.json`) is refreshed daily by `scripts/sites_index.py`:
- **Sites:** read from the stemedplus.org BuddyPress API.
- **Descriptions:** each site's tagline, or the first real paragraph of its About or home page.
- **Pictures:** the home page's cover or first large image, falling back to a site builder placeholder.
- **Groups:** from the Groups board's `groups.json`.
- **Fields and topics:** tagged with the shared rules copied into `scripts/shared/`.
- **Left out:** the hub, the old duplicate STEMEd+ Commons site, templates and showcases.
- **Hand corrections:** `site/sites/overrides.json` can hide a site, or set its picture, description or name.

If stemedplus.org can't be read, the last good list stays.

## Group Builder

`site/group-builder/` (the List Builder) helps an organization, project, or community set up a STEMEd+ email list: a Knowledge Commons group used only for email (default All Email, forum on). It isn't in the main menu; it's linked from STEMEd+ Lists. They answer a few questions: name, kind of group, who
it's for, what happens, fields and topics, who can join, and an organizer contact. The page writes the name tips,
a description to paste, the settings to choose, and a welcome post (`grouptext.js`). It also makes a group
picture from the initials, or crops their own image. The fields and topics come from the Groups board's
`groups.json`, so the board can tag the group from its description. Answers are kept in the browser
(localStorage); nothing is uploaded. Check: `tests/group_builder_check.cjs`.

## Site Builder

`site/build/` is the **Build Your STEMEd+ Site** page (stemedplus.github.io/stemed-start-here/build/).
A site owner fills in a short form and picks one of four designs; the page writes the WordPress
block code for their header, footer, home page, page layout, and (for blog designs) post layout,
with their name, words, and color already in it. A **Preview** button opens the result in a free
test WordPress site (WordPress Playground) before they touch their real site.

| Design | Home page | Modeled on |
|---|---|---|
| Journal | Blog: newest post large, recent posts in two columns, an "about" band | publictheology.com |
| Bulletin | Blog: a welcome with buttons, news cards, "what we do" | cantomensurable.hcommons.org |
| Landmark | Centered name, wide picture, three short sections, contact | hierotopoi.hcommons.org |
| Bold | A big welcome in the site color, cards, about, contact | questhumanitiesatplay.hcommons.org |

Site owners also **choose their pages** (About, People, Research, Publications, Teaching, Resources,
Events, Join Us, Contact), rename them, and write an opening sentence for each. Every chosen page gets
its own layout in the site's design, with placeholder photos and [bracketed] text to replace, and its
own copy card with the title to type and its menu order. Button and "what we do" links offer the
chosen pages, and "Fill these from my pages" fills the three sections from them. Page layouts are the
`PAGES` list in `builder.js`.

Any design can add a **photo collage**: a mosaic of 4, 6, 8, or 10 separate photos in mixed sizes
(like the PLaCES Lab home page, but each photo can be replaced on its own). Spots without a photo show
placeholder art. In Landmark the collage takes the place of the wide picture.

- `site/build/builder.js` makes the code (all in the visitor's browser; nothing is sent anywhere).
- `site/build/app.js` runs the form and the copy buttons.
- `site/build/placeholders/` holds the placeholder pictures: five patterns in nine color families,
  made by `scripts/make_placeholders.py`. The builder picks the family closest to the site color.

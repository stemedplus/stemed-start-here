// What to send STEMEd+: one entry for each kind of message, with the details we need and the
// contact form's matching topic. Used by send-us/index.html, and checked by tests/send_us_check.cjs
// (every Share link in the STEMEd+ menu needs a topic here).
(function (root) {
  "use strict";
  var GH = "https://github.com/stemedplus/";
  var BOARD = "https://stemedplus.github.io/";
  var OFFICIAL = "Link to the official page (the employer's, funder's, society's, or host's own page), so we can check it quickly.";

  function f(key, label, opts) {
    opts = opts || {};
    return {key: key, label: label, required: !opts.optional, hint: opts.hint || "", long: !!opts.long};
  }

  var TOPICS = [
    {id: "org", label: "Add your organization to People to Meet", group: "People and organizations",
      form: "Add my organization to People to Meet",
      intro: "Societies, centers, networks, museums, and projects open to collaboration can have a card on People to Meet, next to people.",
      board: BOARD + "stemed-collaborators/",
      fields: [
        f("name", "Organization name"),
        f("lead", "Lead's name", {hint: "Shown under the organization's name."}),
        f("open", "What you're open to", {long: true, hint: "One sentence, such as: Open to partnering on teacher professional development in rural districts."}),
        f("contact", "Contact link", {hint: "A contact page or form on your own site. Please don't send a personal email address: the card is public."}),
        f("offer", "What you can offer", {optional: true, long: true}),
        f("need", "What you're looking for", {optional: true, long: true}),
        f("tags", "A few topic tags", {optional: true, hint: "Separate them with commas, such as: computing education, K-12, equity."}),
        f("website", "Website", {optional: true}),
        f("logo", "Logo", {optional: true, hint: "A link to a square logo image. Without one, the card shows your initials."})
      ]},
    {id: "partner", label: "Collaborate or partner with STEMEd+", group: "People and organizations",
      form: "I want to collaborate or partner with STEMEd+",
      intro: "For societies, centers, networks, programs, and projects that want to work with STEMEd+ Commons itself: hosting, community building, research, or a new board.",
      fields: [
        f("name", "Your name"),
        f("org", "Organization or project", {optional: true}),
        f("idea", "What you have in mind", {long: true}),
        f("website", "Website", {optional: true})
      ]},
    {id: "correct", label: "Correct a listing", group: "Corrections",
      form: "Correct a listing on any board",
      intro: "Spotted something wrong on any board: a wrong date, a closed job, a broken link, a listing in the wrong place?",
      fields: [
        f("board", "Which board", {hint: "Such as Jobs, Funding, Conferences, or Talks & Seminars."}),
        f("listing", "The listing's full name"),
        f("change", "What should change", {long: true}),
        f("source", "Where you saw the correct information", {hint: OFFICIAL})
      ]},
    {id: "job", label: "Post a job", group: "Add a listing",
      form: "STEMEd+ Jobs: post a position", board: BOARD + "stemed-jobs/#add",
      github: GH + "stemed-jobs/issues/new?template=post-a-job.yml",
      fields: [
        f("title", "Job title"),
        f("employer", "Institution or employer"),
        f("location", "Location", {hint: "City and state or country, or Remote."}),
        f("link", "Link to the posting", {hint: OFFICIAL}),
        f("deadline", "Application deadline", {optional: true}),
        f("who", "Who it's for", {optional: true, hint: "Faculty, staff, postdoc, graduate student, or K-12."})
      ]},
    {id: "funding", label: "Suggest a funding opportunity", group: "Add a listing",
      form: "STEMEd+ Funding: suggest a funding opportunity", board: BOARD + "stemed-funding/#add",
      github: GH + "stemed-funding/issues/new?template=suggest_opportunity.yml",
      fields: [
        f("name", "Opportunity name"),
        f("funder", "Funder"),
        f("link", "Link to the call", {hint: OFFICIAL}),
        f("deadline", "Deadline", {optional: true}),
        f("who", "Who can apply", {optional: true})
      ]},
    {id: "federal", label: "Suggest a federal program for Funded Projects", group: "Add a listing",
      form: "STEMEd+ Funded Projects: suggest a federal program", board: BOARD + "stemed-funded-projects/#add",
      github: GH + "stemed-funded-projects/issues/new?template=suggest_program.yml",
      intro: "Funded Projects shows awards from federal STEM+ education and training programs. Tell us about a program whose awards should be there.",
      fields: [
        f("agency", "Agency", {hint: "Such as NSF, NIH, NASA, NOAA, or the Department of Education."}),
        f("program", "Program name"),
        f("link", "Link to the program's page", {hint: OFFICIAL}),
        f("why", "Why it belongs", {optional: true, long: true})
      ]},
    {id: "award", label: "Suggest an award", group: "Add a listing",
      form: "STEMEd+ Awards: suggest an award", board: BOARD + "stemed-awards/",
      github: GH + "stemed-awards/issues/new?template=suggest_award.yml",
      fields: [
        f("name", "Award name"),
        f("giver", "Who gives it"),
        f("link", "Link to the award's page", {hint: OFFICIAL}),
        f("deadline", "Nomination deadline", {optional: true})
      ]},
    {id: "conference", label: "Suggest a conference or new dates", group: "Add a listing",
      form: "STEMEd+ Conferences: suggest a meeting or add new dates", board: BOARD + "stemed-conferences/#add",
      github: GH + "stemed-conferences/issues/new?template=suggest_conference.yml",
      fields: [
        f("name", "Meeting name"),
        f("dates", "Dates"),
        f("where", "Location", {hint: "City, or Virtual."}),
        f("link", "Link to the meeting's page", {hint: OFFICIAL}),
        f("deadline", "Submission or registration deadline", {optional: true})
      ]},
    {id: "talk", label: "Share a talk, seminar, or defense", group: "Add a listing",
      form: "STEMEd+ Talks & Seminars: share a talk or a series", board: BOARD + "stemed-talks/",
      github: GH + "stemed-talks/issues/new?template=share_talk.yml",
      intro: "Seminars, webinars, and graduate defenses in STEM+ education, upcoming or recorded. Please send the event's public page, never a Zoom, Teams, or other join link: we don't post join links.",
      fields: [
        f("title", "Talk title"),
        f("speakers", "Speaker or speakers"),
        f("when", "Date, time, and time zone"),
        f("kind", "Kind", {optional: true, hint: "Seminar, webinar, colloquium, graduate defense, panel, workshop, or keynote."}),
        f("host", "Host or series", {optional: true}),
        f("link", "Public page for the talk", {hint: "Where people can read about it and register. Not a join link."}),
        f("recording", "Recording link", {optional: true, hint: "Such as YouTube. A recording can also go in the STEMEd+ Library with a DOI."})
      ]},
    {id: "series", label: "Add a talk series or its calendar feed", group: "Add a listing",
      form: "STEMEd+ Talks & Seminars: share a talk or a series", board: BOARD + "stemed-talks/",
      github: GH + "stemed-talks/issues/new?template=suggest_series.yml",
      intro: "A seminar series, center, or department that holds STEM+ education talks. A calendar feed lets its talks appear on their own.",
      fields: [
        f("name", "Series name"),
        f("host", "Host", {hint: "The department, center, or organization."}),
        f("link", "The series' page"),
        f("feed", "Calendar feed", {optional: true, hint: "A link ending in .ics, or an events RSS feed, if the series has one."})
      ]},
    {id: "pd", label: "Suggest a professional development program", group: "Add a listing",
      form: "STEMEd+ Professional Development: suggest a program", board: BOARD + "stemed-professional-development/#add",
      github: GH + "stemed-professional-development/issues/new?template=suggest_program.yml",
      fields: [
        f("name", "Program name"),
        f("provider", "Who runs it"),
        f("who", "Who it's for", {hint: "College faculty, K-12 educators, informal educators, or graduate students."}),
        f("link", "Link to the program's page", {hint: OFFICIAL}),
        f("dates", "Dates and application deadline", {optional: true})
      ]},
    {id: "grad", label: "Add or update a graduate program", group: "Add a listing",
      form: "Graduate Programs: add or update a program", board: BOARD + "stem-ed-research-programs/#add",
      github: GH + "stem-ed-research-programs/issues/new?template=add_program.yml",
      fields: [
        f("university", "University"),
        f("program", "Program name and degree", {hint: "Such as PhD in Chemistry (chemistry education research)."}),
        f("link", "Link to the program's page", {hint: OFFICIAL}),
        f("deadline", "Application deadline", {optional: true})
      ]},
    {id: "journal", label: "Suggest a journal", group: "Add a listing",
      form: "STEMEd+ Digest: suggest a journal", board: BOARD + "STEMEd-Digest/publish.html#add",
      github: GH + "STEMEd-Digest/issues/new?template=suggest_journal.yml",
      fields: [
        f("name", "Journal name"),
        f("publisher", "Publisher"),
        f("link", "Link to the journal's home page"),
        f("issn", "ISSN", {optional: true})
      ]},
    {id: "tool", label: "Suggest a digital tool", group: "Add a listing",
      form: "STEMEd+ Digital Tools: suggest a tool", board: BOARD + "stemed-digital-tools/#add",
      github: GH + "stemed-digital-tools/issues/new?template=suggest_tool.yml",
      intro: "Free and open tools for STEM+ teaching: simulations, virtual labs, data tools, and more.",
      fields: [
        f("name", "Tool name"),
        f("maker", "Who makes it"),
        f("link", "Link to the tool"),
        f("what", "What it does", {long: true}),
        f("fields", "Fields it's for", {optional: true, hint: "Such as Chemistry, Physics, or every field."})
      ]},
    {id: "collection", label: "Request a STEMEd+ Collection", group: "Other",
      form: "Request a STEMEd+ Collection",
      intro: "A collection gathers works in the STEMEd+ Library for a society, project, conference, or community.",
      fields: [
        f("name", "Collection name"),
        f("who", "Who will curate it"),
        f("what", "What it will collect", {long: true}),
        f("website", "Website", {optional: true})
      ]},
    {id: "board", label: "Suggest a new board", group: "Other",
      form: "Suggest a new board",
      intro: "Is there a list the field needs that doesn't exist yet? Tell us, and we'll build it in the open with you.",
      fields: [
        f("what", "What the board would list", {long: true}),
        f("sources", "Where the listings come from", {optional: true, long: true, hint: "Public feeds, lists, or pages that already collect them."})
      ]},
    {id: "site", label: "Suggest a change to stemedplus.org", group: "Other",
      form: "Suggest a change to stemedplus.org",
      fields: [
        f("page", "Link to the page"),
        f("change", "What should change", {long: true})
      ]},
    {id: "other", label: "Something else", group: "Other",
      form: "Something else",
      fields: [f("message", "Your message", {long: true})]}
  ];

  // The contact form's topics, in order, once each.
  function formOptions() {
    var seen = {}, out = [];
    TOPICS.forEach(function (t) { if (!seen[t.form]) { seen[t.form] = true; out.push(t.form); } });
    return out;
  }

  function find(id) {
    for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].id === id) return TOPICS[i];
    return null;
  }

  // The message to paste into the contact form, and the required details that are still missing.
  function compose(id, answers) {
    var t = find(id);
    if (!t) return null;
    answers = answers || {};
    var lines = [t.label], missing = [];
    t.fields.forEach(function (fl) {
      var v = String(answers[fl.key] == null ? "" : answers[fl.key]).replace(/\s+$/g, "").replace(/^\s+/g, "");
      if (v) lines.push(fl.label + ": " + v);
      else if (fl.required) missing.push(fl.label);
    });
    return {topic: t, text: lines.join("\n"), missing: missing};
  }

  var api = {TOPICS: TOPICS, formOptions: formOptions, find: find, compose: compose,
             CONTACT: "https://stemedplus.org/contact-us/"};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SendUs = api;
})(this);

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
    {id: "proposal", label: "Write STEMEd+ into a proposal", group: "Work with STEMEd+",
      form: "I'm writing STEMEd+ into a proposal",
      intro: "You're welcome to write STEMEd+ into a proposal at any level, including the free open toolkit. Please tell us either way, so we can plan. For guided onboarding or co-design, we'll help you scope the budget line and provide sustainability, data management, and broader impacts documents for your proposal.",
      note: "Compare the options and approximate costs on Partner with us: stemedplus.org/collaborate",
      fields: [
        f("name", "Your name"),
        f("org", "Institution, organization, or project"),
        f("funder", "Funder and program", {hint: "Such as NSF DRL, Discovery Research PreK-12."}),
        f("deadline", "Submission deadline", {optional: true}),
        f("level", "The level you have in mind", {hint: "Open toolkit (free), guided onboarding, co-design, or not sure yet."}),
        f("idea", "What STEMEd+ would do for the project", {optional: true, long: true,
          hint: "A site, groups, a repository collection, new tools, or anything else."})
      ]},
    {id: "partner", label: "Collaborate or partner with STEMEd+", group: "Work with STEMEd+",
      form: "I want to collaborate or partner with STEMEd+ Commons",
      intro: "For societies, centers, networks, programs, and projects that want to work with STEMEd+ Commons itself: hosting, community building, or research. Writing a proposal? Choose Write STEMEd+ into a proposal instead.",
      fields: [
        f("name", "Your name"),
        f("org", "Organization or project", {optional: true}),
        f("idea", "What you have in mind", {long: true}),
        f("website", "Website", {optional: true})
      ]},
    {id: "correct", label: "Correct a listing", group: "Fix or change something",
      form: "Correct a listing on any board",
      intro: "Spotted something wrong on any board: a wrong date, a closed job, a broken link, a listing in the wrong place?",
      note: "Deadlines combines the other boards: to correct a deadline, name the board it comes from (Funding, Awards, Conferences, Professional Development, or Jobs).",
      fields: [
        f("board", "Which board", {hint: "Such as Jobs, Funding, Conferences, or Talks & Seminars."}),
        f("listing", "The listing's full name"),
        f("change", "What should change", {long: true}),
        f("source", "Where you saw the correct information", {hint: "Ideally a link to the official page."})
      ]},
    {id: "jobwrong", label: "Report a job in the wrong list, or missing", group: "Fix or change something",
      form: "Correct a listing on any board", board: BOARD + "stemed-jobs/",
      github: GH + "stemed-jobs/issues/new?template=wrong-list.yml",
      fields: [
        f("title", "Job title"),
        f("link", "Link to the job"),
        f("problem", "What's wrong", {hint: "Wrong discipline, wrong audience, shouldn't appear, or missing."}),
        f("seen", "Where you saw it", {hint: "Which list or view on the Jobs board."}),
        f("belongs", "Where it belongs"),
        f("wording", "The wording in the ad that shows why", {long: true})
      ]},
    {id: "job", label: "Post a job", group: "Jobs and careers",
      form: "STEMEd+ Jobs: post a position or suggest a job board", board: BOARD + "stemed-jobs/#add",
      github: GH + "stemed-jobs/issues/new?template=post-a-job.yml",
      note: "An editor reviews each position before it appears.",
      fields: [
        f("title", "Position title"),
        f("employer", "Institution or organization", {hint: "Its full name, not an abbreviation."}),
        f("location", "Location", {hint: "City and state or country, or Remote."}),
        f("who", "Who it's for", {hint: "Graduate Student, Postdoc, Faculty, and/or Professional Staff."}),
        f("disciplines", "Disciplines", {optional: true}),
        f("link", "Link to the official posting", {hint: "Where applicants read the full ad and apply."}),
        f("deadline", "Application deadline", {hint: "A date, or rolling."}),
        f("review", "Date review of applications begins", {optional: true, hint: "If the ad gives one."}),
        f("description", "A short description of the position", {long: true, hint: "Up to 2,000 characters."})
      ]},
    {id: "jobboard", label: "Suggest a job board", group: "Jobs and careers",
      form: "STEMEd+ Jobs: post a position or suggest a job board", board: BOARD + "stemed-jobs/",
      github: GH + "stemed-jobs/issues/new?template=suggest-board.yml",
      intro: "A job board or listing site that Jobs should read every day.",
      fields: [
        f("name", "The board's name"),
        f("website", "Its website"),
        f("feed", "Its RSS or API feed address", {optional: true, hint: "If it has one."})
      ]},
    {id: "funding", label: "Suggest a funding opportunity", group: "Funding and awards",
      form: "STEMEd+ Funding: suggest a funding opportunity", board: BOARD + "stemed-funding/#add",
      github: GH + "stemed-funding/issues/new?template=suggest_opportunity.yml",
      note: "Federal calls posted on Grants.gov are added automatically, so this is mainly for foundations, societies, and state or regional programs.",
      fields: [
        f("name", "Program name"),
        f("funder", "Funder"),
        f("type", "Funder type", {hint: "Foundation, society or association, state or regional, or federal."}),
        f("link", "Link to the funder's own page for this program"),
        f("deadline", "Next deadline", {optional: true, hint: "If known."}),
        f("amount", "Amount, and who can apply"),
        f("what", "What it funds", {long: true, hint: "A sentence or two."}),
        f("disciplines", "Disciplines", {optional: true, hint: "Leave blank if it's open to all STEM+ fields."}),
        f("region", "States or region", {optional: true, hint: "Only if it's limited to some."})
      ]},
    {id: "federal", label: "Suggest a federal program for Funded Projects", group: "Funding and awards",
      form: "STEMEd+ Funded Projects: suggest a federal program", board: BOARD + "stemed-funded-projects/#add",
      github: GH + "stemed-funded-projects/issues/new?template=suggest_program.yml",
      intro: "Funded Projects shows awards from federal STEM+ education and training programs. Tell us about a program whose awards should be there.",
      fields: [
        f("agency", "Agency", {hint: "Such as NSF, NIH, NASA, NOAA, or the Department of Education."}),
        f("program", "Program name"),
        f("link", "Link to the program's page", {hint: OFFICIAL}),
        f("why", "Why it belongs", {optional: true, long: true})
      ]},
    {id: "award", label: "Suggest an award", group: "Funding and awards",
      form: "STEMEd+ Awards: suggest an award", board: BOARD + "stemed-awards/",
      github: GH + "stemed-awards/issues/new?template=suggest_award.yml",
      fields: [
        f("name", "Award name"),
        f("giver", "Who gives it"),
        f("link", "Link to the award's page", {hint: OFFICIAL}),
        f("deadline", "Nomination deadline", {optional: true})
      ]},
    {id: "conference", label: "Suggest a conference or new dates", group: "Events and talks",
      form: "STEMEd+ Conferences: suggest a meeting or add new dates", board: BOARD + "stemed-conferences/#add",
      github: GH + "stemed-conferences/issues/new?template=suggest_conference.yml",
      note: "We list meetings run by scholarly or professional societies or funded by a US federal agency; meetings run by for-profit conference companies are not listed. Write dates as YYYY-MM-DD, such as 2027-08-02.",
      fields: [
        f("name", "Meeting name"),
        f("short", "Short name or acronym", {optional: true, hint: "Such as NARST."}),
        f("sponsor", "Society, association, or agency that runs or funds it"),
        f("sponsortype", "Run or funded by", {hint: "US society, International society, or US federal agency."}),
        f("sponsorlink", "Link to the society's or agency's own page about the meeting", {hint: "This is how we check who runs it."}),
        f("link", "Link to the meeting page, if different", {optional: true}),
        f("summary", "One-sentence summary", {long: true, hint: "What the meeting is, in your own words."}),
        f("often", "How often it meets", {hint: "annual, twice a year, biennial, quadrennial, or irregular."}),
        f("usually", "When it usually meets", {optional: true, hint: "Such as: Every March; proposals are usually due in mid-August."}),
        f("start", "Next meeting starts", {optional: true, hint: "YYYY-MM-DD, if announced."}),
        f("end", "Next meeting ends", {optional: true, hint: "YYYY-MM-DD; the same day for a one-day meeting."}),
        f("city", "City", {optional: true, hint: "Such as Boston, Massachusetts, or Online."}),
        f("country", "Country", {optional: true, hint: "Such as USA, or Online."}),
        f("format", "Format", {optional: true, hint: "in person, hybrid, or online."}),
        f("official", "Are these dates on the meeting's own page?", {optional: true, hint: "official (yes) or announced (not yet)."}),
        f("deadline", "Proposal or abstract deadline", {optional: true, hint: "YYYY-MM-DD, if announced."}),
        f("support", "Travel awards, scholarships, or stipends", {optional: true}),
        f("type", "Type of meeting", {hint: "Education conference, Discipline meeting with education sessions, or Field meeting."}),
        f("disciplines", "Disciplines", {optional: true, hint: "Separate them with commas. Leave blank if it covers all STEM+ fields."})
      ]},
    {id: "talk", label: "Share a talk, seminar, or defense", group: "Events and talks",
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
    {id: "series", label: "Add a talk series or its calendar feed", group: "Events and talks",
      form: "STEMEd+ Talks & Seminars: share a talk or a series", board: BOARD + "stemed-talks/",
      github: GH + "stemed-talks/issues/new?template=suggest_series.yml",
      intro: "A seminar series, center, or department that holds STEM+ education talks. A calendar feed lets its talks appear on their own.",
      fields: [
        f("name", "Series name"),
        f("host", "Host", {hint: "The department, center, or organization."}),
        f("link", "The series' page"),
        f("feed", "Calendar feed", {optional: true, hint: "A link ending in .ics, or an events RSS feed, if the series has one."})
      ]},
    {id: "pd", label: "Suggest a professional development program", group: "Jobs and careers",
      form: "STEMEd+ Professional Development: suggest a program", board: BOARD + "stemed-professional-development/#add",
      github: GH + "stemed-professional-development/issues/new?template=suggest_program.yml",
      note: "We list national programs only, not state, regional, or district ones.",
      fields: [
        f("name", "Program name"),
        f("provider", "Who runs or funds it", {hint: "A US or international society, a US federal agency, a federally funded program, the Smithsonian, or a national foundation or nonprofit."}),
        f("link", "Link to their own page about the program"),
        f("who", "Who it's for", {hint: "K-12 teachers, informal educators, college and university faculty and instructors, or graduate students and postdocs preparing to teach."}),
        f("grades", "Grade bands or career stage", {optional: true, hint: "If limited."}),
        f("kind", "Kind of program", {hint: "Such as a research experience, workshop or institute, fellowship or cohort, online course, or mentoring network."}),
        f("cost", "Cost, stipend, or support"),
        f("dates", "Next application deadline, and when it runs")
      ]},
    {id: "grad", label: "Add or update a graduate program", group: "Jobs and careers",
      form: "Graduate Programs: add or update a program", board: BOARD + "stem-ed-research-programs/#add",
      github: GH + "stem-ed-research-programs/issues/new?template=add_program.yml",
      note: "Please don't include email addresses.",
      fields: [
        f("update", "If updating a listed program, what's changed", {optional: true, long: true, hint: "Still correct, a detail to correct, a faculty member to add or remove, or the program no longer exists."}),
        f("institution", "Institution and country"),
        f("department", "Home department, school, or institute that grants the degree"),
        f("degrees", "Degree types", {hint: "Such as MS, MEd, EdD, PhD, or Certificate."}),
        f("discipline", "Discipline"),
        f("faculty", "Faculty who supervise education research students", {optional: true, long: true, hint: "One per line. Only people who agree to be listed or whom the program lists publicly."}),
        f("link", "Program or research group web page"),
        f("source", "Where the information comes from", {hint: "Such as the program's page, or I am faculty in this program."})
      ]},
    {id: "journal", label: "Suggest a journal", group: "Publishing and tools",
      form: "STEMEd+ Digest: suggest a journal", board: BOARD + "STEMEd-Digest/publish.html#add",
      github: GH + "STEMEd-Digest/issues/new?template=suggest_journal.yml",
      note: "Journals should come from a professional society or an established publisher. To share your own work, add it to the STEMEd+ Library instead: it then appears in the Digest automatically.",
      fields: [
        f("name", "Journal name"),
        f("link", "Journal website"),
        f("issn", "ISSN", {optional: true, hint: "If you know it."}),
        f("discipline", "Discipline"),
        f("why", "Why it belongs", {long: true, hint: "Such as who reads it, or what STEM+ education work it publishes."})
      ]},
    {id: "tool", label: "Suggest a digital tool", group: "Publishing and tools",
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
    {id: "humeta", label: "Tell us you use HuMeta, or offer to help", group: "Work with STEMEd+",
      form: "HuMeta: I use it or want to help",
      intro: "HuMeta is in beta. Tell us how you use it, or offer to test it, review Library records, or bring it to a class or workshop. Problems with a page? Use Send feedback at the bottom of that page in HuMeta instead.",
      fields: [
        f("name", "Your name"),
        f("org", "Institution or project", {optional: true}),
        f("use", "How you use HuMeta, or how you would like to help", {long: true,
          hint: "For example: describing a past or current study, teaching, testing new features, reviewing instrument records."}),
        f("mention", "May we name you as a HuMeta user when we describe who uses it, such as in reports to funders?", {optional: true,
          hint: "Yes or no. We will ask before quoting you."})
      ]},
    {id: "collection", label: "Request a STEMEd+ Collection", group: "Work with STEMEd+",
      form: "Request a STEMEd+ Collection",
      intro: "A collection gathers works in the STEMEd+ Library for a lab, society, project, conference, or community.",
      fields: [
        f("what", "The topic, project, or need the collection is for", {long: true}),
        f("name", "A suggested name"),
        f("related", "STEMEd+ Sites or lists it relates to", {optional: true})
      ]},
    {id: "board", label: "Suggest a new board", group: "Work with STEMEd+",
      form: "Suggest a new board",
      intro: "Is there a list the field needs that doesn't exist yet? Tell us, and we'll build it in the open with you.",
      fields: [
        f("what", "What the board would list", {long: true}),
        f("sources", "Where the listings come from", {optional: true, long: true, hint: "Public feeds, lists, or pages that already collect them."})
      ]},
    {id: "site", label: "Suggest a change to stemedplus.org", group: "Fix or change something",
      form: "Suggest a change to stemedplus.org",
      fields: [
        f("page", "The page", {hint: "A link is best."}),
        f("change", "What should change, and why", {long: true}),
        f("broken", "For a broken link or error: what you clicked and what happened", {optional: true, long: true})
      ]},
    {id: "other", label: "Something else", group: "Something else",
      form: "Something else",
      fields: [f("message", "Your message", {long: true})]}
  ];

  // The groups on the page, in order, each with a line saying what's in it.
  var GROUPS = [
    {name: "Work with STEMEd+", about: "Proposals, partnerships, collections, new boards, and HuMeta."},
    {name: "People and organizations", about: "A card for your society, center, network, or project."},
    {name: "Jobs and careers", about: "Jobs, job boards, graduate programs, and professional development."},
    {name: "Funding and awards", about: "Funding opportunities, federal programs, and awards."},
    {name: "Events and talks", about: "Conferences, talks, seminars, defenses, and talk series."},
    {name: "Publishing and tools", about: "Journals and digital tools."},
    {name: "Fix or change something", about: "A listing that's wrong or missing, or a page on stemedplus.org."},
    {name: "Something else", about: "Anything that doesn't fit above."}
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

  var api = {TOPICS: TOPICS, GROUPS: GROUPS, formOptions: formOptions, find: find, compose: compose,
             CONTACT: "https://stemedplus.org/contact-us/"};
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.SendUs = api;
})(this);

// Writes a STEMEd+ group's name check, description, settings and welcome post from a few answers.
// Used by the Group Builder page (window.GroupText) and by tests (module.exports).
(function (root) {
  "use strict";

  var KINDS = {
    project: {label: "Research project or lab", what: "share updates, data, drafts, and papers, and plan our next steps together",
      welcome: "This is where our project team shares updates, drafts, data, and questions between meetings.",
      starters: ["Share one thing you're working on this month.", "Post a paper or resource the team should read.", "List the next meeting date and what you'd like on the agenda."]},
    course: {label: "Course or teaching team", what: "share teaching materials, compare notes on what works in class, and plan the course together",
      welcome: "This is where we share course materials, ask each other teaching questions, and plan together.",
      starters: ["Share an activity that went well, and why.", "Ask about something you'd like to try in class.", "Post a resource for an upcoming unit."]},
    practice: {label: "Community of practice", what: "share resources and questions, learn from each other's work, and meet now and then to talk about practice",
      welcome: "This is a place to share what you're trying, ask questions, and learn from each other.",
      starters: ["Introduce a challenge you're working on.", "Share a resource that changed how you work.", "Suggest a topic for our next conversation."]},
    committee: {label: "Committee or working group", what: "share agendas, notes, and drafts, and keep our decisions and next steps in one place",
      welcome: "This is where we keep agendas, notes, drafts, and decisions in one place.",
      starters: ["Post the agenda for the next meeting.", "Share notes and action items from the last meeting.", "Add a draft for comments."]},
    event: {label: "Event, workshop, or conference", what: "share the schedule and materials, connect before and after the event, and keep the conversation going",
      welcome: "This is where we share the schedule and materials and connect before and after the event.",
      starters: ["Introduce yourself and what you hope to take away.", "Share slides or materials from your session.", "Post a question you'd like to keep discussing."]},
    reading: {label: "Reading or journal club", what: "choose readings together, post questions ahead of each meeting, and keep a record of our discussions",
      welcome: "This is where we pick readings, post questions before each meeting, and keep our discussions.",
      starters: ["Suggest a reading for next time.", "Post one question about this week's reading.", "Share a takeaway from our last discussion."]},
    other: {label: "Something else", what: "share resources and questions and stay in touch between meetings",
      welcome: "This is a place to share resources and questions and stay in touch.",
      starters: ["Introduce yourself.", "Share a resource you think others would like.", "Ask a question you'd like help with."]}
  };

  var PRIVACY = {
    public: {label: "Public", invite: "All group members",
      about: "Any STEMEd+ member can join and read. Good for open communities.",
      join: "Any STEMEd+ member can join: click Join Group, and posts come to you by email."},
    private: {label: "Private", invite: "Organizers and moderators",
      about: "People ask to join, and a moderator approves them. Only members can read posts. The group is still listed.",
      join: "To join, click Request Membership, and a moderator will approve you."},
    hidden: {label: "Hidden", invite: "Organizers and moderators",
      about: "By invitation only. The group isn't listed anywhere, including the STEMEd+ Lists board.",
      join: "Membership is by invitation."}
  };

  function clean(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
  function sentence(s) { s = clean(s); if (!s) return ""; s = s.charAt(0).toUpperCase() + s.slice(1); return /[.!?]$/.test(s) ? s : s + "."; }
  function lower1(s) { s = clean(s); return s && !/^[A-Z]{2,}/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function list(items) {
    items = items.filter(Boolean);
    if (items.length < 2) return items.join("");
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }

  // Tips about the name: length and acronyms. Returns a list of short notes (empty when it looks fine).
  function nameNotes(name) {
    name = clean(name); var out = [];
    if (!name) return out;
    if (name.length > 60) out.push("Long names get cut off in lists. Try to keep it under 60 characters.");
    var acr = (name.match(/\b[A-Z]{2,}\b/g) || []).filter(function (a) { return ["STEM", "STEAM", "STEMEd", "K12", "AI", "US", "UK"].indexOf(a) < 0; });
    if (acr.length) out.push("Spell out " + list(acr) + " somewhere in the name or description, so people searching for the words find it.");
    if (/\bgroup\b/i.test(name) && name.split(" ").length <= 2) out.push("Add what the group is about, not just \"group\".");
    return out;
  }

  function initials(name) {
    var words = clean(name).replace(/[^A-Za-z0-9+ &-]/g, " ").split(/[\s-]+/).filter(function (w) {
      return w && !/^(the|of|and|for|in|on|at|to|a|an|&)$/i.test(w);
    });
    if (!words.length) return "";
    if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
    return words.slice(0, 3).map(function (w) { return /^[A-Z0-9]{2,4}$/.test(w) ? w : w.charAt(0).toUpperCase(); }).join("").slice(0, 4);
  }

  function compose(a) {
    var kind = KINDS[a.kind] || KINDS.other;
    var priv = PRIVACY[a.privacy] || PRIVACY.public;
    var name = clean(a.name) || "[Group name]";
    var who = lower1(a.who) || "[who it's for]";
    var what = lower1(a.what) || kind.what;
    var paras = [];
    paras.push(name + " is a STEMEd+ group for " + who.replace(/[.]$/, "") + ". We use it to " + what.replace(/^(to|we) /i, "").replace(/[.]$/, "") + ".");
    var fields = (a.fields || []).filter(Boolean), topics = (a.topics || []).filter(Boolean);
    if (fields.length || topics.length) {
      var bits = [];
      if (fields.length) bits.push("Fields: " + fields.join(", ") + ".");
      if (topics.length) bits.push("Topics: " + topics.join(", ") + ".");
      paras.push(bits.join(" "));
    }
    paras.push(priv.join + (clean(a.site) ? " Our website: " + clean(a.site) : ""));
    var lead = clean(a.lead), email = clean(a.email);
    if (lead || email) paras.push("Questions? Contact " + (lead && email ? lead + " (" + email + ")" : lead || email) + ".");
    var description = paras.join("\n\n");

    var welcomeTitle = "Welcome to " + name + "!";
    var welcome = ["Welcome, everyone! " + kind.welcome,
      "Please reply to introduce yourself: your name, where you work, and what you hope to get from this group.",
      "This is an email list: every post comes to your inbox. To reply straight from the email, keep the group's Email Options on All Email; replying by email works only with All Email. If you switch to a digest, reply on the group's page instead.",
      "When you post, start the subject with a tag so people can sort their mail: [Job], [CFP], [Funding], [Event], [Question], or [Resource].",
      "A few ways to start:\n" + kind.starters.map(function (s) { return "- " + s; }).join("\n")];
    if (lead) welcome.push("Thanks for being here,\n" + lead);

    return {
      name: name, nameNotes: nameNotes(a.name), initials: initials(a.name),
      description: description,
      privacy: priv.label, invite: priv.invite, hidden: a.privacy === "hidden",
      welcomeTitle: welcomeTitle, welcome: welcome.join("\n\n"),
      starters: kind.starters
    };
  }

  var api = {KINDS: KINDS, PRIVACY: PRIVACY, compose: compose, nameNotes: nameNotes, initials: initials};
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.GroupText = api;
})(this);

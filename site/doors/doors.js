/* STEMEd+ doorways: one page, four doors. The door you came through (?door=teach|study|people|career)
   opens first, right under the strip of doors; the other three follow.
   Each door: a five-step path through STEMEd+, someone like you, trusted resources beyond STEMEd+,
   and live numbers from the STEMEd+ Atlas. "Narrow your path" (who you are, your field) rewrites the
   links so each board opens already filtered. */
(function (root) {
  'use strict';

  var GH = 'https://stemedplus.github.io/';
  var ATLAS = GH + 'stemed-atlas/';
  var ORG = 'https://stemedplus.org/';
  var LIBRARY = 'https://works.hcommons.org/collections/stemedplus/records?q=&l=list&p=1&s=10&sort=newest';
  var MEMBERS_GROUP = ORG + 'stemed-groups/stemed-commons-discussion-group/';

  /* Each door's own color (the Rusts palette), used for its door and its section. */
  var FAM = {
    teach: { c: '#8c352a', dark: '#5e2219', mid: '#f1cac3', tint: '#ffefec' },
    study: { c: '#ae5528', dark: '#743818', mid: '#efccbc', tint: '#fff0ea' },
    people: { c: '#8f4f3f', dark: '#5f3329', mid: '#f0cac1', tint: '#fff0eb' },
    career: { c: '#6a2d22', dark: '#451c15', mid: '#f0cac2', tint: '#ffefec' }
  };

  var ICON = {
    teach: 'M3 5h18v11H3z M8 20h8 M12 16v4 M7 9h6 M7 12h9',
    study: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M16 16l5 5',
    people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5 M16 4.3a3.5 3.5 0 0 1 0 6.4 M18 14.8c2 .6 3.1 2.3 3.5 5.2',
    career: 'M4 20h4v-5h4v-5h4V5h4'
  };

  /* Who you are: each choice sets the filter a board understands (its own address words). */
  var ROLES = [
    { id: 'k12', label: 'K-12 teacher', level: 'K-12', pd: 'K-12 teachers', funding: 'K-12 and teachers', awards: 'level=K-12', topic: 'formal_education' },
    { id: 'faculty', label: 'College faculty', level: 'Undergraduate', pd: 'Faculty and instructors', funding: 'Teaching and curriculum', awards: 'recognizes=Teaching', jobs: 'teaching', topic: 'formal_education' },
    { id: 'informal', label: 'Informal educator', level: 'Informal and public', pd: 'Informal educators', funding: 'Outreach and informal learning', awards: 'level=Informal and public', topic: 'informal_education' },
    { id: 'grad', label: 'Grad student or postdoc', level: 'Graduate', pd: 'Graduate students and postdocs', funding: 'Students and training', jobs: 'postdocs' },
    { id: 'researcher', label: 'Researcher', funding: 'Research', topic: 'assessment_evaluation_research' }
  ];

  /* A link's kind decides how "Narrow your path" changes it:
     pd, funding, awards, jobs: the board's own filter for who you are; atlas: the Atlas, by topic and field. */
  function L(text, href, kind, extra) { var o = { t: text, href: href, kind: kind || '' }; if (extra) for (var k in extra) o[k] = extra[k]; return o; }

  var DOORS = [
    {
      id: 'teach', fam: 'teach', group: 'Teaching & Research', label: 'Improve my teaching',
      blurb: 'Find something to try in class, learn alongside other teachers, then share what works so the next teacher finds it.',
      stats: [['pd', 'PD programs'], ['libteach', 'teaching resources'], ['awardsteach', 'teaching awards']],
      steps: [
        { verb: 'Find', title: 'Something to try in class', links: [L('Teaching resources in the Library', ATLAS + '#p=formal_education&s=library', 'atlas', { topic: 'formal_education', src: 'library' }), L('New teaching articles', ATLAS + '#p=formal_education&s=articles', 'atlas', { topic: 'formal_education', src: 'articles' }), L('Free digital tools', GH + 'stemed-digital-tools/', 'tools')], why: 'Lessons and articles about teaching, plus free simulations and virtual labs from trusted makers.' },
        { verb: 'Learn', title: 'Alongside other teachers', links: [L('Professional development', GH + 'stemed-professional-development/', 'pd'), L('Deadlines', GH + 'stemed-deadlines/')], why: 'Check the date, then apply on the program’s own site.' },
        { verb: 'Meet', title: 'People who teach what you teach', links: [L('People to Meet', GH + 'stemed-collaborators/'), L('Lists to Join', GH + 'stemed-lists/')], why: 'Email someone from their card, or join a teaching list.' },
        { verb: 'Share', title: 'What works in your class', account: true, links: [L('Join STEMEd+', ORG + 'join-stemed/'), L('Add a Work Helper', GH + 'stemed-start-here/add-a-work/')], why: 'Your lesson gets a DOI and a citation for your evaluation file.' },
        { verb: 'Stay', title: 'In the loop', account: true, links: [L('Join STEMEd+ Members', MEMBERS_GROUP)], why: 'The monthly Roundup brings new PD deadlines and shared lessons.' }
      ],
      story: { who: 'Maya, a high school biology teacher', lines: ['Searched for summer PD and landed on Professional Development.', 'Checked the date on Deadlines, then applied on the program’s site.', 'Came back, saw teachers sharing classroom materials, and joined.', 'Added her lab activity to the Library. It got a DOI for her evaluation file.', 'Now the monthly Roundup brings her new PD deadlines.'] },
      beyond: [
        ['BioQUEST and QUBES', 'https://qubeshub.org/community/groups/bioquest/', 'Open resources and faculty communities for quantitative biology', ['bioscience', 'mathematics']],
        ['Engineering Unleashed', 'https://engineeringunleashed.com/', 'Activity cards and workshops for engineering educators', ['engineering']],
        ['SERC', 'https://serc.carleton.edu/', 'Teaching activities and pedagogy guides across the sciences', ['earth_science', 'environmental_science']],
        ['CourseSource', 'https://www.coursesource.org/', 'Peer-reviewed lessons for undergraduate biology', ['bioscience']],
        ['PhysPort', 'https://www.physport.org/', 'Research-based teaching methods and assessments for physics', ['physics']],
        ['PhET Interactive Simulations', 'https://phet.colorado.edu/', 'Free interactive science and math simulations', ['physics', 'chemistry', 'mathematics', 'earth_science', 'bioscience']],
        ['OpenSciEd', 'https://www.openscied.org/', 'Free K-12 science instructional materials', ['science_education']]
      ],
      more: [L('Teaching and curriculum funding', GH + 'stemed-funding/#kind=Teaching%20and%20curriculum', 'funding'), L('Teaching awards', GH + 'stemed-awards/#recognizes=Teaching', 'awards'), L('Education conferences', GH + 'stemed-conferences/#kind=education')]
    },
    {
      id: 'study', fam: 'study', group: 'Teaching & Research', label: 'Study teaching and learning',
      blurb: 'Keep up with new research, fund and present your own, and share instruments and data so others can build on them.',
      stats: [['articles', 'new articles'], ['fundres', 'funding calls'], ['conf', 'conferences']],
      steps: [
        { verb: 'Read', title: 'What’s new in your area', links: [L('New research in the Digest', GH + 'STEMEd-Digest/'), L('Research on the Atlas', ATLAS + '#p=assessment_evaluation_research', 'atlas', { topic: 'assessment_evaluation_research' })], why: 'New articles every week, mapped by field and topic.' },
        { verb: 'Fund', title: 'Your next study', links: [L('Research funding', GH + 'stemed-funding/#kind=Research', 'funding'), L('Funded projects', GH + 'stemed-funded-projects/'), L('Deadlines', GH + 'stemed-deadlines/')], why: 'Open calls with their deadlines, and the projects agencies have already funded.' },
        { verb: 'Present', title: 'And publish', links: [L('Education conferences', GH + 'stemed-conferences/#kind=education'), L('Where to Publish', GH + 'STEMEd-Digest/publish.html')], why: 'Meetings, proposal deadlines, and journals that take education research.' },
        { verb: 'Share', title: 'Studies, papers, instruments, and data', account: true, links: [L('Describe your study with HuMeta', ORG + 'humeta/'), L('Add a Work Helper', GH + 'stemed-start-here/add-a-work/')], why: 'Describe a study in HuMeta (free, no account needed) so others in your field and beyond can find and build on it; add papers, instruments, and data with DOIs and versions.' },
        { verb: 'Partner', title: 'When your proposal needs a home', account: true, links: [L('Partner with STEMEd+', ORG + 'collaborate/')], why: 'A site, a repository, and data plan wording that outlive the grant.' }
      ],
      story: { who: 'Dr. Rivera, a physics education researcher', lines: ['Saw a federal deadline in the monthly Roundup.', 'Read the call on Funding, then on the funder’s site.', 'Needed a data plan and a broader-impacts story, so she opened Partner with Us.', 'Got a facilities paragraph, a letter of collaboration, and data plan wording.', 'Once funded, her project got its site, lists, and a collection as its repository.'] },
      beyond: [
        ['DBER Scholars Network', 'https://webbmargaret.github.io/dber-scholars-network/', 'A community for discipline-based education researchers', []],
        ['PhysPort', 'https://www.physport.org/', 'Research-based assessments you can use in studies', ['physics']],
        ['InformalScience.org', 'https://www.informalscience.org/', 'Research and evaluation in informal STEM learning', []],
        ['SERC', 'https://serc.carleton.edu/', 'Research on teaching and learning in the geosciences and beyond', ['earth_science', 'environmental_science']]
      ],
      more: [L('Research awards', GH + 'stemed-awards/'), L('Graduate programs', GH + 'stem-ed-research-programs/'), L('People to Meet', GH + 'stemed-collaborators/')]
    },
    {
      id: 'people', fam: 'people', group: 'People & Careers', label: 'Find people to work with',
      blurb: 'Find collaborators by what they work on and what they offer, join the conversations, and make yourself easy to find.',
      stats: [['members', 'members'], ['sites', 'member sites']],
      steps: [
        { verb: 'Find', title: 'People by topic and skill', links: [L('People to Meet', GH + 'stemed-collaborators/'), L('Funded projects', GH + 'stemed-funded-projects/')], why: 'Search by interest, see who offers what you need, or see who is funded to work on it.' },
        { verb: 'Join', title: 'A conversation', links: [L('Lists to Join', GH + 'stemed-lists/'), L('Groups', ORG + 'stemed-groups/')], why: 'Topic and project lists (Knowledge Commons groups) you can reply to from your inbox when your Email Options are set to All Email.' },
        { verb: 'Explore', title: 'Labs, projects, and networks', links: [L('Sites to Explore', GH + 'stemed-start-here/sites/')], why: 'See what groups already work on before you reach out.' },
        { verb: 'Be found', title: 'So others can reach you', account: true, links: [L('Profile Helper', GH + 'stemed-start-here/profile-helper/')], why: 'Add interests, Offer: and Need:, and your email.' },
        { verb: 'Stay', title: 'In the loop', account: true, links: [L('Join STEMEd+ Members', MEMBERS_GROUP)], why: 'The monthly Roundup, and any important news.' }
      ],
      story: { who: 'Dev, a chemistry education PhD student', lines: ['Looked for a mentor outside his department on People to Meet.', 'Emailed one person straight from her card.', 'Noticed his own name wasn’t there, so he joined.', 'Ran the Profile Helper on his CV: interests, Offer: and Need:, and his email.', 'Joined a topic list, and now hears from people in his area.'] },
      beyond: [
        ['DBER Scholars Network', 'https://webbmargaret.github.io/dber-scholars-network/', 'Meet discipline-based education researchers', []],
        ['Pathways to Science', 'https://www.pathwaystoscience.org/', 'Programs that connect students with mentors and research', []]
      ],
      more: [L('Conferences', GH + 'stemed-conferences/'), L('Create a STEMEd+ Group', ORG + 'stemed-groups/create/step/group-details/'), L('Create a STEMEd+ Site', GH + 'stemed-start-here/build/')]
    },
    {
      id: 'career', fam: 'career', group: 'People & Careers', label: 'Grow my career',
      blurb: 'Find your next position or program, get recognized, and show your work to the people who are hiring.',
      stats: [['jobs', 'open jobs'], ['grad', 'graduate programs'], ['awards', 'awards and fellowships']],
      steps: [
        { verb: 'Find', title: 'Your next position', links: [L('Jobs', GH + 'stemed-jobs/', 'jobs')], why: 'Faculty, postdoc, graduate, and staff roles.' },
        { verb: 'Train', title: 'Build your skills', links: [L('Graduate programs', GH + 'stem-ed-research-programs/'), L('Professional development', GH + 'stemed-professional-development/', 'pd')], why: 'Where to study, and programs for every career stage.' },
        { verb: 'Fund', title: 'And get recognized', links: [L('Fellowships and training funds', GH + 'stemed-funding/#kind=Students%20and%20training', 'funding'), L('Awards', GH + 'stemed-awards/', 'awards')], why: 'Fellowships, travel funds, and awards with their dates.' },
        { verb: 'Present', title: 'Where people will see it', links: [L('Conferences', GH + 'stemed-conferences/')], why: 'Meetings and their proposal deadlines.' },
        { verb: 'Show', title: 'Your work', account: true, links: [L('Profile Helper', GH + 'stemed-start-here/profile-helper/'), L('Add a Work Helper', GH + 'stemed-start-here/add-a-work/')], why: 'A profile search committees can find, with your posters and papers.' }
      ],
      story: { who: 'Dev, on the job market', lines: ['Found the Jobs board through a link a friend posted.', 'Checked Funding for dissertation fellowships and Where to Publish for a first journal.', 'Added his posters and a preprint to the Library, so they show on his profile.', 'Made his card findable by topic on People to Meet.', 'Applied, with DOIs he could cite on his CV.'] },
      beyond: [
        ['Pathways to Science', 'https://www.pathwaystoscience.org/', 'Fellowships, internships, and postdocs in STEM', []]
      ],
      more: [L('Post a job', GH + 'stemed-jobs/#add'), L('Where to Publish', GH + 'STEMEd-Digest/publish.html'), L('Deadlines', GH + 'stemed-deadlines/')]
    }
  ];

  /* Where each number on a door links. */
  var STAT_URL = {
    pd: GH + 'stemed-professional-development/', libteach: ATLAS + '#p=formal_education&s=library',
    awardsteach: GH + 'stemed-awards/#recognizes=Teaching', articles: ATLAS + '#p=assessment_evaluation_research&s=articles',
    fundres: GH + 'stemed-funding/#kind=Research', conf: GH + 'stemed-conferences/',
    members: 'https://stemedplus.profile.hcommons.org/members/', sites: GH + 'stemed-start-here/sites/',
    jobs: GH + 'stemed-jobs/', grad: GH + 'stem-ed-research-programs/', awards: GH + 'stemed-awards/'
  };

  var FALLBACK = { pd: 43, libteach: 58, awardsteach: 32, articles: 484, fundres: 61, conf: 43, members: 1114, sites: 8, jobs: 213, grad: 136, awards: 43 };

  /* The address a link opens, given who you are (role), your field (a discipline id) and that field's label.
     Boards take the label (their own words); a value a board doesn't have just leaves that filter empty. */
  var FIELD_KEY = { pd: 'discipline', funding: 'discipline', awards: 'discipline', jobs: 'disc', tools: 'discipline' };
  function linkFor(link, role, field, fieldLabel) {
    var r = ROLES.filter(function (x) { return x.id === role; })[0];
    var href = link.href;
    if (link.kind === 'atlas') {
      var parts = [];
      var topic = (r && r.topic && !link.topic) ? r.topic : link.topic;
      if (topic) parts.push('p=' + topic);
      if (link.src) parts.push('s=' + link.src);
      if (field) parts.push('d=' + field);
      return ATLAS + (parts.length ? '#' + parts.join('&') : '');
    }
    if (!FIELD_KEY[link.kind]) return href;
    var base = href.split('#')[0], hash = href.indexOf('#') >= 0 ? href.split('#')[1].split('&') : [];
    function set(k, v) { hash = hash.filter(function (x) { return x.split('=')[0] !== k; }); hash.push(k + '=' + encodeURIComponent(v)); }
    if (r) {
      if (link.kind === 'pd' && r.pd) set('audience', r.pd);
      if (link.kind === 'funding' && r.funding) set('kind', r.funding);
      if (link.kind === 'awards' && r.awards) { var kv = r.awards.split('='); set(kv[0], kv[1]); }
      if (link.kind === 'jobs' && r.jobs) set('aud', r.jobs);
      if (link.kind === 'tools' && r.level) set('level', r.level);
    }
    if (fieldLabel) set(FIELD_KEY[link.kind], fieldLabel);
    return base + (hash.length ? '#' + hash.join('&') : '');
  }

  /* Counts from the Atlas's items, the same rules as the home page doors. */
  function countsFrom(atlas) {
    function count(src, topic) {
      return atlas.items.filter(function (i) { return i.s === src && (!topic || (i.p || []).indexOf(topic) >= 0); }).length;
    }
    return {
      pd: count('pd'), libteach: count('library', 'formal_education'), awardsteach: count('awards', 'formal_education'),
      articles: count('articles', 'assessment_evaluation_research'), fundres: count('funding', 'assessment_evaluation_research'),
      conf: count('conferences'), sites: count('sites'), jobs: count('jobs'), grad: count('grad'), awards: count('awards')
    };
  }

  function order(first) {
    var ids = DOORS.map(function (d) { return d.id; });
    if (ids.indexOf(first) < 0) return DOORS.slice();
    return [DOORS[ids.indexOf(first)]].concat(DOORS.filter(function (d) { return d.id !== first; }));
  }

  var api = { DOORS: DOORS, ROLES: ROLES, FAM: FAM, FALLBACK: FALLBACK, STAT_URL: STAT_URL, linkFor: linkFor, countsFrom: countsFrom, order: order };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  /* ---------- the page ---------- */
  var doc = root.document;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function svg(id, size) { return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICON[id] + '"></path></svg>'; }

  var params = new root.URLSearchParams(root.location.search);
  var state = { door: params.get('door') || (root.location.hash || '').replace('#', '') || 'teach', role: '', field: '', counts: {} };
  for (var k in FALLBACK) state.counts[k] = FALLBACK[k];
  var FIELDS = [];

  function num(key) { return Number(state.counts[key] || 0).toLocaleString('en-US'); }

  /* The strip: the home page's hallway, the same four doors. The door you came through stands open. */
  function hallDoor(d) {
    var c = FAM[d.fam].c, open = d.id === state.door;
    var TAN = '#b9a47c', EDGE = '#9c875f', PANE = 'background:#fbf8f1;box-shadow:inset 0 0 0 3px rgba(0,0,0,0.18);';
    return '<a class="sp-door' + (open ? ' is-open' : '') + '" href="?door=' + d.id + '" data-door="' + d.id + '"' + (open ? ' aria-current="page"' : '') + ' aria-label="I want to ' + esc(d.label.toLowerCase()) + '">' +
      '<span aria-hidden="true" style="width:100%;max-width:212px;height:16px;background:' + TAN + ';border:1px solid ' + EDGE + ';border-bottom:none;border-radius:3px 3px 0 0"></span>' +
      '<span style="width:calc(100% - 8px);max-width:204px;height:310px;box-sizing:border-box;padding:9px 9px 0;background:' + TAN + ';border:1px solid ' + EDGE + ';border-bottom:none;display:flex">' +
      '<span style="flex:1;background:#3b2f22;display:flex">' +
      '<span class="sp-leaf" style="position:relative;flex:1;display:flex;flex-direction:column;gap:12px;padding:14px 21px 16px 12px;background:' + c + ';box-shadow:inset 0 0 0 1px rgba(0,0,0,0.3)">' +
      '<span style="border-radius:4px;padding:10px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:5px;' + PANE + '">' +
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICON[d.id] + '"></path></svg>' +
      '<span style="font-size:13px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#4a3f2e">I want to</span></span>' +
      '<span style="min-height:104px;display:flex;align-items:center;justify-content:center;padding:10px 8px;border-radius:3px;' + PANE + '">' +
      '<span style="font-size:20px;font-weight:800;line-height:1.2;color:#0f1a0f;text-align:center">' + esc(d.label) + '</span></span>' +
      '<span aria-hidden="true" style="flex:1;border:3px solid rgba(0,0,0,0.22);border-radius:3px;box-shadow:inset 0 0 0 3px rgba(255,255,255,0.12)"></span>' +
      '<span aria-hidden="true" style="position:absolute;right:5px;top:58%;width:12px;height:12px;border-radius:50%;background:#d4ad4a;box-shadow:0 1px 2px rgba(0,0,0,0.35)"></span>' +
      '</span></span></span>' +
      '<span aria-hidden="true" style="width:100%;max-width:232px;height:9px;background:' + TAN + ';border-radius:2px"></span>' +
      '<span class="sp-here">' + (open ? 'You are here' : '') + '</span></a>';
  }
  function strip() {
    return '<div aria-hidden="true" class="hall-floor"></div><div class="sp-hall">' + DOORS.map(hallDoor).join('') + '</div><div aria-hidden="true" class="hall-base"></div>';
  }

  function linkHtml(l, cls) {
    return '<a class="' + (cls || '') + '" href="' + esc(linkFor(l, state.role, state.field, (FIELDS.filter(function (x) { return x.id === state.field; })[0] || {}).label)) + '">' + esc(l.t) + '</a>';
  }

  /* The steps in two groups: what anyone can search, and what needs a free account (solid circles). */
  function stepHtml(s, n) {
    return '<li class="step' + (s.account ? ' acct' : '') + '"><span class="num" aria-hidden="true">' + (n + 1) + '</span>' +
      '<span class="verb">' + esc(s.verb) + '</span>' +
      '<span class="stitle">' + esc(s.title) + '</span>' +
      '<span class="links">' + s.links.map(function (l) { return linkHtml(l, 'chip'); }).join('') + '</span>' +
      '<span class="why">' + esc(s.why) + '</span></li>';
  }
  function paths(d) {
    var numbered = d.steps.map(function (s, n) { return { s: s, n: n }; });
    function grp(acct, title, note) {
      var mine = numbered.filter(function (x) { return !!x.s.account === acct; });
      if (!mine.length) return '';
      return '<div class="grp' + (acct ? ' acct' : '') + '" style="flex-grow:' + mine.length + '">' +
        '<h3 class="sub grp-h"><span class="dot" aria-hidden="true"></span>' + title + ' <span class="grp-note">' + note + '</span></h3>' +
        '<ol class="path" start="' + (mine[0].n + 1) + '" style="--n:' + mine.length + '">' + mine.map(function (x) { return stepHtml(x.s, x.n); }).join('') + '</ol></div>';
    }
    return '<div class="paths">' + grp(false, 'Open to search', 'no account needed') +
      grp(true, 'Register on STEMEd+ Commons', '<a href="' + ORG + 'join-stemed/">free account</a>') + '</div>';
  }

  function section(d, i) {
    var f = FAM[d.fam];
    var fieldLabel = (FIELDS.filter(function (x) { return x.id === state.field; })[0] || {}).label;
    var beyond = d.beyond.map(function (b) { return { b: b, fits: state.field && b[3].indexOf(state.field) >= 0 }; })
      .sort(function (a, b) { return (b.fits ? 1 : 0) - (a.fits ? 1 : 0); });
    return '<section class="door-sec" id="' + d.id + '" aria-labelledby="h-' + d.id + '" style="--c:' + f.c + ';--dark:' + f.dark + ';--mid:' + f.mid + ';--tint:' + f.tint + '">' +
      '<div class="lintel" aria-hidden="true"><span class="cornice"></span><span class="molding"></span></div>' +
      '<div class="sec-in">' +
      '<p class="eyebrow">' + esc(d.group) + (i === 0 ? ' · the door you opened' : '') + '</p>' +
      '<h2 id="h-' + d.id + '"><span class="sec-icon">' + svg(d.id, 26) + '</span>I want to ' + esc(d.label.charAt(0).toLowerCase() + d.label.slice(1)) + '</h2>' +
      '<p class="blurb">' + esc(d.blurb) + '</p>' +
      '<p class="stats">' + d.stats.map(function (s) { return '<a href="' + esc(STAT_URL[s[0]]) + '"><strong data-sp-count="' + s[0] + '">' + num(s[0]) + '</strong> ' + esc(s[1]) + '</a>'; }).join('') + '</p>' +
      paths(d) +
      '<div class="pair">' +
      '<div class="story"><h3 class="sub">Someone like you</h3><p class="who">' + esc(d.story.who) + '</p><ol>' + d.story.lines.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol><p class="note">An example from the STEMEd+ user journeys.</p></div>' +
      '<div class="beyond"><h3 class="sub">Trusted resources beyond STEMEd+</h3><ul>' + beyond.map(function (o) {
        var b = o.b;
        return '<li><a href="' + esc(b[1]) + '">' + esc(b[0]) + '</a>' + (o.fits ? ' <span class="fits">Fits ' + esc(fieldLabel) + '</span>' : '') + '<span>' + esc(b[2]) + '</span></li>';
      }).join('') + '</ul></div></div>' +
      '<p class="more">When you’re ready for more: ' + d.more.map(function (l) { return linkHtml(l); }).join(' · ') + '</p>' +
      '</div><span class="base" aria-hidden="true"></span></section>';
  }

  function render() {
    doc.getElementById('strip').innerHTML = strip();
    doc.getElementById('doors').innerHTML = order(state.door).map(section).join('');
    var r = ROLES.filter(function (x) { return x.id === state.role; })[0];
    var fl = (FIELDS.filter(function (x) { return x.id === state.field; })[0] || {}).label;
    var parts = [r && r.label, fl].filter(Boolean);
    var sum = doc.getElementById('narrow-summary');
    sum.hidden = !parts.length;
    sum.querySelector('strong').textContent = parts.join(' · ');
  }

  function roleButtons() {
    doc.getElementById('roles').innerHTML = ROLES.map(function (r) {
      return '<button type="button" class="role" data-role="' + r.id + '" aria-pressed="' + (state.role === r.id) + '">' + esc(r.label) + '</button>';
    }).join('');
  }

  function go(door, focus) {
    state.door = door;
    if (root.history && root.history.replaceState) root.history.replaceState(null, '', '?door=' + door);
    render();
    if (focus) { var h = doc.getElementById('h-' + door); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
    var s = doc.getElementById(door); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  doc.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('a.sp-door');
    if (m) { e.preventDefault(); go(m.getAttribute('data-door'), true); return; }
    var b = e.target.closest && e.target.closest('button.role');
    if (b) { var id = b.getAttribute('data-role'); state.role = state.role === id ? '' : id; roleButtons(); render(); return; }
    if (e.target.id === 'narrow-clear') { state.role = ''; state.field = ''; doc.getElementById('field').value = ''; roleButtons(); render(); }
  });
  doc.getElementById('field').addEventListener('change', function (e) { state.field = e.target.value; render(); });

  roleButtons();
  render();

  fetch(GH + 'stemed-atlas/atlas.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (a) {
    var c = countsFrom(a);
    for (var k in c) if (c[k] > 0) state.counts[k] = c[k];
    FIELDS = (a.disciplines || []).map(function (d) { return { id: d.id, label: d.label }; });
    var sel = doc.getElementById('field');
    sel.innerHTML = '<option value="">Any field</option>' + FIELDS.map(function (f) { return '<option value="' + esc(f.id) + '">' + esc(f.label) + '</option>'; }).join('');
    sel.value = state.field;
    var when = doc.getElementById('asof');
    if (when && a.generated) when.textContent = new Date(a.generated).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    render();
  }).catch(function () {});
  fetch(GH + 'stemed-start-here/members.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
    if (d.count > 0) { state.counts.members = d.count; render(); }
  }).catch(function () {});
})(typeof window !== 'undefined' ? window : this);

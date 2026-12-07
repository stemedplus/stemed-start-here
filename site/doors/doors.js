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
  var DATA = 'https://works.hcommons.org/collections/stemedplus-data/?q=&l=list&p=1&s=10&sort=newest';
  var MEMBERS_GROUP = ORG + 'stemed-groups/stemed-commons-discussion-group/';

  var FAM = {
    green: { c: '#044f3b', dark: '#003927', mid: '#b5dfce', tint: '#e7f8f1' },
    rust: { c: '#b75400', dark: '#743100', mid: '#f0cbb8', tint: '#fff0e8' }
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
      id: 'teach', fam: 'green', group: 'Teaching & Research', label: 'Improve my teaching',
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
      id: 'study', fam: 'green', group: 'Teaching & Research', label: 'Study teaching and learning',
      blurb: 'Keep up with new research, fund and present your own, and share instruments and data so others can build on them.',
      stats: [['articles', 'new articles'], ['fundres', 'funding calls'], ['conf', 'conferences']],
      steps: [
        { verb: 'Read', title: 'What’s new in your area', links: [L('New research in the Digest', GH + 'STEMEd-Digest/'), L('Research on the Atlas', ATLAS + '#p=assessment_evaluation_research', 'atlas', { topic: 'assessment_evaluation_research' })], why: 'New articles every week, mapped by field and topic.' },
        { verb: 'Fund', title: 'Your next study', links: [L('Research funding', GH + 'stemed-funding/#kind=Research', 'funding'), L('Deadlines', GH + 'stemed-deadlines/')], why: 'Open calls with their deadlines, in one place.' },
        { verb: 'Present', title: 'And publish', links: [L('Education conferences', GH + 'stemed-conferences/#kind=education'), L('Where to Publish', GH + 'STEMEd-Digest/publish.html')], why: 'Meetings, proposal deadlines, and journals that take education research.' },
        { verb: 'Share', title: 'Papers, instruments, and data', account: true, links: [L('Add a Work Helper', GH + 'stemed-start-here/add-a-work/'), L('STEMEd+ Data', DATA)], why: 'DOIs and versions, so others can find, cite, and reuse your work.' },
        { verb: 'Partner', title: 'When your proposal needs a home', links: [L('Partner with STEMEd+', ORG + 'collaborate/')], why: 'A site, a repository, and data plan wording that outlive the grant.' }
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
      id: 'people', fam: 'rust', group: 'People & Careers', label: 'Find people to work with',
      blurb: 'Find collaborators by what they work on and what they offer, join the conversations, and make yourself easy to find.',
      stats: [['members', 'members'], ['sites', 'member sites']],
      steps: [
        { verb: 'Find', title: 'People by topic and skill', links: [L('People to Meet', GH + 'stemed-collaborators/')], why: 'Search by interest, or see who offers what you need.' },
        { verb: 'Join', title: 'A conversation', links: [L('Lists to Join', GH + 'stemed-lists/'), L('Groups', ORG + 'stemed-groups/')], why: 'Topic and project lists you can reply to from your inbox.' },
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
      id: 'career', fam: 'rust', group: 'People & Careers', label: 'Grow my career',
      blurb: 'Find your next position or program, get recognized, and show your work to the people who are hiring.',
      stats: [['jobs', 'open jobs'], ['grad', 'graduate programs'], ['awards', 'awards and fellowships']],
      steps: [
        { verb: 'Find', title: 'Your next position', links: [L('Jobs', GH + 'stemed-jobs/', 'jobs')], why: 'Faculty, postdoc, graduate, and staff roles.' },
        { verb: 'Train', title: 'Build your skills', links: [L('Graduate programs', GH + 'stem-ed-research-programs/'), L('Professional development', GH + 'stemed-professional-development/', 'pd')], why: 'Where to study, and programs for every career stage.' },
        { verb: 'Fund', title: 'And get recognized', links: [L('Fellowships and training funds', GH + 'stemed-funding/#kind=Students%20and%20training', 'funding'), L('Awards', GH + 'stemed-awards/', 'awards')], why: 'Fellowships, travel funds, and awards with their dates.' },
        { verb: 'Show', title: 'Your work', account: true, links: [L('Profile Helper', GH + 'stemed-start-here/profile-helper/'), L('Add a Work Helper', GH + 'stemed-start-here/add-a-work/')], why: 'A profile search committees can find, with your posters and papers.' },
        { verb: 'Present', title: 'Where people will see it', links: [L('Conferences', GH + 'stemed-conferences/')], why: 'Meetings and their proposal deadlines.' }
      ],
      story: { who: 'Dev, on the job market', lines: ['Found the Jobs board through a link a friend posted.', 'Checked Funding for dissertation fellowships and Where to Publish for a first journal.', 'Added his posters and a preprint to the Library, so they show on his profile.', 'Made his card findable by topic on People to Meet.', 'Applied, with DOIs he could cite on his CV.'] },
      beyond: [
        ['Pathways to Science', 'https://www.pathwaystoscience.org/', 'Fellowships, internships, and postdocs in STEM', []]
      ],
      more: [L('Post a job', GH + 'stemed-jobs/#add'), L('Where to Publish', GH + 'STEMEd-Digest/publish.html'), L('Deadlines', GH + 'stemed-deadlines/')]
    }
  ];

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

  var api = { DOORS: DOORS, ROLES: ROLES, FAM: FAM, FALLBACK: FALLBACK, linkFor: linkFor, countsFrom: countsFrom, order: order };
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

  /* The strip: the home page's doors, exactly (same lintels, windows, signs, knobs, and stoops), without the
     number plaques, since each section below shows its own numbers. The door you came through stands open. */
  var GROUPS = [['Teaching & Research', 'green', ['teach', 'study']], ['People & Careers', 'rust', ['people', 'career']]];
  var DIAMOND = '<span aria-hidden="true" style="flex:none;width:9px;height:9px;background:#0f1a0f;transform:rotate(45deg);border-radius:0 50% 0 50%"></span>';
  function homeDoor(d) {
    var f = FAM[d.fam], c = f.c, open = d.id === state.door;
    return '<div style="display:flex;flex-direction:column;align-items:center">' +
      '<a class="sp-door' + (open ? ' is-open' : '') + '" href="?door=' + d.id + '" data-door="' + d.id + '"' + (open ? ' aria-current="page"' : '') + ' aria-label="I want to ' + esc(d.label.toLowerCase()) + '" style="display:flex;width:100%;max-width:214px;text-decoration:none">' +
      '<span aria-hidden="true" style="width:100%;height:316px;box-sizing:border-box;padding:10px 10px 0;background:#ffffff;border:1px solid ' + f.mid + ';border-bottom:none;border-radius:107px 107px 0 0;display:flex">' +
      '<span style="flex:1;display:flex;background:#fff3dc;border-radius:97px 97px 0 0">' +
      '<span class="sp-leaf" style="position:relative;flex:1;display:flex;flex-direction:column;gap:14px;padding:40px 20px 18px;box-sizing:border-box;background:#f3ecdc;border:4px solid ' + c + ';border-bottom:none;border-radius:97px 97px 0 0">' +
      '<span style="align-self:center;width:72%;display:flex;flex-direction:column;align-items:center;gap:4px;padding:14px 6px 10px;background:#ffffff;border:4px solid ' + c + ';border-radius:60px 60px 6px 6px">' +
      '<span style="width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:' + f.tint + ';color:' + c + '">' + svg(d.id, 22) + '</span>' +
      '<span style="font-size:13px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#4a3f2e;white-space:nowrap">I want to</span></span>' +
      '<span style="flex:1;display:flex;align-items:center;justify-content:center;padding:10px 6px;background:#ffffff;border:4px solid ' + c + ';border-radius:4px;font-size:18px;font-weight:800;line-height:1.2;color:#0f1a0f;text-align:center">' + esc(d.label) + '</span>' +
      '<span style="position:absolute;right:4px;top:58%;width:13px;height:13px;border-radius:50%;background:' + c + '"></span>' +
      '</span></span></span></a>' +
      '<span aria-hidden="true" style="width:100%;max-width:228px;height:9px;background:#b9a47c;border-radius:2px"></span>' +
      '<span class="sp-here" style="margin:10px 0 24px;font-size:14px;font-weight:800;color:' + c + ';visibility:' + (open ? 'visible' : 'hidden') + '">You are here</span>' +
      '</div>';
  }
  function strip() {
    return GROUPS.map(function (g) {
      var f = FAM[g[1]];
      var doors = g[2].map(function (id) { return DOORS.filter(function (d) { return d.id === id; })[0]; });
      return '<section aria-label="' + esc(g[0].replace('&', 'and')) + '" style="display:flex;flex-direction:column;padding:0 40px;background:#ffffff">' +
        '<span aria-hidden="true" style="display:block;height:18px;margin:0 -48px;background:' + f.c + ';border-radius:3px"></span>' +
        '<span aria-hidden="true" style="display:block;height:6px;margin:0 -43px;background:' + f.dark + '"></span>' +
        '<p class="sp-name" style="margin:0 -40px 30px;padding:16px 20px 15px;background:#ffffff;border-bottom:3px solid ' + f.dark + ';display:flex;align-items:center;justify-content:center;gap:18px;font-family:Georgia,\'Times New Roman\',serif;font-size:24px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#0f1a0f;line-height:1.2;text-align:center">' + DIAMOND + '<span>' + esc(g[0]) + '</span>' + DIAMOND + '</p>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:30px">' + doors.map(homeDoor).join('') + '</div>' +
        '<span aria-hidden="true" style="display:block;height:10px;margin:auto -40px 0;background:' + f.dark + ';border-radius:3px 3px 0 0"></span>' +
        '</section>';
    }).join('');
  }

  function linkHtml(l, cls) {
    return '<a class="' + (cls || '') + '" href="' + esc(linkFor(l, state.role, state.field, (FIELDS.filter(function (x) { return x.id === state.field; })[0] || {}).label)) + '">' + esc(l.t) + '</a>';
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
      '<p class="stats">' + d.stats.map(function (s) { return '<span><strong data-sp-count="' + s[0] + '">' + num(s[0]) + '</strong> ' + esc(s[1]) + '</span>'; }).join('') + '</p>' +
      '<h3 class="sub">Your path through STEMEd+</h3>' +
      '<ol class="path">' + d.steps.map(function (s, n) {
        return '<li class="step' + (s.account ? ' acct' : '') + '"><span class="num" aria-hidden="true">' + (n + 1) + '</span>' +
          '<span class="verb">' + esc(s.verb) + (s.account ? ' <span class="tag">free account</span>' : '') + '</span>' +
          '<span class="stitle">' + esc(s.title) + '</span>' +
          '<span class="links">' + s.links.map(function (l) { return linkHtml(l, 'chip'); }).join('') + '</span>' +
          '<span class="why">' + esc(s.why) + '</span></li>';
      }).join('') + '</ol>' +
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

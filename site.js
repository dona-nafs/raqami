/* Dona — علم النفس الرقمي
   Interactive study site. Content comes only from chapterN.json files. */
(function () {
  'use strict';

  var CHAPTERS = [];
  var MAX_CHAPTERS = 12;
  var SITE_NAME = 'Dona — علم النفس الرقمي';
  var NAV = [
    { key: 'home', label: 'الرئيسية' },
    { key: 'lessons', label: 'الدروس' },
    { key: 'terms', label: 'المصطلحات' },
    { key: 'thinkers', label: 'المفكرون' },
    { key: 'compare', label: 'المقارنات' },
    { key: 'bank', label: 'الأسئلة' },
    { key: 'exam', label: 'امتحان' }
  ];
  var LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
  var TF_KEYS = ['✓', '✗'];
  var root = document.getElementById('root');
  var bank = {};        /* chapterIndex -> {filter, order, idx, picks} */
  var exam = null;      /* {ch, questions, picks, idx, endsAt, timer, submitted} */
  var pendingScroll = null;  /* element id to scroll to after render */

  /* ------------------------------------------------------------------ utils */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* wrap latin terms / parentheticals in <bdi> so RTL text keeps them intact */
  function inline(s) {
    var parts = String(s == null ? '' : s).split(/(\([A-Za-z0-9][^)]{0,90}\)|[A-Za-z][A-Za-z0-9&.\-’' ]{1,60})/g);
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      out += (i % 2 === 1) ? '<bdi>' + esc(parts[i]) + '</bdi>' : esc(parts[i]);
    }
    return out;
  }

  function paras(text, cls) {
    return String(text || '').split(/\n+/).map(function (line) {
      return line.trim();
    }).filter(Boolean).map(function (line) {
      var m = line.match(/^([^:：]{3,42})[:：]\s*(.+)$/);
      if (m) {
        return '<p class="' + (cls || 'file-p') + '"><strong class="file-strong">' + inline(m[1]) + ':</strong> ' + inline(m[2]) + '</p>';
      }
      return '<p class="' + (cls || 'file-p') + '">' + inline(line) + '</p>';
    }).join('');
  }

  function firstSentence(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    var m = t.match(/^(.{40,190}?[.؟!])\s/);
    return m ? m[1] : t.slice(0, 170) + (t.length > 170 ? '…' : '');
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function fmtTime(ms) {
    if (ms < 0) ms = 0;
    var total = Math.floor(ms / 1000);
    var m = Math.floor(total / 60);
    var s = total % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function qKind(q) { return q.type === 'tf' ? 'tf' : 'mcq'; }
  function kindLabel(q) { return q.type === 'tf' ? 'صح وخطأ' : 'اختيار من متعدد'; }
  function optionKey(q, i) { return q.type === 'tf' ? TF_KEYS[i] || '' : LETTERS[i] || ''; }

  /* -------------------------------------------------------------- hero art */
  function heroArt(chIndex) {
    var id = 'h' + chIndex;
    var cx = 600, cy = 262;

    /* rings */
    var rings = '';
    [70, 118, 176, 244, 320, 400].forEach(function (r, k) {
      rings += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#d7b276" stroke-width="' + (k === 2 ? 1.6 : 1) + '" opacity="' + (0.30 - k * 0.038).toFixed(2) + '"/>';
    });

    /* radial ticks */
    var ticks = '';
    for (var t = 0; t < 36; t++) {
      var a = (t / 36) * Math.PI * 2 + (chIndex % 2 ? Math.PI / 36 : 0);
      var r1 = 118, r2 = t % 3 === 0 ? 176 : 148;
      var x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1;
      var x2 = cx + Math.cos(a) * r2, y2 = cy + Math.sin(a) * r2;
      ticks += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="#d7b276" stroke-width="1" opacity="' + (t % 3 === 0 ? 0.42 : 0.22) + '"/>';
    }

    /* 12-point star medallion */
    function poly(n, r, off) {
      var pts = [];
      for (var k = 0; k < n; k++) {
        var ang = (k / n) * Math.PI * 2 + off;
        pts.push((cx + Math.cos(ang) * r).toFixed(1) + ',' + (cy + Math.sin(ang) * r).toFixed(1));
      }
      return pts.join(' ');
    }
    var rot = (chIndex % 2 ? 0.26 : 0);
    var star =
      '<polygon points="' + poly(12, 70, rot) + '" fill="none" stroke="#d7b276" stroke-width="1.4" opacity="0.8"/>' +
      '<polygon points="' + poly(12, 70, rot + Math.PI / 12) + '" fill="none" stroke="#d7b276" stroke-width="1.1" opacity="0.45"/>' +
      '<polygon points="' + poly(6, 70, rot) + '" fill="none" stroke="#d7b276" stroke-width="1.2" opacity="0.6"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="24" fill="none" stroke="#d7b276" stroke-width="1.2" opacity="0.75"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="7" fill="#d7b276" opacity="0.85"/>';

    /* satellites: small nodes on the outer ring */
    var sats = '';
    var count = chIndex % 2 ? 8 : 6;
    for (var s = 0; s < count; s++) {
      var sa = (s / count) * Math.PI * 2 + (chIndex % 2 ? 0.4 : 0.1);
      var sx = cx + Math.cos(sa) * 320, sy = cy + Math.sin(sa) * 320;
      sats += '<circle cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="5.5" fill="none" stroke="#d7b276" stroke-width="1.2" opacity="0.55"/>' +
        '<circle cx="' + sx.toFixed(1) + '" cy="' + sy.toFixed(1) + '" r="1.8" fill="#d7b276" opacity="0.6"/>';
    }

    /* wide baseline waveform */
    var wave = '<path d="M0 470h180l26-34 22 68 26-96 24 62 20-40h150l30-26 22 52 24-74 26 48 18-26h150l28-30 20 60 24-88 24 58 18-40h156" fill="none" stroke="#d7b276" stroke-width="1.1" opacity="0.16" stroke-linejoin="round"/>';

    /* corner flourishes */
    var corners =
      '<path d="M0 0h96" stroke="#d7b276" stroke-width="1" opacity="0.22"/><path d="M0 0v96" stroke="#d7b276" stroke-width="1" opacity="0.22"/>' +
      '<path d="M1200 0h-96" stroke="#d7b276" stroke-width="1" opacity="0.22"/><path d="M1200 0v96" stroke="#d7b276" stroke-width="1" opacity="0.22"/>' +
      '<path d="M0 520h96" stroke="#d7b276" stroke-width="1" opacity="0.22"/><path d="M0 520v-96" stroke="#d7b276" stroke-width="1" opacity="0.22"/>' +
      '<path d="M1200 520h-96" stroke="#d7b276" stroke-width="1" opacity="0.22"/><path d="M1200 520v-96" stroke="#d7b276" stroke-width="1" opacity="0.22"/>';

    /* sparkles */
    var spark = '';
    [[150, 120], [1046, 132], [232, 400], [980, 396], [96, 262], [1104, 262]].forEach(function (p, k) {
      spark += '<path d="M' + p[0] + ' ' + (p[1] - 7) + 'l2.4 5 5 2.4-5 2.4-2.4 5-2.4-5-5-2.4 5-2.4z" fill="#d7b276" opacity="' + (0.30 + (k % 3) * 0.12) + '"/>';
    });

    return '' +
      '<div class="psy-hero-art">' +
      '<svg viewBox="0 0 1200 520" role="img" aria-label="زخرفة الفصل" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
      '<radialGradient id="bg' + id + '" cx="50%" cy="46%" r="72%">' +
      '<stop offset="0%" stop-color="#33260f"/><stop offset="46%" stop-color="#1e1710"/><stop offset="100%" stop-color="#120d08"/>' +
      '</radialGradient>' +
      '<radialGradient id="glow' + id + '" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0%" stop-color="#d7b276" stop-opacity="0.16"/><stop offset="70%" stop-color="#d7b276" stop-opacity="0.04"/><stop offset="100%" stop-color="#d7b276" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<filter id="grain' + id + '"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/>' +
      '<feColorMatrix type="saturate" values="0"/></filter>' +
      '</defs>' +
      '<rect width="1200" height="520" fill="url(#bg' + id + ')"/>' +
      '<rect width="1200" height="520" filter="url(#grain' + id + ')" opacity="0.055"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="420" fill="url(#glow' + id + ')"/>' +
      wave +
      rings + ticks + sats + star + corners + spark +
      '<rect x="0.5" y="0.5" width="1199" height="519" fill="none" stroke="#d7b276" stroke-opacity="0.18"/>' +
      '</svg></div>';
  }

  /* ------------------------------------------------------------------ shell */
  function chapterSwitch(chIndex, page) {
    if (CHAPTERS.length < 2) {
      var only = CHAPTERS[chIndex] || {};
      return '<div class="psy-switch"><span class="psy-switch-pill is-active">' + esc(only.chapter || 'الفصل') + '</span></div>';
    }
    var pills = CHAPTERS.map(function (c, i) {
      var active = i === chIndex ? ' is-active' : '';
      return '<a class="psy-switch-pill' + active + '" href="#/c' + (i + 1) + '/' + (page === 'home' ? '' : page) + '">' + esc(c.chapter || ('الفصل ' + (i + 1))) + '</a>';
    }).join('');
    return '<div class="psy-switch">' + pills + '</div>';
  }

  function navBar(chIndex, page) {
    var items = NAV.map(function (n) {
      var active = n.key === page || (n.key === 'lessons' && page === 'lesson') ? ' is-active' : '';
      var href = '#/c' + (chIndex + 1) + (n.key === 'home' ? '' : '/' + n.key);
      return '<a class="psy-navlink' + active + '" href="' + href + '">' + n.label + '</a>';
    }).join('');
    return '<nav class="psy-nav">' + items + '</nav>';
  }

  function quickNav(chIndex, page) {
    var others = [
      { key: 'lessons', label: 'الدروس' },
      { key: 'terms', label: 'المصطلحات' },
      { key: 'thinkers', label: 'المفكرون' },
      { key: 'compare', label: 'المقارنات' },
      { key: 'bank', label: 'الأسئلة' },
      { key: 'exam', label: 'امتحان' }
    ].filter(function (o) { return o.key !== page; });
    return '<nav class="psy-quick"><span class="psy-quick-label">روح لقسم تاني</span>' +
      others.map(function (o) {
        return '<a class="psy-quick-link" href="#/c' + (chIndex + 1) + '/' + o.key + '">' + o.label + '</a>';
      }).join('') + '</nav>';
  }

  function closing(ch) {
    return '<footer class="file-closing">المحتوى كله من ملفات الفصل، من غير أي حاجة من برّه.</footer>';
  }

  function group(label, heading, body, extraClass) {
    return '<section class="file-group' + (extraClass ? ' ' + extraClass : '') + '">' +
      '<hgroup class="file-group-head"><p class="file-group-label">' + label + '</p>' +
      '<h2 class="file-group-heading">' + heading + '</h2></hgroup>' + body + '</section>';
  }

  function headerBlock(ch) {
    return '<header class="file-header"><h1 class="file-title">' + esc(ch.title) + '</h1>' +
      '<p class="file-fact">' + esc(ch.chapter) + '</p></header>';
  }

  /* ------------------------------------------------------------------ pages */
  function pageHome(ch, i) {
    var stats = [
      { n: ch.lessons.length, l: 'درس' },
      { n: ch.terms.length, l: 'مصطلح' },
      { n: ch.thinkers.length, l: 'مفكر' },
      { n: ch.questions.length, l: 'سؤال' }
    ].map(function (s) {
      return '<div class="psy-stat"><span class="psy-stat-num">' + s.n + '</span><span class="psy-stat-label">' + s.l + '</span></div>';
    }).join('');

    var cards = [
      { k: 'lessons', t: 'الدروس', d: ch.lessons.length + ' درس في صفحة واحدة، ورا بعضهم، بفهرس فوق.' },
      { k: 'terms', t: 'المصطلحات', d: ch.terms.length + ' مصطلح بتعريفه.' },
      { k: 'thinkers', t: 'المفكرون', d: ch.thinkers.length + ' كارت للمفكرين والمراجع، كل واحد بنقطه.' },
      { k: 'compare', t: 'المقارنات', d: ch.comparisons.length + ' مقارنات في جداول بين المواقف اللي بتتلخبط.' },
      { k: 'bank', t: 'الأسئلة', d: ch.questions.length + ' سؤال، واحد ورا التاني، بإجابة فورية وسبب.' },
      { k: 'exam', t: 'امتحان', d: '20 سؤال عشوائية، مؤقت 15 دقيقة، ونتيجة ومراجعة.' }
    ].map(function (c, n) {
      return '<a class="psy-navcard" href="#/c' + (i + 1) + '/' + c.k + '">' +
        '<span class="psy-navnum">' + (n + 1) + '</span>' +
        '<h3>' + c.t + '</h3><p>' + c.d + '</p></a>';
    }).join('');

    return '<section class="psy-hero">' + heroArt(i + 1) +
      '<div class="psy-hero-badge">' + (i + 1) + '</div>' +
      '<div class="psy-hero-copy">' +
      '<p class="psy-kicker">' + esc(ch.chapter) + '</p>' +
      '<h1 class="psy-hero-title">' + esc(ch.title) + '</h1>' +
      '<p class="psy-hero-sub">' + inline(firstSentence(ch.intro)) + '</p>' +
      '</div></section>' +
      '<div class="psy-stats">' + stats + '</div>' +
      group(esc(ch.chapter), 'إيه اللي في الفصل', paras(ch.intro)) +
      group('أقسام الفصل', 'اختار من فين تبدأ', '<div class="psy-navgrid">' + cards + '</div>');
  }

  /* lessons read as one continuous page: grouped sections + a small index */
  var GROUP_TARGET = 6;

  function lessonGroups(total) {
    var g = Math.max(1, Math.round(total / GROUP_TARGET));
    if (g > total) g = total;
    var base = Math.floor(total / g), rem = total % g, start = 0, out = [];
    for (var k = 0; k < g; k++) {
      var size = base + (k < rem ? 1 : 0);
      out.push({ from: start + 1, to: start + size });
      start += size;
    }
    return out;
  }

  function pageLessons(ch, i) {
    var groups = lessonGroups(ch.lessons.length);

    var index = groups.map(function (g, k) {
      return '<button class="psy-read-jump" type="button" data-act="jump" data-target="read-g' + (k + 1) + '">' +
        'الدروس ' + g.from + '–' + g.to + '</button>';
    }).join('');

    var body = groups.map(function (g, k) {
      var lessons = '';
      for (var n = g.from; n <= g.to; n++) {
        var l = ch.lessons[n - 1];
        lessons += '<article class="psy-read-lesson" id="lesson-' + n + '">' +
          '<h3 class="psy-read-lesson-title"><span class="psy-read-num">' + n + '</span>' +
          '<span class="psy-read-lesson-name">' + inline(l.title) + '</span></h3>' +
          '<div class="psy-read-body">' + paras(l.body) + '</div></article>';
      }
      return '<section class="psy-read-group" id="read-g' + (k + 1) + '">' +
        '<header class="psy-read-head">' +
        '<p class="psy-read-label">المجموعة ' + (k + 1) + '</p>' +
        '<h2 class="psy-read-title">الدروس ' + g.from + '–' + g.to + '</h2>' +
        '<p class="psy-read-open">' + inline(ch.lessons[g.from - 1].title) + '</p>' +
        '</header>' + lessons + '</section>';
    }).join('<div class="psy-divider psy-read-sep"><span>✦</span></div>');

    return group('الدروس', 'كل دروس الفصل في صفحة واحدة',
        '<p class="file-p">' + ch.lessons.length + ' درس ورا بعضهم في نفس الصفحة، انزل بالتمرير من فوق لتحت. الفهرس ده بينقلك على طول لأي مجموعة.</p>' +
        '<div class="psy-read-index">' + index + '</div>') +
      '<div class="psy-read">' + body + '</div>';
  }

  function pageTerms(ch, i) {
    var cards = ch.terms.map(function (t, n) {
      return '<article class="psy-term" data-term="' + esc((t.term + ' ' + t.definition).toLowerCase()) + '">' +
        '<h3 class="psy-term-name">' + inline(t.term) + '</h3>' +
        '<p class="psy-term-def">' + inline(t.definition) + '</p></article>';
    }).join('');
    return group('المصطلحات', 'مصطلحات الفصل',
        '<p class="file-p">' + ch.terms.length + ' مصطلح بتعريفه من الملخص. دوّر على أي كلمة واقفة معاك.</p>' +
        '<div class="psy-search"><input id="termSearch" type="search" placeholder="دوّر على مصطلح…" aria-label="بحث في المصطلحات" autocomplete="off">' +
        '<span class="psy-search-count" id="termCount">' + ch.terms.length + ' مصطلح</span></div>') +
      group(ch.terms.length + ' مصطلح', 'المصطلحات واحد واحد', '<div class="psy-terms" id="termList">' + cards + '</div>');
  }

  function pageThinkers(ch, i) {
    var cards = ch.thinkers.map(function (t) {
      var name = t.name || '';
      var latin = '';
      var m = name.match(/^(.*?)\s*\(([A-Za-z][^)]*)\)\s*$/);
      if (m) { name = m[1]; latin = m[2]; }
      var points = (t.points || []).map(function (p) { return '<li>' + inline(p) + '</li>'; }).join('');
      return '<article class="psy-card">' +
        '<h3 class="psy-card-name">' + inline(name) + '</h3>' +
        (latin ? '<p class="psy-latin">' + esc(latin) + '</p>' : '') +
        (t.meta ? '<p class="psy-meta">' + inline(t.meta) + '</p>' : '') +
        (points ? '<ul class="file-bullets psy-card-points">' + points + '</ul>' : '') +
        '</article>';
    }).join('');
    if (!ch.thinkers.length) return group('المفكرون', 'كروت المفكرين', '<p class="psy-empty">مفيش كروت مفكرين في الفصل ده.</p>');
    return group('المفكرون', 'كروت المفكرين',
        '<p class="file-p">كل مفكر أو مرجع في الفصل، بتعريف مختصر والنقط اللي بيسأل عليها.</p>') +
      group(ch.thinkers.length + ' كارت', 'المفكرون واحد واحد', '<div class="psy-cards">' + cards + '</div>');
  }

  function comparisonTable(c) {
    var cols = c.columns || [];
    var rows = c.rows || [];
    var firstIsLabel = rows.length > 0 && cols.length === (rows[0].values || []).length + 1;
    var headCols = firstIsLabel ? cols.slice(1) : cols;
    var labelHead = firstIsLabel ? cols[0] : 'الخاصية';
    var thead = '<tr><th class="file-table-corner"><span class="file-visually-hidden">' + esc(labelHead) + '</span></th>' +
      headCols.map(function (h, n) {
        return '<th><span class="file-strong">' + inline(h) + '</span><span class="file-secondary">' + (n + 1) + '</span></th>';
      }).join('') + '</tr>';
    var tbody = rows.map(function (r) {
      var cells = (r.values || []).map(function (v, n) {
        return '<td><span class="file-cell-label">' + inline(r.label || (headCols[n] || '')) + '</span><bdi>' + inline(v) + '</bdi></td>';
      }).join('');
      return '<tr><th>' + inline(r.label) + '</th>' + cells + '</tr>';
    }).join('');
    var count = headCols.length + 1;
    return '<div class="file-table-scroll"><table class="file-table is-options is-stacking" style="--file-table-columns:' + count + '">' +
      '<caption class="file-visually-hidden">' + inline(c.title) + '</caption>' +
      '<thead>' + thead + '</thead><tbody>' + tbody + '</tbody></table></div>';
  }

  function pageCompare(ch, i) {
    var blocks = ch.comparisons.map(function (c) {
      return group(inline(c.title), 'المقارنة', comparisonTable(c));
    }).join('<div class="psy-divider"><span>✦</span></div>');
    if (!ch.comparisons.length) return group('المقارنات', 'المواقف جنب بعض', '<p class="psy-empty">مفيش مقارنات في الفصل ده.</p>');
    return group('المقارنات', 'المواقف جنب بعض',
        '<p class="file-p">' + ch.comparisons.length + ' مقارنات بين المواقف اللي بتتلخبط في الامتحان. على الموبايل الجدول بيتفتح تحت بعضه.</p>') +
      blocks;
  }

  /* -------------------------------------------------------------- bank page */
  function loadBankState(i) {
    if (bank[i]) return bank[i];
    var st = { filter: 'all', order: null, idx: 0, picks: {} };
    try {
      var raw = localStorage.getItem('raqami:bank:c' + (i + 1));
      if (raw) {
        var saved = JSON.parse(raw);
        if (saved && saved.filter) {
          st.filter = saved.filter;
          st.picks = saved.picks || {};
          st.order = saved.order || null;
          st.idx = saved.idx || 0;
        }
      }
    } catch (e) { }
    bank[i] = st;
    return st;
  }

  function saveBankState(i) {
    try { localStorage.setItem('raqami:bank:c' + (i + 1), JSON.stringify(bank[i])); } catch (e) { }
  }

  function bankIndices(ch, st) {
    var all = ch.questions.map(function (q, n) { return n; });
    if (st.filter === 'mcq') all = all.filter(function (n) { return ch.questions[n].type !== 'tf'; });
    if (st.filter === 'tf') all = all.filter(function (n) { return ch.questions[n].type === 'tf'; });
    return all;
  }

  function bankOrder(ch, st) {
    var base = bankIndices(ch, st);
    if (!st.order) return base;
    var kept = st.order.filter(function (n) { return base.indexOf(n) >= 0; });
    var missing = base.filter(function (n) { return kept.indexOf(n) < 0; });
    return kept.concat(missing);
  }

  function bankCounts(ch) {
    var mcq = 0, tf = 0;
    ch.questions.forEach(function (q) { if (q.type === 'tf') tf++; else mcq++; });
    return { mcq: mcq, tf: tf, all: ch.questions.length };
  }

  function optionHtml(q, n, picked, revealed, isExam) {
    var cls = 'psy-opt';
    if (revealed) {
      if (n === q.answer) cls += ' is-right';
      else if (picked === n) cls += ' is-wrong';
      else cls += ' is-dim';
    } else if (picked === n) {
      cls += ' is-picked';
    }
    return '<button class="' + cls + '" type="button" data-act="pick" data-n="' + n + '"' + (revealed ? ' disabled' : '') + '>' +
      '<span class="psy-opt-key">' + optionKey(q, n) + '</span><span>' + inline(q.options[n]) + '</span></button>';
  }

  function bankQuestionHtml(ch, st, i) {
    var order = bankOrder(ch, st);
    if (!order.length) return '<p class="psy-empty">مفيش أسئلة في النوع ده.</p>';
    if (st.idx >= order.length) st.idx = order.length - 1;
    if (st.idx < 0) st.idx = 0;
    var qi = order[st.idx];
    var q = ch.questions[qi];
    var picked = st.picks[qi];
    var revealed = picked != null;
    var opts = q.options.map(function (_, n) { return optionHtml(q, n, picked, revealed, false); }).join('');
    var feedback = '';
    if (revealed) {
      var right = picked === q.answer;
      feedback = '<div class="psy-feedback ' + (right ? 'is-right' : 'is-wrong') + '">' +
        '<strong>' + (right ? 'إجابة صح ✓' : 'الإجابة الصح: ' + esc(q.options[q.answer])) + '</strong>' +
        (q.why ? '<p class="psy-why">' + inline(q.why) + '</p>' : '') + '</div>';
    }
    return '<div class="psy-q-head"><span class="psy-tag">' + kindLabel(q) + '</span>' +
      '<span class="psy-tag psy-tag-quiet">سؤال ' + (st.idx + 1) + ' من ' + order.length + '</span></div>' +
      '<p class="psy-q-text">' + inline(q.q) + '</p>' +
      '<div class="psy-opts">' + opts + '</div>' + feedback +
      '<div class="psy-row psy-row-split">' +
      '<button class="psy-btn psy-btn-quiet" type="button" data-act="prev"' + (st.idx === 0 ? ' disabled' : '') + '>السابق</button>' +
      '<button class="psy-btn" type="button" data-act="next"' + (st.idx >= order.length - 1 ? ' disabled' : '') + '>التالي</button>' +
      '</div>';
  }

  function bankStatLine(ch, st) {
    var order = bankOrder(ch, st);
    var answered = 0, right = 0;
    order.forEach(function (qi) {
      if (st.picks[qi] != null) {
        answered++;
        if (st.picks[qi] === ch.questions[qi].answer) right++;
      }
    });
    return 'جاوبت ' + answered + ' من ' + order.length + ' · صح ' + right + ' · غلط ' + (answered - right);
  }

  function pageBank(ch, i) {
    var st = loadBankState(i);
    var c = bankCounts(ch);
    var chips = [
      { k: 'all', t: 'الكل (' + c.all + ')' },
      { k: 'mcq', t: 'اختيار من متعدد (' + c.mcq + ')' },
      { k: 'tf', t: 'صح وخطأ (' + c.tf + ')' }
    ].map(function (f) {
      return '<button class="file-button is-compact" type="button" data-act="filter" data-filter="' + f.k + '" aria-pressed="' + (st.filter === f.k) + '">' + f.t + '</button>';
    }).join('');
    return group('سؤال واحد في المرة', 'بنك أسئلة الفصل',
        '<p class="file-p">' + c.all + ' سؤال على الفصل كله: ' + c.mcq + ' اختيار من متعدد و' + c.tf + ' صح وخطأ. دوس على الإجابة وبتظهر صح ولا غلط مع السبب.</p>' +
        '<div class="file-control"><span class="file-control-label">نوع الأسئلة</span><div class="file-choice-row">' + chips + '</div></div>' +
        '<div class="psy-row"><button class="psy-btn" type="button" data-act="shuffle">اخلط الأسئلة</button>' +
        '<button class="psy-btn psy-btn-quiet" type="button" data-act="reset">ابدأ من الأول</button></div>' +
        '<p class="psy-stat-line" id="bankStat">' + bankStatLine(ch, st) + '</p>') +
      group('بنك الأسئلة', 'اختار الإجابة', '<div class="psy-q" id="bankCard">' + bankQuestionHtml(ch, st, i) + '</div>');
  }

  /* -------------------------------------------------------------- exam page */
  function examStart(ch, i) {
    var count = Math.min(20, ch.questions.length);
    var picked = shuffle(ch.questions.map(function (q, n) { return n; })).slice(0, count);
    exam = {
      ch: i,
      questions: picked,
      picks: {},
      idx: 0,
      endsAt: Date.now() + 15 * 60 * 1000,
      timer: null,
      submitted: false
    };
    exam.timer = setInterval(examTick, 500);
    render();
  }

  function examTick() {
    if (!exam || exam.submitted) return;
    var el = document.getElementById('examTimer');
    if (!el) return;
    var left = exam.endsAt - Date.now();
    el.textContent = fmtTime(left);
    if (left <= 120000) el.classList.add('is-low');
    if (left <= 0) examSubmit();
  }

  function examQuestionHtml(ch) {
    var qi = exam.questions[exam.idx];
    var q = ch.questions[qi];
    var picked = exam.picks[qi];
    var opts = q.options.map(function (_, n) {
      return '<button class="psy-opt' + (picked === n ? ' is-picked' : '') + '" type="button" data-act="exam-pick" data-n="' + n + '">' +
        '<span class="psy-opt-key">' + optionKey(q, n) + '</span><span>' + inline(q.options[n]) + '</span></button>';
    }).join('');
    return '<div class="psy-q-head"><span class="psy-tag">' + kindLabel(q) + '</span></div>' +
      '<p class="psy-q-text">' + inline(q.q) + '</p>' +
      '<div class="psy-opts">' + opts + '</div>' +
      '<div class="psy-row psy-row-split">' +
      '<button class="psy-btn psy-btn-quiet" type="button" data-act="exam-prev"' + (exam.idx === 0 ? ' disabled' : '') + '>السابق</button>' +
      (exam.idx === exam.questions.length - 1
        ? '<button class="psy-btn" type="button" data-act="exam-submit">سلّم الامتحان</button>'
        : '<button class="psy-btn" type="button" data-act="exam-next">التالي</button>') +
      '</div>';
  }

  function examProgress() {
    var answered = Object.keys(exam.picks).length;
    return '<span class="psy-exam-progress">سؤال <b>' + (exam.idx + 1) + '</b> من ' + exam.questions.length +
      ' · جاوبت <b>' + answered + '</b></span>' +
      '<span class="psy-timer" id="examTimer">' + fmtTime(exam.endsAt - Date.now()) + '</span>';
  }

  function pageExam(ch, i) {
    if (exam && exam.ch === i && !exam.submitted) {
      return '<div class="psy-exam-bar" id="examBar">' + examProgress() + '</div>' +
        '<div class="psy-progressbar"><i id="examProgressFill" style="width:' + Math.round(((exam.idx + 1) / exam.questions.length) * 100) + '%"></i></div>' +
        '<div class="psy-q" id="examCard">' + examQuestionHtml(ch) + '</div>' +
        '<div class="psy-row"><button class="psy-btn psy-btn-quiet" type="button" data-act="exam-abort">اقفل الامتحان</button></div>' +
        '<p class="psy-note">مفيش إجابة بتتصحح هنا. لما تسلّم، بتشوف النتيجة ومراجعة كل سؤال.</p>';
    }
    if (exam && exam.ch === i && exam.submitted) {
      var right = 0;
      exam.questions.forEach(function (qi) { if (exam.picks[qi] === ch.questions[qi].answer) right++; });
      var total = exam.questions.length;
      var pct = Math.round((right / total) * 100);
      var msg = pct >= 90 ? 'ممتاز، الفصل معاك.' : pct >= 75 ? 'حلو جدًا، باقي حاجات صغيرة.' : pct >= 50 ? 'معقول، راجع اللي غلط.' : 'راجع الفصل تاني وبعدين عيد الامتحان.';
      var review = exam.questions.map(function (qi, n) {
        var q = ch.questions[qi];
        var pick = exam.picks[qi];
        var ok = pick === q.answer;
        return '<li class="psy-review-item ' + (ok ? 'is-right' : 'is-wrong') + '">' +
          '<p class="psy-review-q">' + (n + 1) + '. ' + inline(q.q) + '</p>' +
          '<p class="psy-review-answer ' + (ok ? 'is-right' : 'is-wrong') + '">إجابتك: <span>' + (pick == null ? 'مجاوبتش' : esc(q.options[pick])) + '</span></p>' +
          (ok ? '' : '<p class="psy-review-answer">الإجابة الصح: <span>' + esc(q.options[q.answer]) + '</span></p>') +
          (q.why ? '<p class="psy-review-line">' + inline(q.why) + '</p>' : '') +
          '</li>';
      }).join('');
      return group('النتيجة', 'خلّصت الامتحان',
          '<div class="psy-result"><p class="psy-score">' + right + ' / ' + total + '</p>' +
          '<p class="psy-score-label">' + pct + '% · ' + msg + '</p></div>' +
          '<div class="psy-row"><button class="psy-btn" type="button" data-act="exam-again">امتحان جديد</button>' +
          '<a class="psy-btn psy-btn-quiet" href="#/c' + (i + 1) + '/bank">بنك الأسئلة</a></div>') +
        group(total + ' سؤال', 'مراجعة الإجابات', '<ol class="psy-review">' + review + '</ol>');
    }
    return group('20 سؤال · 15 دقيقة', 'امتحان زي الامتحان',
        '<p class="file-p">' + Math.min(20, ch.questions.length) + ' سؤال عشوائية من بنك الفصل، ومؤقت 15 دقيقة، والنتيجة والمراجعة في الآخر.</p>' +
        '<div class="psy-row"><button class="psy-btn psy-btn-big" type="button" data-act="exam-start">ابدأ الامتحان</button></div>');
  }

  function examSubmit() {
    if (!exam || exam.submitted) return;
    exam.submitted = true;
    if (exam.timer) clearInterval(exam.timer);
    exam.timer = null;
    window.scrollTo(0, 0);
    render();
  }

  /* ----------------------------------------------------------------- router */
  function parseRoute() {
    var raw = (location.hash || '').replace(/^#\/?/, '');
    var seg = raw.split('/').filter(Boolean);
    var chIndex = 0;
    if (seg[0] && /^c\d+$/.test(seg[0])) chIndex = Math.max(0, parseInt(seg[0].slice(1), 10) - 1);
    var page = seg[1] || 'home';
    var param = seg[2] || '';
    if (page === 'lessons' && param) page = 'lesson';
    if (NAV.map(function (n) { return n.key; }).indexOf(page) < 0 && page !== 'lesson') page = 'home';
    return { ch: chIndex, page: page, param: param };
  }

  function render() {
    if (!CHAPTERS.length) {
      root.innerHTML = '<main class="file-card"><p class="file-p">مفيش فصول متحمّلة.</p></main>';
      return;
    }
    var r = parseRoute();
    if (r.ch >= CHAPTERS.length) r.ch = CHAPTERS.length - 1;
    var ch = CHAPTERS[r.ch];
    var i = r.ch;
    var body;
    switch (r.page) {
      case 'lessons': body = pageLessons(ch, i); break;
      case 'lesson':
        body = pageLessons(ch, i);
        var deep = parseInt(r.param, 10);
        if (deep >= 1 && deep <= ch.lessons.length) pendingScroll = 'lesson-' + deep;
        break;
      case 'terms': body = pageTerms(ch, i); break;
      case 'thinkers': body = pageThinkers(ch, i); break;
      case 'compare': body = pageCompare(ch, i); break;
      case 'bank': body = pageBank(ch, i); break;
      case 'exam': body = pageExam(ch, i); break;
      default: body = pageHome(ch, i);
    }
    var quick = r.page === 'home' ? '' : quickNav(i, r.page);
    var head = r.page === 'home' ? '' : headerBlock(ch);
    root.innerHTML = '<main class="file-card">' + chapterSwitch(i, r.page) + head + navBar(i, r.page) + body + quick + closing(ch) + '</main>';
    document.title = SITE_NAME + ' · ' + (r.page === 'home' ? ch.title : (NAV.filter(function (n) { return n.key === r.page || (n.key === 'lessons' && r.page === 'lesson'); })[0] || {}).label || ch.title);
    afterRender(r);
  }

  function afterRender(r) {
    var ch = CHAPTERS[r.ch];
    if (r.page === 'terms') {
      var input = document.getElementById('termSearch');
      if (input) {
        input.addEventListener('input', function () {
          var q = input.value.trim().toLowerCase();
          var shown = 0;
          Array.prototype.forEach.call(document.querySelectorAll('#termList .psy-term'), function (el) {
            var hit = !q || (el.getAttribute('data-term') || '').indexOf(q) >= 0;
            el.style.display = hit ? '' : 'none';
            if (hit) shown++;
          });
          var c = document.getElementById('termCount');
          if (c) c.textContent = shown + ' من ' + ch.terms.length + ' مصطلح';
        });
      }
    }
    if (r.page === 'exam' && exam && exam.ch === r.ch && !exam.submitted) {
      var el = document.getElementById('examTimer');
      if (el) {
        el.textContent = fmtTime(exam.endsAt - Date.now());
        if (exam.endsAt - Date.now() <= 120000) el.classList.add('is-low');
      }
    }
    if (pendingScroll) {
      var target = document.getElementById(pendingScroll);
      pendingScroll = null;
      if (target) target.scrollIntoView({ block: 'start' });
    }
  }

  function refreshBankCard(i) {
    var ch = CHAPTERS[i];
    var st = loadBankState(i);
    var card = document.getElementById('bankCard');
    if (card) card.innerHTML = bankQuestionHtml(ch, st, i);
    var stat = document.getElementById('bankStat');
    if (stat) stat.textContent = bankStatLine(ch, st);
    saveBankState(i);
  }

  function refreshExamCard() {
    var ch = CHAPTERS[exam.ch];
    var card = document.getElementById('examCard');
    if (card) card.innerHTML = examQuestionHtml(ch);
    var bar = document.getElementById('examBar');
    if (bar) bar.innerHTML = examProgress();
    var fill = document.getElementById('examProgressFill');
    if (fill) fill.style.width = Math.round(((exam.idx + 1) / exam.questions.length) * 100) + '%';
  }

  /* --------------------------------------------------------------- handlers */
  root.addEventListener('click', function (ev) {
    var btn = ev.target.closest('[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    var r = parseRoute();
    var ch = CHAPTERS[r.ch];
    var st = loadBankState(r.ch);

    if (act === 'pick') {
      var order = bankOrder(ch, st);
      var qi = order[st.idx];
      if (st.picks[qi] != null) return;
      st.picks[qi] = parseInt(btn.getAttribute('data-n'), 10);
      refreshBankCard(r.ch);
    } else if (act === 'prev') {
      if (st.idx > 0) { st.idx--; refreshBankCard(r.ch); }
    } else if (act === 'next') {
      if (st.idx < bankOrder(ch, st).length - 1) { st.idx++; refreshBankCard(r.ch); }
    } else if (act === 'shuffle') {
      st.order = shuffle(bankOrder(ch, st));
      st.idx = 0;
      refreshBankCard(r.ch);
    } else if (act === 'reset') {
      st.order = bankIndices(ch, st);
      st.idx = 0;
      st.picks = {};
      refreshBankCard(r.ch);
    } else if (act === 'filter') {
      st.filter = btn.getAttribute('data-filter');
      st.order = bankIndices(ch, st);
      st.idx = 0;
      saveBankState(r.ch);
      render();
    } else if (act === 'jump') {
      var to = document.getElementById(btn.getAttribute('data-target') || '');
      if (to) to.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (act === 'exam-start') {
      examStart(ch, r.ch);
    } else if (act === 'exam-pick') {
      var q = ch.questions[exam.questions[exam.idx]];
      exam.picks[exam.questions[exam.idx]] = parseInt(btn.getAttribute('data-n'), 10);
      refreshExamCard();
    } else if (act === 'exam-prev') {
      if (exam.idx > 0) { exam.idx--; refreshExamCard(); }
    } else if (act === 'exam-next') {
      if (exam.idx < exam.questions.length - 1) { exam.idx++; refreshExamCard(); }
    } else if (act === 'exam-submit') {
      examSubmit();
    } else if (act === 'exam-abort') {
      if (exam && exam.timer) clearInterval(exam.timer);
      exam = null;
      render();
    } else if (act === 'exam-again') {
      if (exam && exam.timer) clearInterval(exam.timer);
      exam = null;
      examStart(ch, r.ch);
    }
  });

  window.addEventListener('hashchange', function () {
    window.scrollTo(0, 0);
    render();
  });

  /* ------------------------------------------------------------------ boot */
  function loadChapters() {
    var n = 1;
    function step() {
      if (n > MAX_CHAPTERS) return Promise.resolve();
      return fetch('chapter' + n + '.json', { cache: 'no-store' }).then(function (res) {
        if (!res.ok) return null;
        return res.json();
      }).then(function (data) {
        if (!data) return;
        CHAPTERS.push(data);
        n++;
        return step();
      });
    }
    return step().catch(function () { });
  }

  loadChapters().then(function () {
    if (!CHAPTERS.length) {
      root.innerHTML = '<main class="file-card"><p class="file-p">مفيش فصول متحمّلة.</p></main>';
      return;
    }
    if (!location.hash) {
      location.replace('#/c1');
      return;
    }
    render();
  });
})();

/* 화면과 동작. ES5만 사용(오래된 iPad 호환).
 * 화면: 학습자 고르기 → 홈(오늘 할 일) → 단원 → 풀기 → 채점 → 결과 / 보호자(잠금) → 설정
 */
(function (root) {
  'use strict';
  var Core = root.Core;
  var Store = root.Store;
  var SUBJECT = '수학';
  var SLOTS = ['아이1', '아이2'];
  var CIRCLE = ['', '①', '②', '③', '④'];

  var problems = (root.APP_PROBLEMS && root.APP_PROBLEMS[SUBJECT]) || [];
  var standards = root.APP_STANDARDS || [];
  var byId = {};
  var stdByCode = {};
  var i;
  for (i = 0; i < problems.length; i++) { byId[problems[i].id] = problems[i]; }
  for (i = 0; i < standards.length; i++) { stdByCode[standards[i].code] = standards[i]; }

  var state = null;          // 저장되는 것
  var saved = true;          // 마지막 저장 성공 여부
  var ui = { screen: 'loading', unlocked: false, msg: '' };
  var session = null;        // 풀고 있는 묶음
  var app = null;

  /* ---------- 도움 함수 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  // 문제 글·보기·해설·답: 문자는 기울이고 빼기는 '−'로(화면에서만, Core.mathTokens). 조각마다 따로 esc 한다.
  function mathHtml(s) {
    var t = Core.mathTokens(s), h = '';
    for (var k = 0; k < t.length; k++) {
      var x = esc(t[k][1]).replace(/\n/g, '<br>');
      if (t[k][0] === 'v') { h += '<span class="var">' + x + '</span>'; }
      else if (t[k][0] === 's') { h += '<sup class="var">' + x + '</sup>'; }
      else { h += x; }
    }
    return h;
  }
  // 숫자 입력 칸: 빼기만 '−'로 보인다(입력값과 채점은 '-' 그대로)
  function inputHtml(s) { return esc(s).replace(/-/g, '−'); }
  function today() { return Core.ymd(new Date()); }
  function learner() { return state.learners[state.current]; }
  function nameOf(slot) {
    var l = state.learners[slot];
    return l && l.name ? l.name : slot;
  }
  function displayName() { return nameOf(state.current); }
  function who(slot) {
    var l = state.learners[slot];
    return slot + (l && l.name ? '(' + l.name + ')' : '');
  }
  // vanished: 다시 읽어 보니 기기의 기록이 통째로 없어짐(다른 창·브라우저에서 지워짐).
  // 이때 화면에 남은 예전 기록을 다시 저장하면 지운 기록이 되살아나므로 저장을 멈추고 임시 모드로 둔다(코드리뷰 11).
  var vanished = false;
  var hadStored = false; // 시작할 때 기기에서 기록을 읽었는지
  function isTempMode() { return !Store.persistent || Store.readFailed || vanished; }
  function newState() {
    var s = { app: 'ai-study', version: 1, dbId: newRid(), current: null, guardian: null, learners: {} };
    for (var k = 0; k < SLOTS.length; k++) { s.learners[SLOTS[k]] = { name: '', records: [], review: {} }; }
    return s;
  }
  function cloneState() { return JSON.parse(JSON.stringify(state)); }
  // 불러온 기록을 쓰기 전에: 빈 칸 채우기, 풀이 순서 바로잡기, 복습표 다시 계산
  function fillSlots(s) {
    if (!s.dbId) { s.dbId = newRid(); } // 예전 기록에는 식별자가 없으므로 다음 저장 때 붙인다
    for (var k = 0; k < SLOTS.length; k++) {
      if (!s.learners[SLOTS[k]]) { s.learners[SLOTS[k]] = { name: '', records: [], review: {} }; }
      Core.normalizeLearner(s.learners[SLOTS[k]]);
    }
    return s;
  }
  /* ---------- 저장 규칙 (Codex 코드리뷰 08·09·10 반영) ----------
   * - 아직 기기에 저장되지 않은 답은 pending에 따로 둔다. 다른 창 때문에 최신 기록을 다시 읽으면 pending 답을 다시 더한다(rid로 중복 방지).
   * - 답을 더할 때는 풀이 시각 순서로 끼워 넣고, 그 문제의 복습 일정을 시간 순으로 다시 계산한다(Core.mergeRecord).
   * - 중요한 변경(첫 학습자 선택, 가져오기, 지우기, 이름·학습자 바꾸기, 보호자 비밀번호)은 사본에 적용 → 저장 성공 뒤에만 반영(commit).
   *   사본에는 pending 답을 "먼저" 합친 뒤 변경을 적용한다(지우기·가져오기가 마지막). 저장에 성공하면 그 사본에 들어간 답만 pending에서 뺀다.
   *   앞 저장이 끝나기 전에는 다음 변경을 받지 않는다.
   */
  var pending = [];
  var commitBusy = false;

  function applyAnswer(st, a) {
    var l = st.learners[a.slot];
    if (!l) { return; }
    Core.mergeRecord(l, {
      rid: a.rid, date: a.date, time: a.time, learner: a.slot, qid: a.qid, correct: a.correct,
      sec: a.sec, answer: a.answer, mode: a.mode
    });
  }
  function pendingRids() {
    var ids = {};
    for (var k = 0; k < pending.length; k++) { ids[pending[k].rid] = true; }
    return ids;
  }
  // 저장에 들어간 답만 pending에서 뺀다(그사이 새로 생긴 답은 남김)
  function dropPending(ids) {
    pending = pending.filter(function (a) { return !ids[a.rid]; });
  }
  // 최신 기록을 다시 읽고, 아직 저장 못 한 답을 다시 더한다.
  function reloadLatest(cb) {
    var beforeId = Store.knownId();
    Store.load(function (s) {
      var ok = s && s.app === 'ai-study';
      // 다시 읽은 기록이 없거나, 식별자가 다른 "새로 시작한" 기록이면 이 창의 예전 내용으로 덮지 않는다.
      // 처음에 기기 기록을 읽었는데 식별자를 모르면(예전 기록에 식별자 붙이기 실패) 같은 기록인지 알 수 없으므로 합치지 않는다.
      var same = beforeId ? s && s.dbId === beforeId : !hadStored;
      if (ok && same) {
        state = fillSlots(s);
        for (var k = 0; k < pending.length; k++) { applyAnswer(state, pending[k]); }
      } else if (!Store.readFailed) {
        vanished = true;
        ui.unlocked = false; // 임시 모드로 바뀌면 보호자 화면을 잠근다
        Store.error = ok ? '다른 곳에서 이 iPad의 기록을 새로 시작했어요. 아래 버튼으로 이번에 푼 답을 꺼내 둔 뒤 앱을 닫았다가 다시 열어 주세요.'
          : '다른 곳에서 이 iPad의 기록이 지워졌어요. 아래 버튼으로 이번에 푼 답을 꺼내 둔 뒤 앱을 닫았다가 다시 열어 주세요.';
      }
      if (isTempMode()) { ui.unlocked = false; } // 읽기 실패 포함, 임시 모드가 되면 언제나 보호자 화면을 잠근다
      cb();
    });
  }
  function saveAnswers(tries, done) {
    if (vanished) { saved = false; done(); return; } // pending은 남겨 임시 기록으로 꺼낼 수 있게
    var ids = pendingRids();
    Store.save(state, function (ok, why) {
      if (ok) { dropPending(ids); saved = true; done(); return; }
      if (why === 'conflict' && tries < 3) { reloadLatest(function () { saveAnswers(tries + 1, done); }); return; }
      saved = false; done(); // pending은 남겨 두고 다음 저장 때 함께 저장한다
    });
  }
  // after(ok, why). allowMemory: 저장소를 못 쓸 때 이번 실행 동안만 반영(임시)
  function commit(mutate, after, allowMemory) {
    if (commitBusy || Store.isSaving()) { after(false, 'busy'); return; }
    if (isTempMode()) {
      if (!allowMemory) { after(false, 'memory'); return; }
      var m = cloneState();
      if (mutate(m) === false) { after(false, 'changed'); return; }
      state = m; after(true, 'memory'); return;
    }
    var next = cloneState();
    for (var k = 0; k < pending.length; k++) { applyAnswer(next, pending[k]); } // 먼저 합치고
    var ids = pendingRids();
    if (mutate(next) === false) { after(false, 'changed'); return; }        // 변경은 마지막에
    commitBusy = true;
    Store.save(next, function (ok, why) {
      if (ok) {
        commitBusy = false; state = next; dropPending(ids); saved = true;
        for (var j = 0; j < pending.length; j++) { applyAnswer(state, pending[j]); } // 저장 중 새로 푼 답은 화면 상태에 유지
        after(true); return;
      }
      if (why === 'conflict') { reloadLatest(function () { commitBusy = false; after(false, why); }); return; }
      commitBusy = false; after(false, why);
    });
  }
  function failMsg(why) {
    if (why === 'conflict') { return '다른 창에서 기록이 바뀌어 최신 기록을 다시 불러왔어요. 한 번 더 해 주세요.'; }
    if (why === 'busy') { return '저장하는 중이에요. 잠시 뒤 다시 눌러 주세요.'; }
    if (why === 'changed') { return '그사이 설정이 바뀌었어요. 다시 확인해 주세요.'; }
    return '이 iPad에 저장할 수 없어 바꾸지 않았어요. (' + (Store.error || '저장 실패') + ')';
  }
  function newRid() { return new Date().getTime().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36); }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return (m ? m + '분 ' : '') + s + '초';
  }
  function choiceText(p, n) { return CIRCLE[n] + ' ' + p.choices[n - 1]; }
  function answerText(p) {
    if (p.form === '객관식') { return choiceText(p, Number(p.answer)); }
    return p.answer;
  }
  function unitOf(p) {
    if (p.form !== '숫자') { return ''; }
    var u = Core.splitUnit(p.answer);
    return u ? u.unit : '';
  }

  // 문제의 그림(있을 때만). 그릴 수 없으면 풀 수 없는 문제라 보호자에게 알리게 한다.
  function figureHtml(p) {
    if (!p.figure) { return ''; }
    var svg = root.Figure ? root.Figure.svg(p.figure) : '';
    return svg ? '<div class="figure-box">' + svg + '</div>' : '<p class="warn">그림을 그리지 못했어요. 보호자에게 알려 주세요.</p>';
  }

  /* ---------- 그리기 ---------- */
  function header(title, showBack) {
    return '<header class="top">' +
      (showBack ? '<button class="ghost" data-act="home">← 홈</button>' : '<span class="brand">공부방</span>') +
      '<span class="who">' + esc(title || '') + '</span>' +
      '<button class="ghost guard" data-act="guardian">' + (ui.unlocked ? '🔓 보호자' : '🔒 보호자') + '</button>' +
      '</header>';
  }
  function warnings() {
    var w = '';
    if (isTempMode()) {
      // 임시 모드: 앱을 닫기 전에 이번 풀이를 꺼낼 수 있게 한다(보호자 잠금 없이도 내보내기만은 가능)
      w += '<div class="warn">⚠️ ' + esc(Store.error || '기록을 이 iPad에 저장할 수 없어요.') +
        ' 지금 푸는 기록은 앱을 닫으면 사라질 수 있어요. 보호자에게 알려 주세요.' +
        '<button class="big" data-act="emergency-export">지금까지 푼 기록 꺼내 두기</button><div id="exportBoxTemp"></div></div>';
    } else if (!saved) {
      w += '<div class="warn">⚠️ 마지막 기록을 저장하지 못했어요. 보호자에게 알려 주세요.' +
        (pending.length ? '<button class="big" data-act="emergency-export">저장 못 한 답 꺼내 두기</button><div id="exportBoxTemp"></div>' : '') + '</div>';
    }
    return w;
  }
  function msgBox() { return ui.msg ? '<p class="note">' + esc(ui.msg) + '</p>' : ''; }
  // 늦게 끝난 저장이 잠근 뒤나 다른 화면에서 설정 화면을 다시 열지 않게 한다
  function settingsDone(msg) {
    if (ui.screen !== 'settings') { return; }
    if (ui.unlocked) { show('settings', msg); } else { show('home'); } // 그사이 임시 모드로 바뀌어 잠김
  }
  function render(html) { app.innerHTML = html; }

  function show(screen, msg) {
    ui.screen = screen; ui.msg = msg || '';
    var f = screens[screen];
    render(f ? f() : '');
    root.scrollTo(0, 0);
    var auto = app.querySelector('[data-autofocus]');
    if (auto && auto.focus) { auto.focus(); }
  }

  var screens = {};

  screens.loading = function () { return '<p class="center">불러오는 중…</p>'; };

  screens.pick = function () {
    var h = '<main class="card"><h1>누가 공부하나요?</h1><p>이 iPad를 쓰는 사람을 골라 주세요. 한 번만 고르면 됩니다.</p>' + warnings() + msgBox() +
      '<label class="field">이름 (먼저 쓰고 아래에서 고르세요. 쓰지 않아도 돼요. 이 iPad에만 저장돼요)<input id="nameInput" maxlength="12" autocomplete="off"></label>';
    for (var k = 0; k < SLOTS.length; k++) {
      h += '<button class="big" data-act="pick" data-slot="' + esc(SLOTS[k]) + '">' + esc(SLOTS[k]) + '</button>';
    }
    return h + '</main>';
  };

  screens.home = function () {
    var l = learner();
    var t = Core.buildToday(problems, standards, l, today());
    var total = l.records.length, right = 0;
    for (var k = 0; k < l.records.length; k++) { if (l.records[k].correct) { right++; } }
    var h = header(displayName() + ' 님', false) + warnings() + msgBox();
    if (!state.guardian) {
      h += '<div class="note">보호자 비밀번호가 아직 없어요. 보호자가 <button class="link" data-act="guardian">여기</button>를 눌러 정해 주세요.</div>';
    }
    h += '<main><section class="card today"><h2>오늘 할 일</h2>';
    if (t.review.length + t.fresh.length === 0) {
      h += '<p class="big-text">🎉 오늘 할 일을 다 했어요!</p>';
    } else {
      h += '<p class="big-text">복습 <b>' + t.review.length + '</b>문제 · 새 문제 <b>' + t.fresh.length + '</b>문제</p>' +
        '<button class="big primary" data-act="start-today">오늘 공부 시작</button>';
    }
    h += '</section><section class="card"><h2>' + esc(SUBJECT) + '</h2>' +
      '<p>지금까지 ' + total + '문제를 풀었어요' + (total ? ' (맞힌 비율 ' + Math.round(right * 100 / total) + '%)' : '') + '.</p>' +
      '<button class="big" data-act="units">단원 골라서 풀기</button></section></main>';
    return h;
  };

  function sectionLabel(s) {
    if (s.band === '초5~6') { return '초등 5~6학년 (복습)'; }
    if (s.grade && s.sem) { return '중학교 ' + s.grade + '학년 ' + s.sem + '학기'; }
    if (s.grade) { return '중학교 ' + s.grade + '학년'; }
    return '중학교';
  }

  screens.units = function () {
    var l = learner();
    var st = Core.statsByCode(problems, l.records);
    var count = {};
    for (var k = 0; k < problems.length; k++) { count[problems[k].code] = (count[problems[k].code] || 0) + 1; }
    var list = [];
    for (k = 0; k < standards.length; k++) { if (count[standards[k].code]) { list.push(standards[k]); } }
    var order = Core.sortProblems(list.map(function (s) { return { id: s.code, code: s.code }; }), standards);
    var h = header('단원 고르기', true) + warnings() + '<main>';
    var last = '';
    for (k = 0; k < order.length; k++) {
      var s = stdByCode[order[k].code];
      var label = sectionLabel(s);
      if (label !== last) { h += '<h2 class="section">' + esc(label) + '</h2>'; last = label; }
      var x = st[s.code];
      h += '<button class="unit" data-act="unit" data-code="' + esc(s.code) + '">' +
        '<span class="code">' + esc(s.code) + ' · ' + esc(s.area) + '</span>' +
        '<span class="text">' + esc(s.text) + '</span>' +
        '<span class="meta">푼 문제 ' + (x ? x.solvedCount : 0) + ' / ' + count[s.code] +
        (x ? ' · 맞힌 비율 ' + Math.round(x.rate * 100) + '%' : '') +
        (x && x.weak ? ' · <b class="weak">약함</b>' : '') + '</span>';
      h += '</button>';
      if (x && x.weak && s.pre.length) {
        // 단원 버튼 안에 버튼을 넣을 수 없으므로 바로 아래에 따로 둔다
        h += '<div class="pre-box"><p>앞 단원부터 다시 보면 좋아요</p>';
        for (var j = 0; j < s.pre.length; j++) {
          var ps = stdByCode[s.pre[j]];
          var label2 = esc(s.pre[j]) + (ps ? ' ' + esc(ps.text) : '');
          if (count[s.pre[j]]) {
            h += '<button class="pre-link" data-act="unit" data-code="' + esc(s.pre[j]) + '">' + label2 +
              ' <b>(' + count[s.pre[j]] + '문제 풀기 →)</b></button>';
          } else {
            h += '<p class="pre-none">' + label2 + ' (문제 준비 중)</p>';
          }
        }
        h += '</div>';
      }
    }
    if (!order.length) { h += '<p class="center">아직 문제가 없어요.</p>'; }
    return h + '</main>';
  };

  /* ---------- 풀기 ---------- */
  function startSession(ids, title, mode) {
    ui.unlocked = false;
    // 학습자는 시작할 때 고정한다(다른 창에서 학습자를 바꿔도 이 묶음의 답은 이 아이에게 기록)
    session = { ids: ids, i: 0, title: title, mode: mode, slot: state.current, results: [], started: new Date().getTime(), input: '', pick: 0, last: null, busy: false };
    beginQuestion();
  }
  function beginQuestion() {
    session.input = ''; session.pick = 0; session.qStart = new Date().getTime(); session.last = null;
    show('solve');
  }
  function current() { return byId[session.ids[session.i]]; }

  screens.solve = function () {
    var p = current();
    var h = '<header class="top"><button class="ghost" data-act="quit">그만하기</button>' +
      '<span class="who">' + esc(session.title) + ' · ' + (session.i + 1) + ' / ' + session.ids.length + '</span><span></span></header>' +
      warnings() + '<main class="card solve"><p class="level">난이도 ' + esc(p.level) + '</p>' +
      '<p class="question">' + mathHtml(Core.stepLines(p.text)) + '</p>' + figureHtml(p);
    if (p.form === '객관식') {
      for (var n = 1; n <= 4; n++) {
        h += '<button class="choice' + (session.pick === n ? ' picked' : '') + '" data-act="pick-choice" data-n="' + n + '">' +
          mathHtml(choiceText(p, n)) + '</button>';
      }
    } else if (p.form === '단답') {
      h += '<label class="field">답<input id="textAnswer" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" maxlength="40" value="' +
        esc(session.input) + '" data-autofocus></label>';
    } else {
      h += '<div class="answer-box"><span id="answerShow" class="answer-show">' + (session.input ? inputHtml(session.input) : '&nbsp;') + '</span>' +
        (unitOf(p) ? '<span class="unit-label">' + esc(unitOf(p)) + '</span>' : '') + '</div>' +
        '<div class="pad">';
      var keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '-', '0', '/'];
      for (var k = 0; k < keys.length; k++) {
        h += '<button class="key" data-act="key" data-k="' + keys[k] + '">' + (keys[k] === '-' ? '−' : keys[k]) + '</button>';
      }
      h += '<button class="key wide" data-act="key" data-k="back">⌫ 지우기</button></div>';
    }
    if (ui.msg) { h += '<p class="retry">' + esc(ui.msg) + '</p>'; }
    h += '<button class="big primary" data-act="check">확인</button></main>';
    return h;
  };

  function submit() {
    if (!session || session.busy || ui.screen !== 'solve') { return; } // 확인을 두 번 눌러도 한 번만 기록
    var p = current();
    if (p.form === '단답') { session.input = val('textAnswer'); }
    var input = p.form === '객관식' ? String(session.pick || '') : session.input;
    var g = Core.grade(p, input);
    if (g.status === 'retry') { show('solve', g.message); return; }
    var correct = g.status === 'correct';
    var a = {
      rid: newRid(), slot: session.slot, qid: p.id, correct: correct, date: today(), time: new Date().toISOString(),
      sec: Math.max(1, Math.round((new Date().getTime() - session.qStart) / 1000)), answer: input, mode: session.mode
    };
    var lr = state.learners[a.slot];
    var before = lr.review[p.id] ? JSON.parse(JSON.stringify(lr.review[p.id])) : null;
    applyAnswer(state, a);  // 저장이 안 돼도 이번 공부는 계속할 수 있게 화면 상태에는 바로 반영(경고 표시)
    pending.push(a);
    session.results.push({ id: p.id, correct: correct, sec: a.sec });
    session.last = { correct: correct, before: before, input: input };
    session.busy = true;
    var s = session;
    saveAnswers(0, function () {
      s.busy = false;
      if (session === s && ui.screen === 'solve') { show('feedback'); }
    });
  }

  screens.feedback = function () {
    var p = current();
    var r = session.last;
    var h = '<header class="top"><span></span><span class="who">' + esc(session.title) + ' · ' + (session.i + 1) + ' / ' + session.ids.length + '</span><span></span></header>' +
      warnings() + '<main class="card solve">' +
      (r.correct ? '<div class="spark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div><p class="ok">⭕ 맞았어요!</p>' : '<p class="no">❌ 틀렸어요</p>') + // 별 반짝임은 꾸밈(12/4 디자인 ④)
      '<p class="question small">' + mathHtml(Core.stepLines(p.text)) + '</p>' + figureHtml(p);
    if (!r.correct) {
      h += '<p>내 답: <b>' + mathHtml(p.form === '객관식' ? choiceText(p, Number(r.input)) : r.input + unitOf(p)) + '</b></p>';
    }
    h += '<p>정답: <b>' + mathHtml(answerText(p)) + '</b></p><div class="explain">' + mathHtml(p.explain) + '</div>';
    // 실제로 저장된(최종) 복습 일정으로 안내한다
    var rv = state.learners[session.slot].review[p.id];
    if (rv && rv.step === 'done' && r.before && r.before.step !== 'done') {
      h += '<p class="review-note">🏆 복습을 모두 마쳤어요!</p>';
    } else if (rv && rv.step !== 'done' && rv.due) {
      var days = Core.daysBetween(today(), rv.due);
      h += '<p class="review-note">📅 ' + (days > 0 ? days + '일 뒤' : '오늘') + '(' + esc(rv.due) + ') 다시 나와요.</p>';
    }
    var lastOne = session.i + 1 >= session.ids.length;
    h += '<button class="big primary" data-act="next">' + (lastOne ? '결과 보기' : '다음 문제') + '</button></main>';
    return h;
  };

  screens.result = function () {
    var n = session.results.length, right = 0, wrong = [];
    for (var k = 0; k < n; k++) { if (session.results[k].correct) { right++; } else { wrong.push(session.results[k].id); } }
    var sec = Math.round((new Date().getTime() - session.started) / 1000);
    var h = header(nameOf(session.slot) + ' 님', false) + warnings() + '<main class="card"><h1>' + esc(session.title) + ' 결과</h1>' +
      '<p class="big-text">' + n + '문제 중 <b>' + right + '</b>문제 맞혔어요</p><p>걸린 시간: ' + fmtTime(sec) + '</p>';
    if (wrong.length) {
      h += '<h2>다시 볼 문제</h2><ul class="wrong">';
      for (k = 0; k < wrong.length; k++) { h += '<li>' + mathHtml(byId[wrong[k]].text) + '</li>'; }
      h += '</ul><p>틀린 문제는 내일부터 복습에 나와요.</p>';
    }
    return h + '<button class="big primary" data-act="home">홈으로</button></main>';
  };

  /* ---------- 보호자 ---------- */
  screens.guardSetup = function () {
    return header('보호자 비밀번호 정하기', true) + '<main class="card"><p>숫자 4~6자리로 정해 주세요. 아이가 기록을 지우거나 학습자를 바꾸지 못하게 막는 용도예요(강한 보안 장치는 아닙니다).</p>' +
      '<label class="field">비밀번호<input id="pin1" type="password" inputmode="numeric" maxlength="6" autocomplete="off" data-autofocus></label>' +
      '<label class="field">한 번 더<input id="pin2" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>' +
      (ui.msg ? '<p class="retry">' + esc(ui.msg) + '</p>' : '') +
      '<button class="big primary" data-act="guard-save">정하기</button></main>';
  };

  screens.guardCode = function () {
    // 다른 화면으로 가는 버튼을 두지 않는다(코드를 적기 전에 떠나면 다시 볼 수 없음)
    return '<header class="top"><span></span><span class="who">복구 코드</span><span></span></header><main class="card">' +
      '<p>비밀번호를 잊었을 때 이 코드로만 새 비밀번호를 정할 수 있어요. <b>종이에 적어 아이가 보지 않는 곳에 두세요.</b> 다시 보여 드리지 않아요.</p>' +
      '<p class="code-big">' + esc(ui.recoveryCode) + '</p>' +
      '<label class="check"><input id="wrote" type="checkbox"> 종이에 적어 두었어요</label>' +
      (ui.msg ? '<p class="retry">' + esc(ui.msg) + '</p>' : '') +
      '<button class="big primary" data-act="guard-code-done">확인</button></main>';
  };

  screens.guardUnlock = function () {
    return header('보호자', true) + '<main class="card"><label class="field">보호자 비밀번호<input id="pin" type="password" inputmode="numeric" maxlength="6" autocomplete="off" data-autofocus></label>' +
      (ui.msg ? '<p class="retry">' + esc(ui.msg) + '</p>' : '') +
      '<button class="big primary" data-act="guard-unlock">열기</button>' +
      '<button class="link" data-act="guard-forgot">비밀번호를 잊었어요</button></main>';
  };

  screens.guardForgot = function () {
    return header('비밀번호 다시 정하기', true) + '<main class="card"><label class="field">복구 코드 (예: ABCD-EFGH)<input id="rcode" autocomplete="off" autocapitalize="characters" data-autofocus></label>' +
      '<label class="field">새 비밀번호 (숫자 4~6자리)<input id="pin1" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>' +
      '<label class="field">한 번 더<input id="pin2" type="password" inputmode="numeric" maxlength="6" autocomplete="off"></label>' +
      (ui.msg ? '<p class="retry">' + esc(ui.msg) + '</p>' : '') +
      '<button class="big primary" data-act="guard-reset">새 비밀번호 정하기</button></main>';
  };

  screens.settings = function () {
    var l = learner();
    var other = state.current === SLOTS[0] ? SLOTS[1] : SLOTS[0];
    var h = header('보호자 설정', true) + warnings() + '<main>';
    if (ui.msg) { h += '<p class="note">' + esc(ui.msg) + '</p>'; }
    h += '<section class="card"><h2>학습자</h2><p>지금: <b>' + esc(state.current) + '</b>' + (l.name ? ' (' + esc(l.name) + ')' : '') +
      ' · 푼 기록 ' + l.records.length + '개</p>' +
      '<label class="field">이름 바꾸기 (이 iPad에만 저장)<input id="nameInput" maxlength="12" value="' + esc(l.name) + '" autocomplete="off"></label>' +
      '<button class="big" data-act="rename">이름 저장</button>' +
      '<button class="big" data-act="switch">' + esc(other) + '(으)로 바꾸기</button></section>' +
      '<section class="card"><h2>기록 백업</h2><p>주 1회 내보내기를 권해요. 파일을 PC로 옮겨 두면 iPad 기록이 지워져도 되살릴 수 있어요.</p>' +
      '<button class="big" data-act="export">기록 내보내기 (파일)</button>' +
      '<div id="exportBox"></div>' +
      '<label class="big file">기록 가져오기 (파일 고르기)<input id="importFile" type="file" accept=".json,application/json"></label>' +
      '<label class="field">또는 메모에 붙여 두었던 백업 글을 여기에 붙여 넣으세요<textarea id="importText" class="dump"></textarea></label>' +
      '<button class="big" data-act="import-text">붙여 넣은 글로 가져오기</button></section>' +
      '<section class="card"><h2>지우기</h2><p>' + esc(state.current) + '의 기록을 모두 지웁니다. 되돌릴 수 없어요(먼저 내보내기를 해 두세요).</p>' +
      '<label class="field">지우려면 "지우기"라고 쓰세요<input id="confirmDel" autocomplete="off"></label>' +
      '<button class="big danger" data-act="wipe">이 학습자 기록 지우기</button></section>' +
      '<section class="card"><p>저장: ' + (Store.persistent && !Store.readFailed ? '이 iPad에 저장 중' : '<b>저장 안 됨</b> (' + esc(Store.error) + ')') + '</p>' +
      '<p>문제 ' + problems.length + '개 · 성취기준 ' + standards.length + '개</p>' +
      '<button class="big primary" data-act="lock">잠그기</button></section></main>';
    return h;
  };

  // 저장소를 못 쓰는 동안에는 "이번에 푼 답"만 담은 임시 기록으로 꺼낸다.
  // (일반 백업으로 꺼내면 빈 다른 아이 기록이 들어가, 가져올 때 기존 기록을 지울 수 있음 — 코드리뷰 10)
  function backupObject(forceTemp) {
    if (!forceTemp && !isTempMode()) { return { app: 'ai-study', version: 1, exportedAt: new Date().toISOString(), learners: state.learners }; }
    var ids = pendingRids();
    var out = {};
    for (var k = 0; k < SLOTS.length; k++) {
      var l = state.learners[SLOTS[k]];
      var recs = l.records.filter(function (r) { return ids[r.rid]; });
      if (recs.length) { out[SLOTS[k]] = { name: l.name, records: recs }; }
    }
    return { app: 'ai-study', version: 1, kind: 'temporary', exportedAt: new Date().toISOString(), learners: out };
  }

  // forceTemp: 경고의 꺼내기 버튼은 언제나 "저장 못 한 답"만 담은 임시 기록
  function doExport(forceTemp) {
    var obj = backupObject(forceTemp);
    var temp = obj.kind === 'temporary';
    var boxId = forceTemp ? 'exportBoxTemp' : 'exportBox'; // 누른 버튼 아래 칸에만 표시
    var box0 = document.getElementById(boxId);
    if (temp && !obj.learners[SLOTS[0]] && !obj.learners[SLOTS[1]]) {
      if (box0) { box0.innerHTML = '<p>아직 꺼낼 풀이가 없어요.</p>'; }
      return;
    }
    var text = JSON.stringify(obj, null, 1);
    var name = (temp ? 'ai-study-temporary-' : 'ai-study-records-') + today() + '.json';
    var ok = false;
    try {
      var blob = new root.Blob([text], { type: 'application/json' });
      var url = root.URL.createObjectURL(blob);
      var a = document.createElement('a');
      if ('download' in a) {
        a.href = url; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
        ok = true;
      }
      setTimeout(function () { root.URL.revokeObjectURL(url); }, 10000);
    } catch (e) { ok = false; }
    var box = document.getElementById(boxId);
    if (box) {
      box.innerHTML = (temp ? '<p><b>임시 기록</b>이에요. 이번에 푼 답만 들어 있고, 나중에 가져오면 지금 기록을 지우지 않고 더해져요.</p>' : '') + (ok ? '<p>파일 "' + esc(name) + '" 저장을 시작했어요. iPad의 "파일" 앱(다운로드 폴더)에 생겼는지 확인해 주세요. ' +
          '안 보이면 아래 글을 모두 복사해 메모에 붙여 두세요(나중에 "붙여 넣은 글로 가져오기"로 되살릴 수 있어요).</p>'
        : '<p>파일 저장이 안 되는 브라우저예요. 아래 글을 모두 복사해 메모에 붙여 두세요(나중에 "붙여 넣은 글로 가져오기"로 되살릴 수 있어요).</p>') +
        '<textarea readonly class="dump">' + esc(text) + '</textarea>';
    }
  }

  // 가져오기: 검사한 뒤, 저장에 성공했을 때만 바꾼다.
  // 일반 백업 → 두 아이 기록을 통째로 바꿈 / 임시 기록 → 그 답만 해당 아이 기록에 시간 순으로 더함(같은 rid는 건너뜀)
  function importText(text) {
    if (!ui.unlocked || ui.screen !== 'settings') { return; }
    var obj = null;
    try { obj = JSON.parse(String(text)); } catch (e) { obj = null; }
    var err = Core.validateBackup(obj);
    if (err) { show('settings', '가져오지 못했어요: ' + err); return; }
    if (obj.kind === 'temporary') {
      var n = 0, k;
      for (k = 0; k < SLOTS.length; k++) { if (obj.learners[SLOTS[k]]) { n += obj.learners[SLOTS[k]].records.length; } }
      if (!root.confirm('임시로 꺼내 둔 풀이 ' + n + '개를 지금 기록에 더할까요? 두 아이의 지금 기록은 그대로 두고, 이미 있는 풀이는 건너뛰어요.')) { show('settings'); return; }
      var added = 0;
      commit(function (s) {
        added = 0;
        for (var j = 0; j < SLOTS.length; j++) {
          var src = obj.learners[SLOTS[j]];
          if (!src) { continue; }
          for (var t = 0; t < src.records.length; t++) {
            var r = JSON.parse(JSON.stringify(src.records[t]));
            r.learner = SLOTS[j];
            if (Core.mergeRecord(s.learners[SLOTS[j]], r)) { added++; }
          }
        }
      }, function (ok, why) {
        settingsDone(ok ? added + '개를 더했어요.' + (n - added ? ' (이미 있던 ' + (n - added) + '개는 건너뜀)' : '') : '가져오지 않았어요. ' + failMsg(why));
      });
      return;
    }
    if (!root.confirm('지금 이 iPad의 두 아이 기록을 가져온 기록으로 바꿀까요? 지금 기록은 사라져요.')) { show('settings'); return; }
    commit(function (s) {
      for (var k2 = 0; k2 < SLOTS.length; k2++) {
        s.learners[SLOTS[k2]] = Core.normalizeLearner(JSON.parse(JSON.stringify(obj.learners[SLOTS[k2]]))); // 순서·복습표 바로잡기
      }
    }, function (ok, why) {
      settingsDone(ok ? '기록을 가져왔어요.' : '가져오지 않았어요. ' + failMsg(why));
    });
  }

  function doImport(file) {
    var reader = new root.FileReader();
    reader.onload = function () { importText(reader.result); };
    reader.onerror = function () { settingsDone('파일을 읽지 못했어요.'); };
    reader.readAsText(file);
  }

  function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }

  /* ---------- 누르기 처리 ---------- */
  function onAct(act, el) {
    var l;
    if (ui.guardSaving) { return; } // 보호자 비밀번호 저장 중(곧 복구 코드 화면)
    switch (act) {
      case 'pick':
        var slot = el.getAttribute('data-slot');
        var firstName = val('nameInput').replace(/^\s+|\s+$/g, '');
        commit(function (st) {
          if (st.current) { return false; } // 그사이 다른 창에서 이미 골랐음
          st.current = slot; st.learners[slot].name = firstName;
        }, function (ok, why) {
          if (ok) { show('home', why === 'memory' ? '임시로 골랐어요(저장 안 됨).' : ''); return; }
          if (state.current) {
            // 다른 창에서 먼저 골랐음: 실제로 정해진 아이를 알려 주고 그 아이로 시작
            show('home', '다른 창에서 이미 ' + who(state.current) + '(으)로 정해졌어요. 이 iPad는 ' + who(state.current) +
              '(으)로 공부해요. 바꾸려면 보호자 설정에서 바꿔 주세요.');
            return;
          }
          show('pick', failMsg(why));
        }, true);
        break;
      case 'emergency-export':
        doExport(true);
        break;
      case 'home': session = null; show('home'); break;
      case 'units': show('units'); break;
      case 'start-today':
        var t = Core.buildToday(problems, standards, learner(), today());
        if (t.review.length + t.fresh.length) { startSession(t.review.concat(t.fresh), '오늘 할 일', 'today'); }
        break;
      case 'unit':
        var code = el.getAttribute('data-code');
        l = learner();
        var tried = {};
        for (var k = 0; k < l.records.length; k++) { tried[l.records[k].qid] = true; }
        var mine = Core.sortProblems(problems, standards).filter(function (x) { return x.code === code; });
        if (!mine.length) { break; } // 문제가 없는 단원
        var fresh = mine.filter(function (x) { return !tried[x.id]; });
        var done = mine.filter(function (x) { return tried[x.id]; });
        startSession(fresh.concat(done).map(function (x) { return x.id; }), code, 'unit');
        break;
      case 'pick-choice':
        pickChoice(Number(el.getAttribute('data-n')));
        break;
      case 'key':
        pressKey(el.getAttribute('data-k'));
        break;
      case 'check': submit(); break;
      case 'next':
        session.i++;
        if (session.i >= session.ids.length) { show('result'); } else { beginQuestion(); }
        break;
      case 'quit':
        if (session.busy) { break; } // 저장 중에는 기다린다
        if (session.results.length) { show('result'); } else { session = null; show('home'); }
        break;
      case 'guardian':
        if (isTempMode()) { ui.unlocked = false; show('home', '지금은 기록을 이 iPad에 저장할 수 없어 보호자 설정을 열 수 없어요. 위 경고의 버튼으로 답을 꺼내 두세요.'); break; }
        if (!state.guardian) { show('guardSetup'); } else if (ui.unlocked) { show('settings'); } else { show('guardUnlock'); }
        break;
      case 'guard-save':
        var a = val('pin1'), b = val('pin2');
        if (!Core.isValidPin(a)) { show('guardSetup', '숫자 4~6자리로 입력해 주세요.'); break; }
        if (a !== b) { show('guardSetup', '두 번 입력한 비밀번호가 달라요.'); break; }
        var s = Core.setupGuardian(a);
        ui.guardSaving = true; // 저장이 끝나 복구 코드를 보여 줄 때까지 다른 화면으로 못 가게 한다
        commit(function (st) {
          if (st.guardian) { return false; } // 처음 정하기는 아직 비어 있을 때만
          st.guardian = s.guardian;
        }, function (ok, why) {
          ui.guardSaving = false;
          if (!ok) {
            if (state.guardian) { show('guardUnlock', '다른 곳에서 이미 비밀번호가 정해졌어요. 그 비밀번호로 열어 주세요.'); return; }
            show('guardSetup', '비밀번호를 정하지 못했어요. ' + failMsg(why)); return;
          }
          ui.recoveryCode = s.recoveryCode; show('guardCode');
        });
        break;
      case 'guard-code-done':
        if (!document.getElementById('wrote').checked) { show('guardCode', '종이에 적었는지 체크해 주세요.'); break; }
        ui.recoveryCode = ''; ui.unlocked = true; show('settings');
        break;
      case 'guard-unlock':
        var base = state.guardian;
        var r = Core.checkSecret(base, 'pin', val('pin'), new Date().getTime());
        // 틀린 횟수도 저장한다. 그사이 보호자 설정이 바뀌었으면 최신 설정으로 다시 확인받는다.
        commit(function (st) {
          if (JSON.stringify(st.guardian) !== JSON.stringify(base)) { return false; }
          st.guardian = r.guardian;
        }, function (ok, why) {
          if (ui.screen !== 'guardUnlock') { return; }
          if (!ok) {
            // 확인 결과(틀린 횟수 포함)를 저장하지 못하면 열지 않는다
            show('guardUnlock', (why === 'conflict' || why === 'changed' || why === 'busy') ? failMsg(why)
              : '확인 결과를 저장하지 못해 열지 않았어요. (' + (Store.error || '저장 실패') + ')');
            return;
          }
          if (r.ok) { ui.unlocked = true; show('settings'); }
          else if (r.locked) { show('guardUnlock', r.waitSec + '초 뒤에 다시 해 주세요.'); }
          else { show('guardUnlock', '비밀번호가 맞지 않아요. (' + r.left + '번 더 틀리면 잠깐 잠겨요)'); }
        }); // 기기 저장에 성공했을 때만 판정(임시 모드에서는 열지 않음)
        break;
      case 'guard-forgot': show('guardForgot'); break;
      case 'guard-reset':
        var gBase = state.guardian;
        var rc = Core.checkSecret(gBase, 'recovery', val('rcode'), new Date().getTime());
        if (!rc.ok) {
          commit(function (st) {
            if (JSON.stringify(st.guardian) !== JSON.stringify(gBase)) { return false; }
            st.guardian = rc.guardian; // 틀린 횟수 저장
          }, function (ok, why) {
            if (ui.screen !== 'guardForgot') { return; }
            if (!ok) {
              show('guardForgot', (why === 'conflict' || why === 'changed' || why === 'busy') ? failMsg(why)
                : '확인 결과를 저장하지 못했어요. (' + (Store.error || '저장 실패') + ')');
              return;
            }
            show('guardForgot', rc.locked ? rc.waitSec + '초 뒤에 다시 해 주세요.' : '복구 코드가 맞지 않아요.');
          });
          break;
        }
        var n1 = val('pin1'), n2 = val('pin2');
        if (!Core.isValidPin(n1)) { show('guardForgot', '새 비밀번호를 숫자 4~6자리로 입력해 주세요.'); break; }
        if (n1 !== n2) { show('guardForgot', '두 번 입력한 비밀번호가 달라요.'); break; }
        var ns = Core.setupGuardian(n1);
        ui.guardSaving = true;
        commit(function (st) {
          if (JSON.stringify(st.guardian) !== JSON.stringify(gBase)) { return false; } // 그사이 바뀌었으면 다시 확인
          st.guardian = ns.guardian;
        }, function (ok, why) {
          ui.guardSaving = false;
          if (!ok) { show('guardForgot', '새 비밀번호를 정하지 못했어요. 예전 비밀번호와 복구 코드가 그대로예요. ' + failMsg(why)); return; }
          ui.recoveryCode = ns.recoveryCode; show('guardCode', '새 복구 코드예요. 예전 코드는 이제 쓸 수 없어요.');
        });
        break;
      case 'lock': ui.unlocked = false; show('home'); break;
      case 'rename':
        if (!ui.unlocked) { show('guardUnlock'); break; }
        var newName = val('nameInput').replace(/^\s+|\s+$/g, '');
        commit(function (st) { st.learners[st.current].name = newName; }, function (ok, why) {
          settingsDone(ok ? '이름을 저장했어요.' : failMsg(why));
        });
        break;
      case 'switch':
        if (!ui.unlocked) { show('guardUnlock'); break; }
        commit(function (st) { st.current = st.current === SLOTS[0] ? SLOTS[1] : SLOTS[0]; }, function (ok, why) {
          settingsDone(ok ? state.current + '(으)로 바꿨어요.' : failMsg(why));
        });
        break;
      case 'import-text':
        if (!ui.unlocked) { show('guardUnlock'); break; }
        if (!val('importText').replace(/\s+/g, '')) { show('settings', '붙여 넣은 글이 없어요.'); break; }
        importText(val('importText'));
        break;
      case 'export':
        if (!ui.unlocked) { show('guardUnlock'); break; }
        doExport();
        break;
      case 'wipe':
        if (!ui.unlocked) { show('guardUnlock'); break; }
        if (val('confirmDel') !== '지우기') { show('settings', '지우려면 "지우기"라고 써 주세요.'); break; }
        commit(function (st) { st.learners[st.current].records = []; st.learners[st.current].review = {}; }, function (ok, why) {
          settingsDone(ok ? '기록을 지웠어요.' : '지우지 않았어요. ' + failMsg(why));
        });
        break;
      default: break;
    }
  }

  // 보기 고르기: 화면을 새로 그리면 맨 위로 올라가므로(show), 고른 표시만 바꾼다
  function pickChoice(n) {
    if (!session || session.busy || ui.screen !== 'solve') { return; } // 저장 중에는 확인한 답의 표시를 바꾸지 않는다
    session.pick = n;
    ui.msg = '';
    var list = app.querySelectorAll('.choice');
    for (var k = 0; k < list.length; k++) {
      list[k].className = 'choice' + (Number(list[k].getAttribute('data-n')) === n ? ' picked' : '');
    }
    var retry = app.querySelector('.retry');
    if (retry) { retry.parentNode.removeChild(retry); }
  }

  function pressKey(k) {
    if (k === 'back') { session.input = session.input.slice(0, -1); }
    else if (session.input.length < 12) { session.input += k; }
    ui.msg = '';
    var el = document.getElementById('answerShow');
    if (el) { el.innerHTML = session.input ? inputHtml(session.input) : '&nbsp;'; }
    var retry = app.querySelector('.retry');
    if (retry) { retry.parentNode.removeChild(retry); }
  }

  /* ---------- 시작 ---------- */
  function start() {
    app = document.getElementById('app');
    app.addEventListener('click', function (e) {
      var el = e.target;
      while (el && el !== app && !el.getAttribute('data-act')) { el = el.parentNode; }
      if (el && el !== app) { e.preventDefault(); onAct(el.getAttribute('data-act'), el); }
    });
    app.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'importFile' && e.target.files && e.target.files[0]) {
        if (!ui.unlocked) { show('guardUnlock'); return; }
        doImport(e.target.files[0]);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.repeat && (ui.screen === 'solve' || ui.screen === 'feedback')) { e.preventDefault(); return; } // 누르고 있는 Enter로 채점을 지나치지 않게
      if (ui.screen === 'solve' && session) {
        var p = current();
        if (p.form === '숫자') {
          if (/^[0-9\/-]$/.test(e.key)) { pressKey(e.key); e.preventDefault(); return; }
          if (e.key === 'Backspace') { pressKey('back'); e.preventDefault(); return; }
        } else if (p.form === '객관식' && /^[1-4]$/.test(e.key)) { pickChoice(Number(e.key)); return; }
        if (e.key === 'Enter') { submit(); e.preventDefault(); }
      } else if (ui.screen === 'feedback' && e.key === 'Enter') {
        onAct('next'); e.preventDefault();
      }
    });
    show('loading');
    Store.open(function () {
      Store.load(function (s) {
        var valid = s && s.app === 'ai-study';
        hadStored = !!valid;
        var needId = valid && !s.dbId;
        state = fillSlots(valid ? s : newState());
        if (!problems.length) { render('<p class="center">문제 파일을 불러오지 못했어요. 보호자에게 알려 주세요.</p>'); return; }
        function go() { show(state.current ? 'home' : 'pick'); }
        // 식별자가 없는 예전 기록은 공부를 시작하기 전에 식별자를 붙여 저장한다(코드리뷰 13)
        if (needId && !isTempMode()) {
          Store.save(state, function (ok) { if (!ok) { saved = false; } go(); });
          return;
        }
        go();
      });
    });
  }

  root.App = { start: start };
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', start); } else { start(); }
}(window));

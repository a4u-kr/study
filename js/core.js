/* 핵심 계산 (화면·저장과 무관한 순수 함수)
 * - 채점, 1·3·7일 복습 일정, 오늘 할 일 고르기, 단원 통계, 보호자 비밀번호(SHA-256)
 * - 오래된 iPad 호환: ES5 문법만 쓴다 (let/const, =>, `…`, class, ?. , ?? 금지)
 */
(function (root) {
  'use strict';

  var Core = {};
  Core.REVIEW_DAYS = [1, 3, 7];
  Core.NEW_PER_DAY = 10;
  Core.WEAK_MIN = 5;
  Core.WEAK_RATE = 0.6;

  /* ---------- 날짜 (YYYY-MM-DD, 기기 시간 기준) ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  Core.ymd = function (d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  };
  // 실제 달력에 있는 날짜 문자열인지 (예: 2027-02-30은 아님)
  Core.isRealDate = function (s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) { return false; }
    var p = s.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return Core.ymd(d) === s;
  };
  // 두 날짜 사이 날 수 (b - a)
  Core.daysBetween = function (a, b) {
    var pa = a.split('-'), pb = b.split('-');
    var da = new Date(Number(pa[0]), Number(pa[1]) - 1, Number(pa[2]), 12);
    var db = new Date(Number(pb[0]), Number(pb[1]) - 1, Number(pb[2]), 12);
    return Math.round((db.getTime() - da.getTime()) / 86400000);
  };
  Core.addDays = function (ymdStr, days) {
    var p = ymdStr.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + days);
    return Core.ymd(d);
  };

  /* ---------- 숫자·분수 ---------- */
  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = b; b = a % b; a = t; }
    return a;
  }
  Core.gcd = gcd;

  // 입력 정리: 띄어쓰기 제거, 여러 가지 빼기 기호를 '-'로
  Core.normalize = function (s) {
    s = String(s == null ? '' : s);
    s = s.replace(/[−–—﹣－]/g, '-');
    s = s.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFF10 + 48); });
    s = s.replace(/／/g, '/');
    return s.replace(/\s+/g, '');
  };

  // "3개" → {num:"3", unit:"개"}, "-1/12" → {num:"-1/12", unit:""}
  Core.splitUnit = function (s) {
    var m = /^([+-]?\d+(?:\/[+-]?\d+)?)(.*)$/.exec(Core.normalize(s));
    if (!m) { return null; }
    return { num: m[1], unit: m[2] };
  };

  /* ---------- 화면 글 나누기 (12/4 대표님 결정: 문자는 교과서처럼 기울여 보이기) ----------
   * 문제 글을 조각 [종류, 글] 목록으로 나눈다. 데이터·채점은 바꾸지 않고 화면에 그릴 때만 쓴다.
   *   't' 보통 글: 빼기 '-'는 '−'(U+2212)로 바꾼다
   *   'v' 문자(기울임): x, y, a, b, c, n 과 그 곱(ax, xy …), 자연수 N
   *   's' 위첨자 문자(기울임): 2ᵃ의 ᵃ → 'a'
   *   sin, cos, tan 은 똑바로('t'). 이 세 낱말만, 띄어 쓴 것만(sinA 처럼 붙이면 'u') (12/19 대표님 "추천대로 추가")
   *   'u' 아직 정하지 않은 영문(똑바로). 시험이 데이터에 없음을 확인한다 → 새 출제 때 여기서 정한다
   * 똑바로 두는 것: 단위(m, cm, km, L …), 점·도형 이름(A, B, ABC …)
   */
  var MATH_VARS = /^[abclnxy]+$/;
  var MATH_UNITS = ['mL', 'kg', 'cm', 'km', 'm', 'L', 'g']; // 긴 것 먼저(xcm 은 x + cm)
  var MATH_SUP = { 'ᵃ': 'a', 'ᵇ': 'b', 'ᶜ': 'c' };
  var MATH_FUNCS = /^(?:sin|cos|tan)$/; // 삼각비 기호(12/19): 똑바로
  function isUnit(w) {
    for (var k = 0; k < MATH_UNITS.length; k++) { if (MATH_UNITS[k] === w) { return true; } }
    return false;
  }
  Core.mathTokens = function (s) {
    s = String(s == null ? '' : s);
    var out = [], re = /[A-Za-z]+|[ᵃᵇᶜ]/g, last = 0, m, w, k, u;
    function put(kind, t) {
      if (!t) { return; }
      if (kind === 't') { t = t.replace(/-/g, '−'); }
      if (out.length && out[out.length - 1][0] === kind && kind === 't') { out[out.length - 1][1] += t; } else { out.push([kind, t]); }
    }
    while ((m = re.exec(s))) {
      put('t', s.slice(last, m.index));
      w = m[0];
      last = m.index + w.length;
      if (MATH_SUP[w]) { put('s', MATH_SUP[w]); continue; }
      if (isUnit(w)) { put('t', w); continue; }
      if (MATH_FUNCS.test(w)) { put('t', w); continue; }
      if (MATH_VARS.test(w) || w === 'N') { put('v', w); continue; }
      if (/^[A-Z]+$/.test(w)) { put('t', w); continue; }   // 점·도형 이름
      u = '';
      for (k = 0; k < MATH_UNITS.length; k++) {
        var unit = MATH_UNITS[k];
        if (w.length > unit.length && w.slice(w.length - unit.length) === unit && MATH_VARS.test(w.slice(0, w.length - unit.length))) { u = unit; break; }
      }
      if (u) { put('v', w.slice(0, w.length - u.length)); put('t', u); continue; } // ycm → y + cm
      put('u', w);
    }
    put('t', s.slice(last));
    return out;
  };

  /* 문제 글의 단계 표시(ㄱ. ㄴ. ㄷ. …)를 한 줄씩 (12/5 대표님 승인)
   * "ㄱ~ㅎ + 마침표 + 빈칸"이 한 글에 둘 이상 있을 때만, 표시 앞의 빈칸을 줄바꿈('\n')으로 바꾼다.
   * 화면에서만 쓴다(데이터·채점은 그대로). 맨 앞의 표시 앞에는 줄바꿈을 넣지 않는다(글 앞 빈칸도 그대로).
   * 셀 때 표시 뒤 빈칸은 있는지만 본다(lookahead) — "ㄱ. ㄴ. 나"의 두 표시를 모두 세도록 (리뷰 07)
   */
  var STEP_MARK = /(^|\s)[ㄱ-ㅎ]\.(?=\s)/g;
  Core.stepLines = function (s) {
    s = String(s == null ? '' : s);
    var m = s.match(STEP_MARK);
    if (!m || m.length < 2) { return s; }
    return s.replace(/(\S)\s+(?=[ㄱ-ㅎ]\.\s)/g, '$1\n');
  };

  // "-3/4" → {n:-3, d:4, written:"-3/4"} (부호는 분자로 모은다)
  Core.parseFraction = function (s) {
    var m = /^([+-]?)(\d+)(?:\/([+-]?)(\d+))?$/.exec(s);
    if (!m) { return null; }
    var n = Number(m[2]);
    var d = m[4] === undefined ? 1 : Number(m[4]);
    var neg = (m[1] === '-') !== (m[3] === '-');
    if (d === 0) { return { bad: 'zero' }; }
    return { n: neg ? -n : n, d: d, hasSlash: m[4] !== undefined, denNeg: m[3] === '-' };
  };

  function sameValue(a, b) { return a.n * b.d === b.n * a.d; }

  /* ---------- 채점 ----------
   * 결과: { status: 'correct' | 'wrong' | 'retry', message }
   * retry = 값은 맞지만 형태가 아직 아님(약분 등), 또는 입력이 숫자가 아님. 기록하지 않고 다시 입력받는다.
   */
  Core.grade = function (problem, input) {
    var form = problem.form;
    if (form === '객관식') {
      var pick = String(input);
      if (!/^[1-4]$/.test(pick)) { return { status: 'retry', message: '보기를 하나 고르세요.' }; }
      return pick === String(problem.answer) ? { status: 'correct' } : { status: 'wrong' };
    }
    if (form === '숫자') {
      var want = Core.splitUnit(problem.answer);
      var raw = Core.normalize(input);
      if (raw === '') { return { status: 'retry', message: '답을 입력하세요.' }; }
      if (want && want.unit && raw.length > want.unit.length && raw.slice(-want.unit.length) === want.unit) {
        raw = raw.slice(0, raw.length - want.unit.length);
      }
      var got = Core.parseFraction(raw);
      if (!got) { return { status: 'retry', message: '숫자로 입력하세요. (예: -3, 1/2)' }; }
      if (got.bad === 'zero') { return { status: 'retry', message: '분모에는 0을 쓸 수 없어요.' }; }
      var ans = Core.parseFraction(want ? want.num : '');
      if (!ans || ans.bad) { return { status: 'wrong' }; }
      if (!sameValue(got, ans)) { return { status: 'wrong' }; }
      if (got.denNeg) { return { status: 'retry', message: '맞는 값이에요! 빼기 기호는 분자 앞에 써 주세요.' }; }
      if (got.hasSlash && got.d === 1) { return { status: 'retry', message: '맞는 값이에요! 분모가 1이면 정수로 써 주세요.' }; }
      if (got.hasSlash && gcd(got.n, got.d) !== 1) { return { status: 'retry', message: '맞는 값이에요! 약분해서 기약분수로 써 주세요.' }; }
      return { status: 'correct' };
    }
    if (form === '단답') {
      var list = String(problem.answer).split('|');
      var g = Core.normalize(input);
      if (g === '') { return { status: 'retry', message: '답을 입력하세요.' }; }
      for (var i = 0; i < list.length; i++) {
        if (Core.normalize(list[i]) === g) { return { status: 'correct' }; }
      }
      return { status: 'wrong' };
    }
    return { status: 'wrong' };
  };

  /* ---------- 1·3·7일 복습 ----------
   * review[qid] = { step: 1|2|3, due: 'YYYY-MM-DD' } (없으면 복습 대상 아님, 'done'이면 끝)
   */
  Core.nextReview = function (current, correct, today) {
    var step = current && current.step;
    if (!correct) { return { step: 1, due: Core.addDays(today, Core.REVIEW_DAYS[0]) }; }
    if (!step || step === 'done') { return current || null; } // 처음 맞힘 또는 이미 끝남: 그대로
    if (current.due && current.due > today) { return current; } // 예정일 전에 맞힘(단원 연습): 복습 날짜 유지
    if (step >= Core.REVIEW_DAYS.length) { return { step: 'done', due: '' }; }
    return { step: step + 1, due: Core.addDays(today, Core.REVIEW_DAYS[step]) };
  };

  /* ---------- 풀이 기록 합치기 (시간 순) ----------
   * - 풀이 순서의 기준: 풀이 시각(time). 시각이 없는 예전 기록은 풀이 날짜(date).
   * - 복습표(review)는 풀이 기록에서 다시 계산한다. 같은 문제의 기록을 시간 순으로 따라가며
   *   각 기록에는 "그 풀이 직후"의 단계·예정일을, 복습표에는 마지막 값을 적는다.
   * - normalizeLearner: 불러온 기록·일반 백업을 쓰기 전에 순서를 바로잡고 복습표를 다시 계산.
   * - mergeRecord: 답 하나를 시간 순 자리에 끼워 넣고(같은 rid는 건너뜀) 그 문제만 다시 계산.
   * → 저장이 늦게 도착하거나 다른 창 기록·임시 기록과 합쳐도 결과가 같다(코드리뷰 10·11 반영).
   */
  // 정렬 기준은 숫자(밀리초). 문자열로 비교하면 '10:00:00Z'와 '10:00:00.100Z'의 순서가 뒤집힌다(코드리뷰 12).
  function sortKey(r) {
    var t = NaN;
    if (typeof r.time === 'string' && r.time) { t = Date.parse(r.time); }
    if (isNaN(t) && typeof r.date === 'string') { t = Date.parse(r.date + 'T00:00:00Z'); }
    return isNaN(t) ? 0 : t;
  }
  Core.timeKey = sortKey;
  // 앱이 내보내는 풀이 시각 형식(toISOString)인지: 실제 날짜, 시 00~23, 분·초 00~59
  Core.isIsoTime = function (s) {
    if (typeof s !== 'string') { return false; }
    var m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?Z$/.exec(s);
    if (!m || !Core.isRealDate(m[1])) { return false; }
    return Number(m[2]) <= 23 && Number(m[3]) <= 59 && Number(m[4]) <= 59;
  };
  Core.recalcQid = function (learner, qid) {
    var r = null;
    for (var i = 0; i < learner.records.length; i++) {
      var x = learner.records[i];
      if (x.qid !== qid) { continue; }
      r = Core.nextReview(r, x.correct, x.date);
      x.reviewStep = r ? r.step : '';
      x.nextDue = r ? r.due : '';
    }
    if (r) { learner.review[qid] = r; } else { delete learner.review[qid]; }
  };
  Core.normalizeLearner = function (learner) {
    var list = learner.records;
    for (var i = 0; i < list.length; i++) { list[i] = { k: sortKey(list[i]), i: i, r: list[i] }; }
    list.sort(function (a, b) { return a.k < b.k ? -1 : (a.k > b.k ? 1 : a.i - b.i); }); // 같은 시각은 원래 순서 유지
    var qids = {};
    for (i = 0; i < list.length; i++) { list[i] = list[i].r; qids[list[i].qid] = true; }
    learner.review = {};
    for (var q in qids) { if (Object.prototype.hasOwnProperty.call(qids, q)) { Core.recalcQid(learner, q); } }
    return learner;
  };
  Core.mergeRecord = function (learner, rec) {
    var list = learner.records;
    var k;
    if (rec.rid) {
      for (k = 0; k < list.length; k++) { if (list[k].rid === rec.rid) { return false; } }
    }
    var t = sortKey(rec);
    var pos = list.length;
    while (pos > 0 && sortKey(list[pos - 1]) > t) { pos--; }
    list.splice(pos, 0, rec);
    Core.recalcQid(learner, rec.qid);
    return true;
  };

  /* ---------- 문제 순서 ----------
   * 배우는 학년·학기 → 성취기준 코드 → 문제 번호 순. 학기가 없는 것은 그 학년 뒤로.
   */
  Core.sortProblems = function (problems, standards) {
    var info = {};
    for (var i = 0; i < standards.length; i++) { info[standards[i].code] = standards[i]; }
    function key(p) {
      var s = info[p.code] || {};
      var g = s.grade ? Number(s.grade) : (s.band === '초5~6' ? 0 : 9);
      var m = s.sem ? Number(s.sem) : 9;
      return [g, m, p.code, p.id];
    }
    var arr = problems.slice();
    arr.sort(function (a, b) {
      var ka = key(a), kb = key(b);
      for (var j = 0; j < ka.length; j++) {
        if (ka[j] < kb[j]) { return -1; }
        if (ka[j] > kb[j]) { return 1; }
      }
      return 0;
    });
    return arr;
  };

  /* ---------- 오늘 할 일 ----------
   * 복습 날짜가 오늘이거나 지난 문제(가장 오래된 것부터) + 아직 안 푼 새 문제 최대 NEW_PER_DAY개
   * 초등(초5~6) 문제는 새 문제로 내지 않는다. 중학 단원이 "약함"일 때 앞 단원 버튼으로 풀고(원장님 결정 11/30),
   * 그때 틀린 초등 문제의 복습은 여기에 나온다.
   */
  Core.ELEMENTARY_BAND = '초5~6';
  Core.buildToday = function (problems, standards, learner, today) {
    var review = learner.review || {};
    var tried = {};
    var recs = learner.records || [];
    var newToday = 0; // 오늘 처음 푼 문제 수 (하루 새 문제 한도에서 뺀다)
    for (var i = 0; i < recs.length; i++) {
      if (!tried[recs[i].qid] && recs[i].date === today) { newToday++; }
      tried[recs[i].qid] = true;
    }
    var limit = Math.max(0, Core.NEW_PER_DAY - newToday);
    var byId = {};
    for (var j = 0; j < problems.length; j++) { byId[problems[j].id] = problems[j]; }

    var due = [];
    for (var qid in review) {
      if (Object.prototype.hasOwnProperty.call(review, qid)) {
        var r = review[qid];
        if (r && r.step !== 'done' && r.due && r.due <= today && byId[qid]) { due.push({ id: qid, due: r.due }); }
      }
    }
    due.sort(function (a, b) { return a.due < b.due ? -1 : (a.due > b.due ? 1 : (a.id < b.id ? -1 : 1)); });

    var elementary = {};
    for (var s = 0; s < standards.length; s++) {
      if (standards[s].band === Core.ELEMENTARY_BAND) { elementary[standards[s].code] = true; }
    }
    var fresh = [];
    var ordered = Core.sortProblems(problems, standards);
    for (var k = 0; k < ordered.length && fresh.length < limit; k++) {
      if (!tried[ordered[k].id] && !elementary[ordered[k].code]) { fresh.push(ordered[k].id); }
    }
    return {
      review: due.map(function (d) { return d.id; }),
      fresh: fresh
    };
  };

  /* ---------- 성취기준별 통계 ---------- */
  Core.statsByCode = function (problems, records) {
    var codeOf = {};
    for (var i = 0; i < problems.length; i++) { codeOf[problems[i].id] = problems[i].code; }
    var st = {};
    for (var j = 0; j < records.length; j++) {
      var c = codeOf[records[j].qid];
      if (!c) { continue; }
      if (!st[c]) { st[c] = { tries: 0, correct: 0, solved: {} }; }
      st[c].tries++;
      if (records[j].correct) { st[c].correct++; }
      st[c].solved[records[j].qid] = true;
    }
    for (var code in st) {
      if (Object.prototype.hasOwnProperty.call(st, code)) {
        var s = st[code];
        s.rate = s.tries ? s.correct / s.tries : 0;
        var n = 0; for (var q in s.solved) { if (Object.prototype.hasOwnProperty.call(s.solved, q)) { n++; } }
        s.solvedCount = n;
        s.weak = s.solvedCount >= Core.WEAK_MIN && s.rate < Core.WEAK_RATE; // 서로 다른 문제 5개 이상
      }
    }
    return st;
  };

  /* ---------- SHA-256 (보호자 비밀번호를 원문 대신 바꾼 값으로 저장) ---------- */
  Core.sha256 = function (ascii) {
    function rightRotate(value, amount) { return (value >>> amount) | (value << (32 - amount)); }
    var maxWord = Math.pow(2, 32);
    var result = '';
    var words = [];
    var asciiBitLength = ascii.length * 8;
    var hash = [], k = [];
    var primeCounter = 0;
    var isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (var i = 0; i < 313; i += candidate) { isComposite[i] = candidate; }
        if (primeCounter < 8) { hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0; }
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) { ascii += '\x00'; }
    for (i = 0; i < ascii.length; i++) {
      var j = ascii.charCodeAt(i);
      if (j >> 8) { return null; } // ASCII만
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = (asciiBitLength);
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16);
      var oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
            w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (i = 0; i < 8; i++) { hash[i] = (hash[i] + oldHash[i]) | 0; }
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? '0' : '') + b.toString(16);
      }
    }
    return result;
  };

  /* ---------- 보호자 잠금 ---------- */
  Core.PIN_MAX_FAILS = 5;
  Core.PIN_LOCK_MS = 30000;
  var CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 헷갈리는 I, O, 0, 1 제외

  Core.isValidPin = function (pin) { return /^\d{4,6}$/.test(String(pin)); };
  Core.normalizeRecovery = function (s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };
  Core.makeRecoveryCode = function (rand) {
    rand = rand || Math.random;
    var s = '';
    for (var i = 0; i < 8; i++) { s += CODE_CHARS.charAt(Math.floor(rand() * CODE_CHARS.length)); }
    return s.slice(0, 4) + '-' + s.slice(4);
  };
  Core.makeSalt = function (rand) {
    rand = rand || Math.random;
    var s = '';
    for (var i = 0; i < 16; i++) { s += Math.floor(rand() * 16).toString(16); }
    return s;
  };
  Core.hashSecret = function (salt, secret) { return Core.sha256(salt + ':' + secret); };

  // 새 비밀번호 정하기 → 저장할 guardian 객체와, 한 번만 보여 줄 복구 코드
  Core.setupGuardian = function (pin, rand) {
    if (!Core.isValidPin(pin)) { return null; }
    var salt = Core.makeSalt(rand);
    var code = Core.makeRecoveryCode(rand);
    return {
      guardian: { salt: salt, pinHash: Core.hashSecret(salt, String(pin)),
        recoveryHash: Core.hashSecret(salt, Core.normalizeRecovery(code)), fails: 0, lockUntil: 0 },
      recoveryCode: code
    };
  };

  // 확인: {ok, locked, waitSec, guardian(바뀐 상태)}
  Core.checkSecret = function (guardian, kind, value, now) {
    var g = {};
    for (var key in guardian) { if (Object.prototype.hasOwnProperty.call(guardian, key)) { g[key] = guardian[key]; } }
    if (g.lockUntil && now < g.lockUntil) {
      return { ok: false, locked: true, waitSec: Math.ceil((g.lockUntil - now) / 1000), guardian: g };
    }
    var ok = kind === 'pin'
      ? Core.hashSecret(g.salt, String(value)) === g.pinHash
      : Core.hashSecret(g.salt, Core.normalizeRecovery(value)) === g.recoveryHash;
    if (ok) { g.fails = 0; g.lockUntil = 0; return { ok: true, locked: false, guardian: g }; }
    g.fails = (g.fails || 0) + 1;
    if (g.fails >= Core.PIN_MAX_FAILS) {
      g.fails = 0; g.lockUntil = now + Core.PIN_LOCK_MS;
      return { ok: false, locked: true, waitSec: Math.ceil(Core.PIN_LOCK_MS / 1000), guardian: g };
    }
    return { ok: false, locked: false, left: Core.PIN_MAX_FAILS - g.fails, guardian: g };
  };

  /* ---------- 기록 파일 확인 (가져오기) ---------- */
  Core.SLOTS = ['아이1', '아이2'];
  // 가져오기 전에 두 아이의 기록이 모두 온전한지 확인한다. 하나라도 이상하면 아무것도 바꾸지 않는다.
  // 일반 백업(kind 없음): 두 아이 모두 있어야 하고 통째로 바꾼다.
  // 임시 백업(kind 'temporary'): 저장소를 못 쓸 때 꺼낸 "이번에 푼 답"만. 있는 아이만 검사하고, 가져올 때 기존 기록에 합친다.
  Core.validateBackup = function (obj) {
    if (!obj || typeof obj !== 'object') { return '파일 내용을 읽을 수 없어요.'; }
    if (obj.app !== 'ai-study' || obj.version !== 1) { return '이 앱의 기록 파일이 아니에요.'; }
    if (!obj.learners || typeof obj.learners !== 'object') { return '학습자 기록이 없어요.'; }
    var temp = obj.kind === 'temporary';
    if (obj.kind !== undefined && !temp) { return '알 수 없는 기록 파일 종류예요.'; }
    var found = 0;
    for (var i = 0; i < Core.SLOTS.length; i++) {
      var slot = Core.SLOTS[i];
      var l = obj.learners[slot];
      if (temp && l === undefined) { continue; }
      found++;
      if (!l || typeof l !== 'object') { return slot + '의 기록이 파일에 없어요.'; }
      if (temp) {
        if (!(l.records instanceof Array)) { return slot + '의 풀이 기록 형식이 맞지 않아요.'; }
        for (var t = 0; t < l.records.length; t++) {
          var tr = l.records[t];
          if (!tr || typeof tr.rid !== 'string' || !tr.rid || typeof tr.qid !== 'string' || !tr.qid || typeof tr.correct !== 'boolean' ||
              !Core.isRealDate(tr.date) || !Core.isIsoTime(tr.time)) {
            return slot + '의 ' + (t + 1) + '번째 풀이 기록이 이상해요.';
          }
        }
        continue;
      }
      if (typeof l.name !== 'string') { return slot + '의 이름 형식이 맞지 않아요.'; }
      if (!(l.records instanceof Array)) { return slot + '의 풀이 기록 형식이 맞지 않아요.'; }
      if (!l.review || typeof l.review !== 'object' || l.review instanceof Array) { return slot + '의 복습 형식이 맞지 않아요.'; }
      for (var j = 0; j < l.records.length; j++) {
        var r = l.records[j];
        if (!r || typeof r.qid !== 'string' || typeof r.correct !== 'boolean' || !Core.isRealDate(r.date)) {
          return slot + '의 ' + (j + 1) + '번째 풀이 기록이 이상해요.';
        }
      }
      for (var q in l.review) {
        if (Object.prototype.hasOwnProperty.call(l.review, q)) {
          var v = l.review[q];
          var okStep = v && (v.step === 'done' || v.step === 1 || v.step === 2 || v.step === 3);
          var okDue = v && (v.step === 'done' ? v.due === '' : Core.isRealDate(v.due));
          if (!okStep || !okDue) { return slot + '의 복습 기록이 이상해요.'; }
        }
      }
    }
    if (temp && !found) { return '파일에 풀이 기록이 없어요.'; }
    return '';
  };

  if (typeof module !== 'undefined' && module.exports) { module.exports = Core; }
  root.Core = Core;
}(typeof window !== 'undefined' ? window : this));

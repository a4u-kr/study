/* 저장 (그 iPad 안, IndexedDB). ES5만 사용.
 * 기록을 잃지 않기 위한 규칙 (Codex 코드리뷰 20261128_08 반영)
 * - 저장소를 못 쓰면 메모리에만 두고 화면에 경고한다(Store.persistent = false).
 * - 열기가 늦게(4초 뒤) 성공해도 그 연결은 쓰지 않는다. 기존 기록을 읽지 않은 채 덮어쓰는 일을 막는다.
 * - 읽기에 "실패"하면(비어 있는 것과 다름) 저장을 막는다(Store.readFailed).
 * - 저장할 때마다 번호(rev)를 붙이고, 같은 거래 안에서 저장소의 번호가 내가 마지막으로 읽은/쓴 번호와 같은지 확인한다.
 *   다르면(다른 창에서 저장함) 쓰지 않고 'conflict'로 알린다.
 * - 저장 완료 알림은 한 번만 부른다.
 */
(function (root) {
  'use strict';
  var Store = { persistent: false, readFailed: false, error: '' };
  var DB_NAME = 'ai-study';
  var OS = 'kv';
  var KEY = 'state.v1';
  var db = null;
  var memory = null;
  var knownRev = 0;
  var knownId = '';   // 기록 묶음의 고유 식별자(dbId). 기기 기록을 지우고 새로 시작하면 바뀐다(코드리뷰 12).
  Store.knownId = function () { return knownId; };
  var knownExists = false; // 마지막으로 읽거나 쓸 때 기기에 기록이 있었는지(번호 없는 예전 기록 대비, 코드리뷰 14)

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function once(fn) {
    var called = false;
    return function (a, b) { if (!called) { called = true; fn(a, b); } };
  }

  Store.open = function (done) {
    var finished = false;
    function finish() { if (!finished) { finished = true; done(); } }
    try {
      if (!root.indexedDB) { Store.error = '이 브라우저는 저장소를 쓸 수 없어요.'; finish(); return; }
      var req = root.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function () { req.result.createObjectStore(OS); };
      req.onsuccess = function () {
        if (finished) { try { req.result.close(); } catch (e0) { /* 무시 */ } return; } // 늦게 온 연결은 쓰지 않는다
        db = req.result; Store.persistent = true; finish();
      };
      req.onerror = function () { Store.error = '저장소를 열지 못했어요.'; finish(); };
      req.onblocked = function () { Store.error = '저장소가 다른 창에서 쓰이고 있어요. 다른 창을 닫고 다시 열어 주세요.'; finish(); };
    } catch (e) {
      Store.error = '저장소를 열지 못했어요.'; finish();
    }
    setTimeout(function () {
      if (!finished) { Store.error = '저장소 응답이 없어요. 앱을 닫았다가 다시 열어 주세요.'; finish(); }
    }, 4000);
    try {
      if (root.navigator && root.navigator.storage && root.navigator.storage.persist) {
        root.navigator.storage.persist().then(function () {}, function () {});
      }
    } catch (e2) { /* 지원하지 않으면 그냥 넘어간다 */ }
  };

  // done(state 또는 null)
  Store.load = function (done) {
    done = once(done);
    if (!db) { done(memory ? clone(memory) : null); return; }
    try {
      var tx = db.transaction(OS, 'readonly');
      var r = tx.objectStore(OS).get(KEY);
      r.onsuccess = function () {
        var s = r.result ? clone(r.result) : null;
        knownRev = s && s.rev ? s.rev : 0;
        knownId = s && s.dbId ? s.dbId : '';
        knownExists = !!s;
        done(s);
      };
      r.onerror = function () { Store.readFailed = true; Store.error = '저장된 기록을 읽지 못했어요.'; done(null); };
    } catch (e) {
      Store.readFailed = true; Store.error = '저장된 기록을 읽지 못했어요.'; done(null);
    }
  };

  // 저장은 한 번에 하나씩 차례로 한다(앞 저장이 끝나기 전에 다음 저장이 같은 번호를 쓰지 않게).
  var queue = [];
  var running = false;
  function runNext() {
    if (running || !queue.length) { return; }
    running = true;
    var job = queue.shift();
    saveNow(job.state, job.baseRev, job.baseId, job.baseExists, function (ok, why) {
      running = false;
      job.done(ok, why);
      runNext();
    });
  }

  // done(ok, why)  ok=true: 이 iPad에 저장됨 / false: 저장 안 됨 (why: 'memory' | 'readFailed' | 'conflict' | 'error')
  // 저장할 내용은 부르는 순간의 사본이고, 그 사본이 바탕으로 한 저장 번호(baseRev)도 그 순간 값으로 고정한다.
  // 저장 시점에 기기의 번호가 baseRev와 다르면(그사이 다른 저장이 있었음) 'conflict'.
  Store.save = function (state, done) {
    queue.push({ state: clone(state), baseRev: knownRev, baseId: knownId, baseExists: knownExists, done: once(done || function () {}) });
    runNext();
  };
  Store.isSaving = function () { return running || queue.length > 0; };

  function saveNow(state, baseRev, baseId, baseExists, done) {
    done = once(done);
    if (Store.readFailed) { done(false, 'readFailed'); return; }
    if (!db) { memory = clone(state); done(false, 'memory'); return; }
    var next = clone(state);
    next.rev = baseRev + 1;
    var conflict = false;
    try {
      var tx = db.transaction(OS, 'readwrite');
      var os = tx.objectStore(OS);
      var g = os.get(KEY);
      g.onsuccess = function () {
        var cur = g.result;
        var curRev = cur && cur.rev ? cur.rev : 0;
        var curId = cur && cur.dbId ? cur.dbId : '';
        // 기록이 있었는지, 번호, 식별자가 모두 내가 바탕으로 한 것과 같을 때만 쓴다
        if (!!cur !== baseExists || (cur && (curRev !== baseRev || curId !== baseId)) || (!cur && baseRev !== 0)) { conflict = true; try { tx.abort(); } catch (e1) { /* 무시 */ } return; }
        os.put(next, KEY);
      };
      tx.oncomplete = function () { knownRev = next.rev; knownId = next.dbId || ''; knownExists = true; state.rev = next.rev; done(true); };
      tx.onerror = function () { if (!conflict) { Store.error = '기록을 저장하지 못했어요.'; } done(false, conflict ? 'conflict' : 'error'); };
      tx.onabort = function () { if (!conflict) { Store.error = '기록을 저장하지 못했어요.'; } done(false, conflict ? 'conflict' : 'error'); };
    } catch (e) {
      Store.error = '기록을 저장하지 못했어요.'; done(false, 'error');
    }
  }

  root.Store = Store;
}(typeof window !== 'undefined' ? window : this));

/* 문제의 그림(좌표평면·그래프). ES5만 사용. 외부 파일 없이 SVG 글자를 만든다.
 * 그림 글 형식: 명령을 세미콜론(;)으로 나눈다. 예) 범위 -5 5 -5 5; 점 A 2 3; 직선 2 -1 이름=ㄱ
 *   범위 x최소 x최대 y최소 y최대      (반드시 있어야 함, 맨 앞)
 *   눈금 x간격 y간격                   (없으면 1 1. 한 축에 눈금 24칸까지)
 *   축 x축이름 y축이름                 (없으면 x, y. 띄어쓰기는 _ 로 쓴다. 이름을 쓰면 실생활 그래프로 보고 가로세로 비율을 맞추지 않음)
 *   점 이름 x y                        (이름을 안 붙이려면 -)
 *   선분 x1 y1 x2 y2 / 꺾은선 x1 y1 x2 y2 x3 y3 … / 직선 a b (y = ax + b) / 반비례 k (y = k/x)
 *   선분·꺾은선·직선·반비례 끝에 이름=ㄱ 을 붙일 수 있다.
 * 좌표평면은 두 축의 배율이 같다. 가로세로 범위 차이가 너무 크거나 눈금이 촘촘하면 오류. 0이 범위 밖이면 축 대신 점선 테두리.
 * 모든 선은 여백을 제외한 실제 그리기 영역에서 가장 먼 두 점 사이의 거리가 15 이상이어야 한다. 더 짧으면 그림 전체가 오류.
 *   일반 좌표평면의 그리기 영역은 가로 최대 300·세로 최대 340 안에서 두 축의 배율을 같게 맞춘다(축 이름을 쓴 실생활 그래프는 가로 300·세로 220).
 *   반비례는 짧은 가지만 빼고, 남는 가지가 없으면 오류.
 * 눈금 간격은 0.01 이상 소수 둘째 자리까지(1/3은 안 됨), 범위의 네 끝은 눈금 간격의 배수.
 * 수: 정수, 소수, 분수(3/2), 크기 0.001~10000(0은 됨), 정수 5자리·소수 3자리까지. 꺾은선은 점 20개까지. 점·선분·꺾은선은 범위 안에 있어야 한다. 틀린 글이면 그리지 않고 오류를 알린다.
 */
(function (root) {
  'use strict';
  var Figure = {};
  var MAX_TICKS = 24;
  var MAX_NAME = 12;
  var EPS = 1e-9;        // 소수 계산 오차 허용(한계와 정확히 같은 값을 거절하지 않게)
  var MIN_ABS = 0.001;   // 0이 아니면서 이보다 작은 수는 받지 않는다
  var MIN_LEN = 15;      // 선에서 가장 먼 두 점의 화면 거리 하한(여백을 제외한 실제 그리기 영역 기준)
  var MAX_POINTS = 20;   // 꺾은선의 꼭짓점 수
  var MAX_ABS = 10000;   // 이보다 큰 좌표는 눈금 계산이 부정확해질 수 있어 받지 않는다

  function num(s) {
    var m = /^(-?\d{1,5}(?:\.\d{1,3})?)(?:\/(\d{1,4}))?$/.exec(String(s));
    if (!m) { return NaN; }
    var d = m[2] === undefined ? 1 : Number(m[2]);
    var v = d === 0 ? NaN : Number(m[1]) / d;
    v = Math.round(v * 1e11) / 1e11;   // 나눗셈의 아주 작은 오차를 없애, 같은 값을 소수로 쓰든 분수로 쓰든 같게 한다(코드리뷰 24)
    return v === 0 || (Math.abs(v) >= MIN_ABS * (1 - EPS) && Math.abs(v) <= MAX_ABS * (1 + EPS)) ? v : NaN;
  }
  function nums(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var v = num(list[i]);
      if (isNaN(v)) { return null; }
      out.push(v);
    }
    return out;
  }
  // 눈금 간격: 0.01 이상이고 소수 둘째 자리까지 정확히 쓸 수 있는 수
  function okStep(v) { return v >= 0.01 && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9; }
  function multiple(v, step) { return Math.abs(v / step - Math.round(v / step)) < 1e-9; }
  function inside(f, x, y) { return x >= f.x0 && x <= f.x1 && y >= f.y0 && y <= f.y1; }

  // 그림 글 → {error: '', x0,x1,y0,y1, dx,dy, xName,yName, named, items:[…]}
  Figure.parse = function (text) {
    var f = { error: '', dx: 1, dy: 1, xName: 'x', yName: 'y', named: false, items: [] };
    function fail(msg) { f.error = msg; return f; }
    var parts = String(text || '').split(';');
    var hasRange = false;
    for (var i = 0; i < parts.length; i++) {
      var w = parts[i].replace(/^\s+|\s+$/g, '').split(/\s+/);
      if (w.length === 1 && w[0] === '') { continue; }
      var cmd = w[0];
      var a = w.slice(1);
      var label = '';
      if (a.length && a[a.length - 1].indexOf('이름=') === 0) {
        label = a[a.length - 1].slice(3).replace(/_/g, ' ');
        a = a.slice(0, -1);
        if (!label || label.length > MAX_NAME) { return fail('이름이 비었거나 너무 길어요: ' + parts[i]); }
        if (cmd !== '선분' && cmd !== '꺾은선' && cmd !== '직선' && cmd !== '반비례') { return fail('이름을 붙일 수 없는 명령: ' + cmd); }
      }
      if (!hasRange && cmd !== '범위') { return fail('범위를 맨 앞에 써야 해요.'); }
      var v;
      if (cmd === '범위') {
        if (hasRange) { return fail('범위는 한 번만 써요.'); }
        v = a.length === 4 ? nums(a) : null;
        if (!v || v[0] >= v[1] || v[2] >= v[3]) { return fail('범위가 이상해요.'); }
        f.x0 = v[0]; f.x1 = v[1]; f.y0 = v[2]; f.y1 = v[3]; hasRange = true;
      } else if (cmd === '눈금') {
        v = a.length === 2 ? nums(a) : null;
        if (!v || !okStep(v[0]) || !okStep(v[1])) { return fail('눈금 간격은 0.01 이상, 소수 둘째 자리까지예요.'); }
        f.dx = v[0]; f.dy = v[1];
      } else if (cmd === '축') {
        if (a.length !== 2 || a[0].length > MAX_NAME || a[1].length > MAX_NAME) { return fail('축 이름은 두 개, ' + MAX_NAME + '글자까지예요.'); }
        f.xName = a[0].replace(/_/g, ' '); f.yName = a[1].replace(/_/g, ' '); f.named = true;
      } else if (cmd === '점') {
        v = a.length === 3 ? nums(a.slice(1)) : null;
        if (!v || a[0].length > MAX_NAME) { return fail('점이 이상해요: ' + parts[i]); }
        if (!inside(f, v[0], v[1])) { return fail('점이 범위 밖이에요: ' + parts[i]); }
        f.items.push({ type: '점', x: v[0], y: v[1], label: a[0] === '-' ? '' : a[0].replace(/_/g, ' ') });
      } else if (cmd === '선분' || cmd === '꺾은선') {
        v = nums(a);
        if (!v || v.length % 2 !== 0 || v.length < 4 || v.length > 2 * MAX_POINTS || (cmd === '선분' && v.length !== 4)) { return fail(cmd + '이 이상해요: ' + parts[i]); }
        var pts = [];
        for (var k = 0; k < v.length; k += 2) {
          if (!inside(f, v[k], v[k + 1])) { return fail(cmd + '이 범위 밖이에요: ' + parts[i]); }
          pts.push([v[k], v[k + 1]]);
        }
        f.items.push({ type: cmd, pts: pts, label: label });
      } else if (cmd === '직선') {
        v = a.length === 2 ? nums(a) : null;
        if (!v) { return fail('직선이 이상해요: ' + parts[i]); }
        var seg = Figure.clipLine(f, v[0], v[1]);
        if (!seg) { return fail('직선이 범위 안에 없어요: ' + parts[i]); }
        f.items.push({ type: cmd, a: v[0], b: v[1], pts: seg, label: label });
      } else if (cmd === '반비례') {
        v = a.length === 1 ? nums(a) : null;
        if (!v || v[0] === 0) { return fail('반비례가 이상해요: ' + parts[i]); }
        var br = Figure.hyperbola(f, v[0]);
        if (!br.length) { return fail('반비례 곡선이 범위 안에 없어요: ' + parts[i]); }
        f.items.push({ type: cmd, k: v[0], branches: br, label: label });
      } else {
        return fail('모르는 명령이에요: ' + cmd);
      }
    }
    if (!hasRange) { return fail('범위가 없어요.'); }
    if (!multiple(f.x0, f.dx) || !multiple(f.x1, f.dx) || !multiple(f.y0, f.dy) || !multiple(f.y1, f.dy)) { return fail('범위의 끝은 눈금 간격의 배수여야 해요.'); }
    if (f.x1 - f.x0 < f.dx * 0.99 || f.y1 - f.y0 < f.dy * 0.99) { return fail('범위가 눈금 한 칸보다 좁아요.'); }
    if (Math.round(f.x1 / f.dx) - Math.round(f.x0 / f.dx) > MAX_TICKS || Math.round(f.y1 / f.dy) - Math.round(f.y0 / f.dy) > MAX_TICKS) { return fail('눈금이 너무 많아요.'); }
    var lay = Figure.layout(f);
    if (lay.error) { return fail(lay.error); }
    // 모든 선은 화면에서 알아볼 수 있는 길이여야 한다(모서리에 살짝 닿는 선은 출제 잘못, 코드리뷰 25~27)
    for (var li = 0; li < f.items.length; li++) {
      var it = f.items[li];
      if (it.branches) { it.branches = it.branches.filter(function (p) { return visible(f, lay, p); }); }
      if ((it.pts && !visible(f, lay, it.pts)) || (it.branches && !it.branches.length)) { return fail('그림에서 거의 보이지 않는 선이 있어요: ' + it.type); }
    }
    return f;
  };

  // 선 위에서 가장 멀리 떨어진 두 점의 화면 거리가 MIN_LEN 이상인지. 왕복한 거리는 더하지 않고, 정확히 MIN_LEN이면 보이는 것으로 본다(코드리뷰 29)
  function visible(f, lay, pts) {
    var far = 0;
    for (var i = 1; i < pts.length; i++) {
      for (var j = 0; j < i; j++) {
        var dx = (pts[i][0] - pts[j][0]) / (f.x1 - f.x0) * lay.W, dy = (pts[i][1] - pts[j][1]) / (f.y1 - f.y0) * lay.H;
        far = Math.max(far, Math.sqrt(dx * dx + dy * dy));
      }
    }
    return far >= MIN_LEN - 1e-6;
  }

  // y = ax + b 를 범위 안으로 자른 두 끝점. 없으면 null
  Figure.clipLine = function (f, a, b) {
    var lo = f.x0, hi = f.x1;
    if (a === 0) {
      if (b < f.y0 || b > f.y1) { return null; }
    } else {
      var p = (f.y0 - b) / a, q = (f.y1 - b) / a;
      lo = Math.max(lo, Math.min(p, q));
      hi = Math.min(hi, Math.max(p, q));
    }
    if (lo >= hi) { return null; }
    return [[lo, a * lo + b], [hi, a * hi + b]];
  };

  // y = k/x 의 범위 안 가지들(오른쪽, 왼쪽)
  Figure.hyperbola = function (f, k) {
    var out = [];
    var signs = [1, -1];
    for (var s = 0; s < 2; s++) {
      var side = signs[s];
      var xEdge = side > 0 ? f.x1 : f.x0;
      var yEdge = side * k > 0 ? f.y1 : f.y0;          // 그 가지가 향하는 위 또는 아래 끝
      if (xEdge * side <= 0 || yEdge * side * k <= 0) { continue; }
      var near = Math.max(Math.abs(k / yEdge), side > 0 ? f.x0 : -f.x1); // 축에 가까운 쪽 끝
      var far = Math.abs(xEdge);
      var yFar = side * k > 0 ? f.y0 : f.y1;           // 범위가 x축까지 닿지 않으면 먼 쪽도 자른다
      if (yFar * side * k > 0) { far = Math.min(far, Math.abs(k / yFar)); }
      if (near >= far) { continue; }
      var pts = [];
      for (var i = 0; i <= 60; i++) {
        var t = near * Math.pow(far / near, i / 60);   // 굽은 쪽에 점을 더 많이
        pts.push([side * t, k / (side * t)]);
      }
      out.push(pts);
    }
    return out;
  };

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function r1(n) { return String(Math.round(n * 10) / 10); }

  // 눈금 수의 소수 자릿수: 간격을 그대로 나타낼 수 있는 가장 작은 자릿수(0~4)
  function digitsFor(step) {
    for (var d = 0; d <= 4; d++) {
      var p = step * Math.pow(10, d);
      if (Math.abs(p - Math.round(p)) < 1e-9) { return d; }
    }
    return 3;
  }
  function tickText(v, digits) {
    var t = v.toFixed(digits);
    if (Number(t) === 0) { t = (0).toFixed(digits); }
    return t.replace('-', '−');
  }
  // 한 축의 눈금 값들. 범위는 parse에서 검사했으므로 개수가 적고 정확하다.
  function ticks(lo, hi, step) {
    var out = [];
    var first = Math.ceil(lo / step - 1e-9);
    var count = Math.floor(hi / step + 1e-9) - first + 1;
    for (var c = 0; c < count; c++) { out.push((first + c) * step); }
    return out;
  }

  // 그리기 크기. 좌표평면은 두 축이 같은 배율. 읽을 수 없으면 error
  Figure.layout = function (f) {
    var xr = f.x1 - f.x0, yr = f.y1 - f.y0;
    var o = { error: '', W: 300, H: 220 };
    if (!f.named) {
      var unit = Math.min(300 / xr, 340 / yr);
      o.W = unit * xr; o.H = unit * yr;
      if (o.W < 80 - 1e-6 || o.H < 80 - 1e-6) { o.error = '좌표평면의 가로세로 범위 차이가 너무 커요.'; }
    }
    var nx = Math.round(f.x1 / f.dx) - Math.round(f.x0 / f.dx), ny = Math.round(f.y1 / f.dy) - Math.round(f.y0 / f.dy); // 칸 수(정수)
    if (o.W < 10 * nx - 1e-6 || o.H < 10 * ny - 1e-6) { o.error = o.error || '눈금이 너무 촘촘해요.'; }
    o.xd = digitsFor(f.dx); o.yd = digitsFor(f.dy);
    var axes = [[f.x0, f.x1, f.dx, o.xd], [f.y0, f.y1, f.dy, o.yd]];
    for (var a = 0; a < 2; a++) {
      var list = ticks(axes[a][0], axes[a][1], axes[a][2]);
      for (var i = 1; i < list.length; i++) {
        if (tickText(list[i], axes[a][3]) === tickText(list[i - 1], axes[a][3])) { o.error = o.error || '눈금 수를 구별해서 쓸 수 없어요.'; }
      }
    }
    return o;
  };

  // 글자 너비 어림(한글은 글자 크기만큼, 나머지는 0.62배)
  function textWidth(t, size) {
    var w = 0;
    for (var i = 0; i < t.length; i++) { w += t.charCodeAt(i) > 255 ? size : size * 0.62; }
    return w;
  }

  // 그림 글 → {svg: SVG 글자(잘못된 글이면 ''), error, overlaps: 자리를 못 찾아 겹친 이름 수}
  Figure.build = function (text) {
    var f = Figure.parse(text);
    if (f.error) { return { svg: '', error: f.error, overlaps: 0 }; }
    var lay = Figure.layout(f);
    var W = lay.W, H = lay.H;
    var xr = f.x1 - f.x0, yr = f.y1 - f.y0;
    // 왼쪽 여백: 가장 긴 세로 눈금 수가 들어가게
    var ys = ticks(f.y0, f.y1, f.dy), wy = 0;
    for (var yi = 0; yi < ys.length; yi++) { wy = Math.max(wy, textWidth(tickText(ys[yi], lay.yd), 13)); }
    var L = Math.max(56, wy + 14), T = 34, R = 56, B = f.named ? 44 : 30;
    var vw = W + L + R, vh = H + T + B;
    var overlaps = 0;
    var placed = [];     // 이미 쓴 이름의 자리 [x0, y0, x1, y1]
    var obstacles = [];  // 이름이 덮으면 안 되는 눈금 수와 점의 자리
    function px(x) { return L + (x - f.x0) / xr * W; }
    function py(y) { return T + (f.y1 - y) / yr * H; }
    var s = '<svg class="figure" role="img" aria-label="문제 그림" viewBox="0 0 ' + r1(vw) + ' ' + r1(vh) + '" preserveAspectRatio="xMidYMid meet">';
    function line(x1, y1, x2, y2, cls) {
      s += '<line class="' + cls + '" x1="' + r1(x1) + '" y1="' + r1(y1) + '" x2="' + r1(x2) + '" y2="' + r1(y2) + '"/>';
    }
    function textAt(x, y, t, anchor, cls) {
      return '<text class="' + cls + '" x="' + r1(x) + '" y="' + r1(y) + '" text-anchor="' + anchor + '">' + esc(t) + '</text>';
    }
    // 후보 자리 [x, y](왼쪽 기준선) 가운데 그림 안이고 다른 이름과 겹치지 않는 첫 자리에 쓴다.
    // later: 다른 이름·숫자와 겹치지는 않지만 헷갈릴 수 있는 자리. 여기에 쓰면 겹침으로 센다.
    function place(cands, t, size, cls, later) {
      var w = textWidth(t, size);
      var fallback = null, c, i, k;
      cands = cands.slice();
      for (c = 0; c < cands.length; c++) {
        var x = Math.max(2, Math.min(cands[c][0], vw - w - 2));
        var y = Math.max(size, Math.min(cands[c][1], vh - 4));
        var box = [x, y - size, x + w, y + 3];
        var hit = false;
        for (k = 0; k < placed.length; k++) {
          var q = placed[k];
          if (box[0] < q[2] + 5 && box[2] > q[0] - 5 && box[1] < q[3] && box[3] > q[1]) { hit = true; }
        }
        for (k = 0; k < obstacles.length; k++) {
          var b2 = obstacles[k];
          if (box[0] < b2[2] && box[2] > b2[0] && box[1] + 3 < b2[3] && box[3] - 3 > b2[1]) { hit = true; }
        }
        // 가장자리 때문에 많이 밀린 자리는 나중에 본다
        var moved = Math.abs(x - cands[c][0]) > 1 || Math.abs(y - cands[c][1]) > 1;
        if (!hit && !moved) { placed.push(box); s += textAt(x, y, t, 'start', cls); return; }
        if (!hit && !fallback) { fallback = { x: x, y: y, box: box }; }
      }
      if (!fallback) {
        overlaps++;                         // 헷갈리지 않는 자리가 없음 → 출제 때 고치게 한다
        i = cands[0] || later[0];
        fallback = { x: Math.max(2, Math.min(i[0], vw - w - 2)), y: Math.max(size, Math.min(i[1], vh - 4)), box: [0, 0, 0, 0] };
      }
      placed.push(fallback.box);
      s += textAt(fallback.x, fallback.y, t, 'start', cls);
    }

    var hasX0 = f.x0 <= 0 && f.x1 >= 0, hasY0 = f.y0 <= 0 && f.y1 >= 0;
    var ax = hasX0 ? 0 : f.x0;         // y축(또는 왼쪽 테두리)이 놓이는 x
    var ay = hasY0 ? 0 : f.y0;         // x축(또는 아래 테두리)이 놓이는 y
    var origin = hasX0 && hasY0;
    var xs = ticks(f.x0, f.x1, f.dx);
    var i;
    for (i = 0; i < xs.length; i++) { line(px(xs[i]), T, px(xs[i]), T + H, 'fg-grid'); }
    for (i = 0; i < ys.length; i++) { line(L, py(ys[i]), L + W, py(ys[i]), 'fg-grid'); }
    // 눈금 수: 선에 가리지 않게 나중에 그린다. 많으면 건너뛰며 쓴다. 0이 있으면 0을 기준으로 건너뛴다.
    var numbers = '';
    function number(x, y, t, anchor) {
      var w = textWidth(t, 13), left = anchor === 'end' ? x - w : x - w / 2;
      obstacles.push([left, y - 11, left + w, y + 2]);
      numbers += textAt(x, y, t, anchor, 'fg-num');
    }
    function zeroIndex(list, step) {
      for (var z = 0; z < list.length; z++) { if (Math.abs(list[z]) < step / 2) { return z; } }
      return 0;
    }
    // 이웃한 눈금 수가 겹치지 않는 간격(글자 폭 + 여유)
    var widest = 0;
    for (i = 0; i < xs.length; i++) { widest = Math.max(widest, textWidth(tickText(xs[i], lay.xd), 13)); }
    var sx = Math.max(Math.ceil(xs.length / 12), Math.ceil((widest + 4) / (f.dx / xr * W))), sy = Math.ceil(ys.length / 14), zx = zeroIndex(xs, f.dx), zy = zeroIndex(ys, f.dy);
    for (i = 0; i < xs.length; i++) {
      if ((i - zx) % sx !== 0 || (origin && i === zx)) { continue; }
      number(px(xs[i]), py(ay) + 16, tickText(xs[i], lay.xd), 'middle');
    }
    for (i = 0; i < ys.length; i++) {
      if ((i - zy) % sy !== 0 || (origin && i === zy)) { continue; }
      number(px(ax) - 6, py(ys[i]) + 5, tickText(ys[i], lay.yd), 'end');
    }
    if (origin) { number(px(0) - 6, py(0) + 16, f.named ? '0' : 'O', 'end'); }
    // 0을 지나는 진짜 축은 화살표가 있는 굵은 선, 0이 범위 밖이면 테두리(점선)로 구분한다.
    var xEnd = L + W + 14, yEnd = T - 14;
    if (hasY0) {
      line(L, py(0), xEnd, py(0), 'fg-axis');
      s += '<path class="fg-arrow" d="M' + r1(xEnd + 6) + ' ' + r1(py(0)) + ' l-9 -5 l0 10 z"/>';
    } else { line(L, py(ay), L + W, py(ay), 'fg-frame'); }
    if (hasX0) {
      line(px(0), T + H, px(0), yEnd, 'fg-axis');
      s += '<path class="fg-arrow" d="M' + r1(px(0)) + ' ' + r1(yEnd - 6) + ' l-5 9 l10 0 z"/>';
    } else { line(px(ax), T, px(ax), T + H, 'fg-frame'); }
    if (f.named) { place([[vw - 4 - textWidth(f.xName, 15), vh - 8]], f.xName, 15, 'fg-name'); }
    else { place([[xEnd + 8, py(ay) + 18]], f.xName, 15, 'fg-name fg-var'); }
    place([[px(ax) + 12, f.named ? 16 : yEnd + 4], [px(ax) - 12 - textWidth(f.yName, 15), f.named ? 16 : yEnd + 4]], f.yName, 15, f.named ? 'fg-name' : 'fg-name fg-var');

    function poly(pts, n) {
      var d = [];
      for (var q = 0; q < pts.length; q++) { d.push(r1(px(pts[q][0])) + ',' + r1(py(pts[q][1]))); }
      s += '<polyline class="fg-line fg-c' + (n % 4) + '" points="' + d.join(' ') + '"/>';
    }
    // 선마다 화면 위의 점을 한 번만 구해 둔다(길이에 따라 고르게 161개)
    var samplesOf = [];
    var pathsOf = [];    // 선마다 꺾이는 점의 화면 좌표
    function screenPath(pts) { return pts.map(function (p) { return [px(p[0]), py(p[1])]; }); }
    // 선분 a-b 가 상자를 지나는지(Liang-Barsky)
    function crosses(a, b, x0, y0, x1, y1) {
      var dx = b[0] - a[0], dy = b[1] - a[1], t0 = 0, t1 = 1;
      var p = [-dx, dx, -dy, dy], q = [a[0] - x0, x1 - a[0], a[1] - y0, y1 - a[1]];
      for (var e = 0; e < 4; e++) {
        if (p[e] === 0) { if (q[e] < 0) { return false; } }
        else if (p[e] < 0) { t0 = Math.max(t0, q[e] / p[e]); }
        else { t1 = Math.min(t1, q[e] / p[e]); }
      }
      return t0 <= t1;
    }
    function sample(pts) {
      var P = [], len = [0], k, m, out = [];
      for (k = 0; k < pts.length; k++) {
        P.push([px(pts[k][0]), py(pts[k][1])]);
        if (k) { len.push(len[k - 1] + Math.sqrt(Math.pow(P[k][0] - P[k - 1][0], 2) + Math.pow(P[k][1] - P[k - 1][1], 2))); }
      }
      var total = len[len.length - 1];
      k = 1;
      for (m = 0; m <= 160; m++) {
        var go = total * m / 160;
        while (k < P.length - 1 && len[k] < go) { k++; }
        var part = len[k] - len[k - 1];
        var r = part > 0 ? Math.min(1, (go - len[k - 1]) / part) : 0;
        out.push([P[k - 1][0] + (P[k][0] - P[k - 1][0]) * r, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * r]);
      }
      return out;
    }
    // 글자 상자(여유 pad)가 어떤 선에 닿는지. skip 은 보지 않을 선 번호(-1이면 모두), only 는 그 선만
    function touches(box, pad, skip, only) {
      var x0 = box[0] - pad, x1 = box[2] + pad, y0 = box[1] - pad, y1 = box[3] + pad;
      for (var o = 0; o < pathsOf.length; o++) {
        if (o === skip || (only >= 0 && o !== only)) { continue; }
        for (var h = 0; h < pathsOf[o].length; h++) {
          var list = pathsOf[o][h];
          for (var m = 1; m < list.length; m++) {
            if (crosses(list[m - 1], list[m], x0, y0, x1, y1)) { return true; }
          }
        }
      }
      return false;
    }
    // 선 이름 후보: 선의 두 끝과 선 위의 여러 곳(네 방향).
    // 다른 선에 닿거나 가까운 자리는 어느 선의 이름인지 헷갈리므로 맨 뒤로, 자기 선에 걸치는 자리는 그 앞으로 미룬다(코드리뷰 19).
    function lineLabel(self) {
      var t = groupsOf[self][0], sm = samplesOf[self];
      if (!t) { return; }
      var w = textWidth(t, 17);
      var clear = [], onSelf = [], crowded = [], g, k;
      function add(q) {
        var x = q[0], y = q[1];
        var list = [[x + 8, y - 8], [x + 8, y + 20], [x - 8 - w, y - 8], [x - 8 - w, y + 20]];
        var near = touches([x - 1, y - 1, x + 1, y + 1], 11, self, -1);
        for (var z = 0; z < list.length; z++) {
          var box = [list[z][0], list[z][1] - 14, list[z][0] + w, list[z][1] + 2];
          if (near || touches(box, 7, self, -1)) { crowded.push(list[z]); }
          else if (touches(box, 0, -1, self)) { onSelf.push(list[z]); }
          else { clear.push(list[z]); }
        }
      }
      for (g = 0; g < sm.length; g++) { add(sm[g][160]); add(sm[g][0]); }
      for (g = 0; g < sm.length; g++) { for (k = 8; k < 160; k += 8) { add(sm[g][k]); } }
      place(clear.concat(onSelf), t, 17, 'fg-lab fg-t' + (groupsOf[self][1] % 4), crowded);
    }
    var n = 0, it;
    var groupsOf = [];
    for (i = 0; i < f.items.length; i++) {
      it = f.items[i];
      if (it.type === '점') { continue; }
      var gs = it.pts ? [it.pts] : it.branches;
      for (var b = 0; b < gs.length; b++) { poly(gs[b], n); }
      groupsOf.push([it.label, n]);
      samplesOf.push(gs.map(sample));
      pathsOf.push(gs.map(screenPath));
      n++;
    }
    s += numbers;
    for (i = 0; i < f.items.length; i++) {
      it = f.items[i];
      if (it.type === '점') { obstacles.push([px(it.x) - 5, py(it.y) - 5, px(it.x) + 5, py(it.y) + 5]); s += '<circle class="fg-dot" cx="' + r1(px(it.x)) + '" cy="' + r1(py(it.y)) + '" r="4.5"/>'; }
    }
    // 점 이름을 먼저(움직일 곳이 적음), 선 이름은 그다음
    for (i = 0; i < f.items.length; i++) {
      it = f.items[i];
      if (it.type !== '점' || !it.label) { continue; }
      var lw = textWidth(it.label, 17), cx = px(it.x), cy = py(it.y);
      place([[cx + 8, cy - 8], [cx - 8 - lw, cy - 8], [cx + 8, cy + 20], [cx - 8 - lw, cy + 20]], it.label, 17, 'fg-lab');
    }
    for (i = 0; i < groupsOf.length; i++) { lineLabel(i); }
    return { svg: s + '</svg>', error: '', overlaps: overlaps };
  };

  // 그림 글 → SVG 글자. 잘못된 글이면 ''
  Figure.svg = function (text) { return Figure.build(text).svg; };

  if (typeof module !== 'undefined' && module.exports) { module.exports = Figure; }
  root.Figure = Figure;
}(typeof window !== 'undefined' ? window : this));

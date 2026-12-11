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
 *
 * 축 없는 평면 도형(12/7, 그림 기능 ①): 맨 앞을 범위 대신 '도형'으로 쓴다. 예) 도형 0 6 0 4; 점 A 0 0; 점 B 6 0; 점 C 2 4; 꺾은선 0 0 6 0 2 4 0 0; 길이 A B 6cm
 *   도형 x최소 x최대 y최소 y최대      (반드시 맨 앞. 눈금·격자·축·테두리는 그리지 않고, 두 방향 배율은 같다. 좌표대로 정확히 그린다)
 *   점 이름 x y / 선분 x1 y1 x2 y2 / 꺾은선 x1 y1 …  (좌표평면과 같은 형식. 점 이름은 서로 달라야 한다)
 *   길이 점이름1 점이름2 글자          (두 점이 선분이나 꺾은선의 한 토막 위에 함께 있어야 한다(변 전체 또는 일부). 글자는 바깥쪽에 쓴다. 띄어쓰기는 _)
 *   눈금·축·반비례와 선분·꺾은선의 이름(이름=)은 도형에서 쓰지 않는다. 이름이나 길이 글자가 헷갈리지 않는 자리를 못 찾으면 겹침으로 센다.
 *   끝없는 직선·평행 표시(12/8, 그림 기능 ③).
 *   직선 x1 y1 x2 y2 이름=l            (두 점(범위 안)을 지나고 그림 틀 끝까지. 이름은 l 또는 n만, 없어도 됨. 좌표평면의 '직선 a b'와 다름)
 *   평행 l n                           (이름 붙은 두 직선에 같은 방향 화살표 >. 방향이 0.1° 넘게 다르거나 같은 직선이면 오류. 한 번만)
 *   각 표시는 꼭짓점을 지나지 않는 선(맞은편 변 등)과 다른 꼭짓점의 표시에 닿지 않게 줄이고, 하한까지 줄여도 닿으면 오류.
 *   각 표시(12/7, 그림 기능 ②). 가운데 점이 꼭짓점이고, 꼭짓점에서 앞뒤 두 점까지의 변이 그려져 있어야 한다. 각은 5°~175°.
 *   각 B A C 글자                      (호와 글자. 글자가 '50°'처럼 수와 °이면 그림의 각과 1° 안에서 맞아야 한다. 수만 쓰면 오류. x 등 문자도 됨)
 *   직각 B A C                         (작은 네모. 그림의 각이 90°에서 1° 안이어야 한다)
 *   같은각 B A C 1                     (호 1~3줄, 글자 없음)
 *   호 반지름은 보통 20, 40°보다 작은 각은 키우고(최대 50) 짧은 변의 0.6배를 넘지 않는다. 반지름 12·호 길이 6·직각 네모 8보다 작아지면 오류.
 *   원·입체(12/9, 그림 기능 ④). 곡선은 5°마다 한 점인 꺾은선으로 바꿔 겹침 검사·글자 자리를 그대로 쓴다. 3D 계산은 없고 겨냥도 좌표를 그대로 적는다.
 *   점선 x1 y1 x2 y2                   (숨은 모서리·높이·반지름. 실선과 같고 stroke-dasharray만 다름. 길이·각 표시를 붙일 수 있음)
 *   원 cx cy r                         (원 전체. 범위 안)
 *   호 cx cy r 시작각 끝각             (시곗바늘 반대 방향 °. 0 ≤ 시작 < 끝 ≤ 720, 벌어진 각 5°~360°)
 *   호길이 cx cy r 시작각 끝각 글자    (같은 수로 그린 호의 바깥 가운데부터 글자 자리를 찾는다. 한 호에 하나)
 *   타원 cx cy 가로반지름 세로반지름 앞뒤|전체  (앞뒤: 아래 절반 실선·위 절반 점선(밑면·적도), 전체: 실선)
 *   길이 글자는 앞 자리가 모두 막히면 변을 따라 더 옮긴 자리(±0.3, ±0.38)도 본다(맨 뒤에 붙여 기존 그림은 그대로).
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
  // 각 표시(그림 기능 ②, 12/7). 화면 단위(그리기 영역 가로 최대 300 기준)
  var ANGLE_TOL = 1;     // 적은 각도와 그림의 각이 이만큼(°)까지 달라도 된다(12/7 결정)
  var ARC_R = 20;        // 보통 각의 호 반지름. 40°보다 작은 각은 키운다(최대 50)
  var ARC_GAP = 4;       // 같은각 표시의 호 사이 간격
  var MIN_ARC_R = 12;    // 호 반지름 하한
  var MIN_ARC_LEN = 6;   // 호 길이 하한
  var MARK_SQ = 12;      // 직각 표시 네모 한 변
  var MIN_SQ = 8;        // 직각 표시 하한
  var ARC_SEP = 8;       // 같은 꼭짓점에서 포개지는 두 표시 사이 간격(안쪽 각에 글자가 없을 때)
  var ARC_SEP_TEXT = 6;  // 안쪽 각에 글자가 있을 때: 그 글자가 차지하는 깊이(textDepth)에 더하는 여유
  var MARK_APART = 3;    // 서로 다른 꼭짓점의 표시(선 굵기 1.6) 가운데선 사이 최소 거리
  var WALK_CLEAR = 1;    // 호에서 각 글자까지 가는 길과 다른 선 사이: 그 선 굵기의 절반에 더하는 여유
  var LINE_APART = 3.5;  // 각 표시와 꼭짓점을 지나지 않는 선(굵기 2.6) 가운데선 사이 최소 거리(빈틈 약 1.4)
  // 끝없는 직선·평행 표시(그림 기능 ③, 12/8)
  var PAR_TOL = 0.1;     // 평행 표시한 두 직선의 방향이 이만큼(°)까지 달라도 된다(좌표대로 그리므로 작게)
  var CHEV = 4;          // 평행 화살표(>) 반 길이·반 너비
  var CHEV_APART = 4;    // 평행 화살표와 다른 선·점 사이 최소 거리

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
      if (!hasRange && cmd !== '범위' && cmd !== '도형') { return fail('범위를 맨 앞에 써야 해요.'); }
      var v;
      if (cmd === '범위' || cmd === '도형') {
        if (hasRange) { return fail(cmd === '범위' ? '범위는 한 번만 써요.' : '도형은 맨 앞에 한 번만 써요.'); }
        v = a.length === 4 ? nums(a) : null;
        if (!v || v[0] >= v[1] || v[2] >= v[3]) { return fail(cmd + '가 이상해요.'); }
        f.x0 = v[0]; f.x1 = v[1]; f.y0 = v[2]; f.y1 = v[3]; hasRange = true;
        if (cmd === '도형') { f.shape = true; f.lengths = []; f.angles = []; }
      } else if (f.shape && (cmd === '눈금' || cmd === '축' || cmd === '반비례' || (label && cmd !== '직선'))) {
        return fail('도형 그림에서는 쓸 수 없어요: ' + parts[i]);
      } else if (f.shape && cmd === '직선') {
        // 끝없는 직선(그림 기능 ③): 두 점을 지나고 그림 틀 끝까지 긋는다. 이름은 l 또는 n(m은 단위 미터와 헷갈려 쓰지 않음, 12/7 결정)
        v = a.length === 4 ? nums(a) : null;
        if (!v || (v[0] === v[2] && v[1] === v[3])) { return fail('직선은 서로 다른 두 점의 좌표 넷이에요: ' + parts[i]); }
        if (!inside(f, v[0], v[1]) || !inside(f, v[2], v[3])) { return fail('직선이 지나는 두 점이 범위 밖이에요: ' + parts[i]); }
        if (label && label !== 'l' && label !== 'n') { return fail('직선 이름은 l 또는 n이에요: ' + parts[i]); }
        f.items.push({ type: '직선', through: [[v[0], v[1]], [v[2], v[3]]], pts: clipThrough(f, [v[0], v[1]], [v[2], v[3]]), label: label });
      } else if (f.shape && cmd === '평행') {
        // 평행 l n : 이름 붙은 두 직선에 같은 방향 화살표(>)를 그린다. 실제로 평행인지는 shapeCheck가 본다
        if (a.length !== 2 || a[0] === a[1] || !/^[ln]$/.test(a[0]) || !/^[ln]$/.test(a[1])) { return fail('평행은 두 직선 이름 l, n으로 써요: ' + parts[i]); }
        if (f.parallel) { return fail('평행은 한 번만 써요: ' + parts[i]); }
        f.parallel = { names: [a[0], a[1]], src: parts[i] };
      } else if (f.shape && (cmd === '점선' || cmd === '원' || cmd === '호' || cmd === '타원')) {
        // 원·입체 그림(12/9, 그림 기능 ④). 곡선은 잘게 나눈 꺾은선으로 바꿔 기존 겹침 검사·글자 자리 찾기를 그대로 쓴다.
        //   점선 x1 y1 x2 y2 : 숨은 모서리·높이 등(길이·각 표시를 붙일 수 있음)
        //   원 cx cy r / 호 cx cy r 시작각 끝각(시곗바늘 반대 방향, 0 ≤ 시작 < 끝 ≤ 720, 벌어진 각 360° 이하)
        //   타원 cx cy 가로반지름 세로반지름 앞뒤|전체 : 앞뒤는 아래쪽 절반 실선·위쪽 절반 점선(밑면·적도), 전체는 실선
        var cv = curveItems(cmd, a, f);
        if (typeof cv === 'string') { return fail(cv + ': ' + parts[i]); }
        for (var ci = 0; ci < cv.length; ci++) { f.items.push(cv[ci]); }
      } else if (f.shape && cmd === '호길이') {
        // 호길이 cx cy r 시작각 끝각 글자 : 같은 수로 그린 호의 바깥 가운데에 글자(5cm, 5πcm, x 등)
        v = a.length === 6 ? nums(a.slice(0, 5)) : null;
        if (!v || !a[5] || a[5].length > MAX_NAME) { return fail('호길이가 이상해요: ' + parts[i]); }
        f.arcLabels = f.arcLabels || [];
        f.arcLabels.push({ c: [v[0], v[1]], r: v[2], a1: v[3], a2: v[4], text: a[5].replace(/_/g, ' '), src: parts[i] });
      } else if (f.shape && cmd === '길이') {
        // 점 이름은 점 명령과 같게 밑줄을 띄어쓰기로 바꿔서 찾는다(코드리뷰 20261207_07)
        var ln0 = a.length === 3 ? a[0].replace(/_/g, ' ') : '', ln1 = a.length === 3 ? a[1].replace(/_/g, ' ') : '';
        if (a.length !== 3 || ln0 === ln1 || !a[2] || a[2].length > MAX_NAME) { return fail('길이가 이상해요: ' + parts[i]); }
        f.lengths.push({ from: ln0, to: ln1, text: a[2].replace(/_/g, ' '), src: parts[i] });
      } else if (f.shape && (cmd === '각' || cmd === '직각' || cmd === '같은각')) {
        // 각 B A C 50° / 직각 B A C / 같은각 B A C 1 : 꼭짓점은 가운데 점 A, 두 변은 A에서 B·C 쪽(그림 기능 ②)
        var an = a.length >= 3 ? [a[0].replace(/_/g, ' '), a[1].replace(/_/g, ' '), a[2].replace(/_/g, ' ')] : null;
        var extra = cmd === '직각' ? 3 : 4;
        if (!an || a.length !== extra || an[0] === an[1] || an[2] === an[1] || an[0] === an[2]) { return fail(cmd + '이 이상해요: ' + parts[i]); }
        var ag = { kind: cmd, names: an, text: '', n: 1, src: parts[i] };
        if (cmd === '각') {
          ag.text = a[3].replace(/_/g, ' ');
          if (ag.text.length > MAX_NAME) { return fail('각 글자가 너무 길어요: ' + parts[i]); }
          if (/^\d+(\.\d+)?$/.test(ag.text)) { return fail('각도에는 °를 붙여요: ' + parts[i]); }
        } else if (cmd === '같은각') {
          if (!/^[123]$/.test(a[3])) { return fail('같은각 표시는 1, 2, 3줄이에요: ' + parts[i]); }
          ag.n = Number(a[3]);
        }
        f.angles.push(ag);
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
    if (f.shape) { return shapeCheck(f, fail); }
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

  // 곡선(원·호·타원)을 꺾은선 점 목록으로. 5°마다 한 점(작은 호도 8토막 이상)
  function ellipsePts(cx, cy, rx, ry, a1, a2) {
    var n = Math.max(8, Math.ceil((a2 - a1) / 5)), out = [];
    for (var q = 0; q <= n; q++) {
      var t = (a1 + (a2 - a1) * q / n) * Math.PI / 180;
      out.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]);
    }
    return out;
  }
  // 점선·원·호·타원 명령 → 그릴 선 목록(오류면 글자)
  function curveItems(cmd, a, f) {
    var v, list = [], k;
    if (cmd === '점선') {
      v = a.length === 4 ? nums(a) : null;
      if (!v || (v[0] === v[2] && v[1] === v[3])) { return '점선은 서로 다른 두 점의 좌표 넷이에요'; }
      list.push({ type: '점선', pts: [[v[0], v[1]], [v[2], v[3]]], dash: true });
    } else if (cmd === '원') {
      v = a.length === 3 ? nums(a) : null;
      if (!v || v[2] <= 0) { return '원은 중심 x, y와 반지름이에요'; }
      list.push({ type: '원', pts: ellipsePts(v[0], v[1], v[2], v[2], 0, 360), c: [v[0], v[1]], r: v[2] });
    } else if (cmd === '호') {
      v = a.length === 5 ? nums(a) : null;
      if (!v || v[2] <= 0 || v[3] < 0 || v[4] <= v[3] || v[4] > 720 || v[4] - v[3] > 360) { return '호는 중심 x, y, 반지름, 시작각, 끝각(0 ≤ 시작 < 끝, 360° 이하)이에요'; }
      if (v[4] - v[3] < 5) { return '호가 너무 짧아요(5° 이상)'; }
      list.push({ type: '호', pts: ellipsePts(v[0], v[1], v[2], v[2], v[3], v[4]), c: [v[0], v[1]], r: v[2], a1: v[3], a2: v[4] });
    } else {
      v = a.length === 5 ? nums(a.slice(0, 4)) : null;
      if (!v || v[2] <= 0 || v[3] <= 0 || (a[4] !== '앞뒤' && a[4] !== '전체')) { return '타원은 중심 x, y, 가로반지름, 세로반지름, 앞뒤 또는 전체예요'; }
      if (a[4] === '전체') { list.push({ type: '타원', pts: ellipsePts(v[0], v[1], v[2], v[3], 0, 360) }); }
      else {
        list.push({ type: '타원', pts: ellipsePts(v[0], v[1], v[2], v[3], 180, 360) });             // 앞(아래쪽) 절반: 실선
        list.push({ type: '타원', pts: ellipsePts(v[0], v[1], v[2], v[3], 0, 180), dash: true });   // 뒤(위쪽) 절반: 점선
      }
    }
    for (k = 0; k < list.length; k++) {
      for (var q = 0; q < list[k].pts.length; q++) {
        var p = list[k].pts[q];
        if (p[0] < f.x0 - 1e-6 || p[0] > f.x1 + 1e-6 || p[1] < f.y0 - 1e-6 || p[1] > f.y1 + 1e-6) { return cmd + '이 범위 밖이에요'; }
      }
    }
    return list;
  }

  // 점 r이 선분 a-b 위(끝점 포함)에 있는지. 좌표 크기에 맞춘 작은 오차만 허용(도형 그림의 길이 명령)
  function onSeg(r, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], len2 = dx * dx + dy * dy;
    if (len2 === 0) { return false; }
    var cross = (r[0] - a[0]) * dy - (r[1] - a[1]) * dx, t = ((r[0] - a[0]) * dx + (r[1] - a[1]) * dy) / len2;
    return Math.abs(cross) / Math.sqrt(len2) < 1e-6 * (1 + Math.sqrt(len2)) && t > -1e-9 && t < 1 + 1e-9;
  }
  // 화면 위 점 p와 선분 a-b 사이의 가장 짧은 거리
  function segDist(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    var t = l2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
    return Math.sqrt(Math.pow(p[0] - a[0] - t * dx, 2) + Math.pow(p[1] - a[1] - t * dy, 2));
  }
  // 두 선분 p-q, a-b 사이의 가장 짧은 거리(교차하면 0). 길이 0인 선분은 점으로 본다.
  function segSegDist(p, q, a, b) {
    function side(o, s, t) { return (s[0] - o[0]) * (t[1] - o[1]) - (s[1] - o[1]) * (t[0] - o[0]); }
    var d1 = side(a, b, p), d2 = side(a, b, q), d3 = side(p, q, a), d4 = side(p, q, b);
    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) { return 0; }
    return Math.min(segDist(p, a, b), segDist(q, a, b), segDist(a, p, q), segDist(b, p, q));
  }

  // 도형 그림의 마지막 검사: 크기, 선이 보이는지, 점 이름이 서로 다른지, 길이 글자를 붙일 변이 있는지
  function shapeCheck(f, fail) {
    var lay = Figure.shapeLayout(f);
    if (lay.error) { return fail(lay.error); }
    if (!f.items.length) { return fail('도형 그림에 그릴 것이 없어요.'); }
    var byName = {}, i, k, it;
    for (i = 0; i < f.items.length; i++) {
      it = f.items[i];
      if (it.pts && !visible(f, lay, it.pts)) { return fail('그림에서 거의 보이지 않는 선이 있어요: ' + it.type); }
      if (it.type === '점' && it.label) {
        if (byName.hasOwnProperty(it.label)) { return fail('점 이름이 겹쳐요: ' + it.label); }
        byName[it.label] = [it.x, it.y];
      }
    }
    function same(p, q) { return Math.abs(p[0] - q[0]) < EPS && Math.abs(p[1] - q[1]) < EPS; }
    // 직선 이름(그림 기능 ③): 서로 달라야 하고, 평행 표시를 한 두 직선은 실제로 평행이며 같은 직선이 아니어야 한다
    var lineBy = {};
    for (i = 0; i < f.items.length; i++) {
      it = f.items[i];
      if (it.type !== '직선' || !it.label) { continue; }
      if (lineBy.hasOwnProperty(it.label)) { return fail('직선 이름이 겹쳐요: ' + it.label); }
      lineBy[it.label] = it;
    }
    if (f.parallel) {
      var L1 = lineBy[f.parallel.names[0]], L2 = lineBy[f.parallel.names[1]];
      if (!L1 || !L2) { return fail('평행에 쓴 이름의 직선이 없어요: ' + f.parallel.src); }
      var e1 = [L1.through[1][0] - L1.through[0][0], L1.through[1][1] - L1.through[0][1]], e2 = [L2.through[1][0] - L2.through[0][0], L2.through[1][1] - L2.through[0][1]];
      var n1 = Math.sqrt(e1[0] * e1[0] + e1[1] * e1[1]), n2 = Math.sqrt(e2[0] * e2[0] + e2[1] * e2[1]);
      var sinP = Math.abs(e1[0] * e2[1] - e1[1] * e2[0]) / (n1 * n2);
      if (sinP > Math.sin(PAR_TOL * Math.PI / 180) + 1e-12) {
        return fail('두 직선이 평행이 아니에요(그림은 ' + (Math.round(Math.asin(Math.min(1, sinP)) * 180 / Math.PI * 10) / 10) + '° 벌어짐): ' + f.parallel.src);
      }
      var off = Math.abs((L2.through[0][0] - L1.through[0][0]) * e1[1] - (L2.through[0][1] - L1.through[0][1]) * e1[0]) / n1;
      if (off < 1e-6 * (1 + n1)) { return fail('평행에 쓴 두 직선이 같은 직선이에요: ' + f.parallel.src); }
    }
    for (k = 0; k < f.lengths.length; k++) {
      var g = f.lengths[k], p = byName[g.from], q = byName[g.to], found = false;
      if (!p || !q) { return fail('길이에 쓴 점이 없어요: ' + g.src); }
      if (same(p, q)) { return fail('길이의 두 점이 같은 자리예요: ' + g.src); }
      // 두 점이 한 변(선분 또는 꺾은선의 한 토막) 위에 함께 있어야 한다. 변 전체이거나 변의 일부(중점까지 등)
      for (i = 0; i < f.items.length && !found; i++) {
        var pts = f.items[i].pts || [];
        for (var j = 1; j < pts.length; j++) {
          if (onSeg(p, pts[j - 1], pts[j]) && onSeg(q, pts[j - 1], pts[j])) { found = true; }
        }
      }
      if (!found) { return fail('길이를 쓸 변(선분·꺾은선)이 없어요: ' + g.src); }
      g.p = p; g.q = q;
    }
    // 호길이(그림 기능 ④): 같은 중심·반지름·시작각·끝각으로 그린 호가 있어야 한다. 한 호에 글자는 하나
    var arcLabels = f.arcLabels || [];
    for (k = 0; k < arcLabels.length; k++) {
      var al = arcLabels[k];
      al.item = null;
      for (i = 0; i < f.items.length; i++) {
        it = f.items[i];
        if (it.type === '호' && same(it.c, al.c) && Math.abs(it.r - al.r) < EPS && Math.abs(it.a1 - al.a1) < EPS && Math.abs(it.a2 - al.a2) < EPS) { al.item = it; }
      }
      if (!al.item) { return fail('호길이에 쓴 호가 없어요: ' + al.src); }
      for (i = 0; i < k; i++) { if (arcLabels[i].item === al.item) { return fail('한 호에 호길이를 두 번 썼어요: ' + al.src); } }
    }
    // 각 표시(그림 기능 ②): 두 변이 그려져 있고, 적은 각도가 그림과 1° 안에서 맞고, 표시가 화면에서 보일 만큼 커야 한다
    function drawn(p, q) {
      for (var a = 0; a < f.items.length; a++) {
        var ps = f.items[a].pts || [];
        for (var b = 1; b < ps.length; b++) { if (onSeg(p, ps[b - 1], ps[b]) && onSeg(q, ps[b - 1], ps[b])) { return true; } }
      }
      return false;
    }
    var scale = lay.W / (f.x1 - f.x0);   // 그림 글의 1이 화면에서 몇인지(두 방향 같음)
    for (k = 0; k < f.angles.length; k++) {
      var ag = f.angles[k], B = byName[ag.names[0]], V = byName[ag.names[1]], C2 = byName[ag.names[2]];
      if (!B || !V || !C2) { return fail(ag.kind + '에 쓴 점이 없어요: ' + ag.src); }
      if (same(B, V) || same(C2, V)) { return fail(ag.kind + '의 점이 꼭짓점과 같은 자리예요: ' + ag.src); }
      if (!drawn(V, B) || !drawn(V, C2)) { return fail(ag.kind + '의 두 변이 그려져 있지 않아요: ' + ag.src); }
      var l1 = Math.sqrt(Math.pow(B[0] - V[0], 2) + Math.pow(B[1] - V[1], 2)), l2 = Math.sqrt(Math.pow(C2[0] - V[0], 2) + Math.pow(C2[1] - V[1], 2));
      var cosT = ((B[0] - V[0]) * (C2[0] - V[0]) + (B[1] - V[1]) * (C2[1] - V[1])) / (l1 * l2);
      var deg = Math.acos(Math.max(-1, Math.min(1, cosT))) * 180 / Math.PI;
      if (deg < 5 - 1e-9 || deg > 175 + 1e-9) { return fail('각이 너무 작거나 거의 펴져 있어요(5°~175°): ' + ag.src); }
      if (ag.kind === '직각' && Math.abs(deg - 90) > ANGLE_TOL + 1e-9) { return fail('직각이 아니에요(그림은 ' + (Math.round(deg * 10) / 10) + '°): ' + ag.src); }
      // 수와 °로 된 글자는 소수 자릿수와 관계없이 그림의 각과 견준다. 수와 . 과 ° 만으로 된 이상한 글자는 거절(코드리뷰 20261207_09 ①)
      var dm = /^(\d+(?:\.\d+)?)°$/.exec(ag.text);
      if (!dm && /^[\d.]+°$/.test(ag.text)) { return fail('각도 글자가 이상해요: ' + ag.src); }
      if (dm && Math.abs(Number(dm[1]) - deg) > ANGLE_TOL + 1e-9) { return fail('각도가 그림과 달라요(그림은 ' + (Math.round(deg * 10) / 10) + '°): ' + ag.src); }
      // 화면 크기: 짧은 변의 화면 길이에 맞춰 호 반지름을 정한다. 작은 각은 호를 키운다.
      ag.shortS = Math.min(l1, l2) * scale;
      if (ag.kind === '직각') {
        ag.s = Math.min(MARK_SQ, 0.35 * ag.shortS);
        if (ag.s < MIN_SQ - 1e-9) { return fail('직각을 표시하기에 변이 너무 짧아요: ' + ag.src); }
      } else {
        ag.r = Math.min(deg >= 40 ? ARC_R : Math.min(50, ARC_R * 40 / deg), 0.6 * ag.shortS);
      }
      ag.V = V; ag.B = B; ag.C = C2; ag.deg = deg;
      // 각의 안쪽을 방향(라디안)의 구간 [시작, 시작+크기]로(같은 꼭짓점의 표시가 포개지는지 볼 때 쓴다)
      var a1 = Math.atan2(B[1] - V[1], B[0] - V[0]), a2 = Math.atan2(C2[1] - V[1], C2[0] - V[0]);
      var sw = Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1));
      ag.span = sw >= 0 ? [a1, sw] : [a2, -sw];
    }
    // 같은각: 줄 수가 같은 표시는 실제로 같은 크기여야 한다(아이에게 틀린 조건을 주지 않게, 코드리뷰 20261207_09 ②)
    for (k = 1; k <= 3; k++) {
      var lo = null, hi = null;
      for (i = 0; i < f.angles.length; i++) {
        var gk = f.angles[i];
        if (gk.kind !== '같은각' || gk.n !== k) { continue; }
        if (!lo || gk.deg < lo.deg) { lo = gk; }
        if (!hi || gk.deg > hi.deg) { hi = gk; }
      }
      if (lo && hi.deg - lo.deg > ANGLE_TOL + 1e-9) {
        return fail('같은각 ' + k + '줄 표시의 각 크기가 달라요(' + (Math.round(lo.deg * 10) / 10) + '°, ' + (Math.round(hi.deg * 10) / 10) + '°): ' + lo.src + ' /' + hi.src);
      }
    }
    // 같은 꼭짓점에서 안쪽이 포개지는 표시: 직각 네모를 가장 안쪽에, 호는 작은 각부터 바깥으로 반지름을 늘려 서로 떨어지게 한다.
    // 글자가 있는 각의 바깥 호는 그 글자가 들어갈 만큼 더 떨어뜨린다(코드리뷰 20261207_09 ③). 자리가 모자라면 오류.
    // 각 글자 상자가 이등분선 방향으로 차지하는 깊이(호에서 4 떨어져 시작). 위아래가 뒤집혀도 절댓값은 같다.
    function textDepth(g) {
      var mid = g.span[0] + g.span[1] / 2, bx = Math.abs(Math.cos(mid)), by = Math.abs(Math.sin(mid));
      return 4 + 2 * (bx * textWidth(g.text, 15) / 2 + by * 9);
    }
    function overlapSpan(p, q) {
      var d = ((q[0] - p[0]) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      return d < p[1] - 1e-6 || 2 * Math.PI - d < q[1] - 1e-6;
    }
    var order = f.angles.slice().sort(function (p, q) {
      if ((p.kind === '직각') !== (q.kind === '직각')) { return p.kind === '직각' ? -1 : 1; }
      return p.deg - q.deg;
    });
    for (i = 0; i < order.length; i++) {
      var me = order[i], need = 0;
      for (k = 0; k < i; k++) {
        var o = order[k];
        if (!same(o.V, me.V) || !overlapSpan(o.span, me.span)) { continue; }
        if (Math.abs(o.deg - me.deg) < 1e-6 && Math.abs(o.span[0] - me.span[0]) < 1e-6) { return fail('같은 각에 표시를 두 번 했어요: ' + o.src + ' /' + me.src); }
        if (me.kind === '직각') { return fail('직각 표시가 다른 표시와 포개져요: ' + o.src + ' /' + me.src); }
        need = Math.max(need, o.outer + (o.text ? textDepth(o) + ARC_SEP_TEXT : ARC_SEP));
      }
      if (me.kind === '직각') { me.outer = me.s * Math.SQRT2; continue; }
      me.need = need;
      me.r = Math.max(me.r, need);
      me.outer = me.r + ARC_GAP * (me.n - 1);
      if (me.r < MIN_ARC_R - 1e-9 || me.r * me.deg * Math.PI / 180 < MIN_ARC_LEN - 1e-9 || me.outer > 0.9 * me.shortS + 1e-9) {
        return fail(need ? '같은 꼭짓점의 각 표시를 구별해 그릴 자리가 없어요: ' + me.src : '각을 표시하기에 변이 너무 짧거나 각이 너무 작아요: ' + me.src);
      }
    }
    // 서로 다른 꼭짓점의 표시(호·직각 네모)끼리 닿거나 교차하면 둘 다 1씩 줄인다. 하한까지 줄여도 닿으면 오류(코드리뷰 20261207_11 B).
    // 표시가 닿지 않는 그림은 크기가 그대로다. 같은 꼭짓점의 바깥 호는 안쪽 표시와의 간격(need)보다 작게 줄이지 않는다.
    function markLines(g) {
      var Vs = [g.V[0] * scale, g.V[1] * scale], ls = [], a0 = g.span[0], sw = g.span[1], ring, q;
      if (g.kind === '직각') {
        var e1 = [Math.cos(a0), Math.sin(a0)], e2 = [Math.cos(a0 + sw), Math.sin(a0 + sw)];
        return [[[Vs[0] + e1[0] * g.s, Vs[1] + e1[1] * g.s], [Vs[0] + (e1[0] + e2[0]) * g.s, Vs[1] + (e1[1] + e2[1]) * g.s], [Vs[0] + e2[0] * g.s, Vs[1] + e2[1] * g.s]]];
      }
      var steps = Math.max(6, Math.ceil(sw * 180 / Math.PI / 3));
      for (ring = 0; ring < g.n; ring++) {
        var rr = g.r + ARC_GAP * ring, arc = [];
        for (q = 0; q <= steps; q++) { arc.push([Vs[0] + rr * Math.cos(a0 + sw * q / steps), Vs[1] + rr * Math.sin(a0 + sw * q / steps)]); }
        ls.push(arc);
      }
      return ls;
    }
    function marksTouch(g, h) {
      var A1 = markLines(g), A2 = markLines(h), x, y, m, n;
      for (x = 0; x < A1.length; x++) {
        for (y = 0; y < A2.length; y++) {
          for (m = 1; m < A1[x].length; m++) {
            for (n = 1; n < A2[y].length; n++) { if (segSegDist(A1[x][m - 1], A1[x][m], A2[y][n - 1], A2[y][n]) < MARK_APART) { return true; } }
          }
        }
      }
      return false;
    }
    function shrink(g) {
      if (g.kind === '직각') {
        if (g.s <= MIN_SQ + 1e-9) { return false; }
        g.s = Math.max(MIN_SQ, g.s - 1); g.outer = g.s * Math.SQRT2; return true;
      }
      var lo = Math.max(MIN_ARC_R, MIN_ARC_LEN / (g.deg * Math.PI / 180), g.need || 0);
      if (g.r <= lo + 1e-9) { return false; }
      g.r = Math.max(lo, g.r - 1); g.outer = g.r + ARC_GAP * (g.n - 1); return true;
    }
    // 꼭짓점을 지나지 않는 선(맞은편 변, 다른 직선 등)에 표시가 닿거나 그 선을 넘으면 그 표시를 줄인다(그림 기능 ③ 때 함께 고침:
    // 낮고 넓은 삼각형의 큰 꼭짓각 호가 밑변을 뚫고 나오던 것, Codex 검수 20261208_01). 줄여도 닿으면 오류.
    // 곡선(원·호·타원) 토막은 꼭짓점을 지나도 뺄 수 없다: 곡선 위 꼭짓점의 표시를 곡선이 가로지를 수 있음(Codex 코드리뷰 20261209_04, 12/11).
    // 그래서 토막마다 곡선인지 적어 두고, 꼭짓점을 지나는 곧은 선(각의 두 변 등)만 지금처럼 뺀다.
    // 2회째(Codex 20261211_01): 꼭짓점을 지나는 곡선에 3.5 간격을 요구하면 호 끝의 접선과 이룬 정상 직각까지 막는다.
    // 그래서 꼭짓점을 지나는 곡선은 "각의 안쪽(두 변 사이)으로 실제로 들어와 표시 근처에 오는가"만 본다. 꼭짓점을 지나지 않는 곡선은 다른 선과 같다.
    var segs = [];
    for (i = 0; i < f.items.length; i++) {
      var ps2 = f.items[i].pts || [], curve = f.items[i].type === '원' || f.items[i].type === '호' || f.items[i].type === '타원';
      for (k = 1; k < ps2.length; k++) { segs.push([ps2[k - 1], ps2[k], curve ? i : -1]); }
    }
    var INSIDE_MARGIN = 2 * Math.PI / 180;   // 변 위(접선 방향)에 붙은 곡선은 안쪽으로 치지 않는 여유
    function curveIntoMark(g, item) {
      var ps3 = f.items[item].pts, a0 = g.span[0], sw = g.span[1], reach = (g.outer + LINE_APART) / scale, q2, t;
      for (q2 = 1; q2 < ps3.length; q2++) {
        for (t = 0; t <= 8; t++) {
          var p = [ps3[q2 - 1][0] + (ps3[q2][0] - ps3[q2 - 1][0]) * t / 8, ps3[q2 - 1][1] + (ps3[q2][1] - ps3[q2 - 1][1]) * t / 8];
          var dx = p[0] - g.V[0], dy = p[1] - g.V[1], d = Math.sqrt(dx * dx + dy * dy);
          if (d < 1e-9 || d > reach) { continue; }
          var rel = Math.atan2(dy, dx) - a0;
          while (rel < 0) { rel += 2 * Math.PI; }
          while (rel >= 2 * Math.PI) { rel -= 2 * Math.PI; }
          if (rel > INSIDE_MARGIN && rel < sw - INSIDE_MARGIN) { return true; }
        }
      }
      return false;
    }
    function lineTouch(g) {
      var A1 = markLines(g), x, m, q, thru = {};
      for (q = 0; q < segs.length; q++) {
        if (segs[q][2] >= 0 && onSeg(g.V, segs[q][0], segs[q][1])) { thru[segs[q][2]] = true; }
      }
      for (var it in thru) { if (thru.hasOwnProperty(it) && curveIntoMark(g, Number(it))) { return true; } }
      for (q = 0; q < segs.length; q++) {
        if (segs[q][2] >= 0 ? thru[segs[q][2]] : onSeg(g.V, segs[q][0], segs[q][1])) { continue; }
        var a = [segs[q][0][0] * scale, segs[q][0][1] * scale], b = [segs[q][1][0] * scale, segs[q][1][1] * scale];
        for (x = 0; x < A1.length; x++) {
          for (m = 1; m < A1[x].length; m++) { if (segSegDist(A1[x][m - 1], A1[x][m], a, b) < LINE_APART) { return true; } }
        }
      }
      return false;
    }
    for (var round = 0; round < 500; round++) {
      var hit = null;
      for (i = 0; i < f.angles.length && !hit; i++) {
        if (lineTouch(f.angles[i])) { hit = [f.angles[i]]; break; }
        for (k = i + 1; k < f.angles.length && !hit; k++) {
          if (!same(f.angles[i].V, f.angles[k].V) && marksTouch(f.angles[i], f.angles[k])) { hit = [f.angles[i], f.angles[k]]; }
        }
      }
      if (!hit) { break; }
      if (hit.length === 1) {
        if (!shrink(hit[0]) || round === 499) { return fail('각 표시가 맞은편 변이나 다른 선에 닿지 않게 그릴 자리가 없어요: ' + hit[0].src); }
        continue;
      }
      var s1 = shrink(hit[0]), s2 = shrink(hit[1]);
      if ((!s1 && !s2) || round === 499) { return fail('다른 꼭짓점의 각 표시끼리 닿지 않게 그릴 자리가 없어요: ' + hit[0].src + ' /' + hit[1].src); }
    }
    return f;
  }

  // 도형 그림의 그리기 크기: 두 방향 배율이 같고, 가로 300·세로 340 안.
  // 눈금을 읽을 일이 없어 납작한 범위(선분 하나 등)도 받는다. 대신 선은 화면에서 15 이상 보여야 한다(visible).
  Figure.shapeLayout = function (f) {
    var xr = f.x1 - f.x0, yr = f.y1 - f.y0, unit = Math.min(300 / xr, 340 / yr);
    return { error: '', W: unit * xr, H: unit * yr };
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

  // 두 점 p, q를 지나는 직선을 범위(틀) 안으로 자른 두 끝점. p, q가 범위 안이므로 늘 있다(그림 기능 ③)
  function clipThrough(f, p, q) {
    var dx = q[0] - p[0], dy = q[1] - p[1], lo = -Infinity, hi = Infinity;
    if (dx !== 0) { lo = Math.max(lo, Math.min((f.x0 - p[0]) / dx, (f.x1 - p[0]) / dx)); hi = Math.min(hi, Math.max((f.x0 - p[0]) / dx, (f.x1 - p[0]) / dx)); }
    if (dy !== 0) { lo = Math.max(lo, Math.min((f.y0 - p[1]) / dy, (f.y1 - p[1]) / dy)); hi = Math.min(hi, Math.max((f.y0 - p[1]) / dy, (f.y1 - p[1]) / dy)); }
    return [[p[0] + lo * dx, p[1] + lo * dy], [p[0] + hi * dx, p[1] + hi * dy]];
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
    if (f.shape) { return buildShape(f); }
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

  // 선분 a-b 가 상자 [x0,y0,x1,y1]을 지나는지(Liang-Barsky). 도형 그림에서 쓴다(좌표평면 그림은 build 안의 같은 함수를 쓴다).
  function segCrossesBox(a, b, x0, y0, x1, y1) {
    var dx = b[0] - a[0], dy = b[1] - a[1], t0 = 0, t1 = 1;
    var p = [-dx, dx, -dy, dy], q = [a[0] - x0, x1 - a[0], a[1] - y0, y1 - a[1]];
    for (var e = 0; e < 4; e++) {
      if (p[e] === 0) { if (q[e] < 0) { return false; } }
      else if (p[e] < 0) { t0 = Math.max(t0, q[e] / p[e]); }
      else { t1 = Math.min(t1, q[e] / p[e]); }
    }
    return t0 <= t1;
  }

  function unit2(v) { var n = Math.sqrt(v[0] * v[0] + v[1] * v[1]); return n > 1e-9 ? [v[0] / n, v[1] / n] : [0, -1]; }

  // 축 없는 평면 도형(그림 기능 ①). f는 parse를 마친 도형 그림
  function buildShape(f) {
    var lay = Figure.shapeLayout(f);
    var W = lay.W, H = lay.H, M = 40;   // 여백: 꼭짓점 이름과 길이 글자가 들어갈 자리
    var vw = W + 2 * M, vh = H + 2 * M;
    var xr = f.x1 - f.x0, yr = f.y1 - f.y0;
    var overlaps = 0, placed = [], dots = [], dotAt = [], paths = [], pathHalf = [], pieces = [], i, k, it;
    function px(x) { return M + (x - f.x0) / xr * W; }
    function py(y) { return M + (f.y1 - y) / yr * H; }
    var s = '<svg class="figure" role="img" aria-label="문제 그림" viewBox="0 0 ' + r1(vw) + ' ' + r1(vh) + '" preserveAspectRatio="xMidYMid meet">';
    // 선(모두 한 색), 그다음 점
    var sumX = 0, sumY = 0, cnt = 0;
    for (i = 0; i < f.items.length; i++) {
      it = f.items[i];
      if (!it.pts) { continue; }
      var sp = [], d = [];
      for (k = 0; k < it.pts.length; k++) {
        sp.push([px(it.pts[k][0]), py(it.pts[k][1])]);
        d.push(r1(sp[k][0]) + ',' + r1(sp[k][1]));
        sumX += sp[k][0]; sumY += sp[k][1]; cnt++;
        if (k) { pieces.push({ a: sp[k - 1], b: sp[k], da: it.pts[k - 1], db: it.pts[k], it: it }); }   // 변 한 토막(화면 좌표와 그림 글의 좌표)
      }
      it.pathAt = paths.length;
      paths.push(sp); pathHalf.push(1.3);   // 선 굵기 2.6의 절반(style.css .fg-line)
      s += '<polyline class="fg-line fg-shape" points="' + d.join(' ') + '"' + (it.dash ? ' stroke-dasharray="7 5"' : '') + '/>';   // 점선(그림 기능 ④)
    }
    for (i = 0; i < f.items.length; i++) {
      it = f.items[i];
      if (it.type !== '점') { continue; }
      var cx = px(it.x), cy = py(it.y);
      dots.push([cx - 4, cy - 4, cx + 4, cy + 4]);
      dotAt.push([cx, cy]);
      sumX += cx; sumY += cy; cnt++;
      s += '<circle class="fg-sdot" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="3"/>';
    }
    var C = [sumX / cnt, sumY / cnt];   // 그림의 가운데. 이름과 길이 글자는 여기서 먼 쪽(도형 바깥)부터 자리를 찾는다
    // 각 표시(그림 기능 ②): 호와 직각 네모는 꺾은선으로 그린다(SVG 호 명령의 방향 깃발을 쓰지 않음). 글자가 피하도록 paths에도 넣는다.
    var marks = [];
    for (i = 0; i < f.angles.length; i++) {
      var ag = f.angles[i], V = [px(ag.V[0]), py(ag.V[1])];
      var u1 = unit2([px(ag.B[0]) - V[0], py(ag.B[1]) - V[1]]), u2 = unit2([px(ag.C[0]) - V[0], py(ag.C[1]) - V[1]]);
      var mk = { ag: ag, V: V, u1: u1, u2: u2, r: ag.r || ag.s, first: paths.length };   // first~last: 이 표시의 호가 든 paths 번호
      if (ag.kind === '직각') {
        var sq = [[V[0] + u1[0] * ag.s, V[1] + u1[1] * ag.s], [V[0] + (u1[0] + u2[0]) * ag.s, V[1] + (u1[1] + u2[1]) * ag.s], [V[0] + u2[0] * ag.s, V[1] + u2[1] * ag.s]];
        paths.push(sq); pathHalf.push(0.8);   // 호·네모 굵기 1.6의 절반(style.css .fg-arc)
        s +='<polyline class="fg-arc" points="' + sq.map(function (p) { return r1(p[0]) + ',' + r1(p[1]); }).join(' ') + '"/>';
      } else {
        var a0 = Math.atan2(u1[1], u1[0]), sweep = Math.atan2(u1[0] * u2[1] - u1[1] * u2[0], u1[0] * u2[0] + u1[1] * u2[1]);
        var steps = Math.max(6, Math.ceil(Math.abs(sweep) * 180 / Math.PI / 3));
        for (var ring = 0; ring < ag.n; ring++) {
          var rr = ag.r + ARC_GAP * ring, arc = [];
          for (k = 0; k <= steps; k++) { var t = a0 + sweep * k / steps; arc.push([V[0] + rr * Math.cos(t), V[1] + rr * Math.sin(t)]); }
          paths.push(arc); pathHalf.push(0.8);
          s +='<polyline class="fg-arc" points="' + arc.map(function (p) { return r1(p[0]) + ',' + r1(p[1]); }).join(' ') + '"/>';
        }
        mk.r = ag.r + ARC_GAP * (ag.n - 1);
      }
      mk.last = paths.length;
      marks.push(mk);
    }
    // 평행 화살표(그림 기능 ③): 두 직선에 같은 방향의 > 를 그린다. 직선 가운데부터 다른 선·호·점에서 떨어진 자리를 찾고, 없으면 겹침으로 센다.
    if (f.parallel) {
      var e0 = null;
      for (i = 0; i < f.items.length; i++) {
        it = f.items[i];
        if (it.type !== '직선' || (it.label !== f.parallel.names[0] && it.label !== f.parallel.names[1])) { continue; }
        var LA = [px(it.pts[0][0]), py(it.pts[0][1])], LB = [px(it.pts[1][0]), py(it.pts[1][1])], le = unit([LB[0] - LA[0], LB[1] - LA[1]]);
        if (!e0) { e0 = le; } else if (le[0] * e0[0] + le[1] * e0[1] < 0) { le = [-le[0], -le[1]]; }
        // 가운데가 막히면 양 끝 쪽(10%·90%)까지 찾는다. 화살표 전체가 직선 위에 들어가는 자리만(Codex 검수 20261208_02)
        var ln = [-le[1], le[0]], ts = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9], chev = null, first = null, LL = dist(LA, LB);
        // 그래도 막히면 가운데에서 양 끝 쪽으로 2씩 옮겨 가며 촘촘히 찾는다(Codex 검수 20261208_03)
        for (var step = 2; step < LL / 2; step += 2) { ts.push(0.5 - step / LL, 0.5 + step / LL); }
        for (k = 0; k < ts.length && !chev; k++) {
          if (Math.min(ts[k], 1 - ts[k]) * LL < CHEV + 2) { continue; }
          var P0 = [LA[0] + (LB[0] - LA[0]) * ts[k], LA[1] + (LB[1] - LA[1]) * ts[k]];
          var cv = [[P0[0] - le[0] * CHEV + ln[0] * CHEV, P0[1] - le[1] * CHEV + ln[1] * CHEV], [P0[0] + le[0] * CHEV, P0[1] + le[1] * CHEV], [P0[0] - le[0] * CHEV - ln[0] * CHEV, P0[1] - le[1] * CHEV - ln[1] * CHEV]];
          if (!first) { first = cv; }
          if (chevFree(cv, it.pathAt)) { chev = cv; }
        }
        if (!chev) { overlaps++; chev = first; }
        paths.push(chev); pathHalf.push(1);
        s += '<polyline class="fg-par" points="' + chev.map(function (p) { return r1(p[0]) + ',' + r1(p[1]); }).join(' ') + '"/>';
      }
    }
    function chevFree(cv, own) {
      var j, m, c;
      for (j = 0; j < paths.length; j++) {
        if (j === own) { continue; }
        for (m = 1; m < paths[j].length; m++) {
          for (c = 1; c < cv.length; c++) { if (segSegDist(cv[c - 1], cv[c], paths[j][m - 1], paths[j][m]) < CHEV_APART + pathHalf[j]) { return false; } }
        }
      }
      for (j = 0; j < dotAt.length; j++) {
        for (c = 1; c < cv.length; c++) { if (segDist(dotAt[j], cv[c - 1], cv[c]) < CHEV_APART + 3) { return false; } }
      }
      return true;
    }
    // 글자 상자가 그림 안이고, 다른 글자·점·선에 닿지 않는지
    function free(box) {
      if (box[0] < 2 || box[1] < 2 || box[2] > vw - 2 || box[3] > vh - 2) { return false; }
      var q, j, m;
      for (j = 0; j < placed.length; j++) {
        q = placed[j];
        if (box[0] < q[2] + 4 && box[2] > q[0] - 4 && box[1] < q[3] + 2 && box[3] > q[1] - 2) { return false; }
      }
      for (j = 0; j < dots.length; j++) {
        q = dots[j];
        if (box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]) { return false; }
      }
      for (j = 0; j < paths.length; j++) {
        for (m = 1; m < paths[j].length; m++) {
          if (segCrossesBox(paths[j][m - 1], paths[j][m], box[0] - 2, box[1] - 2, box[2] + 2, box[3] + 2)) { return false; }
        }
      }
      return true;
    }
    // 후보 가운데점 목록에서 처음으로 비어 있고, mine(가운데점)이 참인(자기 점·변이 가장 가까운) 자리에 쓴다.
    // 없으면 겹침으로 세고 첫 자리(그림 안으로 당김)에 쓴다.
    function put(centers, t, size, cls, mine) {
      var w = textWidth(t, size), hh = (size + 3) / 2, c, box = null;
      for (c = 0; c < centers.length; c++) {
        var b = [centers[c][0] - w / 2, centers[c][1] - hh, centers[c][0] + w / 2, centers[c][1] + hh];
        if (free(b) && mine(centers[c])) { box = b; break; }
      }
      if (!box) {
        overlaps++;
        var x = Math.max(2, Math.min(centers[0][0] - w / 2, vw - w - 2)), y = Math.max(2, Math.min(centers[0][1] - hh, vh - 2 * hh - 2));
        box = [x, y, x + w, y + 2 * hh];
      }
      placed.push(box);
      s += textAt(box[0], box[3] - 3, t, cls);
    }
    function textAt(x, y, t, cls) {
      return '<text class="' + cls + '" x="' + r1(x) + '" y="' + r1(y) + '" text-anchor="start">' + esc(t) + '</text>';
    }
    // 방향 u(길이 1)로 글자 상자가 기준점에서 gap만큼 떨어지게 하는 가운데점
    function away(P, u, gap, w, hh) {
      var dist = gap + Math.abs(u[0]) * w / 2 + Math.abs(u[1]) * hh;
      return [P[0] + u[0] * dist, P[1] + u[1] * dist];
    }
    function unit(v) { var n = Math.sqrt(v[0] * v[0] + v[1] * v[1]); return n > 1e-9 ? [v[0] / n, v[1] / n] : [0, -1]; }
    var CLEAR = 3;   // 자기 점·변이 다른 점·변보다 이만큼 이상 가까워야 어느 것의 글자인지 분명하다(코드리뷰 20261207_07)
    function dist(p, q) { return Math.sqrt(Math.pow(p[0] - q[0], 2) + Math.pow(p[1] - q[1], 2)); }
    // 점 이름: 여덟 방향 가운데 그림 가운데에서 먼 쪽부터. 글자 가운데에서 가장 가까운 점이 자기 점이어야 한다.
    function nearestDot(P) {
      return function (c) {
        var own = dist(c, P);
        for (var q = 0; q < dotAt.length; q++) {
          if (dist(dotAt[q], P) > 1e-6 && dist(c, dotAt[q]) < own + CLEAR) { return false; }
        }
        return true;
      };
    }
    for (i = 0; i < f.items.length; i++) {
      it = f.items[i];
      if (it.type !== '점' || !it.label) { continue; }
      var P = [px(it.x), py(it.y)], out = unit([P[0] - C[0], P[1] - C[1]]), dirs = [];
      for (k = 0; k < 8; k++) { dirs.push([Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]); }
      dirs.sort(function (a, b) { return (b[0] * out[0] + b[1] * out[1]) - (a[0] * out[0] + a[1] * out[1]); });
      var lw = textWidth(it.label, 17), cands = [];
      for (k = 0; k < dirs.length; k++) { cands.push(away(P, dirs[k], 6, lw, 10)); }
      for (k = 0; k < dirs.length; k++) { cands.push(away(P, dirs[k], 14, lw, 10)); }
      put(cands, it.label, 17, 'fg-lab', nearestDot(P));
    }
    // 직선 이름(l, n, 그림 기능 ③): 직선 끝 가까이(오른쪽 끝부터), 직선의 양옆. 글자 가운데에서 가장 가까운 선이 자기 직선이어야 한다.
    for (i = 0; i < f.items.length; i++) {
      it = f.items[i];
      if (it.type !== '직선' || !it.label) { continue; }
      var NA = [px(it.pts[0][0]), py(it.pts[0][1])], NB = [px(it.pts[1][0]), py(it.pts[1][1])];
      if (NA[0] > NB[0] || (NA[0] === NB[0] && NA[1] < NB[1])) { var tmp = NA; NA = NB; NB = tmp; }   // NB가 오른쪽(세로면 위) 끝
      var ne = unit([NB[0] - NA[0], NB[1] - NA[1]]), nn = [-ne[1], ne[0]], nw = textWidth(it.label, 17), nc = [], ends = [[NB, -1], [NA, 1]];
      for (k = 0; k < ends.length; k++) { nc.push(away(ends[k][0], [-ends[k][1] * ne[0], -ends[k][1] * ne[1]], 5, nw, 10)); }   // 먼저 직선이 끝나는 곳 바로 바깥
      for (k = 0; k < ends.length; k++) {
        for (var dd = 14; dd <= 44; dd += 15) {
          var nb = [ends[k][0][0] + ends[k][1] * ne[0] * dd, ends[k][0][1] + ends[k][1] * ne[1] * dd];
          nc.push(away(nb, nn, 5, nw, 10));
          nc.push(away(nb, [-nn[0], -nn[1]], 5, nw, 10));
        }
      }
      put(nc, it.label, 17, 'fg-lab fg-var', nearestLine(it, NA, NB));
    }
    function nearestLine(L, A, B) {
      return function (c) {
        var own = segDist(c, A, B);
        for (var q = 0; q < pieces.length; q++) {
          if (pieces[q].it !== L && segDist(c, pieces[q].a, pieces[q].b) < own + CLEAR) { return false; }
        }
        return true;
      };
    }
    // 각 글자: 호 바깥, 이등분선 위에서 가까운 곳부터. 후보가 모두 이등분선 위라 글자 가운데는 늘 각의 안쪽이고,
    // 글자 상자가 두 변에 걸치면 free()가 거절한다. 글자 상자는 꼭짓점에서 이등분선 방향으로 호 반지름+4 바깥에 있어 자기 호에 닿지 않는다.
    // 자기 호에서 글자까지 가는 길에 다른 선·호가 있으면 다른 각의 글자로 읽히므로 그 자리는 쓰지 않는다(코드리뷰 20261207_09 ④).
    // 다른 선·호가 길과 만나거나(같은 직선 위 포함, 코드리뷰 20261207_10), 길에서 그 선 굵기의 절반+1보다 가까우면
    // 길을 덮어 보이므로 막는다(코드리뷰 20261207_11 A: 이등분선 가까이 놓인 짧은 보조선).
    function clearWalk(mk, S) {
      return function (c) {
        for (var j = 0; j < paths.length; j++) {
          if (j >= mk.first && j < mk.last) { continue; }
          for (var m = 1; m < paths[j].length; m++) {
            var a = paths[j][m - 1], b = paths[j][m];
            if (segSegDist(S, c, a, b) < pathHalf[j] + WALK_CLEAR) { return false; }
          }
        }
        return true;
      };
    }
    for (i = 0; i < marks.length; i++) {
      var mk2 = marks[i];
      if (mk2.ag.kind !== '각') { continue; }
      var bis = unit2([mk2.u1[0] + mk2.u2[0], mk2.u1[1] + mk2.u2[1]]), aw = textWidth(mk2.ag.text, 15), ac = [];
      // 작은 각은 안쪽이 좁아 멀리 가야 글자가 들어간다. 글자 가운데가 짧은 변의 화면 길이를 넘지 않는 곳까지 6씩 늘려 본다(최대 60곳).
      var reach = Math.min(dist(mk2.V, [px(mk2.ag.B[0]), py(mk2.ag.B[1])]), dist(mk2.V, [px(mk2.ag.C[0]), py(mk2.ag.C[1])]));
      for (k = 0; k < 60; k++) {
        var cand = away(mk2.V, bis, mk2.r + 4 + 6 * k, aw, 9);
        if (dist(mk2.V, cand) > reach) { break; }
        ac.push(cand);
      }
      var ok = clearWalk(mk2, [mk2.V[0] + bis[0] * mk2.ag.r, mk2.V[1] + bis[1] * mk2.ag.r]);
      if (!ac.length) { ac.push(away(mk2.V, bis, mk2.r + 4, aw, 9)); ok = function () { return false; }; }   // 짧은 변 안에 글자 자리가 없음: put이 겹침으로 센다
      put(ac, mk2.ag.text, 15, /^[abclnxy]°?$/.test(mk2.ag.text) ? 'fg-ang fg-var' : 'fg-ang', ok);
    }
    // 길이 글자: 글자 가운데에서 가장 가까운 선이 자기 구간이어야 한다. 그 구간을 품은 원래 변(중점까지의 길이 등)은 견주지 않는다.
    function nearestPiece(A, B, g) {
      return function (c) {
        var own = segDist(c, A, B);
        for (var q = 0; q < pieces.length; q++) {
          var pc = pieces[q];
          if (onSeg(g.p, pc.da, pc.db) && onSeg(g.q, pc.da, pc.db)) { continue; }
          if (segDist(c, pc.a, pc.b) < own + CLEAR) { return false; }
        }
        return true;
      };
    }
    // 변 길이 글자: 변 가운데에서 바깥쪽(그림 가운데의 반대쪽)부터, 다음은 변을 따라 조금 옮긴 자리, 마지막은 안쪽
    for (i = 0; i < f.lengths.length; i++) {
      var g = f.lengths[i], A = [px(g.p[0]), py(g.p[1])], B = [px(g.q[0]), py(g.q[1])];
      var mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], e = unit([B[0] - A[0], B[1] - A[1]]), n = [-e[1], e[0]];
      if (n[0] * (mid[0] - C[0]) + n[1] * (mid[1] - C[1]) < 0) { n = [-n[0], -n[1]]; }
      var tw = textWidth(g.text, 15), lc = [], sides = [n, [-n[0], -n[1]]], shifts = [0, 0.2, -0.2], half = Math.sqrt(Math.pow(B[0] - A[0], 2) + Math.pow(B[1] - A[1], 2)) / 2;
      for (var sd = 0; sd < 2; sd++) {
        for (k = 0; k < shifts.length; k++) {
          var base = [mid[0] + e[0] * shifts[k] * half * 2, mid[1] + e[1] * shifts[k] * half * 2];
          lc.push(away(base, sides[sd], 5, tw, 9));
        }
      }
      // 그림 기능 ④(12/9): 앞 자리가 모두 막히면 변을 따라 더 옮긴 자리도 본다(맨 뒤에 붙여 기존 그림의 자리는 그대로)
      var more = [0.3, -0.3, 0.38, -0.38];
      for (sd = 0; sd < 2; sd++) {
        for (k = 0; k < more.length; k++) {
          lc.push(away([mid[0] + e[0] * more[k] * half * 2, mid[1] + e[1] * more[k] * half * 2], sides[sd], 5, tw, 9));
        }
      }
      put(lc, g.text, 15, 'fg-len', nearestPiece(A, B, g));
    }
    // 호 길이 글자(그림 기능 ④): 호 가운데에서 중심의 반대쪽(바깥)부터, 다음은 호를 따라 조금 옮긴 자리, 마지막은 안쪽.
    // 글자 가운데에서 가장 가까운 선이 자기 호여야 한다.
    function nearestArc(own) {
      return function (c) {
        var mine = Infinity, q;
        for (q = 0; q < pieces.length; q++) { if (pieces[q].it === own) { mine = Math.min(mine, segDist(c, pieces[q].a, pieces[q].b)); } }
        for (q = 0; q < pieces.length; q++) { if (pieces[q].it !== own && segDist(c, pieces[q].a, pieces[q].b) < mine + CLEAR) { return false; } }
        return true;
      };
    }
    var arcLabs = f.arcLabels || [];
    for (i = 0; i < arcLabs.length; i++) {
      var al2 = arcLabs[i], aw2 = textWidth(al2.text, 15), acs = [], fr = [0.5, 0.35, 0.65, 0.2, 0.8];
      for (var side = 0; side < 2; side++) {
        for (k = 0; k < fr.length; k++) {
          var th = (al2.a1 + (al2.a2 - al2.a1) * fr[k]) * Math.PI / 180;
          var onArc = [px(al2.c[0] + al2.r * Math.cos(th)), py(al2.c[1] + al2.r * Math.sin(th))];
          var outU = [Math.cos(th), -Math.sin(th)];   // 화면에서는 y가 아래로 커진다
          acs.push(away(onArc, side ? [-outU[0], -outU[1]] : outU, 5, aw2, 9));
        }
      }
      put(acs, al2.text, 15, 'fg-len', nearestArc(al2.item));
    }
    return { svg: s + '</svg>', error: '', overlaps: overlaps };
  }

  // 그림 글 → SVG 글자. 잘못된 글이면 ''
  Figure.svg = function (text) { return Figure.build(text).svg; };

  if (typeof module !== 'undefined' && module.exports) { module.exports = Figure; }
  root.Figure = Figure;
}(typeof window !== 'undefined' ? window : this));

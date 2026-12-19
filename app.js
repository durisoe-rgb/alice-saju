/* 앨리스 사주 — 계산과 화면 스크립트 */
(function () {
  'use strict';

  /* ---------- 기본 글자 ---------- */
  var STEM = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var STEM_H = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BR = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var BR_H = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var EL = ['목', '화', '토', '금', '수'];
  var EL_COLOR = ['#7fc98a', '#f0796b', '#e0bd76', '#d3d9e6', '#7fb0e8'];
  var STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BR_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

  var TODAY = new Date();

  /* 점수 높낮이 5단계: lv5(아주 높음) ~ lv1(아주 낮음) */
  function scLvl(s, max) {
    var p = max ? (Number(s) / max) : 0;
    if (!isFinite(p)) return '';
    if (p >= 0.85) return 'lv5';
    if (p >= 0.70) return 'lv4';
    if (p >= 0.55) return 'lv3';
    if (p >= 0.40) return 'lv2';
    return 'lv1';
  }
  function palmEmoji(name) {
    var n = String(name || '');
    if (n.indexOf('생명') >= 0) return '🌱';
    if (n.indexOf('두뇌') >= 0) return '🧠';
    if (n.indexOf('감정') >= 0) return '💗';
    if (n.indexOf('운명') >= 0) return '🧭';
    if (n.indexOf('재물') >= 0) return '💰';
    if (n.indexOf('손바닥') >= 0) return '🖐';
    return '🔮';
  }

  /* ---------- 아주 작은 난수 ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(arr, r) { return arr[Math.floor(r() * arr.length) % arr.length]; }

  /* ---------- 날짜 계산 ---------- */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy +
      Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function dayIndex(y, m, d) {
    var i = (jdn(y, m, d) + 49) % 60;
    return (i + 60) % 60;
  }

  /* ---------- 음력 ↔ 양력 (1930~2050, 한국천문연구원 음력 기준) ---------- */
  var LUNAR_BASE = 1930;
  var LUNAR_DATA = [
    52518, 1319, 2647, 45750, 2778, 1748, 28329, 1865, 63123, 2707,
    1323, 51803, 2413, 2922, 39764, 2980, 2889, 23187, 2709, 62763,
    1325, 2733, 46442, 3506, 3492, 32073, 3402, 72341, 2710, 1366,
    51893, 2773, 1746, 36517, 3749, 3658, 27798, 2715, 62806, 1386,
    2905, 46930, 1874, 1829, 38475, 2635, 70315, 685, 1387, 52073,
    3497, 3474, 39717, 3365, 88653, 2646, 694, 54701, 1748, 3497,
    48530, 3730, 3366, 27222, 2647, 70326, 2906, 1748, 44745, 1865,
    1683, 38183, 1323, 2651, 21850, 874, 64341, 2980, 2889, 47763,
    2709, 1325, 27229, 2733, 79274, 1490, 3493, 48458, 3402, 2709,
    38189, 1366, 2741, 21930, 1746, 52901, 3749, 3658, 44182, 3227,
    1370, 27349, 2921, 96082, 1874, 2853, 54859, 2635, 1195, 42331,
    1389, 2921, 23378, 3474, 64805, 3365, 2637, 46253, 694, 1461,
    26025
  ];
  var LUNAR_EPOCH = jdn(1930, 1, 30);

  function lunarData(y) {
    return (y >= LUNAR_BASE && y < LUNAR_BASE + LUNAR_DATA.length) ? LUNAR_DATA[y - LUNAR_BASE] : 0;
  }
  function lunarLeapMonth(y) { var d = lunarData(y); return d ? Math.floor(d / 8192) : 0; }
  function lunarMonths(y) {
    var d = lunarData(y), out = [];
    if (!d) return out;
    var leap = Math.floor(d / 8192), mask = d % 8192, idx = 0;
    for (var m = 1; m <= 12; m++) {
      out.push({ m: m, leap: false, days: ((mask >> idx) & 1) ? 30 : 29 });
      idx++;
      if (leap === m) {
        out.push({ m: m, leap: true, days: ((mask >> idx) & 1) ? 30 : 29 });
        idx++;
      }
    }
    return out;
  }
  function lunarMonthDays(y, m, leap) {
    var l = lunarMonths(y);
    for (var i = 0; i < l.length; i++) if (l[i].m === m && l[i].leap === !!leap) return l[i].days;
    return 0;
  }
  function lunarYearDays(y) {
    var l = lunarMonths(y), n = 0;
    for (var i = 0; i < l.length; i++) n += l[i].days;
    return n || 354;
  }
  function lunarAbs(y, m, d, leap) {
    var s = 0, i;
    for (i = LUNAR_BASE; i < y; i++) s += lunarYearDays(i);
    var l = lunarMonths(y);
    for (i = 0; i < l.length; i++) {
      if (l[i].m === m && l[i].leap === !!leap) break;
      s += l[i].days;
    }
    s += d;
    return s;
  }
  var LUNAR_ZERO = null;
  function lunarZero() {
    if (LUNAR_ZERO === null) LUNAR_ZERO = lunarAbs(LUNAR_BASE, 1, 1, false);
    return LUNAR_ZERO;
  }
  function jdnToYMD(j) {
    var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    var day = e - Math.floor((153 * m + 2) / 5) + 1;
    var month = m + 3 - 12 * Math.floor(m / 10);
    var year = 100 * b + d - 4800 + Math.floor(m / 10);
    return { y: year, m: month, d: day, leap: false };
  }
  function lunarToSolar(y, m, d, leap) {
    if (!lunarData(y) || m < 1 || m > 12 || d < 1) return null;
    if (d > lunarMonthDays(y, m, leap)) return null;
    return jdnToYMD(LUNAR_EPOCH + (lunarAbs(y, m, d, leap) - lunarZero()));
  }
  function solarToLunar(y, m, d) {
    if (!lunarData(y)) return null;
    var target = lunarZero() + (jdn(y, m, d) - LUNAR_EPOCH);
    var yy = y, guard = 0;
    while (yy > LUNAR_BASE && lunarAbs(yy, 1, 1, false) > target && guard++ < 200) yy--;
    guard = 0;
    while (lunarData(yy + 1) && lunarAbs(yy + 1, 1, 1, false) <= target && guard++ < 200) yy++;
    if (!lunarData(yy)) return null;
    var lp = lunarLeapMonth(yy), mm = 0, leap = false;
    for (var i = 12; i >= 1; i--) {
      if (target >= lunarAbs(yy, i, 1, false)) {
        mm = i;
        leap = (lp === i) && (target >= lunarAbs(yy, i, 1, true));
        break;
      }
    }
    if (!mm) return null;
    return { y: yy, m: mm, d: target - lunarAbs(yy, mm, 1, leap) + 1, leap: leap };
  }
  function ymdStr(o) { return o ? o.y + '-' + pad2(o.m) + '-' + pad2(o.d) : ''; }
  /* 절기 기준(근사) 월지 */
  function monthBranchIndex(m, d) {
    var v = m * 100 + d;
    if (v >= 1207 || v < 106) return 0;   // 자월
    if (v < 204) return 1;                // 축월
    if (v < 306) return 2;                // 인월
    if (v < 405) return 3;                // 묘월
    if (v < 506) return 4;                // 진월
    if (v < 606) return 5;                // 사월
    if (v < 707) return 6;                // 오월
    if (v < 808) return 7;                // 미월
    if (v < 908) return 8;                // 신월
    if (v < 1008) return 9;               // 유월
    if (v < 1107) return 10;              // 술월
    return 11;                            // 해월
  }

  /* 표준시 → 진태양시(안산 기준, 경도 보정 + 균시차) */
  function solarHour(hour, m, d) {
    var N = Math.floor((new Date(2023, m - 1, d) - new Date(2023, 0, 0)) / 86400000);
    var B = 2 * Math.PI * (N - 81) / 364;
    var eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    var t = hour * 60 - 32.7 + eot;
    return ((t % 1440) + 1440) % 1440 / 60;
  }

  function pillars(y, m, d, hour) {
    var v = m * 100 + d;
    if (hour !== null && hour !== '' && typeof hour === 'number') hour = solarHour(hour, m, d);
    var sy = v < 204 ? y - 1 : y;                       // 입춘 기준
    var ys = ((sy - 4) % 10 + 10) % 10;
    var yb = ((sy - 4) % 12 + 12) % 12;

    var mb = monthBranchIndex(m, d);
    var order = (mb - 2 + 12) % 12;
    var inStem = ((ys % 5) * 2 + 2) % 10;
    var ms = (inStem + order) % 10;

    var di = dayIndex(y, m, d);
    var ds = di % 10, db = di % 12;

    var hs = null, hb = null;
    if (hour !== null && hour !== '' && typeof hour === 'number') {
      hb = Math.floor((((hour + 1) % 24) + 24) % 24 / 2);
      hs = ((ds % 5) * 2 + hb) % 10;
    }
    return {
      y: { s: ys, b: yb }, m: { s: ms, b: mb }, d: { s: ds, b: db },
      h: hs === null ? null : { s: hs, b: hb }, di: di
    };
  }

  /* ---------- 오행 · 십성 ---------- */
  function tenGod(meStem, otherEl, otherStem) {
    var me = STEM_EL[meStem];
    var same = (meStem % 2) === (otherStem % 2);
    if (otherEl === me) return same ? '비견' : '겁재';
    if (otherEl === (me + 1) % 5) return same ? '식신' : '상관';
    if (otherEl === (me + 4) % 5) return same ? '편인' : '정인';
    if (otherEl === (me + 2) % 5) return same ? '편재' : '정재';
    return same ? '편관' : '정관';
  }

  /* ---------- 오늘의 기운 문장 ---------- */
  var TONE = {
    '비견': '오늘은 내 기운이 또렷한 날이에요. 남 눈치보다 내 판단이 맞으니, 미뤄 둔 내 일 하나를 먼저 처리하면 하루가 가벼워져요.',
    '겁재': '오늘은 경쟁과 지출이 겹치기 쉬운 날이에요. 힘 겨루기보다 내 자리를 지키는 쪽이 이득이니 지갑은 조금만 닫아 두세요.',
    '식신': '오늘은 편안한 흐름이에요. 맛있는 것, 좋아하는 노래, 손끝이 가는 일이 운을 열어 줘요. 무리한 계획은 내일로 미뤄도 돼요.',
    '상관': '오늘은 말과 재주가 살아나는 날이에요. 다만 표현이 세게 나가면 손해라, 하고 싶은 말은 한 박자 눌러서 꺼내세요.',
    '편재': '오늘은 기회가 굴러 들어오는 날이에요. 크지 않은 제안이라도 일단 받아 보세요. 결정은 저녁에 해도 늦지 않아요.',
    '정재': '오늘은 착실함이 이기는 날이에요. 눈에 안 띄어도 하나씩 쌓인 게 결과가 돼요. 나가는 돈은 미리 적어 두면 마음이 놓여요.',
    '편관': '오늘은 압박이 들어오는 날이에요. 안 풀리는 일은 내 실력 문제가 아니니, 할 일만 정확히 하고 나머지는 흘려보내세요.',
    '정관': '오늘은 질서와 인정의 날이에요. 예의를 갖추면 생각보다 좋은 소식이 와요. 약속과 서류를 다시 확인하기 좋아요.',
    '편인': '오늘은 직관이 예민한 날이에요. 이상하게 끌리는 쪽에 답이 있어요. 다만 생각이 많아질수록 잠은 줄이지 마세요.',
    '정인': '오늘은 도움을 받는 날이에요. 혼자 붙들고 있던 일을 누군가에게 물어보세요. 배움과 상담이 운을 밀어 줘요.'
  };

  /* ---------- 점수대별 문장 ---------- */
  var LINES = {
    love: {
      good: ['마음이 잘 통하는 날이에요. 먼저 인사한 쪽이 이겨요.', '따뜻한 한마디가 관계를 한 칸 앞으로 밀어요. 짧게라도 표현해 보세요.', '누군가 나를 생각하고 있어요. 연락이 오면 반갑게 받아 주세요.', '함께 있는 시간이 오래 기억에 남는 날이에요. 사진 한 장 남겨 두세요.'],
      mid: ['평소와 다를 것 없는 하루예요. 그 무던함이 오래 가는 힘이에요.', '표현을 조금만 더하면 좋아요. 고맙다는 말 한 번이면 충분해요.', '기대를 조금 줄이면 편안해져요. 오늘은 내 마음부터 챙기세요.', '오해는 말로 풀어야 해요. 짐작만 하지 말고 물어보세요.'],
      low: ['말이 살짝 날카로워지기 쉬워요. 답장은 한 번 읽고 보내세요.', '혼자 삭히지 말고 가볍게 털어놓으세요. 오늘은 그게 약이에요.', '서두르면 엇갈려요. 오늘은 조용히 지나가도 괜찮아요.', '상대의 사정을 한 번만 더 생각해 보면 풀려요.']
    },
    money: {
      good: ['들어오는 자리가 열려 있어요. 미뤄 둔 정산이나 청구를 오늘 해 보세요.', '생각보다 나은 조건이 와요. 숫자는 꼭 두 번 확인하고 결정하세요.', '쓸 곳은 쓰되 남는 게 있는 날이에요. 작은 저축 하나 시작해 보세요.', '세일보다 필요한 걸 사는 게 이득인 날이에요.'],
      mid: ['크게 벌지도, 크게 잃지도 않는 날이에요. 지출만 한 번 훑어보세요.', '충동구매만 피하면 괜찮아요. 장바구니에 하루 묵혀 두세요.', '작은 이득이 쌓이는 날이에요. 구독료 정리부터 해 보세요.', '돈보다 시간이 남는 쪽을 고르면 결과가 좋아요.'],
      low: ['지갑이 헐거운 날이에요. 카드보다 현금, 계획보다 목록으로 가세요.', '빌려주고 빌리는 이야기는 오늘 피하세요. 관계가 상해요.', '결제 전에 한 번 더. 오늘은 실수 하나가 오래 남아요.', '큰 결정은 미루세요. 내일 같은 자리에서 다시 보면 달라 보여요.']
    },
    health: {
      good: ['몸이 가벼운 날이에요. 조금 걷거나 스트레칭하면 기운이 오릅니다.', '잠이 잘 오는 날이에요. 일찍 눕는 것만으로 내일이 달라져요.', '물 한 잔을 자주 드세요. 오늘은 그게 제일 좋은 관리예요.', '몸이 원하는 걸 들어 보세요. 따뜻한 국물 한 그릇도 좋아요.'],
      mid: ['컨디션은 무난해요. 오래 앉아 있었다면 한 번 일어나세요.', '눈과 어깨가 피곤할 수 있어요. 화면에서 조금만 멀어지세요.', '무리하게 운동하기보다 가볍게 움직이는 게 좋아요.', '카페인은 오후에 줄이면 밤이 편안해요.'],
      low: ['몸이 신호를 보내는 날이에요. 아픈 데가 있으면 참지 마세요.', '잠이 부족하면 판단도 흐려져요. 오늘은 일찍 쉬는 게 이득이에요.', '찬 것보다 따뜻한 쪽으로. 속이 먼저 편해져야 해요.', '예약해 둔 검진이 있다면 오늘 미루지 마세요.']
    },
    work: {
      good: ['일이 술술 풀리는 날이에요. 미뤄 둔 연락을 오전에 해 보세요.', '내 이름이 오르내리는 날이에요. 준비해 둔 게 빛을 봐요.', '손님이나 동료가 내 편이 되어 줘요. 부탁할 일이 있다면 오늘 하세요.', '집중이 잘 되는 날이에요. 어려운 일부터 손대면 됩니다.'],
      mid: ['하던 일 마무리 짓기 좋은 날이에요. 새 일은 내일 벌여도 돼요.', '속도보다 순서가 중요한 날이에요. 목록을 적어 두고 하나씩 지우세요.', '누가 도와준다면 사양하지 마세요. 오늘은 받는 게 이득이에요.', '확인 한 번이 실수 하나를 막아요. 보내기 전에 다시 보세요.'],
      low: ['일이 꼬이면 잠깐 멈추세요. 오늘은 밀어붙이는 게 손해예요.', '말 실수 하나가 오래 남을 수 있어요. 회의에서는 듣는 쪽으로.', '중요한 결정은 내일로. 오늘은 정리와 청소가 잘 맞아요.', '약속 시간을 꼭 확인하세요. 서두르면 하나를 빠뜨려요.']
    }
  };

  var TIP = [
    '오늘은 결정을 세 번 미루지 마세요. 마음은 이미 정했어요.',
    '전화 한 통이 미뤄 둔 일 하나를 끝냅니다. 오전에 걸어 보세요.',
    '지금 떠오른 그 사람에게 짧게 안부를 보내 보세요.',
    '하고 싶던 일을 딱 십 분만 시작해 보세요. 내일의 내가 달라져요.',
    '오늘 산 것 중 하나는 내일 후회할 수 있어요. 하나만 접어 두세요.',
    '정리 한 칸이 마음 한 칸을 비워 줍니다. 서랍 하나만 열어 보세요.',
    '누군가의 부탁을 거절해도 괜찮은 날이에요. 내 시간이 먼저예요.',
    '물 한 잔, 스트레칭 한 번. 오늘의 운은 몸에서 시작해요.',
    '고마웠던 사람에게 한마디 남기면 그 말이 다시 돌아옵니다.',
    '새로 시작하기보다 잘하고 있는 걸 한 번 더 하는 날이에요.',
    '계획표에 여백을 두세요. 그 빈칸에 좋은 일이 들어옵니다.',
    '오늘의 작은 실수는 덮어 두세요. 내일이면 아무도 기억하지 않아요.'
  ];

  var COLORS = [
    { n: '로즈핑크', c: '#e8909f' }, { n: '코랄', c: '#ff7f6b' }, { n: '아이보리', c: '#f3e9d2' },
    { n: '하늘빛', c: '#9fc7e8' }, { n: '딥그린', c: '#4c7a5e' }, { n: '라벤더', c: '#b7a8d9' },
    { n: '버건디', c: '#8c2f39' }, { n: '골드', c: '#e0b34e' }, { n: '먹색', c: '#3a3d4d' }
  ];
  var ITEMS = ['향 좋은 핸드크림', '작은 손거울', '따뜻한 차 한 잔', '금색 볼펜', '은은한 링 귀걸이',
    '새 수건', '편한 운동화', '꽃 한 송이', '손수건', '좋아하는 향수'];
  var HOURS = ['아침 7~9시', '오전 10~12시', '점심 12~2시', '오후 2~4시', '저녁 6~8시', '밤 9~11시'];

  /* ---------- 타로 ---------- */
  var TAROT = [
    { n: '바보', k: '시작', t: '아직 아무것도 정하지 않았기에 무엇이든 될 수 있어요. 오늘은 완벽한 준비보다 가벼운 첫걸음이 답이에요.' },
    { n: '마법사', k: '재주', t: '가진 것만으로도 충분히 해낼 수 있는 날이에요. 도구는 이미 손안에 있으니 말로만 끝내지 마세요.' },
    { n: '여사제', k: '직관', t: '설명할 수 없지만 아는 그 느낌을 믿으세요. 오늘은 말보다 조용히 듣는 쪽이 이겨요.' },
    { n: '황후', k: '풍요', t: '돌본 만큼 자라는 날이에요. 나를 먼저 채우면 그 기운이 주변까지 번져요.' },
    { n: '황제', k: '질서', t: '기준을 세우면 일이 정리돼요. 오늘은 부드럽게 미루기보다 한 번 또박또박 정하세요.' },
    { n: '교황', k: '조언', t: '혼자 판단하기 어렵다면 경험 있는 사람의 말을 들어 보세요. 오늘은 배움이 곧 이득이에요.' },
    { n: '연인', k: '선택', t: '마음이 가는 쪽을 고르세요. 오늘의 선택은 머리보다 마음이 오래 기억해요.' },
    { n: '전차', k: '전진', t: '멈춰 있던 일이 움직이는 날이에요. 방향만 잡으면 속도는 알아서 붙어요.' },
    { n: '힘', k: '인내', t: '세게 밀지 않아도 이기는 날이에요. 부드러운 고집이 오늘의 무기예요.' },
    { n: '은둔자', k: '비움', t: '잠깐 물러나 정리할 시간이에요. 오늘의 침묵은 회피가 아니라 충전이에요.' },
    { n: '운명의 수레바퀴', k: '전환', t: '흐름이 바뀌는 자리에 서 있어요. 붙잡기보다 올라타면 편해져요.' },
    { n: '정의', k: '균형', t: '한쪽으로 기울었던 게 제자리를 찾아요. 오늘은 공정하게, 그리고 기록해 두세요.' },
    { n: '매달린 사람', k: '관점', t: '안 풀린다면 보는 방향을 바꿔 보세요. 잠깐 멈춘 시간이 답을 가져와요.' },
    { n: '죽음', k: '마무리', t: '끝내야 할 것을 끝내는 날이에요. 비우면 그 자리에 새 것이 들어와요.' },
    { n: '절제', k: '조율', t: '적당함이 오늘의 답이에요. 더도 덜도 아닌 선을 찾으세요.' },
    { n: '악마', k: '집착', t: '끊고 싶던 습관이 오늘 유난히 달라붙어요. 알아차린 것만으로 반은 이긴 거예요.' },
    { n: '탑', k: '균열', t: '흔들리는 건 무너지는 게 아니라 다시 지어지는 중이에요. 오늘은 안전한 곳에 서세요.' },
    { n: '별', k: '희망', t: '작은 희망이 오늘 유난히 환해요. 그 마음을 적어 두면 길이 보여요.' },
    { n: '달', k: '불안', t: '안개가 낀 날이에요. 확실하지 않은 걸 확실한 것처럼 말하지 마세요.' },
    { n: '태양', k: '성취', t: '숨겨 둔 것 없이 밝은 날이에요. 웃는 얼굴이 곧 운이 돼요.' },
    { n: '심판', k: '소환', t: '한 번 닫았던 일이 다시 불려 나와요. 이번에는 대답할 수 있는 준비가 되어 있어요.' },
    { n: '세계', k: '완성', t: '한 바퀴가 마무리되는 날이에요. 끝맺음을 깔끔하게 하면 다음이 가벼워져요.' }
  ];

  /* ---------- 타로 카드 그림 ---------- */
  var TAROT_ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

  function tcStarPath(cx, cy, ro, ri, n, rot) {
    var pts = [];
    var off = (rot || 0) * Math.PI / 180 - Math.PI / 2;
    for (var i = 0; i < n * 2; i++) {
      var ang = off + i * Math.PI / n;
      var r = (i % 2 === 0) ? ro : ri;
      pts.push((cx + r * Math.cos(ang)).toFixed(1) + ',' + (cy + r * Math.sin(ang)).toFixed(1));
    }
    return 'M' + pts.join(' L') + ' Z';
  }
  function tcRays(cx, cy, r1, r2, n, w, rot) {
    var d = [];
    var off = (rot || 0) * Math.PI / 180 - Math.PI / 2;
    for (var i = 0; i < n; i++) {
      var ang = off + i * 2 * Math.PI / n;
      d.push('M' + (cx + r1 * Math.cos(ang)).toFixed(1) + ',' + (cy + r1 * Math.sin(ang)).toFixed(1) +
        ' L' + (cx + r2 * Math.cos(ang)).toFixed(1) + ',' + (cy + r2 * Math.sin(ang)).toFixed(1));
    }
    return d.join(' ');
  }
  function tcSun(cx, cy, r, n) {
    return '<circle class="gold" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>' +
      '<circle class="wash" cx="' + cx + '" cy="' + cy + '" r="' + (r - 2.5) + '"/>' +
      '<path class="gold" d="' + tcRays(cx, cy, r + 5, r + 12, n || 12, 1) + '"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 5) + '" class="ink"/>';
  }
  function tcMoon(cx, cy, r) {
    return '<path class="wash" d="M' + (cx + r * 0.35) + ',' + (cy - r) + ' A' + r + ',' + r + ' 0 1,0 ' + (cx + r * 0.35) + ',' + (cy + r) +
      ' A' + (r * 0.78) + ',' + (r * 0.78) + ' 0 1,1 ' + (cx + r * 0.35) + ',' + (cy - r) + ' Z"/>' +
      '<path class="gold" d="M' + (cx + r * 0.35) + ',' + (cy - r) + ' A' + r + ',' + r + ' 0 1,0 ' + (cx + r * 0.35) + ',' + (cy + r) +
      ' A' + (r * 0.78) + ',' + (r * 0.78) + ' 0 1,1 ' + (cx + r * 0.35) + ',' + (cy - r) + ' Z"/>';
  }
  function tcCup(cx, cy, s) {
    s = s || 1;
    return '<path class="ink" d="M' + (cx - 12 * s) + ',' + (cy - 8 * s) + ' h' + (24 * s) + ' c0,' + (12 * s) + ' ' + (-5 * s) + ',' + (16 * s) + ' ' + (-12 * s) + ',' + (16 * s) +
      ' c' + (-7 * s) + ',0 ' + (-12 * s) + ',' + (-4 * s) + ' ' + (-12 * s) + ',' + (-16 * s) + ' Z"/>' +
      '<path class="ink" d="M' + cx + ',' + (cy + 8 * s) + ' v' + (6 * s) + ' M' + (cx - 7 * s) + ',' + (cy + 15 * s) + ' h' + (14 * s) + '"/>';
  }

  function tarotArt(i) {
    switch (i) {
      case 0: /* 바보 - 절벽 끝의 햇살과 꽃 */
        return tcSun(84, 34, 12, 12) +
          '<path class="wash" d="M8 108 L44 108 L44 84 L58 84 L72 100 L120 100 L120 108 Z"/>' +
          '<path class="ink" d="M8 108 L44 108 L44 84 L58 84 L72 100 L120 100"/>' +
          '<path class="gold" d="' + tcStarPath(34, 62, 9, 3.6, 5) + '"/>' +
          '<path class="ink" d="M24 84 C30 70 42 66 48 76 M36 78 C34 68 40 60 50 62"/>' +
          '<circle class="goldf" cx="88" cy="76" r="2.2"/>';
      case 1: /* 마법사 - 무한대와 지팡이 */
        return '<path class="gold" d="M42 30 C42 20 60 20 60 30 C60 40 42 40 42 30 C42 20 60 20 60 30 C60 40 78 40 78 30 C78 20 60 20 60 30"/>' +
          '<path class="ink" d="M60 44 V112"/>' +
          '<path class="goldf" d="' + tcStarPath(60, 44, 9, 3.8, 5) + '"/>' +
          '<path class="ink" d="M22 112 H98"/>' +
          tcCup(30, 96, 0.6) +
          '<path class="gold" d="M60 92 L66 100 H54 Z"/>' +
          '<circle class="ink" cx="88" cy="98" r="7"/><path class="thin" d="' + tcStarPath(88, 98, 5.5, 2.2, 5) + '"/>';
      case 2: /* 여사제 - 두 기둥 사이의 달 */
        return '<rect class="wash" x="16" y="22" width="16" height="88" rx="2"/>' +
          '<rect class="ink" x="16" y="22" width="16" height="88" rx="2"/>' +
          '<rect class="ink" x="88" y="22" width="16" height="88" rx="2"/>' +
          '<path class="bdim" d="M24 34 V98 M96 34 V98"/>' +
          tcMoon(60, 60, 26) +
          '<path class="gold" d="' + tcStarPath(60, 60, 6, 2.5, 6) + '"/>' +
          '<path class="thin" d="M60 88 C50 96 70 100 60 110 M60 88 C70 96 50 100 60 110"/>';
      case 3: /* 황후 - 월계관과 곡식 */
        return '<path class="gold" d="M20 100 C16 60 40 24 60 24 C80 24 104 60 100 100"/>' +
          '<path class="thin" d="M26 92 C26 80 34 70 44 64 M34 100 C38 88 48 80 58 74 M92 92 C88 78 78 68 68 62"/>' +
          tcStarPath(0, 0, 0, 0, 1) + '' +
          '<path class="goldf" d="' + tcStarPath(60, 60, 18, 7, 5) + '"/>' +
          '<circle class="ink" cx="60" cy="60" r="26"/>' +
          '<path class="ink" d="M44 86 H76"/>';
      case 4: /* 황제 - 산 위의 해 */
        return tcSun(60, 30, 11, 12) +
          '<path class="wash" d="M10 106 L40 58 L54 78 L68 50 L110 106 Z"/>' +
          '<path class="ink" d="M10 106 L40 58 L54 78 L68 50 L110 106"/>' +
          '<path class="gold" d="M24 60 L30 50 L36 60 M86 60 L92 50 L98 60"/>' +
          '<circle class="goldf" cx="68" cy="50" r="2"/>';
      case 5: /* 교황 - 열쇠와 삼중관 */
        return '<path class="ink" d="M40 100 C36 78 48 62 60 62 C72 62 84 78 80 100"/>' +
          '<path class="ink" d="M60 62 V34"/><path class="gold" d="M46 44 H74 M42 52 H78"/>' +
          '<circle class="goldf" cx="60" cy="30" r="3"/>' +
          '<path class="gold" d="M44 102 V84 M76 102 V84"/>' +
          '<circle class="ink" cx="44" cy="104" r="6"/><circle class="ink" cx="76" cy="104" r="6"/>' +
          '<path class="ink" d="M44 104 H50 M76 104 H70"/>';
      case 6: /* 연인 - 해와 달이 잇는 마음 */
        return tcSun(32, 40, 11, 10) + tcMoon(90, 40, 16) +
          '<path class="gold" d="M32 62 C44 84 76 84 88 62"/>' +
          '<path class="ink" d="M60 104 C48 94 42 86 46 78 C49 72 57 72 60 79 C63 72 71 72 74 78 C78 86 72 94 60 104 Z"/>' +
          '<path class="thin" d="M22 100 H44 M76 100 H98"/>';
      case 7: /* 전차 - 바퀴와 별 */
        return '<path class="gold" d="M60 16 V26"/>' +
          '<path class="goldf" d="' + tcStarPath(60, 22, 7, 3, 5) + '"/>' +
          '<circle class="ink" cx="60" cy="72" r="30"/><circle class="gold" cx="60" cy="72" r="20"/>' +
          '<path class="gold" d="' + tcRays(60, 72, 6, 28, 8, 1) + '"/>' +
          '<circle class="goldf" cx="60" cy="72" r="4"/>' +
          '<path class="ink" d="M14 72 H30 M90 72 H106 M60 104 V112"/>' +
          '<path class="thin" d="M34 108 H52 M68 108 H86"/>';
      case 8: /* 힘 - 무한대와 사자 갈기 */
        return '<path class="gold" d="M46 30 C46 20 60 20 60 30 C60 40 46 40 46 30 C46 20 60 20 60 30 C60 40 74 40 74 30 C74 20 60 20 60 30"/>' +
          '<circle class="wash" cx="60" cy="80" r="30"/>' +
          '<path class="gold" d="M60 46 C82 46 94 62 94 82 C94 100 78 112 60 112 C42 112 26 100 26 82 C26 62 38 46 60 46 Z"/>' +
          '<circle class="ink" cx="60" cy="80" r="13"/>' +
          '<circle class="inkf" cx="54" cy="77" r="1.6"/><circle class="inkf" cx="66" cy="77" r="1.6"/>' +
          '<path class="ink" d="M56 86 C58 90 62 90 64 86"/>';
      case 9: /* 은둔자 - 등불 */
        return '<path class="gold" d="M44 44 H76 M60 44 V92"/>' +
          '<path class="gold" d="M44 92 H76"/>' +
          '<path class="ink" d="M52 44 V30 M68 44 V30"/><path class="gold" d="M50 30 H70"/>' +
          '<path class="goldf" d="' + tcStarPath(60, 68, 11, 4.4, 6) + '"/>' +
          '<circle class="thin" cx="60" cy="68" r="17"/>' +
          '<path class="thin" d="M44 104 L52 96 M76 104 L68 96"/>' +
          '<circle class="goldf" cx="32" cy="44" r="1.6"/><circle class="goldf" cx="88" cy="44" r="1.6"/>';
      case 10: /* 운명의 수레바퀴 */
        return '<circle class="ink" cx="60" cy="66" r="38"/><circle class="gold" cx="60" cy="66" r="30"/>' +
          '<circle class="gold" cx="60" cy="66" r="10"/>' +
          '<path class="gold" d="' + tcRays(60, 66, 10, 30, 8, 1) + '"/>' +
          '<path class="ink" d="M60 18 V30 M60 102 V114 M22 66 H34 M86 66 H98"/>' +
          '<path class="goldf" d="' + tcStarPath(60, 20, 5, 2, 5) + '"/>' +
          '<circle class="inkf" cx="22" cy="66" r="2"/><circle class="inkf" cx="98" cy="66" r="2"/>';
      case 11: /* 정의 - 저울 */
        return '<path class="ink" d="M60 16 V104 M30 104 H90"/>' +
          '<path class="gold" d="M60 30 L26 40 M60 30 L94 40"/>' +
          '<path class="ink" d="M16 40 H36 M84 40 H104"/>' +
          '<path class="ink" d="M16 40 L10 56 H42 L36 40"/>' +
          '<path class="ink" d="M84 40 L78 56 H110 L104 40"/>' +
          '<path class="gold" d="M10 56 C16 62 36 62 42 56 M78 56 C84 62 104 62 110 56"/>' +
          '<path class="gold" d="M60 106 L66 114 H54 Z"/>';
      case 12: /* 매달린 사람 - 나무와 매달린 영 */
        return '<path class="ink" d="M24 18 H96 M60 18 V44"/>' +
          '<circle class="gold" cx="60" cy="56" r="11"/>' +
          '<path class="ink" d="M60 68 V90 M48 100 L60 98 L72 100 M40 88 C48 80 52 80 60 96 M80 88 C72 80 68 80 60 96"/>' +
          '<path class="gold" d="M40 88 C48 82 52 82 60 96 M80 88 C72 82 68 82 60 96"/>' +
          '<path class="thin" d="M20 106 H100"/>';
      case 13: /* 죽음 - 낫과 장미 */
        return '<path class="gold" d="M26 96 C36 46 66 24 96 22 C92 56 72 86 26 96 Z"/>' +
          '<path class="ink" d="M26 96 L66 56 M20 104 L30 94"/>' +
          '<path class="thin" d="M62 66 C64 54 76 48 86 52 C84 62 72 70 62 66 Z"/>' +
          '<circle class="wash" cx="78" cy="42" r="10"/>' +
          '<path class="ink" d="M40 106 H80"/>';
      case 14: /* 절제 - 두 잔 사이의 물줄기 */
        return tcCup(32, 40, 0.85) + tcCup(88, 92, 0.85) +
          '<path class="gold" d="M36 62 C48 70 68 74 84 76"/>' +
          '<path class="thin" d="M60 14 V22 M48 22 L52 32 M72 22 L68 32"/>' +
          '<path class="gold" d="' + tcStarPath(60, 56, 6, 2.4, 8) + '"/>' +
          '<path class="thin" d="M24 108 H96"/>';
      case 15: /* 악마 - 뿔과 사슬 */
        return '<path class="ink" d="M40 30 C38 18 50 14 56 24 M80 30 C82 18 70 14 64 24"/>' +
          '<circle class="wash" cx="60" cy="52" r="20"/>' +
          '<path class="ink" d="M44 52 C44 38 52 32 60 32 C68 32 76 38 76 52 C76 62 68 70 60 70 C52 70 44 62 44 52 Z"/>' +
          '<path class="inkf" d="M53 48 L46 44 L49 54 Z M67 48 L74 44 L71 54 Z"/>' +
          '<path class="ink" d="M53 60 H67 M56 60 V64 M64 60 V64"/>' +
          '<path class="gold" d="M60 72 V92 M42 92 C42 80 52 76 60 84 C68 76 78 80 78 92"/>' +
          '<circle class="ink" cx="42" cy="100" r="6"/><circle class="ink" cx="78" cy="100" r="6"/>' +
          '<path class="gold" d="M42 106 V114 M78 106 V114"/>';
      case 16: /* 탑 - 벼락 맞은 탑 */
        return '<path class="ink" d="M42 110 V44 H78 V110"/>' +
          '<path class="gold" d="M38 44 L60 26 L82 44"/>' +
          '<path class="ink" d="M52 110 V84 H68 V110 M52 62 H68"/>' +
          '<path class="goldf" d="M88 10 L72 38 L82 40 L70 62 L92 32 L82 30 Z"/>' +
          '<path class="gold" d="M28 58 L36 62 M84 66 L94 70 M34 76 L40 74"/>' +
          '<circle class="goldf" cx="34" cy="34" r="2"/><circle class="goldf" cx="92" cy="84" r="1.8"/>';
      case 17: /* 별 - 큰 별과 작은 별들 */
        return '<circle class="wash" cx="60" cy="58" r="30"/>' +
          '<path class="goldf" d="' + tcStarPath(60, 56, 24, 9, 8) + '"/>' +
          '<path class="thin" d="' + tcStarPath(60, 56, 12, 4.5, 8) + '"/>' +
          '<path class="goldf" d="' + tcStarPath(24, 26, 6, 2.4, 5) + '"/>' +
          '<path class="goldf" d="' + tcStarPath(96, 30, 6, 2.4, 5) + '"/>' +
          '<path class="goldf" d="' + tcStarPath(22, 84, 5, 2, 5) + '"/>' +
          '<path class="goldf" d="' + tcStarPath(98, 82, 5, 2, 5) + '"/>' +
          '<path class="thin" d="M30 108 C44 100 76 100 90 108"/>' +
          '<path class="gold" d="M60 86 V100"/>';
      case 18: /* 달 - 초승달과 물길 */
        return tcMoon(56, 40, 28) +
          '<path class="goldf" d="' + tcStarPath(88, 28, 6, 2.4, 5) + '"/>' +
          '<path class="goldf" d="' + tcStarPath(96, 48, 4, 1.6, 5) + '"/>' +
          '<path class="ink" d="M24 112 V86 H34 V112 M86 112 V86 H96 V112"/>' +
          '<path class="gold" d="M40 102 C48 96 56 106 64 100 C70 96 74 100 80 98"/>' +
          '<circle class="goldf" cx="44" cy="74" r="2"/><circle class="goldf" cx="72" cy="74" r="2"/>';
      case 19: /* 태양 - 해바라기 */
        return '<circle class="gold" cx="60" cy="62" r="24"/>' +
          '<path class="gold" d="' + tcRays(60, 62, 30, 44, 12, 1.4) + '"/>' +
          '<circle class="wash" cx="60" cy="62" r="20"/>' +
          '<path class="gold" d="' + tcRays(60, 62, 8, 22, 16, 1) + '"/>' +
          '<circle class="ink" cx="60" cy="62" r="8"/>' +
          '<path class="ink" d="M60 88 V112 M60 102 C50 98 44 94 40 86 M60 102 C70 98 76 94 80 86"/>';
      case 20: /* 심판 - 나팔과 깃발 */
        return '<path class="gold" d="M14 44 L70 66 L60 80 L10 56 Z"/>' +
          '<path class="wash" d="M70 66 L110 40 L112 62 L60 80 Z"/>' +
          '<path class="ink" d="M70 66 L110 40 L112 62 L60 80 Z"/>' +
          '<path class="gold" d="' + tcRays(20, 40, 8, 22, 5, 1) + '"/>' +
          '<path class="thin" d="M34 96 H86 M34 106 H72"/>';
      case 21: /* 세계 - 월계관과 별 */
        return '<ellipse class="ink" cx="60" cy="64" rx="24" ry="34"/>' +
          '<ellipse class="gold" cx="60" cy="64" rx="19" ry="29"/>' +
          '<path class="goldf" d="' + tcStarPath(60, 64, 10, 4, 5) + '"/>' +
          '<path class="gold" d="M26 24 C30 38 34 50 36 60 M94 24 C90 38 86 50 84 60 M26 104 C30 90 34 78 36 68 M94 104 C90 90 86 78 84 68"/>' +
          '<circle class="goldf" cx="20" cy="18" r="2.4"/><circle class="goldf" cx="100" cy="18" r="2.4"/>' +
          '<circle class="goldf" cx="20" cy="110" r="2.4"/><circle class="goldf" cx="100" cy="110" r="2.4"/>';
    }
    return '';
  }

  function tarotBackSvg() {
    var s = '<svg class="tc-back" viewBox="0 0 196 312" preserveAspectRatio="none" aria-hidden="true">';
    s += '<defs><pattern id="tcLat" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<path class="bdim" d="M9 1 L17 9 L9 17 L1 9 Z"/><circle cx="9" cy="9" r="1.3" class="bfill"/></pattern>' +
      '<radialGradient id="tcOn" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#1d2a63"/><stop offset="100%" stop-color="#0e1634"/></radialGradient></defs>';
    s += '<rect x="6" y="6" width="184" height="300" rx="7" class="bgold"/>';
    s += '<rect x="11" y="11" width="174" height="290" rx="5" class="bdim"/>';
    s += '<rect x="14" y="14" width="168" height="284" rx="4" fill="url(#tcLat)" opacity=".6"/>';
    s += '<rect x="14" y="14" width="168" height="284" rx="4" fill="none" class="bdim"/>';
    s += '<ellipse cx="98" cy="156" rx="58" ry="86" fill="url(#tcOn)" class="bgold"/>';
    s += '<ellipse cx="98" cy="156" rx="52" ry="80" class="bdim"/>';
    s += '<path class="bgold" d="M112 122 A34 34 0 1 0 112 190 A27 27 0 1 1 112 122 Z"/>';
    s += '<path class="bfill" d="' + tcStarPath(100, 156, 20, 7.5, 8) + '"/>';
    s += '<circle class="bgold" cx="98" cy="156" r="41"/>';
    s += '<path class="bdim" d="' + tcRays(98, 156, 46, 50, 24, 1) + '"/>';
    s += '<path class="bgold" d="' + tcStarPath(28, 28, 6, 2.4, 4) + '"/>';
    s += '<path class="bgold" d="' + tcStarPath(168, 28, 6, 2.4, 4) + '"/>';
    s += '<path class="bgold" d="' + tcStarPath(28, 284, 6, 2.4, 4) + '"/>';
    s += '<path class="bgold" d="' + tcStarPath(168, 284, 6, 2.4, 4) + '"/>';
    s += '<path class="bdim" d="M98 20 V28 M98 284 V292 M20 156 H28 M168 156 H176"/>';
    s += '</svg>';
    return s;
  }

  function tarotBurstHtml() {
    var s = '<span class="tarot-burst"><b></b><b></b>';
    for (var k = 0; k < 16; k++) {
      s += '<i style="--a:' + (k * 22.5) + 'deg;animation-delay:' + ((k % 4) * 0.05) + 's"></i>';
    }
    return s + '</span>';
  }

  function tarotCardHtml(idx, o) {
    var t = TAROT[idx];
    var cls = 'tarot-card' + (o && o.show ? ' show' : '');
    var tag = (o && (o.button || o.replay)) ? 'button' : 'div';
    var attrs = o && o.button ? ' id="drawBtn" aria-label="카드 뽑기"' : (o && o.replay ? ' id="tarot-replay" type="button" aria-label="카드 다시 돌리기"' : '');
    var s = '<div class="tarot-hold"><' + tag + attrs + ' class="' + cls + '">';
    var nn = (idx < 10 ? '0' : '') + idx;
    s += '<div class="face back">' + tarotBackSvg() + '</div>';
    s += '<div class="face front"><span class="tc-frame"></span>' +
      (o && o.show
        ? '<div class="tc-illo">' +
            '<img class="tc-img" src="tarot/' + nn + '.jpg" alt="' + t.n + ' 타로 카드 그림" draggable="false"' +
              ' onload="this.parentNode.classList.add(\'loaded\')"' +
              ' onerror="this.parentNode.style.display=\'none\'">' +
            '<div class="tc-numtop">' + TAROT_ROMAN[idx] + '</div>' +
            '<div class="tc-cap"><div class="tc-title">' + t.n + '</div><div class="tc-key">' + t.k + '</div></div>' +
          '</div>' +
          '<div class="tc-body"><div class="tc-num">' + TAROT_ROMAN[idx] + '</div>' +
          '<div class="tc-art"><svg class="tc-svg" viewBox="0 0 120 120" aria-hidden="true">' + tarotArt(idx) + '</svg></div>' +
          '<div><div class="tc-rule"></div><div class="tc-title">' + t.n + '</div><div class="tc-key">' + t.k + '</div></div></div>'
        : '<div class="tc-body"><div class="tc-num">?</div><div class="tc-art"><svg class="tc-svg" viewBox="0 0 120 120" aria-hidden="true">' +
          '<path class="gold" d="' + tcStarPath(60, 60, 34, 8, 4) + '"/><circle class="gold" cx="60" cy="60" r="40"/>' +
          '<path class="thin" d="' + tcRays(60, 60, 46, 52, 8, 1) + '"/></svg></div>' +
          '<div><div class="tc-rule"></div><div class="tc-title">오늘의 카드</div><div class="tc-key">TAP</div></div></div>');
    s += '</div></' + tag + '></div>';
    return s;
  }

  /* ---------- 생년월일 ---------- */
  var P = { name: '', birth: '', hour: '', cal: 's', lunar: '', leap: false };
  var calState = { s: 's', g: 's' };
  var leapState = { s: false, g: false };
  var my = null;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }

  function loadProfile() {
    P.name = get('saju.name') || '';
    P.birth = get('saju.birth') || '';
    P.hour = get('saju.hour') || '';
    P.cal = get('saju.cal') === 'l' ? 'l' : 's';
    P.lunar = get('saju.lunar') || '';
    P.leap = get('saju.leap') === '1';
    if (P.birth) {
      var b = P.birth.split('-');
      var hh = P.hour === '' ? null : parseInt(P.hour.split(':')[0], 10);
      my = pillars(parseInt(b[0], 10), parseInt(b[1], 10), parseInt(b[2], 10), hh);
    }
  }

  /* ---------- 오늘 ---------- */
  function todayInfo() {
    var y = TODAY.getFullYear(), m = TODAY.getMonth() + 1, d = TODAY.getDate();
    return { y: y, m: m, d: d, p: pillars(y, m, d, 12) };
  }

  function branchRel(a, b) {
    var sum = [0, 1], pairs = [[2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
    for (var i = 0; i < pairs.length; i++) {
      if ((a === pairs[i][0] && b === pairs[i][1]) || (a === pairs[i][1] && b === pairs[i][0])) return 8;
    }
    if (Math.abs(a - b) === 6) return -9;
    var three = [[8, 0, 4], [2, 6, 10], [11, 3, 7], [5, 9, 1]];
    for (var j = 0; j < three.length; j++) {
      if (three[j].indexOf(a) > -1 && three[j].indexOf(b) > -1) return 5;
    }
    return sum ? 0 : 0;
  }

  function band(s) { return s >= 68 ? 'good' : (s >= 45 ? 'mid' : 'low'); }

  /* ---------- 띠 운세 (12지) ---------- */
  var ZODIAC_EMOJI = ['🐭', '🐮', '🐯', '🐰', '🐲', '🐍', '🐴', '🐑', '🐵', '🐔', '🐶', '🐷'];
  var ZODIAC_EN = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'sheep', 'monkey', 'rooster', 'dog', 'pig'];
  var ZODIAC_ONE = [
    '눈치가 빠르고 챙길 것을 잘 챙기는 똑똑한 쪽이에요.',
    '묵묵히 제 일을 해내는 우직함이 가장 큰 힘이에요.',
    '겁 없이 앞장서는 배짱과 카리스마가 있어요.',
    '말랑하고 다정해서 곁에 두면 마음이 놓이는 쪽이에요.',
    '꿈이 크고 남다른 기운으로 사람들의 시선을 끌어요.',
    '속을 잘 드러내지 않지만 한번 정하면 깊이 파고들어요.',
    '어디든 달려가고 싶은 자유로운 기질의 소유자예요.',
    '온화하고 배려심 깊어 함께 있으면 마음이 편해져요.',
    '재치와 아이디어가 넘쳐 어디서든 분위기를 살려요.',
    '부지런하고 꼼꼼해 맡은 일은 끝까지 해내요.',
    '의리와 충직함의 대명사, 한번 마음을 주면 끝까지 가요.',
    '넉넉하고 복을 부르는 기운이 있어요. 먹고 웃는 일에 잘해요.'
  ];
  /* 띠 궁합: 육합(짝) · 삼합(한 패) · 충(부딪히는 띠 = (i+6)%12) */
  var ZODIAC_HEP = { 0: 1, 1: 0, 2: 11, 11: 2, 3: 10, 10: 3, 4: 9, 9: 4, 5: 8, 8: 5, 6: 7, 7: 6 };
  var ZODIAC_TRI = [[8, 0, 4], [2, 6, 10], [5, 9, 1], [11, 3, 7]];
  var ZODIAC_SAY = {
    good: [
      '누가 봐도 기분 좋은 일이 하나쯤 생겨요. 나서는 쪽이 이득이에요.',
      '흐름이 내 편이에요. 미뤄 둔 이야기를 꺼내 보기 좋은 날이에요.',
      '웃는 얼굴이 복을 불러요. 먼저 인사하면 좋은 기회가 따라와요.',
      '하고 싶던 일을 하나는 꼭 해 보세요. 오늘 나서면 잘 풀려요.'
    ],
    mid: [
      '무난하게 흘러가는 하루예요. 평소보다 반 박자만 천천히 가면 좋아요.',
      '작은 일에 마음이 흔들릴 수 있어요. 한 번 쉬었다가 말해 보세요.',
      '계획대로 되는 날은 아니어도 나쁘지 않아요. 즐겁게 때워 보세요.',
      '기대를 살짝 낮추면 오히려 기분 좋은 일이 찾아와요.',
      '나보다 편한 사람과 한 끼 나누면 기운이 차올라요.'
    ],
    low: [
      '기운이 살짝 처지는 날이에요. 큰 결정은 내일로 미뤄 두세요.',
      '말 한마디에 오해가 생기기 쉬워요. 한 번 더 확인하고 보내세요.',
      '지갑을 조금만 닫아 두세요. 꼭 필요한 것만 사는 게 좋아요.',
      '피곤이 겹치기 쉬워요. 오늘은 일찍 쉬는 게 제일의 운이에요.'
    ]
  };
  var zodiacPick = null;   /* 생년월일이 없을 때 직접 고른 띠 */

  function zodiacOfYear(y) { return ((y - 4) % 12 + 12) % 12; }
  function zodiacBest(i) {
    var out = [ZODIAC_HEP[i]], k, j;
    for (k = 0; k < ZODIAC_TRI.length; k++) if (ZODIAC_TRI[k].indexOf(i) >= 0) {
      for (j = 0; j < 3; j++) if (ZODIAC_TRI[k][j] !== i && out.indexOf(ZODIAC_TRI[k][j]) < 0) out.push(ZODIAC_TRI[k][j]);
    }
    return out;
  }
  function zodiacDay(i) {
    var d = jdn(TODAY.getFullYear(), TODAY.getMonth() + 1, TODAY.getDate());
    var r = rng((i + 1) * 7919 + d * 131 + 2026);
    var score = Math.round(44 + Math.floor(r() * 53)) / 10;   /* 4.4 ~ 9.6 */
    return { score: score, say: pick(ZODIAC_SAY[band(score * 10)], r) };
  }
  function zodiacArt(i, sz) {
    return '<span class="zt-fig zt-' + (sz || 'sm') + '"><span class="zt-fb" aria-hidden="true">' + ZODIAC_EMOJI[i] + '</span>' +
      '<img src="zodiac/' + ZODIAC_EN[i] + '.png" alt="' + ZODIAC[i] + ' 띠 동물 그림" loading="lazy" onerror="this.style.display=\'none\'"></span>';
  }

  function renderZodiac() {
    var html = '<section class="panel zt" id="zt"><p class="panel-k">🪄 오늘의 띠 운세</p>';
    var zi = null, ytxt = '';
    if (my && P.birth) {
      var yy = parseInt(P.birth.split('-')[0], 10);
      if (!isNaN(yy)) { zi = zodiacOfYear(yy); ytxt = yy + '년생 · ' + ZODIAC[zi] + '의 해'; }
    } else if (zodiacPick !== null) { zi = zodiacPick; ytxt = '직접 고른 띠로 보는 중'; }

    if (zi === null) {
      html += '<p class="panel-t">태어난 해를 고르면 오늘의 띠 운세를 볼 수 있어요.</p><div class="zt-pick">';
      for (var k = 0; k < 12; k++) html += '<button type="button" class="zt-pk" data-zt="' + k + '">' + zodiacArt(k, 'sm') + '<span>' + ZODIAC[k] + '</span></button>';
      return html + '</div><p class="zt-note">생년월일을 넣으면 내 띠가 저절로 보여요.</p></section>';
    }

    var d = zodiacDay(zi), lv = scLvl(d.score, 10), filled = Math.round(d.score / 2), segs = '', s;
    for (s = 0; s < 5; s++) segs += '<i class="' + (s < filled ? 'on' : '') + '"></i>';
    var best = zodiacBest(zi), chips = '', b;
    for (b = 0; b < best.length; b++) chips += '<span class="zt-chip">' + zodiacArt(best[b], 'xs') + ZODIAC[best[b]] + '</span>';
    var care = (zi + 6) % 12;

    html += '<div class="zt-head">' + zodiacArt(zi, 'lg') +
      '<div class="zt-id"><p class="zt-name">' + ZODIAC[zi] + '띠</p>' +
      '<p class="zt-nature">' + ZODIAC_ONE[zi] + '</p>' +
      (ytxt ? '<p class="zt-year">' + ytxt + '</p>' : '') + '</div></div>';
    html += '<div class="zt-score"><div class="row ' + lv + '"><span class="row-l">오늘 점수</span><span class="bar ' + lv + '">' + segs + '</span><span class="row-n">' + d.score.toFixed(1) + '</span></div></div>';
    html += '<p class="zt-say"><span class="zt-say-k">오늘의 한마디</span>' + d.say + '</p>';
    html += '<div class="zt-row">' +
      '<div class="zt-match"><p class="zt-mk">잘 맞는 띠</p><div class="zt-chips">' + chips + '</div></div>' +
      '<div class="zt-match"><p class="zt-mk">조심할 띠</p><div class="zt-chips"><span class="zt-chip">' + zodiacArt(care, 'xs') + ZODIAC[care] + '</span></div></div>' +
      '</div>';
    html += '<p class="zt-note">설 전에 태어난 분은 전년 띠로 보는 게 전통이에요 · 띠 운세는 재미용 풀이예요</p>';
    return html + '</section>';
  }

  function renderToday() {
    var t = todayInfo();
    var p = t.p;
    var dateStr = t.m + '월 ' + t.d + '일 ' + ['일', '월', '화', '수', '목', '금', '토'][TODAY.getDay()] + '요일';
    var iljin = STEM[p.d.s] + BR[p.d.b];
    var tone = my ? tenGod(my.d.s, STEM_EL[p.d.s], p.d.s) : null;
    var seed = (my ? my.di : 7) * 977 + jdn(t.y, t.m, t.d);
    var r = rng(seed);
    var br = my ? branchRel(my.d.b, p.d.b) : 0;
    function score(base) {
      var v = base + Math.floor(r() * 26) + br;
      return Math.max(22, Math.min(96, v));
    }
    var scores = {
      all: score(52 + (tone ? 4 : 0)),
      love: score(50), money: score(50), health: score(50), work: score(50)
    };
    var color = pick(COLORS, r), item = pick(ITEMS, r), luckHour = pick(HOURS, r);
    var num = 1 + Math.floor(r() * 9);

    function bar(label, s) {
      var segs = '', lv = scLvl(s, 100);
      var filled = Math.round(s / 20);
      for (var i = 0; i < 5; i++) segs += '<i class="' + (i < filled ? 'on' : '') + '"></i>';
      return '<div class="row ' + lv + '"><span class="row-l">' + label + '</span><span class="bar ' + lv + '">' + segs +
        '</span><span class="row-n">' + s + '</span></div>';
    }

    var html = '';
    html += '<div class="hero">';
    html += '<p class="kicker">' + dateStr + ' · ' + iljin + '일</p>';
    html += '<h1 class="script">' + (P.name ? esc(P.name) + '님의 오늘' : '오늘의 기운') + '</h1>';
    if (tone) html += '<p class="tag">' + tone + '의 날</p>';
    html += '<div class="score-big"><b class="' + scLvl(scores.all, 100) + '">' + scores.all + '</b><span>점</span></div>';
    html += '</div>';

    if (tone) {
      html += '<section class="panel tone"><p class="panel-k">🌙 오늘의 기운</p><p class="panel-t">' + TONE[tone] + '</p></section>';
    }

    html += '<section class="panel"><p class="panel-k">✨ 운세 자세히</p>' +
      bar('💗 애정', scores.love) + bar('💰 금전'.replace('전','전'), scores.money) + bar('🌿 건강', scores.health) + bar('💼 일', scores.work) + '</section>';

    html += '<section class="panel"><p class="panel-k">📖 네 가지 이야기</p>' +
      line('💗', LINES.love[band(scores.love)], r) +
      line('🪙', LINES.money[band(scores.money)], r) +
      line('🌿', LINES.health[band(scores.health)], r) +
      line('🖇', LINES.work[band(scores.work)], r) + '</section>';

    html += '<section class="luck">' +
      '<div class="luck-i"><span class="luck-ic" aria-hidden="true">🎨</span><span class="luck-k">행운의 색</span><span class="luck-v"><i class="sw" style="background:' + color.c + '"></i>' + color.n + '</span></div>' +
      '<div class="luck-i"><span class="luck-ic" aria-hidden="true">🧸</span><span class="luck-k">행운의 물건</span><span class="luck-v">' + item + '</span></div>' +
      '<div class="luck-i"><span class="luck-ic" aria-hidden="true">🔢</span><span class="luck-k">행운의 숫자</span><span class="luck-v">' + num + '</span></div>' +
      '<div class="luck-i"><span class="luck-ic" aria-hidden="true">⏰</span><span class="luck-k">좋은 시간</span><span class="luck-v">' + luckHour + '</span></div>' +
      '</section>';

    html += renderZodiac();

    var tipText = pick(TIP, r);
    html += '<section class="panel tip"><p class="panel-k">🍀 오늘의 한마디</p><p class="panel-t script-s">' + tipText + '</p></section>';
    todayShareText = '오늘의 기운 ' + scores.all + '점' + (tone ? ' · ' + tone + '의 날' : '') + '\n' + tipText;
    html += '<button type="button" class="palm-book" id="today-share">오늘 운세 친구에게 보내기</button>';
    if (my) html += '<p class="td-link-wrap"><button type="button" class="td-link" id="redo-me-today">✏️ 사주 다시 입력하기</button></p>';
    html += '<p class="foot">양력·절기 기준으로 계산한 재미용 풀이예요<br>입력한 생년월일은 이 폰에만 저장돼요<br>폰의 공유 버튼에서 홈 화면에 추가하면 앱처럼 열려요</p>';

    return html;
  }

  var todayShareText = '';
  var SHARE_URL = 'https://durisoe-rgb.github.io/alice-saju/';

  function fallbackCopy(t) {
    try {
      var ta = document.createElement('textarea');
      ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      toast('복사했어요');
    } catch (e) { toast('복사가 안 돼요'); }
  }

  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(function () { toast('복사했어요'); }, function () { fallbackCopy(t); });
    } else fallbackCopy(t);
  }

  function shareOrCopy(text) {
    var full = text + '\n' + SHARE_URL;
    if (navigator.share) {
      var pr = null;
      try { pr = navigator.share({ title: '앨리스 사주 — 오늘의 기운', text: text, url: SHARE_URL }); } catch (e) { pr = null; }
      if (pr && pr.then) {
        pr.then(function () { toast('공유했어요'); }, function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(full);
        });
        return;
      }
    }
    copyText(full);
  }

  function bindToday() {
    var b = document.getElementById('today-share');
    if (b) b.addEventListener('click', function () { shareOrCopy(todayShareText); });
    var rm2 = document.getElementById('redo-me-today');
    if (rm2) rm2.addEventListener('click', redoSaju);
    var zt = document.getElementById('zt');
    if (zt) zt.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== zt && !(t.getAttribute && t.getAttribute('data-zt'))) t = t.parentNode;
      if (!t || t === zt) return;
      var k = parseInt(t.getAttribute('data-zt'), 10);
      if (isNaN(k)) return;
      zodiacPick = k;
      show('today');
    });
  }

  function line(mark, texts, r) {
    var t = texts[Math.floor(r() * texts.length) % texts.length];
    return '<p class="line"><span class="mark">' + mark + '</span><span>' + t + '</span></p>';
  }

  /* ---------- 타로 ---------- */
  var tarotState = { date: '', idx: -1 };
  var TAROT_SPIN_MS = 1700; /* 카드가 빙글빙글 돌았다가 멈추기까지 (index.html tarotSpin 길이와 같게) */

  var tarotRedo = false;   /* 오늘 카드를 이미 뽑은 뒤 '다시 뽑기'로 카드 더미를 다시 연 상태 */

  /* 카드 더미(수집장): 타로 카드 뒷면 9장을 부채꼴로 펼쳐 보여 준다 */
  function tarotDeckHtml() {
    var n = 9, half = (n - 1) / 2, out = '<div class="tarot-deck" aria-hidden="true">';
    for (var i = 0; i < n; i++) {
      var k = i - half;
      var r = (k * 8).toFixed(1), y = Math.round(Math.abs(k) * Math.abs(k) * 1.7), z = 10 - Math.round(Math.abs(k));
      out += '<div class="td-card" style="--r:' + r + 'deg;--y:' + y + 'px;z-index:' + z + ';animation-delay:' + (i * 0.05).toFixed(2) + 's">' +
        '<div class="face back">' + tarotBackSvg() + '</div></div>';
    }
    return out + '</div>';
  }

  function renderTarot() {
    var key = 'tarot.' + TODAY.getFullYear() + '-' + (TODAY.getMonth() + 1) + '-' + TODAY.getDate();
    var saved = get(key);
    var drawn = saved !== null && saved !== undefined;

    var html = '<div class="hero"><p class="kicker">하루 한 장</p><h1 class="script">오늘의 타로</h1>' +
      '<p class="sub">마음속으로 질문을 하나 정하고 카드 더미에서 한 장을 뽑아 보세요</p></div>';

    if (drawn && !tarotRedo) {
      var idx = parseInt(saved, 10);
      var t = TAROT[idx];
      html += '<div class="tarot-wrap drawn"><span class="halo"></span>' + tarotBurstHtml() + tarotDeckHtml() + tarotCardHtml(idx, { show: true, replay: true }) + '</div>';
      html += '<section class="panel"><p class="panel-k">🔮 오늘의 메시지</p><p class="panel-t">' + t.t + '</p></section>';
      html += '<p class="td-link-wrap"><button type="button" class="td-link" id="tarot-redo">🎴 다시 뽑아 보기</button></p>';
      html += '<button type="button" class="palm-book" id="tarot-share">오늘의 카드 친구에게 보내기</button>';
      html += '<p class="foot">오늘의 카드는 이미 뽑았어요. 내일 다시 만나요<br>앞면 카드를 누르면 다시 돌아가고, 다시 뽑아 보기로 카드 더미를 열 수 있어요</p>';
    } else {
      if (drawn) html += '<p class="foot" style="margin:0 0 8px">오늘 뽑은 카드를 다시 열어요</p>';
      html += '<div class="tarot-wrap deck"><span class="halo"></span>' + tarotBurstHtml() + tarotDeckHtml() + tarotCardHtml(0, { show: false }) +
        '<button type="button" class="td-ask" id="drawBtn" aria-label="카드를 뽑아 주세요"><span class="td-ask-s" aria-hidden="true">✦</span>카드를 뽑아 주세요<span class="td-ask-s td-ask-s2" aria-hidden="true">✦</span></button>' +
        '</div>';
      html += drawn ? '<p class="td-link-wrap"><button type="button" class="td-link" id="tarot-cancel">← 뽑아 둔 카드 보기</button></p>'
        : '<p class="foot">카드 위의 글씨를 톡 누르면 오늘의 카드가 뽑혀요</p>';
    }
    return html;
  }

  function bindTarot() {
    var sh = document.getElementById('tarot-share');
    if (sh) sh.addEventListener('click', function () {
      var k = 'tarot.' + TODAY.getFullYear() + '-' + (TODAY.getMonth() + 1) + '-' + TODAY.getDate();
      var tt = TAROT[parseInt(get(k), 10)];
      if (tt) shareOrCopy('오늘의 타로 · ' + tt.n + ' (' + tt.k + ')\n' + tt.t);
    });
    /* 카드를 빙글빙글 돌려 앞면에서 멈춘다 (회전은 CSS tarotSpin). 여러 번 눌러도 매번 다시 돈다. */
    function spinCard(card, wrap, windup) {
      if (!card) return;
      if (wrap) wrap.classList.add('drawing');
      setTimeout(function () {
        card.classList.remove('spin', 'show');
        void card.offsetWidth;                 /* 클래스 재적용 시 애니메이션을 처음부터 다시 */
        card.classList.add('spin');
        if (wrap) wrap.classList.add('spinning');
      }, windup || 0);
      setTimeout(function () {
        if (wrap) { wrap.classList.remove('spinning'); wrap.classList.add('revealed'); }
      }, (windup || 0) + TAROT_SPIN_MS);
    }
    /* 카드 더미에서 한 장 뽑기: 오늘의 카드는 날짜+내 기둥으로 정해지므로 하루 동안 같은 카드.
       카드 위 '카드를 뽑아 주세요' 문구를 톡 누르거나, 카드 판 아무 곳이나 누르면 바로 뽑힌다. */
    var drawBusy = false;
    function doDraw() {
      if (drawBusy) return;
      drawBusy = true;
      var key = 'tarot.' + TODAY.getFullYear() + '-' + (TODAY.getMonth() + 1) + '-' + TODAY.getDate();
      var total = jdn(TODAY.getFullYear(), TODAY.getMonth() + 1, TODAY.getDate()) + (my ? my.di : 11);
      var idx = total % 22;
      var savedNow = get(key);
      if (savedNow === null || savedNow === undefined || savedNow === '') set(key, String(idx));   /* 이미 뽑은 카드는 그대로 둔다 */
      var wrap = document.querySelector('.tarot-wrap');
      var card = wrap ? wrap.querySelector('.tarot-card') : null;
      if (wrap) wrap.classList.add('picking');
      spinCard(card, wrap, 240);
      setTimeout(function () { tarotRedo = false; show('tarot'); }, 240 + TAROT_SPIN_MS + 1500);
    }
    var btn = document.getElementById('drawBtn');
    if (btn) btn.addEventListener('click', function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      if (btn.getAttribute('data-busy')) return;
      btn.setAttribute('data-busy', '1');
      doDraw();
    });
    var deckWrap = document.querySelector('.tarot-wrap.deck');
    if (deckWrap) deckWrap.addEventListener('click', function () { doDraw(); });
    var redo = document.getElementById('tarot-redo');
    if (redo) redo.addEventListener('click', function () { tarotRedo = true; show('tarot'); });
    var cancel = document.getElementById('tarot-cancel');
    if (cancel) cancel.addEventListener('click', function () { tarotRedo = false; show('tarot'); });
    /* 이미 뽑은 앞면 카드를 눌러도 매번 다시 빙글빙글 돌아 해석을 보여 준다 */
    var rp = document.getElementById('tarot-replay');
    if (rp) rp.addEventListener('click', function () {
      if (rp.getAttribute('data-busy')) return;
      rp.setAttribute('data-busy', '1');
      spinCard(rp, document.querySelector('.tarot-wrap'), 120);
      setTimeout(function () { rp.removeAttribute('data-busy'); }, 120 + TAROT_SPIN_MS);
    });
  }

  /* ---------- 행운의 번호 로또 ---------- */
  var lottoState = { nums: null, bonus: null, scores: null, fresh: false };

  function lottoWeights() {
    if (!my) return null;
    var cnt = [0, 0, 0, 0, 0];
    var all = [my.y, my.m, my.d];
    if (my.h) all.push(my.h);
    all.forEach(function (p) { cnt[STEM_EL[p.s]]++; cnt[BR_EL[p.b]]++; });
    var max = Math.max.apply(null, cnt);
    return { cnt: cnt, max: max, me: STEM_EL[my.d.s] };
  }

  function lottoEl(n) { return Math.floor(((n - 1) % 10) / 2); }

  function lottoScore(n, w) {
    var el = lottoEl(n);
    var need = (w.max - w.cnt[el]) / Math.max(1, w.max);
    var sup = (el === w.me || el === (w.me + 4) % 5) ? 1 : 0;
    var r = rng(n * 97 + w.me * 31 + w.cnt[el] * 7 + w.max);
    var s = 5.2 + need * 2.2 + sup * 1.6 + (r() - 0.5) * 0.7;
    return Math.max(2.5, Math.min(9.9, Math.round(s * 10) / 10));
  }

  function lottoPick(w) {
    var pool = [], scores = {}, n;
    for (n = 1; n <= 45; n++) { pool.push(n); scores[n] = lottoScore(n, w); }
    function one() {
      var sum = 0, i, t, acc = 0;
      for (i = 0; i < pool.length; i++) sum += Math.pow(scores[pool[i]], 3);
      t = Math.random() * sum;
      for (i = 0; i < pool.length; i++) {
        acc += Math.pow(scores[pool[i]], 3);
        if (t <= acc) return pool.splice(i, 1)[0];
      }
      return pool.pop();
    }
    var nums = [];
    for (var k = 0; k < 6; k++) nums.push(one());
    nums.sort(function (a, b) { return a - b; });
    var bonus = one();
    return { nums: nums, bonus: bonus, scores: scores };
  }

  /* popIdx(0~6)를 넘기면 그 순번만큼 늦게 톡 튀어나오는 연출(CSS 애니메이션) */
  function lottoBallHTML(n, s, isBonus, popIdx) {
    var el = lottoEl(n), pop = typeof popIdx === 'number';
    return '<div class="lwrap' + (pop ? ' pop' : '') + '"' + (pop ? ' style="animation-delay:' + (popIdx * 0.17).toFixed(2) + 's"' : '') + '>' +
      '<span class="lball' + (isBonus ? ' bonus' : '') + '" style="--c:' + EL_COLOR[el] + '">' + n + '</span>' +
      '<span class="lsc">' + EL[el] + ' ' + s.toFixed(1) + '</span></div>';
  }
  function lottoBlankHTML(isBonus) {
    return '<div class="lwrap"><span class="lball blank' + (isBonus ? ' bonus' : '') + '">?</span></div>';
  }
  function lottoKey() {
    return 'lotto.' + TODAY.getFullYear() + '-' + (TODAY.getMonth() + 1) + '-' + TODAY.getDate();
  }
  /* 오늘 이미 뽑아 저장해 둔 번호가 있으면 불러온다 (하루 동안 같은 번호) */
  function lottoSaved(w) {
    var raw = get(lottoKey());
    if (!raw) return null;
    try {
      var o = JSON.parse(raw);
      if (o && o.n && o.n.length === 6 && o.b) {
        var sc = {}, n;
        for (n = 1; n <= 45; n++) sc[n] = lottoScore(n, w);
        return { nums: o.n, bonus: o.b, scores: sc };
      }
    } catch (e) { }
    return null;
  }
  function lottoSave(d) {
    set(lottoKey(), JSON.stringify({ n: d.nums, b: d.bonus }));
  }

  function renderLotto() {
    var html = '<div class="hero"><p class="kicker">사주에 맞춘 여섯 숫자</p><h1 class="script">행운의 번호</h1>' +
      '<p class="sub">내 사주와 잘 맞는 점수가 높은 번호가 더 자주 뽑혀요</p></div>';
    var w = lottoWeights();
    if (!w) {
      return html + '<section class="panel"><p class="panel-t">내 사주를 먼저 등록하면 사주에 맞춘 번호를 뽑아 드려요.</p>' +
        '<button type="button" class="palm-book" id="lotto-setup">내 사주 등록하기</button></section>';
    }
    if (!lottoState.nums) {
      var sv = lottoSaved(w);
      if (sv) { lottoState.nums = sv.nums; lottoState.bonus = sv.bonus; lottoState.scores = sv.scores; }
    }
    var fresh = lottoState.fresh;
    lottoState.fresh = false;

    /* 아직 뽑지 않았을 때: 번호는 ?로 가려 두고 뽑기 버튼을 보여 준다 (타로 카드 더미처럼) */
    if (!lottoState.nums) {
      var blanks = '';
      for (var k = 0; k < 6; k++) blanks += lottoBlankHTML(false);
      html += '<section class="panel tone lotto-stage" id="lotto-stage" style="text-align:center">' +
        '<p class="panel-k">🎲 오늘의 행운 번호</p>' +
        '<div class="lballs">' + blanks + '<span class="lplus">+</span>' + lottoBlankHTML(true) + '</div>' +
        '<p class="lotto-prompt">✦ 번호를 뽑아 주세요 ✦</p>' +
        '</section>' +
        '<button type="button" class="palm-book" id="lotto-draw">🎲 로또 번호 뽑기</button>' +
        '<p class="foot">버튼을 누르면 내 사주에 맞춘 번호가 하나씩 나와요</p>';
      return html;
    }

    var sc = lottoState.scores, sum = 0, balls = '', i;
    for (i = 0; i < lottoState.nums.length; i++) {
      sum += sc[lottoState.nums[i]];
      balls += lottoBallHTML(lottoState.nums[i], sc[lottoState.nums[i]], false, fresh ? i : null);
    }
    var avg = Math.round(sum / lottoState.nums.length * 10) / 10;
    html += '<section class="panel tone" style="text-align:center">' +
      '<p class="panel-k">🎲 오늘 뽑은 번호</p>' +
      '<div class="lballs">' + balls + '<span class="lplus">+</span>' +
      lottoBallHTML(lottoState.bonus, sc[lottoState.bonus], true, fresh ? 6 : null) + '</div>' +
      '<p class="panel-t" style="margin-top:12px">번호 평균 사주 점수 <b style="color:var(--gold)">' + avg.toFixed(1) + ' </b>/ 10</p></section>';
    html += '<button type="button" class="palm-book" id="lotto-draw">번호 다시 뽑기</button>';
    html += '<button type="button" class="palm-book" id="lotto-copy">이 번호 복사하기</button>';

    var ranked = [];
    for (var n = 1; n <= 45; n++) ranked.push([n, sc[n]]);
    ranked.sort(function (a, b) { return b[1] - a[1]; });
    var top = '';
    for (var j = 0; j < 8; j++) {
      var nn = ranked[j][0], el = lottoEl(nn);
      top += '<div class="lrank-i"><span class="lball sm" style="--c:' + EL_COLOR[el] + '">' + nn + '</span>' +
        '<span class="lrank-s">' + ranked[j][1].toFixed(1) + '</span></div>';
    }
    html += '<section class="panel"><p class="panel-k">🍀 내 사주와 잘 맞는 번호 TOP 8</p>' +
      '<div class="lrank">' + top + '</div>' +
      '<p class="panel-t" style="margin-top:12px;font-size:13px;color:var(--muted)">번호마다 사주에 필요한 기운을 보태 주는지로 점수를 매겼어요. 점수가 높을수록 더 자주 뽑혀요.</p></section>';
    html += '<p class="foot">재미로 보는 번호예요. 로또는 행운이 함께해야 하는 거 아시죠?</p>';
    return html;
  }

  function bindLotto() {
    var cp = document.getElementById('lotto-copy');
    if (cp) cp.addEventListener('click', function () {
      if (!lottoState.nums) return;
      copyText('행운의 번호 ' + lottoState.nums.join(', ') + ' + ' + lottoState.bonus + ' (앨리스 사주)');
    });
    function draw() {
      var w = lottoWeights();
      if (!w) return;
      var d = lottoPick(w);
      lottoState.nums = d.nums; lottoState.bonus = d.bonus; lottoState.scores = d.scores;
      lottoState.fresh = true;
      lottoSave(d);
      show('lotto');
    }
    var b = document.getElementById('lotto-draw');
    if (b) b.addEventListener('click', draw);
    /* 아직 뽑지 않았을 땐 빈 공 판 아무 곳이나 눌러도 뽑힌다 (타로 카드 판처럼) */
    var stage = document.getElementById('lotto-stage');
    if (stage) stage.addEventListener('click', function (ev) {
      if (ev && ev.stopPropagation) ev.stopPropagation();
      draw();
    });
    var s = document.getElementById('lotto-setup');
    if (s) s.addEventListener('click', function () { openSetup(true); });
  }

  /* ---------- 궁합 ---------- */
  function renderGunghap() {
    var gName = get('gunghap.name') || '';
    var gBirth = get('gunghap.birth') || '';
    var gHour = get('gunghap.hour') || '';
    var result = get('gunghap.result') || '';

    var html = '<div class="hero"><p class="kicker">둘의 사이</p><h1 class="script">궁합 보기</h1>' +
      '<p class="sub">상대의 생일을 넣으면 두 사람의 기운을 견줘 봐요</p></div>';

    if (!my) {
      html += '<section class="panel"><p class="panel-t">먼저 내 사주를 등록하면 궁합을 볼 수 있어요.</p></section>';
      return html;
    }

    html += '<section class="panel form">' +
      '<label class="fld"><span>상대 이름</span><input id="g-name" type="text" value="' + esc(gName) + '" placeholder="이름 또는 애칭"></label>' +
      '<div class="fld"><span class="fld-l">생년월일 기준</span>' +
      '<span class="seg-mini cal-row" id="g-cal"><button type="button" data-c="s" class="on">양력으로 보기</button><button type="button" data-c="l">음력으로 보기</button></span></div>' +
      '<div class="fld"><div class="fld-h"><span class="fld-l" id="g-date-label">생년월일 (양력)</span><button type="button" class="mini-toggle" id="g-mode">직접 입력</button></div>' +
      '<div class="wheel" id="g-date"><div class="wheel-col" id="g-year"></div><div class="wheel-col" id="g-month"></div><div class="wheel-col" id="g-day"></div>' +
      '<div class="wheel-band"></div></div>' +
      '<div class="direct" id="g-direct" hidden>' +
      '<input id="g-y" type="number" inputmode="numeric" placeholder="년"><em>년</em>' +
      '<input id="g-m" type="number" inputmode="numeric" placeholder="월"><em>월</em>' +
      '<input id="g-d" type="number" inputmode="numeric" placeholder="일"><em>일</em>' +
      '</div>' +
      '<button type="button" class="mini-toggle cal-row" id="g-leap" hidden>이 달이 윤달이에요</button></div>' +
      '<div class="fld"><span>태어난 시간 (모르면 그대로 두세요)</span><div class="wheel" id="g-hour-wrap">' +
      '<div class="wheel-col" id="g-hour"></div><div class="wheel-band"></div></div></div>' +
      '<button id="g-go" class="btn-gold">궁합 보기</button></section>';

    if (result) html += '<div id="g-result">' + gunghapResult(gName, gBirth, gHour) + '</div>';
    return html;
  }

  function gunghapResult(name, birth, hour) {
    if (!birth) return '';
    var b = birth.split('-');
    var hh = hour === '' ? null : parseInt(hour.split(':')[0], 10);
    var other = pillars(parseInt(b[0], 10), parseInt(b[1], 10), parseInt(b[2], 10), hh);
    var r = rng(my.di * 131 + other.di * 17 + 5);
    var e1 = STEM_EL[my.d.s], e2 = STEM_EL[other.d.s];
    var rel = branchRel(my.d.b, other.d.b);
    var diff = (e2 - e1 + 5) % 5;
    var elB = diff === 0 ? 10 : (diff === 1 || diff === 4 ? 14 : (diff === 2 || diff === 3 ? 4 : 0));
    var score = Math.max(30, Math.min(97, 52 + rel + elB + Math.floor(r() * 14)));
    var who = name ? esc(name) : '그 사람';

    var head = score >= 75 ? '손발이 잘 맞는 사이' : (score >= 55 ? '천천히 가까워지는 사이' : '서로 다른 걸 배우는 사이');
    var a = score >= 75
      ? '말하지 않아도 통하는 게 있어요. 같이 있으면 기운이 올라가는 편이에요.'
      : (score >= 55 ? '처음엔 어색해도 시간이 지나면 편해지는 사이예요. 조급해하지 마세요.'
        : '생각하는 방식이 꽤 달라요. 그 다른 점이 서로에게 배울 거리가 돼요.');
    var bLine = rel > 0 ? '가까워질수록 서로를 채워 주는 자리가 있어요.'
      : (rel < 0 ? '부딪히는 순간이 오면 한 박자 쉬어 가는 게 좋아요.'
        : '무난하게 오래 가는 편이에요. 큰 파도 없이 곁을 지켜요.');
    var c = score >= 75 ? '함께 계획을 세우면 잘 풀려요. 다음 약속을 미루지 마세요.'
      : (score >= 55 ? '한 사람이 말할 때 다른 사람이 들어 주면 훨씬 좋아져요.'
        : '돈과 시간에 대한 기준을 미리 맞춰 두면 다툼이 줄어요.');

    var gCal = get('gunghap.cal') === 'l' && get('gunghap.lunar')
      ? '음력 ' + get('gunghap.lunar').replace(/-/g, '.') + (get('gunghap.leap') === '1' ? ' (윤달)' : '') +
        ' · 양력 ' + birth.replace(/-/g, '.')
      : '양력 ' + birth.replace(/-/g, '.');
    return '<section class="panel gh"><div class="gh-head"><p class="panel-k">💞 ' + who + ' 님과 나</p>' +
      '<p class="gh-sub">' + gCal + '</p>' +
      '<div class="ring ' + scLvl(score, 100) + '" style="--p:' + score + '"><b>' + score + '</b><span>점</span></div>' +
      '<p class="gh-headline">' + head + '</p></div>' +
      '<p class="panel-t">' + a + '</p><p class="panel-t">' + bLine + '</p><p class="panel-t">' + c + '</p>' +
      '<div class="pillars small">' + pillarCol('나', my.d, my.h, true) + pillarCol(who, other.d, other.h, false) + '</div>' +
      '</section>';
  }

  function bindGunghap() {
    var go = document.getElementById('g-go');
    if (!go) return;
    calState.g = get('gunghap.cal') === 'l' ? 'l' : 's';
    leapState.g = calState.g === 'l' && get('gunghap.leap') === '1';
    setCalUI('g');
    var gShow = (calState.g === 'l' && get('gunghap.lunar')) ? get('gunghap.lunar') : (get('gunghap.birth') || '');
    initDateWheels('g', gShow, get('gunghap.hour') || '');
    syncLeap('g');
    var calBtns = document.querySelectorAll('#g-cal button');
    for (var ci = 0; ci < calBtns.length; ci++) {
      calBtns[ci].addEventListener('click', function () { switchCal('g', this.getAttribute('data-c')); });
    }
    var leapBtn = document.getElementById('g-leap');
    if (leapBtn) leapBtn.addEventListener('click', function () {
      leapState.g = !leapState.g;
      syncLeap('g');
      fillDayWheel('g', parseInt(wheelVal(document.getElementById('g-day')), 10));
    });
    var mode = document.getElementById('g-mode');
    if (mode) mode.addEventListener('click', function () { toggleDateMode('g'); });
    go.addEventListener('click', function () {
      var n = document.getElementById('g-name').value.trim();
      var b = readDateAny('g');
      var h = readWheelHour('g');
      if (!b) { toast('생년월일을 확인해 주세요'); return; }
      var solar = toSolarDate('g', b);
      if (!solar) { toast('음력 날짜를 다시 확인해 주세요'); return; }
      set('gunghap.name', n); set('gunghap.birth', solar); set('gunghap.hour', h);
      set('gunghap.cal', calState.g);
      set('gunghap.lunar', calState.g === 'l' ? b : '');
      set('gunghap.leap', calState.g === 'l' && leapState.g ? '1' : '0');
      set('gunghap.result', '1');
      show('gunghap');
    });
  }

  /* ---------- 내 사주 ---------- */
  var GOD_SCORE = { '비견': 7.3, '겁재': 6.5, '식신': 8.1, '상관': 7.1, '편재': 7.8, '정재': 8.3, '편관': 6.7, '정관': 8.4, '편인': 7.0, '정인': 8.2 };

  function sajuScores() {
    if (!my) return null;
    var cnt = [0, 0, 0, 0, 0];
    var all = [my.y, my.m, my.d];
    if (my.h) all.push(my.h);
    all.forEach(function (p) { cnt[STEM_EL[p.s]]++; cnt[BR_EL[p.b]]++; });
    var total = 0, i;
    for (i = 0; i < 5; i++) total += cnt[i];
    var avg = total / 5, dev = 0;
    for (i = 0; i < 5; i++) dev += Math.abs(cnt[i] - avg);
    var balance = Math.max(4, Math.min(9.6, 10 - dev * 0.45));

    var me = STEM_EL[my.d.s];
    var support = cnt[me] + cnt[(me + 4) % 5];
    var strength = Math.max(4, Math.min(9.6, 5 + (support / total) * 4.5));

    var sl = seunList() || [];
    var cur = sl.length ? sl[0] : null;
    for (i = 0; i < sl.length; i++) if (sl[i].y === TODAY.getFullYear()) cur = sl[i];
    var flow = (cur && GOD_SCORE[cur.god]) ? GOD_SCORE[cur.god] : 7.5;

    var r1 = function (v) { return Math.round(v * 10) / 10; };
    var items = [
      ['💪 일간의 힘', r1(strength)],
      ['⚖️ 오행 균형', r1(balance)],
      ['🌟 올해의 흐름', r1(flow)]
    ];
    var sum = 0;
    for (i = 0; i < items.length; i++) sum += items[i][1];
    return { items: items, total: r1(sum / items.length) };
  }

  function scoreRow10(label, s) {
    var segs = '', lv = scLvl(s, 10), filled = Math.round(s / 2);
    for (var i = 0; i < 5; i++) segs += '<i class="' + (i < filled ? 'on' : '') + '"></i>';
    return '<div class="row ' + lv + '"><span class="row-l">' + label + '</span><span class="bar ' + lv + '">' + segs +
      '</span><span class="row-n">' + s.toFixed(1) + '</span></div>';
  }

  function renderSaju() {
    if (!my) return '<section class="panel"><p class="panel-t">내 사주를 등록하면 여기에 보여요.</p></section>';
    var calLine;
    if (P.cal === 'l' && P.lunar) {
      calLine = '음력 ' + P.lunar.replace(/-/g, '.') + (P.leap ? ' (윤달)' : '') +
        ' · 양력 ' + P.birth.replace(/-/g, '.');
    } else {
      var lu = solarToLunar(parseInt(P.birth.split('-')[0], 10), parseInt(P.birth.split('-')[1], 10), parseInt(P.birth.split('-')[2], 10));
      calLine = '양력 ' + P.birth.replace(/-/g, '.') + (lu ? ' · 음력 ' + lu.y + '.' + pad2(lu.m) + '.' + pad2(lu.d) + (lu.leap ? ' (윤달)' : '') : '');
    }
    var html = '<div class="hero"><p class="kicker">' + esc(P.name || '나') + '의 원국</p>' +
      '<h1 class="script">내 사주</h1><p class="sub">' + calLine +
      (P.hour ? ' ' + P.hour.slice(0, 2) + '시' : ' · 시간 모름') + '</p></div>';

    html += '<div class="pillars">' +
      pillarCol('시', my.h ? my.h : null, my.h, true) +
      pillarCol('일', my.d, my.d, true) +
      pillarCol('월', my.m, my.m, true) +
      pillarCol('년', my.y, my.y, true) +
      '</div>';

    var sj = sajuScores();
    if (sj) {
      html += '<section class="panel" style="text-align:center;padding-bottom:22px">' +
        '<p class="panel-k">🔮 사주 종합 점수</p>' +
        '<div class="score-big" style="margin-top:4px"><b class="' + scLvl(sj.total, 10) + '">' + sj.total.toFixed(1) + '</b><span>/ 10</span></div></section>';
      var rows = '';
      for (var si = 0; si < sj.items.length; si++) rows += scoreRow10(sj.items[si][0], sj.items[si][1]);
      html += '<section class="panel"><p class="panel-k">📊 사주 점수 자세히 · 10점 만점</p>' + rows + '</section>';
    }

    html += '<section class="panel"><p class="panel-k">☀️ 나의 일간</p>' +
      '<p class="day-el"><span style="color:' + EL_COLOR[STEM_EL[my.d.s]] + '">' + STEM[my.d.s] + ' ' + STEM_H[my.d.s] + '</span> ' +
      EL[STEM_EL[my.d.s]] + ' · ' + (my.d.s % 2 === 0 ? '양' : '음') + '</p>' +
      '<p class="panel-t">' + DAY_READ[my.d.s] + '</p></section>';

    var cnt = [0, 0, 0, 0, 0];
    var all = [my.y, my.m, my.d];
    if (my.h) all.push(my.h);
    all.forEach(function (p) { cnt[STEM_EL[p.s]]++; cnt[BR_EL[p.b]]++; });
    var max = Math.max.apply(null, cnt);
    var bars = '';
    for (var i = 0; i < 5; i++) {
      bars += '<div class="o-row"><span class="o-k" style="color:' + EL_COLOR[i] + '">' + EL[i] + '</span>' +
        '<span class="o-bar"><i style="width:' + (max ? (cnt[i] / max * 100) : 0) + '%;background:' + EL_COLOR[i] + '"></i></span>' +
        '<span class="o-n">' + cnt[i] + '</span></div>';
    }
    html += '<section class="panel"><p class="panel-k">⚖️ 오행의 기울기</p>' + bars + '</section>';

    html += '<section class="panel"><p class="panel-k">📝 한 줄로 보는 나</p><p class="panel-t">' +
      '태어난 해는 ' + STEM[my.y.s] + BR[my.y.b] + '년, ' + ZODIAC[my.y.b] + '띠예요. ' +
      '일간 ' + STEM[my.d.s] + '의 기운이 이 사주의 중심이고, 그 위에 월과 시의 기운이 얹혀 있어요.</p></section>';

    html += daewoonSection();
    html += seunSection();

    html += '<section class="panel redo-panel" style="text-align:center"><p class="panel-k redo-k">✏️ 사주 다시 입력하기</p>' +
      '<p class="panel-t">이름이나 생년월일, 태어난 시간을 새로 넣고 싶으면 여기서 다시 입력할 수 있어요. 오늘 뽑은 타로 같은 다른 기록은 그대로 남아요.</p>' +
      '<button type="button" class="btn-gold" id="redo-me">사주 다시 입력하기</button></section>';

    html += '<p class="foot">절기 시각은 하루 단위로 근사했어요. 태어난 날 절기와 겹치면 하루 차이가 날 수 있어요</p>';
    return html;
  }

  /* ---------- 대운 · 세운 ---------- */
  var TERM_DATES = [[1, 6], [2, 4], [3, 6], [4, 5], [5, 6], [6, 6], [7, 7], [8, 8], [9, 8], [10, 8], [11, 7], [12, 7]];

  var DAEWOON_READ = {
    '비견': '내 힘이 올라오는 십 년이에요. 동료와 내 이름으로 일을 벌리기 좋고, 혼자 판단이 굳어지지 않게만 조심하면 됩니다.',
    '겁재': '경쟁과 지출이 잦은 십 년이에요. 속도를 내기보다 내 자리를 단단히 굳히는 쪽이 남는 장사예요.',
    '식신': '재주와 표현이 꽃피는 십 년이에요. 만들어 내는 일, 가르치는 일에서 이름이 오릅니다.',
    '상관': '말과 재주가 앞서는 십 년이에요. 세게 나가는 표현만 눅이면 크게 벌어요.',
    '편재': '기회와 사람이 굴러 들어오는 십 년이에요. 크게 벌리는 데서 한 번 더 키워 보세요.',
    '정재': '차곡차곡 쌓아 올리는 십 년이에요. 눈에 안 띄어도 결과가 남는 시기예요.',
    '편관': '압박과 시험이 많은 십 년이에요. 버티면 단단해지고, 지치면 쉬어야 오래갑니다.',
    '정관': '자리와 이름이 오르는 십 년이에요. 직함과 신뢰를 쌓기 좋은 시기예요.',
    '편인': '직관과 공부가 살아나는 십 년이에요. 남다른 길을 하나 파고들기 좋아요.',
    '정인': '도움과 배움을 받는 십 년이에요. 나를 밀어 주는 사람을 놓치지 마세요.'
  };

  var SEUN_READ = {
    '비견': '내 힘으로 밀고 나가는 해예요. 새로 시작한 일에 내 이름을 걸어 보세요.',
    '겁재': '지출과 경쟁이 겹치기 쉬운 해예요. 큰 지출은 적어 두고 결정하세요.',
    '식신': '만드는 즐거움과 여유가 따르는 해예요. 잘 먹고 잘 쉬는 게 곧 운이에요.',
    '상관': '재주와 입이 잘 풀리는 해예요. 말 한 마디에 온도가 달라지니 한 번 더 생각하세요.',
    '편재': '기회가 사람을 타고 오는 해예요. 인연을 함부로 쓰지 마세요.',
    '정재': '벌고 모으는 감각이 좋아지는 해예요. 작은 저축이 크게 벌어집니다.',
    '편관': '일이 몰리고 책임이 무거워지는 해예요. 우선순위를 좁혀서 가세요.',
    '정관': '시험, 승진, 자리 같은 인정의 해예요. 서류와 약속을 꼼꼼히 보세요.',
    '편인': '공부와 직관이 살아나는 해예요. 혼자만의 시간이 답을 줍니다.',
    '정인': '귀인과 스승을 만나는 해예요. 부탁할 일은 망설이지 말고 물어보세요.'
  };

  function daewoonStartAge(y, m, d, forward) {
    var bd = new Date(y, m - 1, d);
    var arr = [];
    for (var yy = y - 1; yy <= y + 1; yy++) {
      for (var i = 0; i < TERM_DATES.length; i++) {
        arr.push(new Date(yy, TERM_DATES[i][0] - 1, TERM_DATES[i][1]));
      }
    }
    arr.sort(function (a, b) { return a - b; });
    var target = null;
    if (forward) {
      for (var k = 0; k < arr.length; k++) { if (arr[k] > bd) { target = arr[k]; break; } }
    } else {
      for (var j = arr.length - 1; j >= 0; j--) { if (arr[j] <= bd) { target = arr[j]; break; } }
    }
    var days = Math.abs(target - bd) / 86400000;
    var yrs = Math.round(days / 3);
    return yrs < 1 ? 1 : yrs;
  }

  function daewoonData() {
    if (!my || !P.birth) return null;
    var g = get('saju.gender') || 'm';
    var yang = my.y.s % 2 === 0;
    var forward = (yang && g === 'm') || (!yang && g === 'f');
    var bb = P.birth.split('-');
    var by = parseInt(bb[0], 10), bm = parseInt(bb[1], 10), bd = parseInt(bb[2], 10);
    var startAge = daewoonStartAge(by, bm, bd, forward);
    var out = [];
    for (var k = 1; k <= 8; k++) {
      var s = ((my.m.s + (forward ? k : -k)) % 10 + 10) % 10;
      var br = ((my.m.b + (forward ? k : -k)) % 12 + 12) % 12;
      var age = startAge + (k - 1) * 10;
      out.push({ s: s, b: br, age: age, from: by + age, to: by + age + 9, god: tenGod(my.d.s, STEM_EL[s], s) });
    }
    return out;
  }

  function daewoonDesc(d) {
    return '<b>' + d.age + '세부터 ' + d.from + '~' + d.to + '년, ' + STEM[d.s] + BR[d.b] + ' 대운</b> · ' + d.god +
      '<p class="panel-t" style="margin-top:6px">' + DAEWOON_READ[d.god] + '</p>';
  }

  function daewoonSection() {
    var list = daewoonData();
    if (!list) return '';
    var g = get('saju.gender') || 'm';
    var by = parseInt(P.birth.split('-')[0], 10);
    var nowAge = TODAY.getFullYear() - by;
    var cur = 0;
    for (var i = 0; i < list.length; i++) if (nowAge >= list[i].age) cur = i;
    var cards = '';
    for (var j = 0; j < list.length; j++) {
      var d = list[j];
      cards += '<button type="button" class="flow-card' + (j === cur ? ' now' : '') + '" data-i="' + j + '">' +
        '<span class="flow-age">' + d.age + '세</span>' +
        '<span class="flow-gz" style="color:' + EL_COLOR[STEM_EL[d.s]] + '">' + STEM[d.s] + BR[d.b] + '</span>' +
        '<span class="flow-god">' + d.god + '</span>' +
        '<span class="flow-year">' + d.from + '~' + d.to + '</span></button>';
    }
    return '<section class="panel" id="dw"><div class="panel-h"><p class="panel-k">🌊 대운의 흐름</p>' +
      '<span class="seg-mini"><button type="button" data-g="m" class="' + (g === 'm' ? 'on' : '') + '">남</button>' +
      '<button type="button" data-g="f" class="' + (g === 'f' ? 'on' : '') + '">여</button></span></div>' +
      '<p class="panel-t" style="font-size:13px;color:var(--muted)">태어난 달의 기둥에서 십 년씩 흐르는 큰 운이에요. 카드를 누르면 그 시기를 풀어 줘요.</p>' +
      '<div class="flow" id="dw-flow" style="margin-top:11px">' + cards + '</div>' +
      '<div class="flow-desc" id="dw-desc">' + daewoonDesc(list[cur]) + '</div></section>';
  }

  function yearPillar(y) {
    return { s: ((y - 4) % 10 + 10) % 10, b: ((y - 4) % 12 + 12) % 12 };
  }

  function seunList() {
    if (!my) return null;
    var cy = TODAY.getFullYear();
    var out = [];
    for (var y = cy - 1; y <= cy + 7; y++) {
      var p = yearPillar(y);
      out.push({ y: y, s: p.s, b: p.b, god: tenGod(my.d.s, STEM_EL[p.s], p.s) });
    }
    return out;
  }

  function seunDesc(a) {
    return '<b>' + a.y + '년 ' + STEM[a.s] + BR[a.b] + '년</b> · ' + a.god +
      '<p class="panel-t" style="margin-top:6px">' + SEUN_READ[a.god] + '</p>';
  }

  function seunSection() {
    var list = seunList();
    if (!list) return '';
    var cy = TODAY.getFullYear();
    var cur = 0;
    for (var i = 0; i < list.length; i++) if (list[i].y === cy) cur = i;
    var cards = '';
    for (var j = 0; j < list.length; j++) {
      var a = list[j];
      cards += '<button type="button" class="flow-card' + (j === cur ? ' now' : '') + '" data-i="' + j + '">' +
        '<span class="flow-age">' + (a.y === cy ? '올해' : a.y + '년') + '</span>' +
        '<span class="flow-gz" style="color:' + EL_COLOR[STEM_EL[a.s]] + '">' + STEM[a.s] + BR[a.b] + '</span>' +
        '<span class="flow-god">' + a.god + '</span></button>';
    }
    return '<section class="panel" id="sw"><p class="panel-k">📅 세운 · 해마다 오는 기운</p>' +
      '<div class="flow" id="sw-flow">' + cards + '</div>' +
      '<div class="flow-desc" id="sw-desc">' + seunDesc(list[cur]) + '</div></section>';
  }

  var DAY_READ = {
    0: '갑목은 곧게 자라는 큰 나무예요. 앞으로 나아가는 힘이 좋고, 한번 정한 길은 쉽게 꺾이지 않아요. 다만 휘어질 줄 알아야 오래가요.',
    1: '을목은 담장을 타고 오르는 덩굴이에요. 부드럽게 휘어지면서도 끝내 자기 자리를 찾아내는 사람이에요.',
    2: '병화는 세상을 밝히는 해예요. 숨기지 않고 베풀어서 사람이 모여요. 기운이 빠지면 회복이 느리니 쉬는 법도 익혀야 해요.',
    3: '정화는 촛불이에요. 작지만 그 자리를 따뜻하게 밝혀요. 섬세하고 눈치가 빨라, 남의 감정을 먼저 읽는 편이에요.',
    4: '무토는 큰 산이에요. 무게가 있고 믿음이 가서 사람들이 기대요. 다만 혼자 다 짊어지면 느려져요.',
    5: '기토는 밭이에요. 곡식을 기르듯 사람을 키우는 재주가 있어요. 안으로 챙기는 힘이 좋아요.',
    6: '경금은 벼려진 칼이에요. 결단이 빠르고 일 처리가 시원시원해요. 그 속도가 사람을 놀라게 할 수 있어요.',
    7: '신금은 보석이에요. 감각이 좋고 디테일에 강해요. 예민한 만큼 마음이 상하기도 쉬워요.',
    8: '임수는 큰 바다예요. 품이 넓고 흐르는 대로 가는 지혜가 있어요. 다만 방향을 잡으면 남보다 빠르게 나아가요.',
    9: '계수는 이슬비예요. 보이지 않게 스며들어 사람을 살려요. 생각이 깊고, 겉보다 속이 단단해요.'
  };

  function pillarCol(label, p, full, mine) {
    if (!p) {
      return '<div class="pillar"><span class="p-label">' + label + '</span><span class="p-cell empty">?</span><span class="p-cell empty">?</span></div>';
    }
    var s = STEM[p.s], sH = STEM_H[p.s], b = BR[p.b], bH = BR_H[p.b];
    return '<div class="pillar"><span class="p-label">' + label + '</span>' +
      '<span class="p-cell" style="color:' + EL_COLOR[STEM_EL[p.s]] + '"><b>' + s + '</b><i>' + sH + '</i></span>' +
      '<span class="p-cell" style="color:' + EL_COLOR[BR_EL[p.b]] + '"><b>' + b + '</b><i>' + bH + '</i></span></div>';
  }

  /* ---------- 날짜 휠 ---------- */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function buildWheel(col, items, sel) {
    var h = '';
    for (var i = 0; i < items.length; i++) {
      h += '<div class="wheel-item" data-i="' + i + '">' + items[i].label + '</div>';
    }
    col.innerHTML = h;
    col._items = items;
    var idx = 0;
    for (var k = 0; k < items.length; k++) {
      if (String(items[k].v) === String(sel)) { idx = k; break; }
    }
    col.scrollTop = idx * 44;
    markWheel(col);
    if (window.requestAnimationFrame) {
      requestAnimationFrame(function () { col.scrollTop = idx * 44; markWheel(col); });
    }
  }

  function wheelIndex(col) {
    var i = Math.round(col.scrollTop / 44);
    if (i < 0) i = 0;
    var max = col._items ? col._items.length - 1 : 0;
    if (i > max) i = max;
    return i;
  }
  function wheelVal(col) {
    if (!col || !col._items) return '';
    return col._items[wheelIndex(col)].v;
  }
  function markWheel(col) {
    var idx = wheelIndex(col);
    for (var i = 0; i < col.children.length; i++) {
      col.children[i].classList.toggle('on', i === idx);
    }
  }

  function watchWheel(col, after) {
    col._after = after || null;
    if (col._watched) return;
    col._watched = true;
    var timer = null;
    col.addEventListener('scroll', function () {
      markWheel(col);
      if (col._after) { clearTimeout(timer); timer = setTimeout(col._after, 160); }
    }, { passive: true });
    col.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== col && !(t.classList && t.classList.contains('wheel-item'))) t = t.parentNode;
      if (!t || t === col) return;
      var i = parseInt(t.getAttribute('data-i'), 10);
      if (isNaN(i)) return;
      try { col.scrollTo({ top: i * 44, behavior: 'smooth' }); }
      catch (err) { col.scrollTop = i * 44; }
      markWheel(col);
    });
  }

  function monthItems(prefix, y) {
    var out = [], m;
    if (calState[prefix] === 'l') {
      var l = lunarMonths(y);
      for (var i = 0; i < l.length; i++) {
        out.push({ v: l[i].leap ? -l[i].m : l[i].m, label: (l[i].leap ? '윤' : '') + l[i].m + '월' });
      }
      return out;
    }
    for (m = 1; m <= 12; m++) out.push({ v: m, label: m + '월' });
    return out;
  }
  function wheelMonthInfo(prefix) {
    var mv = parseInt(wheelVal(document.getElementById(prefix + '-month')), 10);
    if (calState[prefix] === 'l') {
      if (mv < 0) return { m: -mv, leap: true };
      return { m: mv, leap: leapState[prefix] };
    }
    return { m: mv, leap: false };
  }
  function fillDayWheel(prefix, selDay) {
    var y = parseInt(wheelVal(document.getElementById(prefix + '-year')), 10);
    var mi = wheelMonthInfo(prefix);
    var dCol = document.getElementById(prefix + '-day');
    var n = new Date(y, mi.m, 0).getDate();
    if (calState[prefix] === 'l') n = lunarMonthDays(y, mi.m, mi.leap) || 29;
    var its = [];
    for (var d = 1; d <= n; d++) its.push({ v: d, label: d + '일' });
    buildWheel(dCol, its, Math.min(selDay || 1, n));
  }

  function initDateWheels(prefix, birth, hour) {
    var yCol = document.getElementById(prefix + '-year');
    if (!yCol) return;
    var mCol = document.getElementById(prefix + '-month');
    var dCol = document.getElementById(prefix + '-day');
    var hCol = document.getElementById(prefix + '-hour');
    var b = birth ? String(birth).split('-') : null;
    var cy = TODAY.getFullYear();
    var years = [];
    for (var y = cy; y >= 1930; y--) years.push({ v: y, label: y + '년' });
    buildWheel(yCol, years, b ? parseInt(b[0], 10) : 1980);
    var by = b ? parseInt(b[0], 10) : 1980;
    var bmv = b ? parseInt(b[1], 10) : 1;
    if (calState[prefix] === 'l' && leapState[prefix]) bmv = -Math.abs(bmv);
    buildWheel(mCol, monthItems(prefix, by), bmv);
    fillDayWheel(prefix, b ? parseInt(b[2], 10) : 1);
    watchWheel(yCol, function () {
      var keep = wheelVal(mCol);
      if (calState[prefix] === 'l') {
        var items = monthItems(prefix, parseInt(wheelVal(yCol), 10)), found = false;
        for (var i = 0; i < items.length; i++) if (String(items[i].v) === String(keep)) found = true;
        buildWheel(mCol, items, found ? keep : Math.abs(parseInt(keep, 10)));
      }
      fillDayWheel(prefix, parseInt(wheelVal(dCol), 10));
    });
    watchWheel(mCol, function () { fillDayWheel(prefix, parseInt(wheelVal(dCol), 10)); });
    watchWheel(dCol, null);
    if (hCol) {
      var hs = [{ v: '', label: '모름' }];
      for (var h = 0; h < 24; h++) {
        var label = h === 0 ? '오전 12시' : (h < 12 ? '오전 ' + h + '시' : (h === 12 ? '낮 12시' : '오후 ' + (h - 12) + '시'));
        hs.push({ v: h, label: label });
      }
      var hv = (hour === null || hour === undefined || hour === '') ? '' : parseInt(String(hour).split(':')[0], 10);
      buildWheel(hCol, hs, hv);
      watchWheel(hCol, null);
    }
  }

  function readWheelDate(prefix) {
    var y = wheelVal(document.getElementById(prefix + '-year'));
    var m = wheelVal(document.getElementById(prefix + '-month'));
    var d = wheelVal(document.getElementById(prefix + '-day'));
    return y + '-' + pad2(parseInt(m, 10)) + '-' + pad2(parseInt(d, 10));
  }
  function readWheelHour(prefix) {
    var v = wheelVal(document.getElementById(prefix + '-hour'));
    return (v === '' || v === null || v === undefined) ? '' : pad2(parseInt(v, 10)) + ':00';
  }

  function readDirectDate(prefix) {
    var y = parseInt(document.getElementById(prefix + '-y').value, 10);
    var m = parseInt(document.getElementById(prefix + '-m').value, 10);
    var d = parseInt(document.getElementById(prefix + '-d').value, 10);
    if (!y || !m || !d) return '';
    if (y < 1930 || y > TODAY.getFullYear()) return '';
    if (m < 1 || m > 12) return '';
    var n = new Date(y, m, 0).getDate();
    if (calState[prefix] === 'l') n = lunarMonthDays(y, m, leapState[prefix]) || 29;
    if (d < 1 || d > n) return '';
    return y + '-' + pad2(m) + '-' + pad2(d);
  }

  function setCalUI(prefix) {
    var box = document.getElementById(prefix + '-cal');
    if (box) {
      var btns = box.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('on', btns[i].getAttribute('data-c') === calState[prefix]);
      }
    }
    var lab = document.getElementById(prefix + '-date-label');
    if (lab) lab.textContent = '생년월일 (' + (calState[prefix] === 'l' ? '음력' : '양력') + ')';
  }

  function syncLeap(prefix) {
    var btn = document.getElementById(prefix + '-leap');
    if (!btn) return;
    var direct = document.getElementById(prefix + '-direct');
    if (calState[prefix] !== 'l' || !(direct && !direct.hidden)) { btn.hidden = true; return; }
    btn.hidden = false;
    btn.classList.toggle('on', leapState[prefix]);
    btn.textContent = leapState[prefix] ? '윤달 출생이에요 ✓' : '이 달이 윤달이에요';
  }

  function setDirectValues(prefix, o) {
    document.getElementById(prefix + '-y').value = o.y;
    document.getElementById(prefix + '-m').value = o.m;
    document.getElementById(prefix + '-d').value = o.d;
  }

  function switchCal(prefix, cal) {
    if (calState[prefix] === cal) return;
    var cur = readDateAny(prefix);
    var conv = null;
    if (cur) {
      var b = cur.split('-');
      var y = parseInt(b[0], 10), m = parseInt(b[1], 10), d = parseInt(b[2], 10);
      if (cal === 'l') conv = solarToLunar(y, m, d);
      else conv = lunarToSolar(y, m, d, leapState[prefix]);
    }
    calState[prefix] = cal;
    if (cal !== 'l') leapState[prefix] = false;
    if (conv) leapState[prefix] = !!conv.leap;
    setCalUI(prefix);
    if (conv) {
      var direct = document.getElementById(prefix + '-direct');
      if (direct && !direct.hidden) setDirectValues(prefix, conv);
      else rebuildDateWheels(prefix, ymdStr(conv));
    }
    syncLeap(prefix);
    fillDayWheel(prefix, 1);
  }

  /* 사용자가 넣은 날짜를 양력으로 바꿔 돌려준다 */
  function toSolarDate(prefix, dateStr) {
    if (calState[prefix] !== 'l') return dateStr;
    if (!dateStr) return '';
    var b = dateStr.split('-');
    var y = parseInt(b[0], 10), m = parseInt(b[1], 10), d = parseInt(b[2], 10);
    var direct = document.getElementById(prefix + '-direct');
    var leap = leapState[prefix];
    if (direct && direct.hidden) {
      leap = parseInt(wheelVal(document.getElementById(prefix + '-month')), 10) < 0;
    }
    if (leap && lunarLeapMonth(y) !== m) {
      toast(y + '년에는 윤' + m + '월이 없어요');
      return '';
    }
    var sol = lunarToSolar(y, m, d, leap);
    return sol ? ymdStr(sol) : '';
  }

  function readDateAny(prefix) {
    var direct = document.getElementById(prefix + '-direct');
    if (direct && !direct.hidden) return readDirectDate(prefix);
    return readWheelDate(prefix);
  }

  function rebuildDateWheels(prefix, dateStr) {
    var yCol = document.getElementById(prefix + '-year');
    var mCol = document.getElementById(prefix + '-month');
    var b = dateStr.split('-');
    var yy = parseInt(b[0], 10);
    var mv = parseInt(b[1], 10);
    buildWheel(yCol, yCol._items, yy);
    if (calState[prefix] === 'l') {
      buildWheel(mCol, monthItems(prefix, yy), leapState[prefix] ? -Math.abs(mv) : mv);
    } else {
      buildWheel(mCol, mCol._items, mv);
    }
    fillDayWheel(prefix, parseInt(b[2], 10));
  }

  function toggleDateMode(prefix) {
    var direct = document.getElementById(prefix + '-direct');
    var wheel = document.getElementById(prefix + '-date');
    var btn = document.getElementById(prefix + '-mode');
    if (!direct || !wheel) return;
    if (direct.hidden) {
      document.getElementById(prefix + '-y').value = wheelVal(document.getElementById(prefix + '-year'));
      var mv = parseInt(wheelVal(document.getElementById(prefix + '-month')), 10);
      document.getElementById(prefix + '-m').value = Math.abs(mv);
      document.getElementById(prefix + '-d').value = wheelVal(document.getElementById(prefix + '-day'));
      if (calState[prefix] === 'l') leapState[prefix] = mv < 0;
      direct.hidden = false;
      wheel.hidden = true;
      btn.textContent = '휠로 고르기';
      syncLeap(prefix);
    } else {
      var d = readDirectDate(prefix);
      if (!d) { toast('날짜를 확인해 주세요'); return; }
      direct.hidden = true;
      wheel.hidden = false;
      rebuildDateWheels(prefix, d);
      btn.textContent = '직접 입력';
      syncLeap(prefix);
    }
  }

  /* ---------- 별자리 · 점성학 ---------- */
  var SIGNS = [
    { n: '양자리', g: '♈', el: '불', pl: '화성', t: '먼저 뛰어드는 쪽이에요. 시작하는 힘이 세고, 기다리기보다 부딪히면서 길을 찾아요.' },
    { n: '황소자리', g: '♉', el: '흙', pl: '금성', t: '천천히 가지만 한 번 정하면 잘 움직여요. 보고, 만져 보고, 손맛을 믿는 쪽이에요.' },
    { n: '쌍둥이자리', g: '♊', el: '공기', pl: '수성', t: '궁금한 게 많고 말이 빨라요. 사람 사이를 가볍게 오가며 연결을 만들어요.' },
    { n: '게자리', g: '♋', el: '물', pl: '달', t: '정을 주는 쪽이에요. 겉은 단단한데 속은 여려서, 가까운 사람 곁에서 힘을 얻어요.' },
    { n: '사자자리', g: '♌', el: '불', pl: '태양', t: '빛나고 싶은 마음이 있는 게 당연해요. 사람들 앞에서 웃기고 이끄는 편이에요.' },
    { n: '처녀자리', g: '♍', el: '흙', pl: '수성', t: '꼼꼼하고 챙길 줄 알아요. 남들이 놓치는 디테일을 보는 눈이에요.' },
    { n: '천칭자리', g: '♎', el: '공기', pl: '금성', t: '균형과 멋의 감각이 좋아요. 누구 곁에 있느냐에 따라 빛이 달라져요.' },
    { n: '전갈자리', g: '♏', el: '물', pl: '명왕성', t: '한 번 마음을 주면 깊어요. 겉으로 보이는 것보다 속을 보는 쪽이에요.' },
    { n: '사수자리', g: '♐', el: '불', pl: '목성', t: '멀리 보고 넓게 움직여요. 닫힌 문을 열어 보는 게 좋아요.' },
    { n: '염소자리', g: '♑', el: '흙', pl: '토성', t: '목표가 분명하고 꾹 참아 내는 힘이 있어요. 오래 가는 건 이쪽이에요.' },
    { n: '물병자리', g: '♒', el: '공기', pl: '천왕성', t: '남과 다른 각도로 세상을 봐요. 쿨하고 혼자만의 세계가 있어요.' },
    { n: '물고기자리', g: '♓', el: '물', pl: '해왕성', t: '감수성이 깊고 부드러워요. 남의 마음을 잘 읽고, 음악과 상상에서 힘을 얻어요.' }
  ];

  /* ---------- 별자리 그림: 별 좌표 [x, y, 밝기 0~1] · 잇는 선 [별a, 별b] (360×300 상자) ---------- */
  var STAR_ART = [
    /* 0 양자리 — 나선 뿔 */
    { st: [[234, 88, 1.00], [200, 112, 0.72], [182, 138, 0.58], [160, 104, 0.64], [138, 82, 0.42], [118, 62, 0.36], [198, 168, 0.34], [170, 186, 0.30]],
      ln: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [6, 7]] },
    /* 1 황소자리 — V 뿔 + 히아데스 + 플레이아데스 */
    { st: [[182, 142, 0.62], [200, 124, 0.50], [214, 106, 0.56], [224, 168, 1.00], [164, 152, 0.34], [206, 152, 0.30], [270, 68, 0.86], [292, 116, 0.50], [84, 202, 0.36], [96, 186, 0.30], [110, 200, 0.28]],
      ln: [[0, 1], [1, 2], [0, 3], [4, 0], [0, 5], [2, 6], [3, 7]] },
    /* 2 쌍둥이자리 — 두 줄기 인물 */
    { st: [[186, 56, 0.90], [242, 74, 1.00], [174, 104, 0.54], [162, 142, 0.46], [132, 162, 0.60], [176, 190, 0.46], [238, 116, 0.42], [228, 164, 0.66], [264, 194, 0.54], [212, 236, 0.86], [286, 130, 0.36], [148, 238, 0.34]],
      ln: [[0, 2], [2, 3], [3, 4], [3, 5], [5, 11], [1, 6], [6, 7], [7, 10], [7, 9], [7, 8]] },
    /* 3 게자리 — 역Y */
    { st: [[178, 148, 0.66], [130, 96, 0.52], [226, 112, 0.44], [270, 92, 0.34], [116, 214, 0.84], [258, 200, 0.72]],
      ln: [[0, 2], [2, 3], [0, 4], [0, 5], [1, 4]] },
    /* 4 사자자리 — 낫 + 몸통 삼각 */
    { st: [[206, 208, 1.00], [182, 186, 0.50], [168, 150, 0.82], [160, 114, 0.52], [144, 86, 0.44], [120, 60, 0.62], [238, 102, 0.60], [240, 158, 0.46], [298, 136, 0.86]],
      ln: [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0], [2, 6], [6, 8], [6, 7], [7, 8]] },
    /* 5 처녀자리 — Y자 */
    { st: [[246, 234, 1.00], [214, 192, 0.50], [170, 160, 0.78], [140, 122, 0.50], [116, 82, 0.62], [86, 128, 0.66], [128, 158, 0.40], [118, 200, 0.44]],
      ln: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 6], [6, 5], [2, 7]] },
    /* 6 천칭자리 — 저울 (접시 두 개는 곡선 장식) */
    { st: [[120, 100, 0.86], [236, 70, 0.90], [268, 152, 0.52], [192, 172, 0.48], [116, 190, 0.46], [178, 90, 0.34]],
      ln: [[0, 5], [5, 1], [0, 4], [1, 2], [4, 3], [3, 2]],
      deco: ['M100 200 Q116 218 132 200', 'M252 162 Q268 180 284 162'] },
    /* 7 전갈자리 — 갈고리 꼬리 */
    { st: [[146, 50, 0.64], [116, 78, 0.50], [178, 62, 0.72], [192, 90, 0.60], [196, 116, 1.00], [180, 146, 0.44], [172, 176, 0.54], [180, 206, 0.44], [204, 228, 0.42], [236, 234, 0.38], [258, 216, 0.42], [270, 190, 0.40], [278, 162, 0.44], [292, 126, 0.90], [302, 152, 0.50]],
      ln: [[1, 0], [0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14]] },
    /* 8 사수자리 — 주전자 */
    { st: [[198, 62, 0.86], [156, 98, 0.72], [158, 166, 0.92], [242, 192, 0.72], [254, 110, 0.84], [298, 166, 0.82], [284, 114, 0.42], [90, 88, 0.42], [86, 136, 0.50], [100, 180, 0.44]],
      ln: [[1, 0], [0, 4], [1, 2], [2, 3], [4, 3], [4, 6], [6, 5], [5, 3], [1, 7], [7, 8], [8, 9], [9, 2]] },
    /* 9 염소자리 — 역삼각 쐐기 */
    { st: [[104, 66, 0.72], [140, 58, 0.80], [176, 100, 0.42], [206, 150, 0.46], [200, 214, 0.52], [270, 148, 0.90], [296, 106, 0.60], [232, 108, 0.42], [148, 196, 0.50]],
      ln: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 2], [4, 8]] },
    /* 10 물병자리 — 물병 + 물결 */
    { st: [[98, 58, 0.50], [140, 50, 0.52], [124, 92, 0.60], [158, 84, 0.56], [186, 112, 0.66], [206, 144, 0.80], [246, 116, 0.42], [268, 152, 0.50], [296, 122, 0.44], [284, 188, 0.54], [242, 200, 0.42], [204, 224, 0.40], [168, 198, 0.40]],
      ln: [[0, 1], [1, 3], [3, 2], [2, 0], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12]] },
    /* 11 물고기자리 — V 두 갈래 + 두 고리 */
    { st: [[120, 156, 0.80], [150, 132, 0.42], [182, 110, 0.50], [216, 95.3, 0.44], [236, 95.3, 0.46], [246, 78, 0.42], [236, 60.7, 0.42], [216, 60.7, 0.40], [206, 78, 0.40], [146, 186, 0.42], [172, 212, 0.50], [216, 220.7, 0.44], [206, 238, 0.42], [216, 255.3, 0.40], [236, 255.3, 0.42], [246, 238, 0.42], [236, 220.7, 0.40]],
      ln: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 3], [0, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 14], [14, 15], [15, 16], [16, 11]] }
  ];
  /* 별자리마다 별구름 두 겹의 빛깔 (양자리~물고기자리 순) */
  var STAR_HUE = [
    ['#ff8a6b', '#9e8cff'], ['#ffb35c', '#a78bff'], ['#6fd3ff', '#a58cff'], ['#4fa8ff', '#b8c8ff'],
    ['#ffb347', '#d96cff'], ['#67d6a0', '#e3d08a'], ['#ff8fc7', '#b49cff'], ['#ff5470', '#9a6cff'],
    ['#8a6cff', '#ffb35c'], ['#6e9bd8', '#e3c88b'], ['#5cc8ff', '#9a7cff'], ['#b07cff', '#ff8fc7']
  ];
  /* 별똥별이 가로지르는 자리 (양자리~물고기자리 순) [x1,y1,x2,y2] */
  var STAR_SHOOT = [
    [34, 214, 122, 250], [252, 252, 338, 220], [30, 44, 104, 24], [30, 54, 100, 30], [256, 246, 334, 212], [250, 44, 330, 68],
    [30, 246, 104, 266], [34, 208, 112, 244], [60, 246, 140, 268], [268, 42, 338, 58], [292, 246, 340, 214], [296, 226, 340, 196]
  ];

  /* 별자리 그림 한 장: 별구름 바탕 · 별을 이은 금빛 선 · 빛무리와 반짝임 · 회전하는 별자리 고리 · 별똥별 */
  function starArt(si) {
    var sg = SIGNS[si], a = STAR_ART[si], hue = STAR_HUE[si];
    var id = 'sg' + si, st = a.st, ln = a.ln, i, j;
    var rand = rng(9173 + si * 613);
    var d = '';
    for (i = 0; i < ln.length; i++) d += 'M' + st[ln[i][0]][0] + ' ' + st[ln[i][0]][1] + 'L' + st[ln[i][1]][0] + ' ' + st[ln[i][1]][1];
    var s = '<div class="sg-art"><svg class="sg-svg" viewBox="0 0 360 300" role="img" aria-label="' + sg.n + ' 별자리 그림">';
    s += '<defs>' +
      '<radialGradient id="' + id + '-bg" cx="50%" cy="46%" r="72%"><stop offset="0%" stop-color="#352a7d"/><stop offset="34%" stop-color="#1b2257"/><stop offset="68%" stop-color="#0c1233"/><stop offset="100%" stop-color="#060a1a"/></radialGradient>' +
      '<radialGradient id="' + id + '-n1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + hue[0] + '" stop-opacity=".42"/><stop offset="46%" stop-color="' + hue[0] + '" stop-opacity=".16"/><stop offset="100%" stop-color="' + hue[0] + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + '-n2" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + hue[1] + '" stop-opacity=".38"/><stop offset="50%" stop-color="' + hue[1] + '" stop-opacity=".13"/><stop offset="100%" stop-color="' + hue[1] + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + '-n3" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffe7ad" stop-opacity=".18"/><stop offset="55%" stop-color="#bca6ff" stop-opacity=".08"/><stop offset="100%" stop-color="#bca6ff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + '-h" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#fff9ea"/><stop offset="20%" stop-color="#ffeab4" stop-opacity=".9"/><stop offset="48%" stop-color="#f5cd85" stop-opacity=".34"/><stop offset="100%" stop-color="#e3c88b" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + '-ln" gradientUnits="userSpaceOnUse" x1="40" y1="40" x2="320" y2="270"><stop offset="0%" stop-color="#fff3d0" stop-opacity=".95"/><stop offset="50%" stop-color="#f2d08a" stop-opacity=".72"/><stop offset="100%" stop-color="#d4a960" stop-opacity=".92"/></linearGradient>' +
      '<radialGradient id="' + id + '-vg" cx="50%" cy="50%" r="72%"><stop offset="60%" stop-color="#04071a" stop-opacity="0"/><stop offset="100%" stop-color="#04071a" stop-opacity=".7"/></radialGradient>' +
      '</defs>';
    s += '<rect width="360" height="300" rx="18" fill="url(#' + id + '-bg)"/>';
    /* 별구름 */
    s += '<ellipse class="sg-neb" cx="102" cy="84" rx="152" ry="116" fill="url(#' + id + '-n1)"/>' +
      '<ellipse class="sg-neb" cx="274" cy="222" rx="144" ry="112" fill="url(#' + id + '-n2)" style="animation-delay:-3.5s"/>' +
      '<ellipse class="sg-neb" cx="180" cy="150" rx="152" ry="120" fill="url(#' + id + '-n3)" style="animation-delay:-6.5s"/>';
    /* 멀리 흩뿌린 작은 배경별 + 반짝 십자별 */
    var cols = ['#dfe8ff', '#fff1cc', '#cfe0ff', '#ffe9b8', '#ffffff'], bs = '';
    for (i = 0; i < 26; i++) {
      var bx = Math.round(16 + rand() * 328), by = Math.round(14 + rand() * 272);
      var r1 = rand(), r2 = rand(), r3 = rand();
      if (bx < 56 && by < 54) continue;
      var near = false;
      for (j = 0; j < st.length; j++) if (Math.abs(bx - st[j][0]) < 22 && Math.abs(by - st[j][1]) < 22) { near = true; break; }
      if (near) continue;
      bs += '<circle class="sg-bs" cx="' + bx + '" cy="' + by + '" r="' + (0.55 + r1 * 0.95).toFixed(2) + '" fill="' + cols[i % cols.length] +
        '" style="animation-delay:-' + (r2 * 5).toFixed(2) + 's;animation-duration:' + (3.2 + r3 * 3.6).toFixed(2) + 's"/>';
    }
    for (i = 0; i < 3; i++) {
      var sx = Math.round(36 + rand() * 288), sy = Math.round(34 + rand() * 230), fl = 4 + Math.round(rand() * 2), fw = 1.1;
      bs += '<path class="sg-bsp" d="M' + sx + ' ' + (sy - fl) + 'L' + (sx + fw) + ' ' + (sy - fw) + 'L' + (sx + fl) + ' ' + sy + 'L' + (sx + fw) + ' ' + (sy + fw) + 'L' + sx + ' ' + (sy + fl) + 'L' + (sx - fw) + ' ' + (sy + fw) + 'L' + (sx - fl) + ' ' + sy + 'L' + (sx - fw) + ' ' + (sy - fw) + 'Z" fill="#fff3d6" style="animation-delay:-' + (rand() * 4).toFixed(2) + 's"/>';
    }
    s += bs;
    s += '<rect width="360" height="300" rx="18" fill="url(#' + id + '-vg)"/>';
    /* 천천히 도는 별자리 고리 (바깥 고리 + 눈금, 안쪽 점선 고리) */
    var wheel = '<circle cx="0" cy="0" r="132" class="sg-rc"/><circle cx="0" cy="0" r="121" class="sg-rc sg-rc-d"/>';
    for (i = 0; i < 12; i++) {
      var ang = i * Math.PI / 6;
      wheel += '<circle cx="' + (Math.cos(ang) * 132).toFixed(1) + '" cy="' + (Math.sin(ang) * 132).toFixed(1) + '" r="' + (i % 3 === 0 ? 2.4 : 1.3) + '" class="sg-tick"/>';
    }
    s += '<g transform="translate(180 150)"><g class="sg-wheel">' + wheel + '</g>' +
      '<g class="sg-wheel sg-wheel-b"><circle cx="0" cy="0" r="109" class="sg-rc sg-rc-f"/></g></g>';
    s += '<rect x="7" y="7" width="346" height="286" rx="13" class="sg-frame"/>';
    s += '<text class="sg-glyph" x="21" y="41">' + sg.g + '\uFE0E</text>';
    /* 별자리 선 (그려지는 모션) + 선 위를 흐르는 빛 */
    s += '<path class="sg-ln" pathLength="100" d="' + d + '" stroke="url(#' + id + '-ln)"/>';
    if (a.deco) for (i = 0; i < a.deco.length; i++) s += '<path class="sg-ldeco" d="' + a.deco[i] + '"/>';
    s += '<path class="sg-flow" pathLength="100" d="' + d + '"/>';
    /* 별: 빛무리 + 밝은 심지 + (큰 별은) 십자 광채, 별마다 다른 박자로 반짝임 */
    for (i = 0; i < st.length; i++) {
      var x = st[i][0], y = st[i][1], m = st[i][2];
      var hr = (8 + 18 * m).toFixed(1), cr = (1.5 + 2.5 * m).toFixed(1);
      var dl = (-(rand() * 4)).toFixed(2), du = (2.8 + (1 - m) * 2.8).toFixed(2);
      s += '<g class="sg-st" transform="translate(' + x + ' ' + y + ')" style="animation-delay:' + dl + 's;animation-duration:' + du + 's">' +
        '<circle class="sg-h" r="' + hr + '" fill="url(#' + id + '-h)"/><circle class="sg-c" r="' + cr + '"/>';
      if (m >= 0.78) {
        var L = Math.round(13 + 9 * m);
        s += '<path class="sg-fl" d="M0 -' + L + 'L1.8 -1.8L' + L + ' 0L1.8 1.8L0 ' + L + 'L-1.8 1.8L-' + L + ' 0L-1.8 -1.8Z" fill="#fff2c8" style="animation-delay:' + dl + 's"/>';
      }
      s += '</g>';
    }
    var sh = STAR_SHOOT[si];
    s += '<line class="sg-shoot" x1="' + sh[0] + '" y1="' + sh[1] + '" x2="' + sh[2] + '" y2="' + sh[3] + '" pathLength="100" style="animation-delay:' + (2.4 + (si % 4)) + 's"/>';
    s += '</svg></div>';
    return s;
  }

  function sunSignIndex(m, d) {
    var v = m * 100 + d;
    if (v >= 321 && v <= 419) return 0;
    if (v >= 420 && v <= 520) return 1;
    if (v >= 521 && v <= 620) return 2;
    if (v >= 621 && v <= 722) return 3;
    if (v >= 723 && v <= 822) return 4;
    if (v >= 823 && v <= 922) return 5;
    if (v >= 923 && v <= 1022) return 6;
    if (v >= 1023 && v <= 1121) return 7;
    if (v >= 1122 && v <= 1221) return 8;
    if (v >= 1222 || v <= 119) return 9;
    if (v <= 218) return 10;
    return 11;
  }

  function moonPhase() {
    var syn = 29.530588853;
    var epoch = Date.UTC(2000, 0, 6, 18, 14);
    var days = (TODAY.getTime() - epoch) / 86400000;
    var age = ((days % syn) + syn) % syn;
    var names = [
      [1.8, '신월', '새 달이 막 빛을 만들기 시작했어요. 시작하기 좋은 때예요.'],
      [5.5, '초승달', '가늘지만 또렷해요. 마음먹은 것을 천천히 키우기 좋아요.'],
      [9.2, '상현달', '반이 차오른 달이에요. 한 번 더 밀어붙이기 좋은 날이에요.'],
      [12.9, '차오르는 달', '거의 다 차요. 미뤄 둔 일을 마무리하기 좋아요.'],
      [16.6, '보름달', '가장 밝은 달이에요. 사람을 만나고 말을 나누기 좋아요.'],
      [20.3, '기우는 달', '조금씩 거두는 달이에요. 정리와 비우기가 잘 맞아요.'],
      [24.0, '하현달', '반으로 줄어든 달이에요. 안을 돌보고 쉬어 가기 좋아요.'],
      [29.53, '그믐달', '잘 정돈하고 다음 달을 기다리는 때예요.']
    ];
    for (var i = 0; i < names.length; i++) if (age < names[i][0]) return { n: names[i][1], t: names[i][2], pct: Math.round(age / syn * 100) };
    return { n: '신월', t: '새 달이 막 빛을 내기 시작했어요. 시작하기 좋은 때예요.', pct: 0 };
  }

  function renderStar() {
    var html = '<div class="hero"><p class="kicker">별이 빚은 성격</p><h1 class="script">별자리 운세</h1>' +
      '<p class="sub">태어난 날의 태양 별자리와 오늘의 별 기운</p></div>';

    var si = null;
    if (my && P.birth) {
      var b = P.birth.split('-');
      si = sunSignIndex(parseInt(b[1], 10), parseInt(b[2], 10));
      var sg = SIGNS[si];
      html += '<section class="panel" style="text-align:center">' +
        starArt(si) +
        '<p class="panel-k">✨ 태양 별자리</p>' +
        '<div class="sg-title"><i class="sg-spk">✦</i><h2 class="script sg-name">' + sg.n + '</h2><i class="sg-spk sg-spk2">✦</i></div>' +
        '<p class="tag">' + sg.el + ' · 주인 행성 ' + sg.pl + '</p>' +
        '<p class="panel-t" style="margin-top:14px">' + sg.t + '</p></section>';
    }

    var seed = (si === null ? 3 : si * 53) * 977 + jdn(TODAY.getFullYear(), TODAY.getMonth() + 1, TODAY.getDate()) + 2026;
    var r = rng(seed);
    function sc(base) { return Math.round(Math.max(24, Math.min(96, base + Math.floor(r() * 26))) / 10 * 10) / 10; }
    var scores = { love: sc(50), money: sc(50), health: sc(50), work: sc(50) };
    scores.all = Math.round((scores.love + scores.money + scores.health + scores.work) / 4 * 10) / 10;
    var color = pick(COLORS, r), num = 1 + Math.floor(r() * 9);
    function bar(label, s) {
      var segs = '', lv = scLvl(s, 10), filled = Math.round(s / 2);
      for (var i = 0; i < 5; i++) segs += '<i class="' + (i < filled ? 'on' : '') + '"></i>';
      return '<div class="row ' + lv + '"><span class="row-l">' + label + '</span><span class="bar ' + lv + '">' + segs +
        '</span><span class="row-n">' + s.toFixed(1) + '</span></div>';
    }
    html += '<section class="panel" style="text-align:center;padding-bottom:22px">' +
      '<p class="panel-k">⭐ 오늘의 별 운세 · 종합 점수</p>' +
      '<div class="score-big" style="margin-top:4px"><b class="' + scLvl(scores.all, 10) + '">' + scores.all.toFixed(1) + '</b><span>/ 10</span></div></section>';
    html += '<section class="panel"><p class="panel-k">✨ 운세 자세히 · 10점 만점</p>' +
      bar('💗 사랑', scores.love) + bar('💰 금전', scores.money) + bar('🌿 건강', scores.health) + bar('💼 일', scores.work) + '</section>';
    html += '<section class="panel"><p class="panel-k">💫 별이 건낸 말</p>' +
      line('✧', LINES.love[band(scores.love * 10)], r) +
      line('✧', LINES.money[band(scores.money * 10)], r) +
      line('✧', LINES.health[band(scores.health * 10)], r) +
      line('✧', LINES.work[band(scores.work * 10)], r) + '</section>';
    html += '<div class="luck luck-2"><div class="luck-i"><span class="luck-ic" aria-hidden="true">🎨</span><span class="luck-k">별이 주는 색</span><span class="luck-v"><i class="sw" style="background:' + color.c + '"></i>' + color.n + '</span></div>' +
      '<div class="luck-i"><span class="luck-ic" aria-hidden="true">🔢</span><span class="luck-k">별이 주는 숫자</span><span class="luck-v">' + num + '</span></div></div>';

    var mp = moonPhase();
    html += '<section class="panel"><p class="panel-k">🌙 오늘의 달</p>' +
      '<p class="script-s">' + mp.n + '</p><p class="panel-t">' + mp.t + '</p></section>';
    html += '<p class="foot">태양 별자리와 달의 위상으로 보는 재미용 풀이예요</p>';
    return html;
  }

  /* ---------- 손금 ---------- */
  var PALM = {
    life: {
      n: '🌱 생명선', k: '체력 · 생명력',
      d: [
        '길게 뻗은 생명선이에요. 크게 앓아눕기보다 꾸역꾸역 버티는 힘이 강한 쪽이에요. 쉴 때 진짜 쉬어야 오래 갑니다.',
        '가운데가 살짝 가늘어요. 몸이 보내는 신호를 일찍 알아채는 편이 좋아요. 따뜻한 물과 이른 잠이 제일의 보약이에요.',
        '힘차게 내려와 있어요. 기운이 넘쳐 오히려 무리하기 쉬워요. 오늘도 쉬는 틈을 일부러 챙겨 보세요.'
      ]
    },
    head: {
      n: '🧠 두뇌선', k: '생각 · 판단',
      d: [
        '곧게 뻗은 두뇌선이에요. 생각이 차분하고 집중하는 힘이 좋아요. 한 번 정하면 끝까지 밀어붙여요.',
        '살짝 굽은 곡선이에요. 상상력과 감수성이 풍부해서 남들이 못 보는 걸 먼저 봐요. 떠오르는 생각은 적어 두면 답이 돼요.',
        '짧고 단단한 편이에요. 오래 고민하기보다 곧바로 행동으로 옮기는 쪽이에요. 그 속도가 무기예요.'
      ]
    },
    heart: {
      n: '💗 감정선', k: '마음 · 애정',
      d: [
        '길게 이어진 감정선이에요. 정을 깊게 주고 한 번 마음을 주면 오래 가요. 서운한 말은 마음에 담아 두지 마세요.',
        '살짝 엷은 선이에요. 겉은 괜찮은 척해도 속에 무게를 많이 담아요. 웃는 얼굴 뒤에 피곤이 숨어 있을 수 있어요.',
        '굵게 이어져 있어요. 사람을 좋아하고 마음이 빨라요. 다만 기대가 크면 상처도 커지니 여유를 하나쯤 쥐어 두세요.'
      ]
    },
    fate: {
      n: '🧭 운명선', k: '일 · 흐름',
      d: [
        '뚜렷한 운명선이에요. 스스로 길을 만드는 사람이에요. 일이 되면 남들이 먼저 알아봐요.',
        '은은하게 붙어 있어요. 크게 모험하기보다 손에 익은 일에서 힘을 얻어요. 꾸준함이 운을 앞당겨요.',
        '아래쪽이 살짝 옅어요. 서른을 지나며 운이 트이기 시작해요. 그때를 위해 지금 실력을 쌓아 두면 좋아요.'
      ]
    },
    sun: {
      n: '💰 재물선', k: '돈 · 재능',
      d: [
        '손바닥에 금빛 선이 어려 있어요. 돈이 따로 몰리는 쪽이라 감각이 있어요. 남을 웃겨 주는 재주가 결국 돈이 돼요.',
        '가운데에 가까워요. 큰돈과는 멀지만 쓰고 남기는 힘이 있어요. 남긴 것만큼 쌓입니다.',
        '두 갈래로 갈라져 있어요. 한 가지보다 두 가지에 손을 대면 여유가 생겨요. 재주를 나누면 수입도 늘어요.'
      ]
    }
  };
  var PALM_ORDER = ['life', 'head', 'heart', 'fate', 'sun'];
  var PALM_PATHS = {
    heart: 'M66,146 Q105,128 158,140',
    head: 'M68,160 Q108,178 156,158',
    life: 'M74,152 Q62,182 100,216',
    fate: 'M112,214 Q110,180 114,142',
    sun: 'M138,186 Q136,160 140,142'
  };
  var PALM_SHAPE = {
    opts: ['도톰하고 손금이 깊어요', '고만고만해요', '얇고 손금이 옅어요'],
    d: [
      '손바닥이 도톰하고 손금이 깊어요. 생각만 하기보다 손이 먼저 나가는 실행파예요.',
      '손바닥이 고만고만해요. 머리와 손이 반반이라, 마음먹은 일은 차근차근 해내요.',
      '손바닥이 얇고 선이 옅어요. 섬세하고 눈치가 빨라, 남의 마음을 먼저 알아채요.'
    ]
  };
  var PALM_OPTS = {
    life: ['길고 깊어요', '가운데가 가늘어요', '짧고 힘차요'],
    head: ['곧게 뻗었어요', '살짝 굽었어요', '짧고 단단해요'],
    heart: ['길게 이어졌어요', '살짝 엷어요', '굵게 이어졌어요'],
    fate: ['뚜렷해요', '은은하게 붙었어요', '아래쪽이 옅어요'],
    sun: ['손바닥에 어려 있어요', '가운데에 가까워요', '두 갈래로 갈라졌어요']
  };
  var PALM_FULL = ['shape', 'life', 'head', 'heart', 'fate', 'sun'];
  var PALM_FULL_NAME = { shape: '🖐 손바닥 모양', life: '🌱 생명선', head: '🧠 두뇌선', heart: '💗 감정선', fate: '🧭 운명선', sun: '💰 재물선' };
  var PALM_FULL_Q = {
    shape: '손바닥은 어떤 모양인가요?',
    life: '엄지를 감싸는 선은요?',
    head: '손바닥을 가로지르는 선은요?',
    heart: '손가락 아래를 지나는 선은요?',
    fate: '손바닥 가운데 세로선은요?',
    sun: '손가락 쪽으로 올라가는 선은요?'
  };
  var PALM_CLOSE = [
    '손금은 타고난 길이 아니라, 오늘 손이 하는 일이 쌓여 만드는 길이라고 해요. 오늘도 수고했어요.',
    '선이 어떻든 이 손의 운은 이 손이 매일 하는 일에 달려 있어요. 오늘도 수고 많았어요.',
    '손바닥은 늘 일하는 사람의 것이 제일 좋은 상이라고 해요. 그런 손이에요.'
  ];
  var palmFullState = { step: -1, ans: {} };
  var palmState = { line: 'life', hand: 'right', res: null, photo: null, ai: null, aiLoading: false, aiErr: '' };

  function palmScore(key, idx, hand) {
    var seed = (my ? my.di : 13) * 53 + key.charCodeAt(0) * 17 + idx * 23 + (hand === 'right' ? 5 : 11);
    var r = rng(seed);
    return Math.round((6.2 + r() * 3.2) * 10) / 10;
  }

  function palmScoreHTML(label, s, big) {
    var segs = '', lv = scLvl(s, 10), filled = Math.round(s / 2);
    for (var i = 0; i < 5; i++) segs += '<i class="' + (i < filled ? 'on' : '') + '"></i>';
    if (big) return '<div class="score-big" style="margin-top:6px"><b class="' + lv + '">' + s.toFixed(1) + '</b><span>/ 10</span></div>';
    return '<div class="pf-sc ' + lv + '"><span class="bar ' + lv + '">' + segs + '</span><span class="pf-sc-n ' + lv + '">' + s.toFixed(1) + '</span></div>';
  }

  /* ---------- 사진 손금 AI 분석 ---------- */
  var PALM_AI_URL = 'https://api.groq.com/openai/v1/chat/completions';
  var PALM_AI_MODEL = 'qwen/qwen3.8-27b';
  var PALM_AI_PROMPT = '당신은 사진 속 손바닥을 보고 손금을 봐 주는 따뜻한 손금 상담가예요. 사진에서 보이는 손바닥의 선을 유심히 살펴보고 아래 JSON 형식만 정확히 출력하세요. 설명이나 마크다운 코드블록은 넣지 마세요.\n' +
    '{"scores":[생명선,두뇌선,감정선,운명선,재물선,손바닥 모양 점수(각 0~10 숫자)],"items":[["생명선","풀이"],["두뇌선","풀이"],["감정선","풀이"],["운명선","풀이"],["재물선","풀이"],["손바닥 모양","풀이"]],"close":"마지막 한 마디"}\n' +
    '규칙: 한국어 친근한 존댓말(~해요). 항목마다 2문장, 55자 안팎. 사진에서 실제로 보이는 선의 길이·굵기·끊김·갈림을 근거로 짚어 줄 것. 같은 문장 반복 금지. 점수는 선의 상태에 따라 5~9.5 사이에서 다르게. 마지막 close는 따뜻한 응원 한 문장.';

  function palmAiLoad() {
    try {
      var v = get('palm.ai');
      var r = v ? JSON.parse(v) : null;
      if (r && r.items && r.items.length) return r;
    } catch (e) { }
    return null;
  }

  function palmAiParse(text) {
    if (!text) return null;
    text = String(text).replace(/```[a-zA-Z]*/g, '').replace(/```/g, '');
    var a = text.indexOf('{'), b = text.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    var raw;
    try { raw = JSON.parse(text.slice(a, b + 1)); } catch (e) { return null; }
    if (!raw || !raw.items || !raw.items.length) return null;
    var items = [], scores = [], sum = 0, cnt = 0;
    for (var i = 0; i < raw.items.length; i++) {
      var it = raw.items[i];
      if (!it || it.length < 2) continue;
      items.push([String(it[0]), String(it[1])]);
      var s = Number((raw.scores || [])[i]);
      if (!isFinite(s)) s = null;
      if (s !== null) { s = Math.max(0, Math.min(10, Math.round(s * 10) / 10)); sum += s; cnt++; }
      scores.push(s);
    }
    if (!items.length) return null;
    var total = cnt ? Math.round(sum / cnt * 10) / 10 : null;
    return { items: items, scores: scores, total: total, close: raw.close ? String(raw.close) : '' };
  }

  function palmAiHTML() {
    var d = palmState.ai;
    var out = '<section class="panel tone" id="palm-full">';
    if (palmState.photo) out += '<img class="pf-photo" src="' + palmState.photo + '" alt="손바닥 사진">';
    out += '<p class="panel-k">✋ 사진으로 본 손금 풀이</p>';
    var scores = d.scores || [];
    var total = (typeof d.total === 'number') ? d.total : null;
    if (total !== null) out += '<p class="panel-k" style="margin-top:10px">⭐ 종합 점수</p>' + palmScoreHTML('종합', total, true);
    for (var i = 0; i < d.items.length; i++) {
      var sc = (typeof scores[i] === 'number') ? scores[i] : null;
      out += '<div class="pf-item"><p class="pf-k">' + palmEmoji(d.items[i][0]) + ' ' + esc(d.items[i][0]) + '</p>' +
        (sc !== null ? palmScoreHTML(d.items[i][0], sc, false) : '') +
        '<p class="panel-t">' + esc(d.items[i][1]) + '</p></div>';
    }
    if (d.close) out += '<p class="pf-close">' + esc(d.close) + '</p>';
    out += '<button type="button" class="palm-book" data-act="reanalyze">다른 사진으로 다시 분석하기</button>';
    return out + '</section>';
  }

  function palmReading() {
    var key = 'palm.' + palmState.line;
    var d = PALM[palmState.line];
    var seed = (my ? my.di : 13) * 71 + palmState.line.charCodeAt(0) * 13 + (palmState.hand === 'right' ? 3 : 7);
    var r = rng(seed);
    var idx = Math.floor(r() * d.d.length) % d.d.length;
    var txt = d.d[idx];
    var sc = palmScore(palmState.line, idx, palmState.hand);
    var handNote = palmState.hand === 'right'
      ? '오른손은 지금의 나, 자라난 결을 봐요.'
      : '왼손은 타고난 나, 나면서 가진 결을 봐요.';
    return '<section class="panel" id="palm-read"><p class="panel-k">' + d.n + ' · ' + d.k + '</p>' +
      palmScoreHTML(d.n, sc, false) +
      '<p class="panel-t">' + txt + '</p>' +
      '<p class="panel-t" style="color:var(--muted);font-size:13px">' + handNote + '</p></section>';
  }

  function palmFullLoad() {
    try {
      var v = get('palm.full');
      var r = v ? JSON.parse(v) : null;
      if (r && typeof r === 'object' && PALM_FULL) {
        for (var i = 0; i < PALM_FULL.length; i++) {
          if (typeof r[PALM_FULL[i]] !== 'number') return null;
        }
        return r;
      }
    } catch (e) { }
    return null;
  }

  function palmFullText(key, idx) {
    return key === 'shape' ? PALM_SHAPE.d[idx] : PALM[key].d[idx];
  }

  function palmFullHTML() {
    if (palmFullState.step >= 0) {
      var key = PALM_FULL[palmFullState.step];
      var opts = key === 'shape' ? PALM_SHAPE.opts : PALM_OPTS[key];
      var q = '<section class="panel" id="palm-full">';
      if (palmState.photo) q += '<img class="pf-photo" src="' + palmState.photo + '" alt="손바닥 사진">';
      q += '<p class="panel-k">✋ 종합 풀이 · ' + (palmFullState.step + 1) + ' / ' + PALM_FULL.length + '</p>' +
        '<p class="pf-q">' + PALM_FULL_NAME[key] + ' — ' + PALM_FULL_Q[key] + '</p><div class="pf-opt">';
      for (var i = 0; i < opts.length; i++) {
        q += '<button type="button" data-i="' + i + '">' + opts[i] + '</button>';
      }
      q += '</div><button type="button" class="pf-back" data-act="back">' +
        (palmFullState.step === 0 ? '그만두기' : '이전') + '</button></section>';
      return q;
    }
    if (palmState.aiLoading) {
      return '<section class="panel" id="palm-full">' +
        (palmState.photo ? '<img class="pf-photo" src="' + palmState.photo + '" alt="손바닥 사진">' : '') +
        '<p class="panel-k">✋ 사진으로 본 손금 풀이</p>' +
        '<p class="panel-t">사진 속 손금을 살펴보고 있어요. 잠시만 기다려 주세요.</p>' +
        '<div class="pf-busy"><i></i><i></i><i></i></div></section>';
    }
    if (palmState.ai) return palmAiHTML();
    if (palmState.photo) {
      return '<section class="panel" id="palm-full">' +
        '<img class="pf-photo" src="' + palmState.photo + '" alt="손바닥 사진">' +
        '<p class="panel-k">📷 사진을 올렸어요</p>' +
        (palmState.aiErr
          ? '<p class="pf-err">' + esc(palmState.aiErr) + '</p>'
          : '<p class="panel-t">아래 <b>사진으로 손금 분석하기</b>를 누르면 사진 속 손금을 보고 풀이를 써 드려요.</p>') +
        '<button type="button" class="palm-book" data-act="analyze">' +
        (palmState.aiErr ? '다시 분석하기' : '사진으로 손금 분석하기') + '</button>' +
        '</section>';
    }
    var r = palmState.res;
    if (!r) return '';
    var out = '<section class="panel" id="palm-full">';
    if (palmState.photo) out += '<img class="pf-photo" src="' + palmState.photo + '" alt="손바닥 사진">';
    var seed = 0, sum = 0;
    var itemSc = [];
    for (var i0 = 0; i0 < PALM_FULL.length; i0++) {
      var k0 = PALM_FULL[i0];
      var s0 = palmScore(k0, r[k0], r.hand);
      itemSc.push(s0); sum += s0;
    }
    var total = Math.round(sum / PALM_FULL.length * 10) / 10;
    out += '<p class="panel-k">✋ 종합 풀이 · ' + (r.hand === 'left' ? '왼손' : '오른손') + '</p>' +
      '<p class="panel-k" style="margin-top:12px">⭐ 종합 점수</p>' + palmScoreHTML('종합', total, true);
    for (var j = 0; j < PALM_FULL.length; j++) {
      var k = PALM_FULL[j];
      seed += (r[k] + 1) * (j * 7 + 3);
      out += '<div class="pf-item"><p class="pf-k">' + PALM_FULL_NAME[k] + '</p>' +
        palmScoreHTML(k, itemSc[j], false) +
        '<p class="panel-t">' + palmFullText(k, r[k]) + '</p></div>';
    }
    out += '<p class="pf-close">' + PALM_CLOSE[seed % PALM_CLOSE.length] + '</p>' +
      '<button type="button" class="pf-back" data-act="again">다시 풀기</button></section>';
    return out;
  }

  function palmSvg() {
    var inner = '<g class="palm-shape">' +
      '<rect x="62" y="44" width="24" height="86" rx="12"/>' +
      '<rect x="90" y="30" width="24" height="100" rx="12"/>' +
      '<rect x="118" y="40" width="24" height="90" rx="12"/>' +
      '<rect x="146" y="62" width="22" height="70" rx="11"/>' +
      '<rect x="52" y="112" width="120" height="104" rx="40"/>' +
      '<rect x="22" y="128" width="24" height="66" rx="12" transform="rotate(-24 34 160)"/>' +
      '</g>';
    for (var i = 0; i < PALM_ORDER.length; i++) {
      var k = PALM_ORDER[i];
      inner += '<path class="palm-line' + (palmState.line === k ? ' sel' : '') + '" data-l="' + k + '" d="' + PALM_PATHS[k] + '"/>' +
        '<path class="palm-hit" data-l="' + k + '" d="' + PALM_PATHS[k] + '"/>';
    }
    var flip = palmState.hand === 'right' ? ' transform="translate(220,0) scale(-1,1)"' : '';
    return '<svg class="palm-svg" viewBox="0 0 220 250" role="img" aria-label="' +
      (palmState.hand === 'left' ? '왼손' : '오른손') + ' 손금 그림">' +
      '<g' + flip + '>' + inner + '</g></svg>';
  }

  function renderPalm() {
    var svg = palmSvg();

    var chips = '';
    for (var j = 0; j < PALM_ORDER.length; j++) {
      var kk = PALM_ORDER[j];
      chips += '<button type="button" class="palm-chip' + (palmState.line === kk ? ' on' : '') + '" data-l="' + kk + '">' + PALM[kk].n + '</button>';
    }

    return '<div class="hero"><p class="kicker">손바닥 위의 길</p><h1 class="script">손금 보기</h1>' +
      '<p class="sub">손바닥 그림의 금을 눌러 보세요</p></div>' +
      '<div id="palm-ui"><div class="seg-mini palm-hand">' +
      '<button type="button" data-h="left"' + (palmState.hand === 'left' ? ' class="on"' : '') + '>왼손</button>' +
      '<button type="button" data-h="right"' + (palmState.hand === 'right' ? ' class="on"' : '') + '>오른손</button>' +
      '</div>' +
      '<div class="palm-wrap">' + svg + '</div>' +
      '<div class="palm-chips">' + chips + '</div></div>' +
      palmReading() +
      '<div class="palm-photo-box" id="palm-photo">' +
      '<p class="panel-k">📸 내 손바닥 사진으로 보기</p>' +
      '<div class="pf-opt">' +
      '<label class="pf-opt-btn"><input type="file" id="palm-pick" accept="image/*" class="pf-file"><span>사진 고르기</span></label>' +
      '</div>' +
      '<p class="pf-note">밝은 곳에서 손바닥을 펴고 그림자 없이 찍어 주세요. 사진은 이 폰에만 저장돼요</p>' +
      '</div>' +
      '<div id="palm-full-box">' + palmFullHTML() + '</div>' +
      '<button type="button" class="palm-book" id="palm-book">' +
      (palmFullState.step >= 0 ? '질문 그만두기' : (palmState.res ? '질문 풀이 다시 보기' : '사진 없이 질문으로 보기')) + '</button>' +
      '<p class="foot">손금은 재미로 보는 풀이예요. 사진은 분석할 때만 AI로 보내고, 결과는 이 폰에만 저장돼요</p>';
  }

  function bindPalm() {
    var root = document.getElementById('palm-ui');
    if (!root) return;
    function pickLine(l) {
      if (!PALM[l]) return;
      palmState.line = l;
      set('palm.line', l);
      var lines = root.querySelectorAll('.palm-line');
      for (var i = 0; i < lines.length; i++) lines[i].classList.toggle('sel', lines[i].getAttribute('data-l') === l);
      var chips = root.querySelectorAll('.palm-chip');
      for (var j = 0; j < chips.length; j++) chips[j].classList.toggle('on', chips[j].getAttribute('data-l') === l);
      document.getElementById('palm-read').outerHTML = palmReading();
    }
    root.addEventListener('click', function (ev) {
      var t = ev.target;
      var l = t.getAttribute && t.getAttribute('data-l');
      if (l) { pickLine(l); return; }
      var h = t.getAttribute && t.getAttribute('data-h');
      if (h) {
        palmState.hand = h;
        set('palm.hand', h);
        var btns = root.querySelectorAll('.palm-hand button');
        for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i].getAttribute('data-h') === h);
        root.querySelector('.palm-wrap').innerHTML = palmSvg();
        document.getElementById('palm-read').outerHTML = palmReading();
      }
    });

    var pickIn = document.getElementById('palm-pick');
    function onPhoto(input) {
      var f = input.files && input.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var max = 760;
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var sc = Math.min(1, max / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
          var data = cv.toDataURL('image/jpeg', 0.72);
          palmState.photo = data;
          palmState.ai = null;
          palmState.aiErr = '';
          palmState.aiLoading = false;
          palmFullState.step = -1;
          palmFullState.ans = {};
          set('palm.photo', data);
          set('palm.ai', '');
          refreshFull();
          var b = document.getElementById('palm-full');
          if (b && b.scrollIntoView) b.scrollIntoView({ block: 'start' });
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(f);
      input.value = '';
    }
    if (pickIn) pickIn.addEventListener('change', function () { onPhoto(pickIn); });

    var book = document.getElementById('palm-book');
    var box = document.getElementById('palm-full-box');
    if (!book || !box) return;
    function refreshFull() {
      box.innerHTML = palmFullHTML();
      book.textContent = palmFullState.step >= 0 ? '질문 그만두기' : (palmState.res ? '질문 풀이 다시 보기' : '사진 없이 질문으로 보기');
    }
    function analyzePalm() {
      if (!palmState.photo || palmState.aiLoading) return;
      var key = (typeof window !== 'undefined' && window.PALM_AI_KEY) ? String(window.PALM_AI_KEY).trim() : '';
      if (!key) {
        palmState.aiErr = '지금은 사진 분석을 쓸 수 없어요. 잠시 뒤에 다시 해 주세요.';
        refreshFull();
        return;
      }
      palmState.aiLoading = true;
      palmState.aiErr = '';
      palmFullState.step = -1;
      refreshFull();
      fetch(PALM_AI_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key },
        body: JSON.stringify({
          model: PALM_AI_MODEL,
          temperature: 0.8,
          max_tokens: 900,
          messages: [{ role: 'user', content: [
            { type: 'text', text: PALM_AI_PROMPT },
            { type: 'image_url', image_url: { url: palmState.photo } }
          ] }]
        })
      }).then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      }).then(function (d) {
        var c = d && d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
        var parsed = palmAiParse(c);
        if (!parsed) throw new Error('parse');
        palmState.ai = parsed;
        palmState.aiLoading = false;
        set('palm.ai', JSON.stringify(parsed));
        refreshFull();
        var b = document.getElementById('palm-full');
        if (b && b.scrollIntoView) b.scrollIntoView({ block: 'start' });
      }).catch(function () {
        palmState.aiLoading = false;
        palmState.aiErr = '지금 분석 연결이 잘 안 됐어요. 잠시 뒤에 다시 눌러 주세요.';
        refreshFull();
      });
    }
    book.addEventListener('click', function () {
      if (palmFullState.step >= 0) {
        palmFullState.step = -1;
        refreshFull();
        return;
      }
      palmFullState.step = 0;
      palmFullState.ans = {};
      refreshFull();
      var b = document.getElementById('palm-full');
      if (b && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
    });
    box.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== box && t.tagName !== 'BUTTON') t = t.parentNode;
      if (!t || t === box) return;
      var i = t.getAttribute('data-i');
      if (i !== null && palmFullState.step >= 0) {
        var key = PALM_FULL[palmFullState.step];
        palmFullState.ans[key] = parseInt(i, 10);
        palmFullState.step++;
        if (palmFullState.step >= PALM_FULL.length) {
          var res = { hand: palmState.hand };
          for (var j = 0; j < PALM_FULL.length; j++) res[PALM_FULL[j]] = palmFullState.ans[PALM_FULL[j]];
          palmState.res = res;
          palmFullState.step = -1;
          set('palm.full', JSON.stringify(res));
        }
        refreshFull();
        return;
      }
      var act = t.getAttribute('data-act');
      if (act === 'analyze' || act === 'reanalyze') {
        if (act === 'reanalyze') { palmState.ai = null; set('palm.ai', ''); }
        analyzePalm();
        return;
      }
      if (act === 'back') {
        if (palmFullState.step <= 0) palmFullState.step = -1;
        else palmFullState.step--;
        refreshFull();
      } else if (act === 'again') {
        palmFullState.step = 0;
        palmFullState.ans = {};
        refreshFull();
      }
    });
  }

  /* ---------- 화면 ---------- */
  var current = 'today';

  /* ---------- 토정비결: 한 해(세운) · 한 달(월운) · 하루(일진) 운세 달력 ---------- */
  var tjState = { y: 0, m: 0, sel: null };
  var TJ_DOW = ['일', '월', '화', '수', '목', '금', '토'];
  var TJ_YEAR_SAY = {
    good: ['올해는 씨앗을 심고 키우기 좋은 해예요. 하나를 골라 꾸준히 밀고 나가면 결실이 따라와요.', '올해는 흐름이 내 편이에요. 미뤄 둔 계획이 있다면 올해 안에 시작해 보세요.'],
    mid: ['올해는 오르내림이 고른 편이에요. 서두르지 않고 제 걸음으로 가면 나쁘지 않아요.', '올해는 작은 일상이 쌓여 큰 힘이 되는 해예요. 무리하지 않는 쪽이 이득이에요.'],
    low: ['올해는 쉬어 가며 힘을 비축하기 좋은 해예요. 큰 변화보다 몸과 마음을 돌보는 쪽이 좋아요.', '올해는 조금 더디게 가는 해예요. 서두르기보다 지키는 데 마음을 두세요.']
  };
  var TJ_MONTH_SAY = {
    good: ['기운이 올라오는 달이에요. 미뤄 둔 일을 꺼내 놓기 좋아요.', '사람과 만남이 잘 열리는 달이에요. 먼저 인사하면 좋은 소식이 따라와요.'],
    mid: ['무난하게 흘러가는 달이에요. 하나씩 정리하며 가면 좋아요.', '크고 작은 일이 고르게 오는 달이에요. 서두르지 않는 게 좋아요.'],
    low: ['살짝 더디게 가는 달이에요. 무리한 확장보다 지키는 데 집중하세요.', '지출이 새기 쉬운 달이에요. 꼭 필요한 곳에만 써 보세요.']
  };
  var TJ_DAY_SAY = {
    good: ['일이 술술 풀리는 날이에요. 먼저 웃으면 복이 따라와요.', '기대 이상의 소식이 들려올 수 있어요. 나서는 쪽이 이득이에요.', '사람을 만나기 좋은 날이에요. 좋은 인연은 인사 한마디에서 시작돼요.'],
    mid: ['평소처럼 흘러가는 날이에요. 무리하지 않으면 충분한 하루예요.', '작은 일에 욱하기 쉬운 날이에요. 한 박자 쉬었다가 말해요.', '하던 일을 차분히 이어 가기 좋은 날이에요.'],
    low: ['기운이 살짝 가라앉는 날이에요. 큰 결정은 다음 날로 미뤄 두세요.', '말이 오해를 부르기 쉬워요. 확인 한 번 더 하면 좋아요.', '지갑을 닫아 두세요. 꼭 필요한 것만 사는 게 좋아요.']
  };

  /* ---------- 토정비결 긴 풀이: 점수 5구간(1~2·3~4·5~6·7~8·9~10) × 오행(목화토금수) × 변형 ---------- */
  function tjBandIdx(s) { return s < 3 ? 0 : (s < 5 ? 1 : (s < 7 ? 2 : (s < 9 ? 3 : 4))); }
  /* 사용자 사주의 일간 오행(사주가 없으면 그 해 간지의 오행) */
  function tjMeEl(y) {
    if (my) return STEM_EL[my.d.s];
    var p = pillars(y, 7, 1, 12);
    return STEM_EL[p.y.s];
  }
  /* 같은 사람·같은 날짜면 늘 같은 문장이 나오도록 tjScore와 같은 씨앗을 쓴다 */
  function tjTxtRng(kind, y, m, d, salt) {
    var base = kind === 'y' ? jdn(y, 7, 1) : jdn(y, m, d);
    return rng(base * 977 + tjBase() * 31 + salt);
  }
  /* 항목별 점수: 그 해 점수와 사주에서 뽑은 작은 오르내림을 보태 정한다 */
  function tjItemScore(ys, i, y) {
    var r = tjTxtRng('y', y, 7, 1, 733 + i * 41);
    var v = ys + (r() * 2 - 1) * 1.7;
    if (v < 2.2) v = 2.2;
    if (v > 9.8) v = 9.8;
    return Math.round(v * 10) / 10;
  }

  /* 항목: rel — 일간 오행에서 파생한 오행(0 나, 1 식상, 2 재성, 3 관성, 4 인성) */
  var TJ_ITEMS = [
    { t: '총운', e: '🌊', rel: 0 },
    { t: '재물·수입', e: '💰', rel: 2 },
    { t: '애정·인연', e: '💗', rel: 4 },
    { t: '건강', e: '🩺', rel: 1 },
    { t: '일·직장·사업', e: '🏆', rel: 3 }
  ];

  /* 한 해 항목별 문단: [항목][점수구간][변형] */
  var TJ_YEAR_OPEN = [
    [ /* 0 총운 */
      [
        '올해는 바람이 잠시 멈춘 해예요. 새로 벌이기보다 지금 있는 것을 지키며 쉬어 가는 쪽이 좋아요.',
        '한 해의 기운이 가라앉아 있어요. 큰 결정은 미루고, 몸과 마음을 돌보는 데 마음을 쓰면 한 해가 한결 수월해져요.',
        '올해는 씨앗이 땅속에서 겨울을 나는 해예요. 조용히 내실을 다지며 다음 해를 기다려 보세요.'
      ],
      [
        '올해는 잠시 쉬어 가며 힘을 비축하기 좋은 해예요. 큰 변화보다 몸과 마음을 돌보는 쪽이 훨씬 이득이에요.',
        '흐름이 조금 더디게 가는 해예요. 남과 견주지 말고 지키는 데 마음을 두면, 다음 해를 위한 밑거름이 쌓여요.',
        '올해는 속도를 늦추라고 물길이 잠시 머문 해예요. 무리한 확장보다 지금 가진 것을 단단히 챙겨 보세요.'
      ],
      [
        '올해는 오르내림이 고른 해예요. 서두르지 않고 제 걸음으로 가면 나쁘지 않은 한 해가 돼요.',
        '큰 파도 없이 잔잔히 흐르는 해예요. 작은 일상이 쌓여 한 해 끝에는 생각보다 큰 힘이 되어 있어요.',
        '전체 흐름은 무난한 편이에요. 새로운 것보다 해 오던 일을 잘 지키는 데 마음을 두면 편안한 한 해가 돼요.'
      ],
      [
        '올해는 고개를 넘으면 넓은 들이 보이는 해예요. 조급해하지 않고 꾸준히 걸어가면 걱정보다 좋은 소식이 먼저 도착해요.',
        '한 해의 흐름이 순하고 든든하게 이어져요. 큰 변화를 한꺼번에 만들기보다 하나씩 차례차례 해내는 쪽이 복을 불러요.',
        '기운이 완만하게 올라가는 해예요. 손에 익은 일을 조금 더 정성껏 다듬으면 그 노고가 고스란히 열매로 돌아와요.'
      ],
      [
        '한 해의 큰 물줄기가 힘차게 앞으로 흘러요. 그동안 미뤄 두었던 일을 꺼내 놓기에 가장 좋은 해이니, 마음이 가는 쪽으로 한 발 내디뎌 보세요.',
        '올해는 하늘의 바람이 등 뒤에서 불어 주는 해예요. 해 보겠다고 마음먹은 일이 있다면 올해 안에 시작하는 쪽이 기운을 잘 살리는 길이에요.',
        '전체 흐름이 맑고 힘 있게 열려 있어요. 큰 결정을 미루지 말고, 올해 안에 정리하고 싶은 것 하나를 골라 시원하게 매듭지어 보세요.'
      ]
    ],
    [ /* 1 재물·수입 */
      [
        '올해는 돈의 물길이 잠시 좁아진 해예요. 새로 벌일 욕심을 내려놓고, 쓰는 곳을 하나씩 줄이면 오히려 마음이 놓여요.',
        '재물의 기운이 가라앉아 있어요. 보증이나 큰 지출은 피하고, 현실적으로 쓸 수 있는 범위를 정해 두면 한 해가 수월해요.',
        '올해는 곳간을 닫고 지키는 해예요. 작은 돈도 기록해 두고, 들어오는 수입 하나를 더 단단히 다지는 데 마음을 쓰세요.'
      ],
      [
        '올해는 지갑이 조금 얇아지는 해예요. 계획에 없던 지출이 생기기 쉬우니, 쓸 돈과 모아 둘 돈을 미리 나눠 두세요.',
        '재물의 기운이 잠시 움츠러든 해예요. 큰 장만은 미루고, 당장 꼭 필요한 것만 골라 쓰면 지갑이 한결 편해요.',
        '올해는 버는 것보다 지키는 쪽이 중요한 해예요. 남에게 보여 주기 위한 지출을 하나 줄이는 것만으로도 곳간이 든든해져요.'
      ],
      [
        '올해는 들어오는 돈과 나가는 돈이 비슷하게 흐르는 해예요. 꼭 필요한 곳에 씀씀이를 모으면 한 해가 든든하게 남아요.',
        '재물의 흐름이 무난한 편이에요. 새로운 투자나 큰 지출보다 이미 있는 것을 잘 관리하는 쪽이 안전해요.',
        '올해는 돈이 머무는 시간이 짧은 해예요. 들어오는 대로 크게 써 버리지 말고, 남겨 두는 버릇 하나만 들이면 좋아요.'
      ],
      [
        '올해는 씨 뿌린 만큼 고르게 거두는 해예요. 욕심내어 크게 벌이기보다 해 오던 방식으로 견실하게 쌓아 가면 곳간이 넉넉해져요.',
        '수입이 완만하게 고개를 드는 해예요. 지출 내역을 한 달에 한 번만 들여다보아도 새는 돈이 눈에 보이게 줄어요.',
        '올해는 티끌이 모여 산이 되는 돈의 기운이에요. 작은 적립 하나, 작은 판매 하나를 꾸준히 이어 가 보세요.'
      ],
      [
        '올해는 곳간의 문이 활짝 열려요. 벌이가 들어오는 길이 여러 갈래로 열리니, 한 가지 수입원만 기대지 말고 손에 맞는 길을 곁들여 보세요.',
        '돈의 흐름이 맑고 힘차게 돌아요. 들어오는 만큼 새나가지 않게 틈을 막아 두면, 올해 모은 것이 내년에 커다란 버팀목이 돼요.',
        '올해는 부지런한 손끝에 돈이 따라오는 해예요. 단골을 더 소중히 챙기고 작은 수입도 소홀히 하지 않으면 복이 늘어나요.'
      ]
    ],
    [ /* 2 애정·인연 */
      [
        '올해는 사람과의 거리가 조금 멀어지기 쉬운 해예요. 기대를 크게 두기보다 서운해도 한 번 더 다정하게 말해 보세요.',
        '인연의 물길이 잠시 멈춘 해예요. 새로운 만남에 조급해하지 말고, 나를 아껴 주는 사람 곁에서 쉬어 가세요.',
        '올해는 마음의 문을 조금만 닫아 두고 나를 지키는 해예요. 억지로 맞추려 하지 않아도 진심이 통하는 사람은 곁에 남아요.'
      ],
      [
        '올해는 마음이 조금 예민해지기 쉬운 해예요. 서운한 마음이 들면 바로 따지기보다 하루 묵혀서 차분히 말해 보세요.',
        '인연의 기운이 잠시 가라앉아요. 새로 사람을 넓히기보다 마음 놓고 기댈 수 있는 몇 사람에게 마음을 모으는 쪽이 좋아요.',
        '올해는 사람에게 기대려 하기보다 나를 먼저 돌보는 해예요. 내가 편안해지면 곁의 관계도 자연히 부드러워져요.'
      ],
      [
        '올해는 인연의 흐름이 잔잔한 해예요. 특별한 일보다 평소처럼 곁을 지켜 주는 정성이 관계를 지탱해 줘요.',
        '사람과의 사이가 고르게 흘러요. 짜증이 날 때 한 박자 쉬었다 말하면 괜한 오해를 덜 수 있어요.',
        '올해는 가까운 사람의 소중함을 다시 한번 느끼는 해예요. 먼 곳만 바라보지 말고 곁의 인연을 먼저 챙겨 보세요.'
      ],
      [
        '올해는 사람과의 사이가 한결 부드러워지는 해예요. 오해가 쌓인 인연이 있다면 올해 먼저 웃어 주는 쪽이 좋아요.',
        '인연의 기운이 완만하게 무르익어요. 자주 보지 못하던 사람에게도 안부를 건네면 오래 가는 정이 다시 쌓여요.',
        '올해는 마음을 나눌 사람이 곁에 있는 해예요. 바쁜 일정 사이에도 소중한 사람과 밥 한 끼 나눌 틈을 만들어 보세요.'
      ],
      [
        '올해는 사람의 마음이 따뜻하게 열리는 해예요. 곁에 있는 다정한 인연이 더 가까워지고, 새로운 만남이 있으면 반갑게 맞아 주세요.',
        '인연의 꽃이 활짝 피는 해예요. 마음이 가는 사람에게 먼저 안부를 전하면 그 한마디가 따뜻한 관계로 이어져요.',
        '올해는 좋은 인연이 곁으로 찾아오는 해예요. 소개나 모임으로 이어지는 자리도 귀하게 여기면 복이 따라와요.'
      ]
    ],
    [ /* 3 건강 */
      [
        '올해는 몸의 기운이 약해 쉬어 가기가 꼭 필요한 해예요. 큰 일정은 줄이고 잠과 식사를 가장 먼저 챙겨 주세요.',
        '올해는 몸이 보내는 작은 신호를 잘 살펴야 해요. 피곤하거나 아픈 기운이 오래가면 미루지 말고 진료를 받아 보세요.',
        '기운이 가라앉는 해이니 무리한 다이어트나 갑작스러운 운동은 피하세요. 따뜻하게 먹고 편안히 자는 것이 가장 좋은 약이에요.'
      ],
      [
        '올해는 몸이 조금 무거워지기 쉬운 해예요. 무리한 일정보다 잠과 식사를 먼저 챙기고 틈틈이 쉬어 가세요.',
        '몸의 기운이 가라앉기 쉬워요. 피곤을 참고 일을 이어 가기보다 하루에 한 번은 꼭 몸을 눕혀 쉬는 시간을 만들어 주세요.',
        '올해는 컨디션의 기복이 있는 해예요. 날이 급격히 바뀔 때 몸이 먼저 반응하니 따뜻하게 입고 목을 아끼세요.'
      ],
      [
        '올해는 몸의 기운이 고르게 흘러요. 무리하게 일정을 몰아넣지 않으면 큰 어려움 없이 지낼 수 있어요.',
        '컨디션이 오르내리는 해예요. 피곤함을 참지 말고 그날그날 조금씩 쉬어 주는 쪽이 좋아요.',
        '올해는 몸에게 조금 더 관심을 기울이면 좋은 해예요. 정기 검진이나 가벼운 스트레칭 하나만 지켜도 한 해가 편해요.'
      ],
      [
        '올해는 몸의 흐름이 대체로 고른 해예요. 바쁠수록 쉬는 시간을 먼저 정해 두면 한 해 내내 컨디션을 지킬 수 있어요.',
        '몸의 기운이 든든하게 받쳐 줘요. 다만 오래 앉아 있는 시간이 길어지기 쉬우니 한 시간에 한 번은 허리를 펴고 걸어 보세요.',
        '올해는 큰 탈 없이 지날 수 있는 해예요. 잠들기 전 손을 풀어 주고 따뜻한 물을 충분히 마시면 그 흐름이 더 오래가요.'
      ],
      [
        '올해는 몸의 기운이 맑게 도는 해예요. 컨디션이 좋은 날이 많으니 규칙적인 습관 하나를 들이면 그 힘이 한 해 내내 버팀목이 돼요.',
        '몸과 마음이 한결 가벼운 해예요. 잘 자고 잘 먹는 기본을 지키면 하고 싶은 일을 지치지 않고 이어 갈 수 있어요.',
        '올해는 기운이 충만해 컨디션 기복이 적은 해예요. 지금의 좋은 흐름을 이어 가도록 가벼운 산책 하나만 꾸준히 해 보세요.'
      ]
    ],
    [ /* 4 일·직장·사업 */
      [
        '올해는 일의 흐름이 무겁게 느껴질 수 있는 해예요. 힘든 날일수록 혼자 다 짊어지지 말고 먼저 쉬며 기운을 추스르세요.',
        '하는 일에 어려움이 겹치기 쉬운 해예요. 무리한 확장은 미루고 지금 있는 자리를 지키며 때를 기다리는 쪽이 좋아요.',
        '올해는 샵의 일이 한 박자 느려지는 해예요. 조바심 내지 말고 작은 정리와 준비를 쌓아 두면 다음 해에 길이 열려요.'
      ],
      [
        '올해는 일에 속도가 조금 더뎌지는 해예요. 손님이 뜸한 날은 조급해하지 말고 샵을 정리하고 기술을 다듬는 시간으로 써 보세요.',
        '하는 일에 작은 걸림돌이 생기기 쉬운 해예요. 새로 벌이기보다 예약과 정산을 꼼꼼히 챙기는 데 마음을 두세요.',
        '올해는 일의 기운이 잠시 쉬어 가는 해예요. 무리하게 일정을 늘리기보다 지금 오는 손님 한 분 한 분을 더 정성껏 모시면 좋아요.'
      ],
      [
        '올해는 일의 흐름이 무난한 해예요. 새로운 시도보다 해 오던 일을 흔들림 없이 이어 가는 데 마음을 두면 좋아요.',
        '하는 일이 잔잔하게 흘러요. 작은 불편을 그때그때 고쳐 나가면 한 해 끝에는 훨씬 편안한 자리가 돼 있어요.',
        '올해는 일과 쉼의 균형이 중요한 해예요. 하루의 일정을 조금 여유 있게 잡으면 오히려 일이 매끄럽게 풀려요.'
      ],
      [
        '올해는 일이 차근차근 자리를 잡아 가는 해예요. 크게 벌이기보다 해 오던 일을 더 정성껏 다듬으면 손님의 발길이 꾸준해져요.',
        '하는 일에 힘이 실리는 해예요. 손님이 남긴 후기를 살펴 작은 것 하나를 고쳐 보면 그 정성이 그대로 돌아와요.',
        '올해는 샵의 하루하루가 단단해지는 해예요. 일정을 무리하게 늘리기보다 비는 시간을 잘 쉬며 쓰는 쪽이 오래가요.'
      ],
      [
        '올해는 일의 판이 넓게 열리는 해예요. 샵의 새로운 메뉴나 이벤트를 꺼내 놓기 좋으니 손님께 먼저 다정히 알려 보세요.',
        '하는 일에 기운이 크게 실려요. 그동안 다듬은 시술의 결이 빛을 보는 해이니 자신 있는 분야를 더 또렷하게 세워 보세요.',
        '올해는 노력한 만큼 이름이 따라오는 해예요. 예약의 빈 곳을 꼼꼼히 채우고 단골 손님과의 인연을 더 깊게 쌓으면 큰 열매가 되어요.'
      ]
    ]
  ];

  /* 한 해 오행 한 줄: [오행][변형] */
  var TJ_YEAR_EL = [
    [
      '올해는 나무가 뿌리를 내리듯 자라나는 기운이 함께해요.',
      '푸른 나무의 기운이 곁에 있어 새로 배우거나 시작하는 일이 작더라도 꾸준히 이어 가기 좋아요.',
      '뻗어 나가는 나무의 기운처럼 사람을 먼저 챙기고 관계를 넓히면 그만큼 길이 열려요.',
      '싹이 트는 기운이 함께하니 급하게 열매를 바라기보다 물을 주는 마음으로 가꿔 보세요.'
    ],
    [
      '올해는 불꽃이 위로 오르는 기운이 함께해요.',
      '환하게 비추는 불의 기운이 곁에 있으니 나서는 자리나 사람들 앞에 설 일이 있으면 반갑게 받아들이세요.',
      '따스한 불기운이 올해를 데워 주니 기분이 오르는 날엔 하고 싶던 일을 하나씩 꺼내 보세요.',
      '불의 기운이 왕성한 해이니 열정이 앞서기 쉬워 중요한 결정은 하룻밤 자고 나서 해도 늦지 않아요.'
    ],
    [
      '올해는 땅이 품어 주는 기운이 함께해요.',
      '두텁고 넉넉한 흙의 기운이 곁에 있으니 사람과 살림을 아끼고 챙기는 일에 마음을 쓰면 좋아요.',
      '가운데를 잡아 주는 토의 기운이 올해를 받쳐 주니 오르내림이 있어도 중심만 잡으면 흔들리지 않아요.',
      '쌓아 올리는 흙의 기운이 함께하니 작은 저축과 작은 정리가 한 해 끝에 큰 힘이 되어 돌아와요.'
    ],
    [
      '올해는 쇠가 결을 다듬는 기운이 함께해요.',
      '단단한 금의 기운이 곁에 있으니 약속과 마감을 지키는 쪽이 신뢰를 만들어 줘요.',
      '맑게 가려내는 쇠의 기운이 올해를 받쳐 주니 사고 싶은 것과 꼭 필요한 것을 나눠 보면 지갑이 편해져요.',
      '벼리는 쇠의 기운이 함께하니 때로는 단호하게 정리하는 결단이 다음 길을 열어 줘요.'
    ],
    [
      '올해는 물이 흐르듯 유연한 기운이 함께해요.',
      '고요히 스며드는 수의 기운이 곁에 있으니 쉬어 가며 생각을 정리할수록 길이 또렷해져요.',
      '깊이 흐르는 물의 기운이 올해를 받쳐 주니 서두르지 않아도 때가 되면 물길처럼 이어져요.',
      '맑은 물의 기운이 함께하니 감정이 흔들리는 날엔 따뜻한 물 한 잔처럼 나를 먼저 달래 주세요.'
    ]
  ];

  /* 한 해 문단 맺음 한 줄: [점수구간][변형] */
  var TJ_YEAR_CLOSE = [
    [
      '기운이 가라앉은 해일수록 나를 아끼는 쪽이 가장 좋은 처방이에요. 큰 결정은 미뤄 두세요.',
      '바람이 잠시 멈춘 해예요. 있는 것을 지키며 조용히 힘을 기르면 다음 해가 열려요.',
      '올해의 무거움은 영원하지 않아요. 쉬어 가며 곁의 다정한 사람을 곁에 두세요.',
      '서두르지 말고 몸과 마음을 먼저 챙기세요. 봄은 조금 늦게라도 찾아와요.'
    ],
    [
      '더디게 가는 해일수록 몸과 마음을 먼저 돌보는 쪽이 이득이에요. 서두르지 마세요.',
      '잠시 쉬어 가는 해예요. 지키는 데 마음을 두면 다음 걸음을 위한 힘이 쌓여요.',
      '기운이 가라앉는 해일수록 작은 것에 감사하는 마음이 큰 버팀목이 돼요.',
      '올해는 크게 벌이기보다 내실을 다지는 해예요. 조급해하지 말고 때를 기다려 보세요.'
    ],
    [
      '무난한 흐름일수록 작은 성실함이 큰 힘이 돼요. 하루하루를 차분히 챙겨 보세요.',
      '서두르지 않아도 괜찮은 해예요. 지금의 자리를 잘 지키는 것만으로 충분해요.',
      '오르내림이 있는 해일수록 마음의 중심을 잡아 주세요. 작은 기쁨을 자주 눈여겨보세요.',
      '한 해의 기운이 고른 편이니 무리하지 않고 제 속도로 가면 좋아요.'
    ],
    [
      '한 해의 흐름이 든든하니 작은 습관 하나를 꾸준히 이어 가 보세요.',
      '좋은 기운이 곁에 있으니 서두르지 않고 제 걸음으로 가면 충분해요.',
      '올해의 복은 꾸준함에서 나와요. 해 오던 일을 조금 더 정성껏 이어 가 보세요.',
      '기운이 무르익어 가는 해이니 마음에 새긴 목표 하나는 놓지 마세요.'
    ],
    [
      '한 해의 기운이 크게 실려 있으니 마음먹은 일 하나는 자신 있게 밀고 나가 보세요.',
      '좋은 흐름이 오고 있으니 감사한 마음을 잊지 않으면 복이 더 오래 머물러요.',
      '올해는 미룰수록 아까운 해예요. 마음이 가는 쪽으로 한 걸음만 먼저 내디뎌 보세요.',
      '넘치는 기운을 혼자만 쓰기보다 곁과 나누면 좋은 일이 더 크게 돌아와요.'
    ]
  ];

  /* 한 달 문단: [점수구간][변형] */
  var TJ_MONTH_OPEN = [
    [
      '이 달은 기운이 가라앉아 쉬어 가기가 꼭 필요한 달이에요. 큰 일정은 줄이고 잠과 식사를 먼저 챙기세요.',
      '이 달은 바람이 잠시 멈춘 달이에요. 새로 벌이기보다 있는 것을 지키며 조용히 힘을 기르세요.',
      '이 달은 마음이 예민해지기 쉬운 달이에요. 서운한 마음이 들면 하루 묵혀서 말하는 쪽이 좋아요.',
      '이 달은 흐름이 무겁게 느껴질 수 있어요. 혼자 다 짊어지지 말고 곁의 다정한 사람에게 기대 보세요.'
    ],
    [
      '이 달은 기운이 살짝 가라앉는 달이에요. 무리한 확장보다 지키는 데 집중하면 마음이 한결 편해요.',
      '이 달은 속도를 조금 늦추라고 이르는 달이에요. 큰 결정은 미루고 해 오던 일을 차분히 이어 가세요.',
      '이 달은 지출이 새기 쉬운 달이에요. 꼭 필요한 곳에만 써 보면 한 달이 든든하게 남아요.',
      '이 달은 흐름이 조금 더디게 가는 달이에요. 조급해하지 말고 몸과 마음을 돌보는 데 마음을 쓰세요.'
    ],
    [
      '이 달은 오르내림이 고른 달이에요. 서두르지 않고 제 걸음으로 가면 나쁘지 않은 한 달이 돼요.',
      '이 달은 잔잔하게 흘러가는 달이에요. 특별한 일보다 하루하루를 차분히 챙기는 쪽이 편안해요.',
      '이 달은 크고 작은 일이 고르게 오는 달이에요. 무리하지 않고 하나씩 정리해 가면 충분해요.',
      '이 달은 흐름이 무난한 달이에요. 새로운 시도보다 해 오던 일을 흔들림 없이 이어 가기 좋아요.'
    ],
    [
      '이 달은 기운이 완만하게 무르익는 달이에요. 서두르지 않고 차근차근하면 걱정보다 좋은 결과가 먼저 와요.',
      '이 달은 흐름이 순하게 이어지는 달이에요. 해 오던 일을 조금 더 정성껏 다듬으면 그 노고가 고스란히 돌아와요.',
      '이 달은 사람과의 사이가 부드러워지는 달이에요. 먼저 웃어 주면 그 마음이 고스란히 돌아오는 달이에요.',
      '이 달은 한 걸음씩 앞으로 나아가기 좋은 달이에요. 작은 목표 하나를 정해 두고 꾸준히 이어 가 보세요.'
    ],
    [
      '이 달은 기운이 힘차게 올라오는 달이에요. 미뤄 두었던 일을 꺼내 놓기에 좋으니 마음이 가는 일 하나를 먼저 시작해 보세요.',
      '이 달은 바람이 등 뒤에서 불어 주는 달이에요. 사람과 만남이 잘 열리니 먼저 인사 한마디 건네면 좋은 소식이 따라와요.',
      '이 달은 하는 일마다 물길이 트이는 달이에요. 자신 있는 일에 조금 더 힘을 실어 보면 기대 이상의 결실이 와요.',
      '이 달은 기분 좋은 소식이 먼저 찾아오는 달이에요. 마음에 품어 두었던 계획을 꺼내 놓기 딱 좋은 때예요.'
    ]
  ];

  /* 한 달 오행 한 줄: [오행][변형] */
  var TJ_MONTH_EL = [
    [
      '봄기운 같은 목의 기운이 어울리니 새로 배우고 시작하는 일이 잘 자라요.',
      '나무가 뻗어 나가듯 사람과 관계가 넓어지는 달이에요.',
      '푸른 목의 기운이 함께해 마음이 앞으로 향하는 달이에요.',
      '싹이 트는 기운처럼 미뤄 둔 일을 다시 꺼내 보기 좋아요.'
    ],
    [
      '불꽃처럼 기운이 위로 오르니 사람들 앞에 서는 일이 잘 맞아요.',
      '따스한 불기운이 감정을 데워 주니 마음이 가는 쪽으로 움직여 보세요.',
      '환한 화의 기운이 함께해 하는 일에 열정이 붙는 달이에요.',
      '불의 기운이 왕성하니 열정이 앞서기 쉬워 한 박자 쉬어 가세요.'
    ],
    [
      '흙처럼 중심을 잡아 주는 달이에요. 서두르지 않아도 자리가 단단해져요.',
      '두텁고 넉넉한 토의 기운이 사람과 살림을 챙기기 좋게 해요.',
      '가운데를 잡아 주는 토의 기운이 함께해 마음이 든든해지는 달이에요.',
      '쌓아 올리는 흙의 기운처럼 작은 정리와 저축이 힘이 되는 달이에요.'
    ],
    [
      '쇠처럼 결을 다듬기 좋은 달이에요. 군더더기를 덜어 내면 길이 또렷해져요.',
      '단단한 금의 기운이 약속과 마감을 지키기 좋게 해요.',
      '맑게 가려내는 쇠의 기운이 함께해 씀씀이를 정리하기 좋아요.',
      '벼리는 금의 기운처럼 때로는 단호한 정리가 다음 길을 열어요.'
    ],
    [
      '물이 흐르듯 유연하게 돌아가는 지혜가 필요한 달이에요.',
      '고요히 스며드는 수의 기운이 마음을 가라앉혀 생각을 정리하기 좋아요.',
      '깊이 흐르는 물처럼 서두르지 않아도 때가 되면 길이 열려요.',
      '맑은 수의 기운이 함께해 감정이 흔들리는 날엔 나를 먼저 달래 주세요.'
    ]
  ];

  /* 이 달에 조심할 것: [점수구간][변형] */
  var TJ_MONTH_WARN = [
    [
      '기운이 가라앉은 달이에요. 큰 결정과 새로 벌이는 일은 미루고 몸과 마음을 돌보는 데 마음을 쓰세요.',
      '바람이 멈춘 달일수록 사람과 부딪히지 않게 말을 조심하세요. 따지기보다 한 박자 쉬어 가세요.',
      '지갑을 단단히 닫아 두세요. 꼭 필요한 것 외의 지출은 다음 달로 넘겨 보세요.',
      '기운이 약한 달일수록 일정을 몰아넣지 말고 잠과 식사를 먼저 챙겨 주세요.'
    ],
    [
      '기운이 가라앉는 달일수록 큰 결정은 미뤄 두세요. 중요한 계약이나 지출은 다음 달로 넘기는 편이 좋아요.',
      '속도가 느려지는 달일수록 말이 오해를 부르기 쉬워요. 확인 한 번 더 하고 답해 주세요.',
      '지출이 새기 쉬운 달일수록 지갑을 닫아 두세요. 꼭 필요한 것만 사는 것만으로 충분해요.',
      '몸이 무거워지기 쉬운 달이에요. 무리한 일정을 몰아넣지 말고 틈틈이 쉬어 가세요.'
    ],
    [
      '오르내림이 있는 달일수록 작은 일에 욱하기 쉬워요. 한 박자 쉬었다 말하면 괜한 오해를 덜어요.',
      '무난한 달일수록 일정이 겹치기 쉬워요. 약속을 미리 적어 두면 헷갈리지 않아요.',
      '잔잔한 달일수록 지출이 새기 쉬워요. 쓸 돈과 모아 둘 돈을 미리 나눠 두세요.',
      '흐름이 고른 달일수록 새로운 것에 괜한 욕심이 생기기 쉬워요. 지금 있는 것부터 잘 챙기세요.'
    ],
    [
      '흐름이 좋은 달일수록 마감을 앞두고 서두르기 쉬워요. 여유 있게 계획을 세워 두면 그 기운을 온전히 누려요.',
      '일이 잘 풀리는 달일수록 오늘 할 일을 내일로 미루지 마세요. 그때그때 해 두면 한 달이 한결 가벼워요.',
      '기운이 오르는 달일수록 몸의 피로를 놓치기 쉬워요. 늦게까지 일을 이어 가기보다 잠을 먼저 챙기세요.',
      '사람과의 만남이 잘 열리는 달일수록 그 자리에서 한 말을 조심하세요. 농담이 오해가 되지 않게 살펴 주세요.'
    ],
    [
      '기운이 좋은 달일수록 마음이 먼저 들떠 지갑이 열리기 쉬워요. 충동적으로 사고 싶은 것은 하루 묵혔다가 결정하세요.',
      '일이 술술 풀리는 달일수록 말이 앞서기 쉬워요. 약속은 입 밖으로 꺼내기 전에 한 번 더 확인하세요.',
      '좋은 기운에 취해 무리하게 일정을 몰아넣지 마세요. 쉬는 시간을 먼저 정해 두면 그 기운이 더 오래가요.',
      '잘 풀리는 달일수록 주변을 살피는 여유가 필요해요. 남의 부탁을 다 받아 주다 지치지 않도록 선을 지켜 주세요.'
    ]
  ];

  /* 전월 대비 한 줄: [오르는/내리는/고른][변형] */
  var TJ_MONTH_DIFF = {
    up: [
      '기운이 올라오는 달이니 미뤄 둔 일을 꺼내 보세요.',
      '지난달보다 흐름이 트여요. 먼저 움직이는 쪽이 좋은 소식을 불러요.',
      '한 걸음 더 나아가기 좋은 흐름이에요. 자신 있는 일에 힘을 실어 보세요.',
      '오르는 기운을 타고 작은 도전 하나를 해 보기 좋은 달이에요.'
    ],
    down: [
      '조금 천천히 가는 달이니 무리하지 말고 지키는 데 마음을 두세요.',
      '흐름이 한 박자 느려져요. 서두르기보다 쉬어 가며 힘을 아끼는 쪽이 좋아요.',
      '기운이 살짝 가라앉는 달이니 큰 결정은 미뤄 두세요.',
      '지난달보다 속도를 줄이라고 이르는 달이에요. 몸과 마음을 먼저 돌보세요.'
    ],
    flat: [
      '지난달과 비슷하게 고른 흐름이에요. 한결같이 제 걸음으로 가면 좋아요.',
      '지난달과 큰 차이 없이 잔잔해요. 하루하루를 차분히 챙기기 좋은 달이에요.',
      '흐름이 이어지는 달이에요. 해 오던 일을 흔들림 없이 이어 가 보세요.',
      '지난달의 기운이 그대로 이어져요. 무리하지 않으면 편안한 달이 돼요.'
    ]
  };

  /* 하루 문단: 일진 소개 변형 / 점수구간 문장 / 십성 관계(0 비견·1 식상·2 재성·3 관성·4 인성) 문장 / 오늘의 한마디 */
  var TJ_DAY_INTRO = [
    '오늘 일진은 {i}, {e} 기운이 도는 날이에요.',
    '오늘은 {e}의 기운이 흐르는 {i}이에요.',
    '오늘은 {e} 기운을 품은 {i}이에요.',
    '오늘의 일진은 {i}, {e} 기운이 함께하는 날이에요.'
  ];
  var TJ_DAY_OPEN = [
    [
      '기운이 무겁게 가라앉은 날이에요.',
      '큰 결정을 미뤄 두는 게 좋은 날이에요.',
      '몸과 마음을 쉬어 가야 하는 날이에요.',
      '흐름이 막혀 조급해지기 쉬운 날이에요.',
      '작은 일에도 지치기 쉬운 날이에요.',
      '평소보다 모든 것이 무겁게 느껴지는 날이에요.'
    ],
    [
      '기운이 살짝 가라앉는 날이에요.',
      '일이 조금 더디게 풀릴 수 있는 날이에요.',
      '마음이 예민해지기 쉬운 날이에요.',
      '한 박자 쉬어 가는 게 좋은 날이에요.',
      '속도가 내키지 않는 날이에요.',
      '일이 꼬이기 쉬우니 서두르지 않는 게 좋아요.'
    ],
    [
      '평소처럼 잔잔하게 흘러가는 날이에요.',
      '크고 작은 일이 고르게 오는 무난한 날이에요.',
      '하던 일을 차분히 이어 가기 좋은 날이에요.',
      '무리하지 않으면 충분히 괜찮은 날이에요.',
      '특별한 일 없이 평범하게 흐르는 날이에요.',
      '하루를 무리 없이 보내기 좋은 날이에요.'
    ],
    [
      '기운이 완만하게 올라 일이 손에 잘 붙는 날이에요.',
      '서두르지 않으면 좋은 결과가 따라오는 날이에요.',
      '사람과의 만남이 잘 열리고 대화가 부드러운 날이에요.',
      '해 오던 일을 하나씩 해내기 좋은 날이에요.',
      '기운이 서서히 올라 기분 좋은 날이에요.',
      '작은 일 하나를 끝내 두면 뿌듯한 날이에요.'
    ],
    [
      '흐름이 활짝 열려 일이 술술 풀리는 날이에요.',
      '기대 이상의 좋은 소식이 들려올 수 있는 날이에요.',
      '나서는 쪽이 이득인, 자신감이 붙는 날이에요.',
      '하는 일마다 물길이 트이는 든든한 날이에요.',
      '기운이 넘쳐 자신 있게 움직일 수 있는 날이에요.',
      '좋은 기운이 곁에 있어 마음이 가벼운 날이에요.'
    ]
  ];
  var TJ_DAY_REL = [
    [
      '내 기운이 또렷한 날이라 내 판단을 믿고 움직여도 좋아요.',
      '나와 같은 기운이 도는 날이라 내 일에 집중하기 좋아요.',
      '내 편이 되어 주는 기운이니 남 눈치보다 내 페이스로 가세요.',
      '스스로에게 힘이 솟는 날이라 미뤄 둔 내 일 하나를 먼저 하면 좋아요.'
    ],
    [
      '표현과 재주가 살아나는 기운이니 하고 싶은 말을 다정하게 꺼내 보세요.',
      '손끝이 가는 일이 잘 풀리는 기운이니 좋아하는 일에 시간을 써 보세요.',
      '내 안의 것을 밖으로 꺼내기 좋은 기운이니 작은 창작이나 대화가 운을 열어요.',
      '기운이 밖으로 뻗어 나가는 날이라 먹고 웃고 나누는 일이 잘 맞아요.'
    ],
    [
      '기회와 결실이 곁에 오는 기운이니 작은 제안도 반갑게 받아 보세요.',
      '돈과 결과가 따라오기 쉬운 기운이니 미뤄 둔 정산이나 거래를 정리해 보세요.',
      '손에 결과가 잡히는 기운이니 자신 있는 일을 밀고 나가면 좋아요.',
      '내가 다루는 기운이 도는 날이라 지출을 살피고 꼭 필요한 곳에만 써 보세요.'
    ],
    [
      '일과 책임이 다가오는 기운이니 맡은 일을 차분히 해내면 신뢰를 얻어요.',
      '나를 다스리는 기운이 도는 날이라 규칙과 약속을 지키면 복이 따라와요.',
      '어깨가 조금 무거워질 수 있는 기운이니 일정에 여유를 두고 움직이세요.',
      '나아가야 할 방향이 또렷해지는 기운이니 우선순위를 정해 움직여 보세요.'
    ],
    [
      '귀인과 도움이 곁에 오는 기운이니 고마운 사람에게 먼저 연락해 보세요.',
      '배움과 쉼이 어울리는 기운이니 책을 읽거나 생각을 정리하기 좋아요.',
      '나를 도와주는 기운이 도는 날이라 남의 도움을 사양하지 말고 받아 보세요.',
      '마음을 가라앉히기 좋은 기운이니 서두르지 말고 차분히 하루를 보내세요.'
    ]
  ];
  var TJ_DAY_ONE = [
    [
      '서두르지 말고 숨을 한번 고르세요.',
      '어려운 일은 미루고 쉬어 가요.',
      '한 큰 숨 쉬고 천천히 움직이세요.',
      '곁의 다정한 사람에게 기대도 돼요.'
    ],
    [
      '큰 결정은 내일로 미뤄 두세요.',
      '말은 한 번 더 확인하고 꺼내요.',
      '지갑은 조금만 닫아 두세요.',
      '오늘은 나를 먼저 챙겨 주세요.'
    ],
    [
      '한 박자 쉬었다 말해요.',
      '무리하지 않으면 괜찮은 하루예요.',
      '작은 것 하나만 정리해 보세요.',
      '하던 일을 차분히 이어 가세요.'
    ],
    [
      '차분히 해내면 좋은 결과가 와요.',
      '하고 싶던 일 하나를 꺼내 보세요.',
      '먼저 건네는 인사가 좋은 인연을 불러요.',
      '꾸준함이 오늘의 복이에요.'
    ],
    [
      '먼저 웃으면 복이 따라와요.',
      '나서는 쪽이 이득인 날이에요.',
      '미뤄 둔 일 하나, 오늘 끝내 보세요.',
      '좋은 기운은 나눌수록 커져요.'
    ]
  ];

  /* 한 해 풀이: 5개 항목(총운·재물·애정·건강·일) 문단. 항목별로 접었다 펼 수 있다 */
  function tjYearReadHTML(y, ys) {
    var me = tjMeEl(y), i;
    var out = '<div class="tj-read tj-yread"><p class="tj-read-k">항목을 톡 누르면 그 풀이가 펼쳐져요</p>';
    for (i = 0; i < TJ_ITEMS.length; i++) {
      var it = TJ_ITEMS[i];
      var is = tjItemScore(ys, i, y);
      var b = tjBandIdx(is), el = (me + it.rel) % 5;
      var r = tjTxtRng('y', y, 7, 1, 811 + i * 67);
      var op = pick(TJ_YEAR_OPEN[i][b], r);
      var elLine = pick(TJ_YEAR_EL[el], r);
      /* 맺음 한 줄은 항목마다 돌려 가면서 골라 다섯 항목이 겹치지 않게 */
      var cl = TJ_YEAR_CLOSE[b][(i + jdn(y, 7, 1)) % TJ_YEAR_CLOSE[b].length];
      var para = op + ' ' + elLine + ' ' + cl;
      out += '<details class="tj-item"' + (i === 0 ? ' open' : '') + '>' +
        '<summary class="tj-item-h"><span class="tj-item-t">' + it.e + ' ' + it.t + '</span>' +
        '<span class="tj-num ' + scLvl(is, 10) + ' tj-item-s">' + is.toFixed(1) + '</span></summary>' +
        '<p class="tj-item-p">' + para + '</p></details>';
    }
    return out + '</div>';
  }

  /* 한 달 풀이: 흐름 문단 + 조심할 것 + 좋은 날(상위 2일) + 전월 대비 */
  function tjMonthReadHTML(y, m, ms) {
    var b = tjBandIdx(ms), dd, dim = new Date(y, m, 0).getDate();
    var list = [];
    for (dd = 1; dd <= dim; dd++) list.push({ d: dd, s: tjScore('d', y, m, dd) });
    list.sort(function (a, c) { return c.s - a.s || a.d - c.d; });
    var mel = BR_EL[pillars(y, m, 15, 12).m.b];
    var r = tjTxtRng('m', y, m, 1, 911);
    var para = pick(TJ_MONTH_OPEN[b], r) + ' ' + pick(TJ_MONTH_EL[mel], r);
    var warn = pick(TJ_MONTH_WARN[b], r);
    var prevY = m === 1 ? y - 1 : y, prevM = m === 1 ? 12 : m - 1;
    var prevS = tjScore('m', prevY, prevM, 1);
    var diff = Math.round((ms - prevS) * 10) / 10;
    var dir = diff >= 0.5 ? 'up' : (diff <= -0.5 ? 'down' : 'flat');
    var diffLine = pick(TJ_MONTH_DIFF[dir], r);
    var out = '<div class="tj-read tj-mread">' +
      '<p class="panel-t tj-mp">' + para + '</p>' +
      '<div class="tj-sub tj-warn"><p class="tj-sub-k">⚠️ 이 달에 조심할 것</p><p class="tj-p">' + warn + '</p></div>' +
      '<div class="tj-sub tj-good"><p class="tj-sub-k">🍀 이 달에 좋은 날</p><div class="tj-good-list">';
    for (dd = 0; dd < 2 && dd < list.length; dd++) {
      var it = list[dd], wd = TJ_DOW[new Date(y, m - 1, it.d).getDay()];
      out += '<button type="button" class="tj-good-btn" data-d="' + it.d + '">' +
        '<b>' + m + '월 ' + it.d + '일 (' + wd + ')</b>' +
        '<span class="tj-num ' + scLvl(it.s, 10) + '">' + it.s.toFixed(1) + '점</span></button>';
    }
    out += '</div></div>' +
      '<p class="tj-diff">📈 전월 대비 <b>' + (diff > 0 ? '+' : '') + diff.toFixed(1) + '점</b> <span>(지난달 ' + prevS.toFixed(1) + '점)</span> · ' + diffLine + '</p>' +
      '</div>';
    return out;
  }

  /* 하루 풀이: 일진 간지·오행과 점수에 맞춘 2~3문장 + 오늘의 한마디.
     변형은 일진 순번(pil.di)에 따라 돌려 가면서 골라 이틀 내내 같은 문장이 이어지지 않게 한다 */
  function tjDayReadHTML(y, m, d, s, pil) {
    var b = tjBandIdx(s), me = tjMeEl(y), de = STEM_EL[pil.d.s];
    var rel = (de - me + 5) % 5, di = pil.di || 0;
    var iljin = STEM[pil.d.s] + BR[pil.d.b] + '일';
    var intro = TJ_DAY_INTRO[(di + 1) % TJ_DAY_INTRO.length].replace('{i}', iljin).replace('{e}', EL[de]);
    var para = intro + ' ' + TJ_DAY_OPEN[b][(di + 2) % TJ_DAY_OPEN[b].length] + ' ' + TJ_DAY_REL[rel][Math.floor(di / 10) % TJ_DAY_REL[rel].length];
    var one = TJ_DAY_ONE[b][(di + 3) % TJ_DAY_ONE[b].length];
    return '<p class="panel-t tj-say tj-dayp">' + para + '</p>' +
      '<p class="tj-onesay"><span class="tj-onesay-k">오늘의 한마디</span>' + one + '</p>';
  }

  function tjBase() {
    if (!my) return 37;
    return (my.y.s * 7 + my.y.b * 5 + my.m.s * 3 + my.m.b * 11 + my.d.s * 13 + my.d.b * 17 + (my.h ? my.h.b * 19 : 5)) % 97;
  }
  /* 같은 사람·같은 날짜면 언제나 같은 점수(사주 간지 + 날짜로 결정) */
  function tjScore(kind, y, m, d) {
    var salt = kind === 'y' ? 101 : (kind === 'm' ? 211 : 307);
    var lo = kind === 'y' ? 48 : (kind === 'm' ? 42 : 34);
    var span = kind === 'y' ? 46 : (kind === 'm' ? 52 : 62);
    var r = rng(jdn(y, m, d) * 131 + tjBase() * 17 + salt);
    return (lo + Math.floor(r() * span)) / 10;
  }
  function tjSay(kind, y, m, d, s) {
    var salt = kind === 'y' ? 401 : (kind === 'm' ? 503 : 601);
    var r = rng(jdn(y, m, d) * 977 + tjBase() * 31 + salt);
    var pool = kind === 'y' ? TJ_YEAR_SAY : (kind === 'm' ? TJ_MONTH_SAY : TJ_DAY_SAY);
    return pick(pool[band(s * 10)], r);
  }
  function tjSegsHTML(s) {
    var filled = Math.round(s / 2), out = '', k;
    for (k = 0; k < 5; k++) out += '<i class="' + (k < filled ? 'on' : '') + '"></i>';
    return out;
  }
  function tjScoreRow(label, s) {
    var lv = scLvl(s, 10);
    return '<div class="row ' + lv + '"><span class="row-l">' + label + '</span><span class="bar ' + lv + '">' + tjSegsHTML(s) + '</span><span class="row-n">' + s.toFixed(1) + '</span></div>';
  }

  function tojeongInner() {
    var st = tjState;
    if (!st.y) { st.y = TODAY.getFullYear(); st.m = TODAY.getMonth() + 1; }
    var y = st.y, m = st.m;
    var ty = TODAY.getFullYear(), tm = TODAY.getMonth() + 1, td = TODAY.getDate();

    var html = '<div class="hero"><p class="kicker">한 해 · 한 달 · 하루의 흐름</p><h1 class="script">토정비결</h1>' +
      '<p class="sub">' + (my ? esc(P.name || '내') + ' 사주와 날짜로 보는 운세 달력' : '날짜마다 기운이 다르게 흐르는 걸 달력으로 봐요') + '</p></div>';

    /* 한 해 (세운) */
    var ys = tjScore('y', y, 7, 1), ylv = scLvl(ys, 10);
    var bestM = 1, bestMs = -1, worstM = 1, worstMs = 99, msList = [], mm, ms;
    for (mm = 1; mm <= 12; mm++) {
      ms = tjScore('m', y, mm, 1); msList.push(ms);
      if (ms > bestMs) { bestMs = ms; bestM = mm; }
      if (ms < worstMs) { worstMs = ms; worstM = mm; }
    }
    html += '<section class="panel tj-year">' +
      '<div class="tj-nav"><button type="button" class="tj-arrow" data-act="yprev" aria-label="이전 해">‹</button>' +
      '<button type="button" class="tj-title-btn" data-act="year">' + y + '년</button>' +
      '<button type="button" class="tj-arrow" data-act="ynext" aria-label="다음 해">›</button></div>' +
      '<p class="tj-cap">📜 한 해 운세 · 세운</p>' +
      '<div class="score-big tj-big"><b class="' + ylv + '">' + ys.toFixed(1) + '</b><span>/ 10</span></div>' +
      tjScoreRow('한 해 점수', ys) +
      '<p class="panel-t tj-say">' + tjSay('y', y, 7, 1, ys) + '</p>' +
      tjYearReadHTML(y, ys) +
      '<p class="tj-cmp">' + y + '년 가장 기운이 좋은 달은 <b>' + bestM + '월</b> · ' + bestMs.toFixed(1) + '점</p>' +
      '</section>';

    /* 매월 (월운) 12칸 */
    html += '<section class="panel"><p class="panel-k">📅 매월 운세 · 10점 만점</p><div class="tj-months">';
    for (mm = 1; mm <= 12; mm++) {
      ms = msList[mm - 1];
      var mlv = scLvl(ms, 10);
      html += '<button type="button" class="tj-mt' + (mm === m ? ' on' : '') + '" data-m="' + mm + '">' +
        '<span class="tj-mt-n">' + mm + '월</span>' +
        '<span class="tj-num ' + mlv + '">' + ms.toFixed(1) + '</span>' +
        '<span class="bar tj-mt-bar ' + mlv + '">' + tjSegsHTML(ms) + '</span></button>';
    }
    html += '</div><p class="tj-cmp">' + y + '년 가장 좋은 달은 <b>' + bestM + '월</b>(' + bestMs.toFixed(1) + '점), 가장 아쉬운 달은 <b>' + worstM + '월</b>(' + worstMs.toFixed(1) + '점)이에요</p></section>';

    /* 이 달 (월운) + 달력 (일진) */
    var msNow = msList[m - 1], mlvNow = scLvl(msNow, 10);
    var dim = new Date(y, m, 0).getDate(), firstDow = new Date(y, m - 1, 1).getDay();
    var bestD = 1, bestDs = -1, dd, ds;
    for (dd = 1; dd <= dim; dd++) { ds = tjScore('d', y, m, dd); if (ds > bestDs) { bestDs = ds; bestD = dd; } }
    html += '<section class="panel tj-monthpanel"><div class="tj-nav">' +
      '<button type="button" class="tj-arrow" data-act="mprev" aria-label="이전 달">‹</button>' +
      '<button type="button" class="tj-title-btn" data-act="month">' + y + '년 ' + m + '월</button>' +
      '<button type="button" class="tj-arrow" data-act="mnext" aria-label="다음 달">›</button></div>' +
      '<p class="tj-cap">🌙 ' + m + '월 운세 · 월운</p>' +
      '<div class="score-big tj-big"><b class="' + mlvNow + '">' + msNow.toFixed(1) + '</b><span>/ 10</span></div>' +
      tjScoreRow(m + '월 점수', msNow) +
      '<p class="panel-t tj-say">' + tjSay('m', y, m, 1, msNow) + '</p>' +
      tjMonthReadHTML(y, m, msNow);
    html += '<div class="tj-cal">';
    for (dd = 0; dd < 7; dd++) html += '<span class="tj-dow' + (dd === 0 ? ' sun' : (dd === 6 ? ' sat' : '')) + '">' + TJ_DOW[dd] + '</span>';
    for (dd = 0; dd < firstDow; dd++) html += '<span class="tj-cell tj-blank" aria-hidden="true"></span>';
    for (dd = 1; dd <= dim; dd++) {
      ds = tjScore('d', y, m, dd); var dlv = scLvl(ds, 10);
      var isTd = (y === ty && m === tm && dd === td);
      var isSel = st.sel === (y + '-' + m + '-' + dd);
      html += '<button type="button" class="tj-day' + (isTd ? ' today' : '') + (isSel ? ' sel' : '') + '" data-d="' + dd + '" aria-label="' + m + '월 ' + dd + '일 ' + ds.toFixed(1) + '점">' +
        '<span class="tj-day-n">' + dd + '</span><span class="tj-day-s ' + dlv + '">' + ds.toFixed(1) + '</span></button>';
    }
    html += '</div>';

    /* 고른 날: 일진(간지) + 점수 + 한마디 + 비교 */
    if (st.sel) {
      var sd = parseInt(st.sel.split('-')[2], 10);
      var ss = tjScore('d', y, m, sd), slv = scLvl(ss, 10);
      var pil = pillars(y, m, sd, 12);
      var iljin = STEM[pil.d.s] + BR[pil.d.b] + '일';
      var cmp;
      if (sd === bestD) cmp = '이 달에서 기운이 가장 좋은 날이에요. 자신 있게 움직여 보세요.';
      else cmp = '이 달 가장 좋은 날은 <b>' + m + '월 ' + bestD + '일</b>(' + bestDs.toFixed(1) + '점) · 고른 날보다 ' + (bestDs - ss).toFixed(1) + '점 높아요.';
      if (!(y === ty && m === tm && sd === td)) {
        var tToday = tjScore('d', ty, tm, td), diff = Math.round((ss - tToday) * 10) / 10;
        cmp += '<br>오늘(' + tm + '월 ' + td + '일 · ' + tToday.toFixed(1) + '점)과 비교하면 ' + (diff > 0 ? '+' : '') + diff.toFixed(1) + '점 ' + (diff > 0 ? '높아요' : (diff < 0 ? '낮아요' : '같아요')) + '.';
      } else {
        cmp += '<br>오늘은 이 달에서 ' + (bestD === td ? '가장 기운 좋은 날이에요!' : '가장 좋은 날(' + bestD + '일)보다 ' + (bestDs - ss).toFixed(1) + '점 낮아요.');
      }
      html += '<div class="tj-sel" id="tj-sel">' +
        '<p class="panel-k">🔎 ' + m + '월 ' + sd + '일 · ' + iljin + '</p>' +
        '<div class="score-big tj-big"><b class="' + slv + '">' + ss.toFixed(1) + '</b><span>/ 10</span></div>' +
        tjScoreRow('이 날의 점수', ss) +
        tjDayReadHTML(y, m, sd, ss, pil) +
        '<p class="tj-cmp">' + cmp + '</p></div>';
    } else {
      html += '<p class="tj-hint">날짜를 톡 누르면 그날의 일진(간지)과 풀이·한마디를 보여 줘요</p>';
    }
    html += '<p class="tj-cmp">이 달 가장 기운 좋은 날은 <b>' + m + '월 ' + bestD + '일</b> · ' + bestDs.toFixed(1) + '점</p></section>';
    html += '<p class="foot">사주와 날짜로 계산한 재미용 풀이예요</p>';
    return html;
  }

  function renderTojeong() { return '<div id="tj">' + tojeongInner() + '</div>'; }

  function tjPaint() {
    var r = document.getElementById('tj');
    if (r) r.innerHTML = tojeongInner();
  }

  function bindTojeong() {
    var root = document.getElementById('tj');
    if (!root) return;
    root.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== root && !(t.getAttribute && (t.getAttribute('data-act') || t.getAttribute('data-m') !== null || t.getAttribute('data-d') !== null))) t = t.parentNode;
      if (!t || t === root) return;
      var act = t.getAttribute('data-act'), dm = t.getAttribute('data-m'), dd = t.getAttribute('data-d');
      var st = tjState;
      if (act === 'yprev') { st.y--; st.sel = null; }
      else if (act === 'ynext') { st.y++; st.sel = null; }
      else if (act === 'mprev') { st.m--; if (st.m < 1) { st.m = 12; st.y--; } st.sel = null; }
      else if (act === 'mnext') { st.m++; if (st.m > 12) { st.m = 1; st.y++; } st.sel = null; }
      else if (act === 'year' || act === 'month') { st.sel = null; }
      else if (dm !== null) { st.m = parseInt(dm, 10); st.sel = null; }
      else if (dd !== null) { st.sel = st.y + '-' + st.m + '-' + parseInt(dd, 10); }
      else return;
      tjPaint();
    });
  }

  /* ---------- MBTI ---------- */
  var MBTI_Q = [
    ['사람 많은 모임에 가면 기운이 나요', 'E', '조용히 혼자 있는 시간이 있어야 충전돼요', 'I'],
    ['처음 보는 사람에게 먼저 말을 거는 편이에요', 'E', '상대가 말을 걸어 주면 더 편해요', 'I'],
    ['생각을 말하면서 정리해요', 'E', '머릿속에서 정리한 다음에 말해요', 'I'],
    ['눈앞에 보이는 사실부터 믿어요', 'S', '어쩌면 있을 일을 상상하곤 해요', 'N'],
    ['설명할 때 구체적인 예를 들어요', 'S', '비유로 큰 그림을 그려 설명해요', 'N'],
    ['익숙한 방법이 더 안심돼요', 'S', '새로운 방법이 더 궁금해요', 'N'],
    ['결정할 때 논리가 먼저예요', 'T', '결정할 때 마음이 먼저예요', 'F'],
    ['힘든 친구에게 해결책을 알려 줘요', 'T', '힘든 친구 곁에 앉아 마음을 나눠요', 'F'],
    ['좋은 게 있으면 솔직하게 말하는 편이에요', 'T', '상처받지 않게 돌려서 말하는 편이에요', 'F'],
    ['여행 계획은 미리 짜는 게 좋아요', 'J', '가서 그때그때 정하는 게 좋아요', 'P'],
    ['할 일은 미리 끝내 두는 편이에요', 'J', '마감이 다가와야 집중이 잘 돼요', 'P'],
    ['정해진 일정이 마음 편해요', 'J', '갑자기 바뀌면 오히려 신나요', 'P']
  ];
  var MBTI_AX = [
    { a: 'E', b: 'I', an: '외향', bn: '내향' },
    { a: 'S', b: 'N', an: '현실', bn: '직관' },
    { a: 'T', b: 'F', an: '사고', bn: '감정' },
    { a: 'J', b: 'P', an: '계획', bn: '즉흥' }
  ];
  var MBTI_T = {
    ISTJ: { e: '🧭', n: '청렴한 현실주의자', k: ['책임감', '꼼꼼함', '현실적'], m: ['ESFP', 'ESTP'],
      d: '한번 맡은 일은 조용히 끝까지 해내요. 규칙과 약속을 소중히 여겨서 주변에서 가장 믿는 사람이에요.' },
    ISFJ: { e: '🛡️', n: '따뜻한 수호자', k: ['다정함', '배려', '책임감'], m: ['ESTP', 'ESFP'],
      d: '앞에 나서기보다 곁에서 조용히 챙겨요. 남의 작은 변화까지 기억하는 다정한 사람이에요.' },
    INFJ: { e: '🔮', n: '비밀스러운 예언자', k: ['통찰력', '이상주의', '진심'], m: ['ENFP', 'ENTP'],
      d: '사람 마음을 깊이 읽고, 겉으로 말하지 않아도 생각이 많아요. 뜻이 맞는 사람에게는 끝까지 진심이에요.' },
    INTJ: { e: '♟️', n: '냉철한 설계자', k: ['전략', '독립심', '계획'], m: ['ENFP', 'ENTP'],
      d: '머릿속에 큰 그림을 그리고 계획대로 밀고 나가요. 군더더기를 싫어하고 효율을 사랑해요.' },
    ISTP: { e: '🔧', n: '만능 재주꾼', k: ['순발력', '손재주', '쿨함'], m: ['ESFJ', 'ESTJ'],
      d: '말보다 손이 먼저 나가는 사람이에요. 무슨 일이 생겨도 침착하게 해결해요.' },
    ISFP: { e: '🎨', n: '자유로운 예술가', k: ['감성', '자유로움', '섬세함'], m: ['ESFJ', 'ENFJ'],
      d: '감각이 좋고 지금 이 순간을 즐겨요. 자기만의 취향이 뚜렷하고 얽매이는 걸 싫어해요.' },
    INFP: { e: '🌙', n: '낭만적인 이상가', k: ['상상력', '따뜻함', '진심'], m: ['ENFJ', 'ENTJ'],
      d: '마음이 깊고 상상력이 풍부해요. 아끼는 사람과 일에는 누구보다 진심이에요.' },
    INTP: { e: '🔬', n: '호기심 많은 사색가', k: ['호기심', '분석력', '독창성'], m: ['ENTJ', 'ENFJ'],
      d: '궁금한 게 생기면 끝까지 파고들어요. 남들이 지나치는 원리를 혼자 발견하곤 해요.' },
    ESTP: { e: '🏄', n: '대담한 승부사', k: ['대담함', '추진력', '눈치'], m: ['ISFJ', 'ISTJ'],
      d: '눈치가 빠르고 몸이 먼저 움직여요. 새로운 자리에서도 금세 분위기를 잡아요.' },
    ESFP: { e: '🎉', n: '분위기 메이커', k: ['활발함', '재치', '낙천주의'], m: ['ISFJ', 'ISTJ'],
      d: '어디 가나 분위기를 밝게 만들어요. 지금 이 순간을 즐길 줄 아는 사람이에요.' },
    ENFP: { e: '🌈', n: '열정적인 아이디어 뱅크', k: ['열정', '공감', '아이디어'], m: ['INFJ', 'INTJ'],
      d: '새로운 것에 설레고 사람을 잘 풀어 가요. 아이디어가 샘처럼 솟아요.' },
    ENTP: { e: '💡', n: '토론을 즐기는 발명가', k: ['재치', '토론', '발명'], m: ['INFJ', 'INTJ'],
      d: '틀에 박힌 걸 싫어하고 토론을 즐겨요. 남들이 못 떠올린 답을 잘 찾아요.' },
    ESTJ: { e: '📋', n: '엄격한 관리자', k: ['추진력', '조직력', '명확함'], m: ['ISFP', 'INFP'],
      d: '일 처리가 시원시원하고 기준이 분명해요. 규칙과 질서를 지킬 때 모두가 편해져요.' },
    ESFJ: { e: '🤝', n: '사교적인 주인', k: ['사교성', '배려', '친화력'], m: ['ISFP', 'ISTP'],
      d: '사람을 좋아하고 분위기를 세심하게 챙겨요. 다들 나를 찾는 사교적인 사람이에요.' },
    ENFJ: { e: '🔥', n: '정의로운 영웅', k: ['리더십', '공감', '책임'], m: ['INFP', 'ISFP'],
      d: '사람을 이끌면서도 마음을 먼저 들여다봐요. 주변이 잘될 때 가장 뿌듯해요.' },
    ENTJ: { e: '👑', n: '지도자', k: ['리더십', '전략', '결단력'], m: ['INFP', 'INTP'],
      d: '목표가 생기면 판을 짜고 앞으로 밀고 나가요. 결단이 빠르고 추진력이 강해요.' }
  };
  var MBTI_ORDER = ['ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];
  var mbtiState = { step: -1, ans: [], res: null, view: null, all: false };

  function mbtiLoad() {
    try {
      var v = get('mbti.res');
      var r = v ? JSON.parse(v) : null;
      if (r && r.type && MBTI_T[r.type]) return r;
    } catch (e) { }
    return null;
  }

  function mbtiCalc(ans) {
    var cnt = { E: 0, I: 0, S: 0, N: 0, T: 0, F: 0, J: 0, P: 0 };
    for (var i = 0; i < ans.length; i++) if (cnt[ans[i]] !== undefined) cnt[ans[i]]++;
    var pct = [];
    for (var j = 0; j < MBTI_AX.length; j++) {
      var ax = MBTI_AX[j], tot = cnt[ax.a] + cnt[ax.b];
      pct.push(tot ? Math.round(cnt[ax.a] / tot * 100) : 50);
    }
    var type = (cnt.E >= cnt.I ? 'E' : 'I') + (cnt.S >= cnt.N ? 'S' : 'N') + (cnt.T >= cnt.F ? 'T' : 'F') + (cnt.J >= cnt.P ? 'J' : 'P');
    return { type: type, pct: pct };
  }

  /* MBTI 궁합 점수(재미용): 네 축이 같은지, 서로 다른지에 따라 점을 매겨 10점 만점으로.
     같은 축은 서로 통하는 결(2.5점), 다른 축은 오히려 잘 채워 주는 결(E/I·T/F·J/P)일수록 높게, 보는 눈이 다른 S/N은 낮게. */
  var MBTI_AX_PT = [2.2, 1.1, 2.0, 1.9];
  function mbtiPairScore(a, b) {
    var pt = 0, same = 0;
    for (var i = 0; i < 4; i++) {
      if (String(a).charAt(i) === String(b).charAt(i)) { pt += 2.5; same++; } else pt += MBTI_AX_PT[i];
    }
    return { score: Math.min(10, Math.round(pt * 10) / 10), same: same };
  }
  function mbtiCompatItem(myType, other, small) {
    var pr = mbtiPairScore(myType, other), lv = scLvl(pr.score, 10), filled = Math.round(pr.score / 2), segs = '', k;
    for (k = 0; k < 5; k++) segs += '<i class="' + (k < filled ? 'on' : '') + '"></i>';
    var ot = MBTI_T[other];
    return '<button type="button" class="mbm-item' + (small ? ' mbm-sm' : '') + '" data-type="' + other + '">' +
      '<span class="mbm-head"><span class="mbti-chip-fig">' + mbtiFigHTML(other, '') + '</span>' +
      '<span class="mbm-t"><b>' + other + '</b> · ' + ot.n + (pr.same === 4 ? ' · 같은 유형' : '') + '</span>' +
      '<span class="row-n lv' + lv + '">' + pr.score.toFixed(1) + '</span></span>' +
      '<span class="bar lv' + lv + '">' + segs + '</span></button>';
  }

  function mbtiFigHTML(type, alt) {
    var t = MBTI_T[type];
    return '<span class="mbti-fb" aria-hidden="true">' + t.e + '</span>' +
      '<img src="mbti/' + type.toLowerCase() + '.png" alt="' + esc(alt || '') + '" loading="lazy" onerror="this.style.display=\'none\'">';
  }

  function mbtiHero(type) {
    var t = MBTI_T[type];
    return '<div class="hero mbti-hero"><p class="kicker">나의 MBTI · 대표 캐릭터</p>' +
      '<div class="mbti-char">' + mbtiFigHTML(type, type + ' 대표 캐릭터') + '</div>' +
      '<h1 class="mbti-type">' + type + '</h1>' +
      '<p class="mbti-nick">' + t.e + ' ' + t.n + '</p></div>';
  }

  function mbtiResultHTML(res) {
    var type = mbtiState.view && MBTI_T[mbtiState.view] ? mbtiState.view : res.type;
    var t = MBTI_T[type];
    var out = mbtiHero(type);
    out += '<section class="panel tone"><p class="panel-k">✨ 이런 사람이에요</p>' +
      '<p class="panel-t">' + t.d + '</p><div class="mbti-chips">';
    for (var i = 0; i < t.k.length; i++) out += '<span class="mbti-chip">' + t.k[i] + '</span>';
    out += '</div></section>';
    if (mbtiState.view && res.type && res.type !== type) {
      out += '<section class="panel"><p class="panel-k">💞 나의 유형(' + res.type + ')과의 궁합 점수</p>' + mbtiCompatItem(res.type, type, 0) +
        '<p class="mbti-note">네 축이 얼마나 같고 서로 채워 주는지로 매긴 10점 만점 재미용 점수예요.</p></section>';
    }
    if (!mbtiState.view && res.pct) {
      out += '<section class="panel"><p class="panel-k">📊 네 가지 축 · 10점 만점</p>';
      for (var j = 0; j < MBTI_AX.length; j++) {
        var ax = MBTI_AX[j], p = res.pct[j], first = p >= 50;
        var val = Math.round((first ? p : 100 - p) / 10 * 10) / 10;
        var lv = scLvl(val, 10), segs = '', filled = Math.round(val / 2);
        for (var s = 0; s < 5; s++) segs += '<i class="' + (s < filled ? 'on' : '') + '"></i>';
        out += '<div class="row ' + lv + '"><span class="row-l">' + (first ? ax.an + ' ' + ax.a : ax.bn + ' ' + ax.b) + '</span>' +
          '<span class="bar ' + lv + '">' + segs + '</span><span class="row-n">' + val.toFixed(1) + '</span></div>';
      }
      out += '</section>';
    }
    out += '<section class="panel"><p class="panel-k">💞 잘 맞는 유형 · 궁합 점수</p><div class="mbm-list">';
    for (var m = 0; m < t.m.length; m++) out += mbtiCompatItem(type, t.m[m], 0);
    out += '</div>';
    out += '<button type="button" class="mbm-toggle" data-act="all">' + (mbtiState.all ? '16유형 궁합 점수 접기 ▴' : '16유형 모두 궁합 점수 보기 ▾') + '</button>';
    if (mbtiState.all) {
      var mlist = MBTI_ORDER.slice().sort(function (a, b) { return mbtiPairScore(type, b).score - mbtiPairScore(type, a).score; });
      out += '<div class="mbm-all">';
      for (var mi = 0; mi < mlist.length; mi++) out += mbtiCompatItem(type, mlist[mi], 1);
      out += '</div>';
    }
    out += '<p class="mbti-note">궁합 점수는 네 축(외향·내향, 현실·직관, 사고·감정, 계획·즉흥)이 얼마나 같고 서로 채워 주는지로 매긴 10점 만점 재미용 점수예요. MBTI는 재미와 참고로 보는 성격 지도이고, 같은 유형이어도 사람마다 달라요.</p></section>';
    out += '<button type="button" class="btn-gold" data-act="retest">다시 검사하기</button>';
    if (mbtiState.view) out += '<button type="button" class="btn-line" data-act="mine">내 유형 보기</button>';
    out += '<p class="foot">재미로 보는 MBTI 풀이예요</p>';
    return out;
  }

  function mbtiGridHTML(cur) {
    var g = '<div class="mbti-grid" id="mbti-grid">';
    for (var i = 0; i < MBTI_ORDER.length; i++) {
      var t = MBTI_ORDER[i];
      g += '<button type="button" data-pr" data-type="' + t + '" class="' + (t === cur ? 'on' : '') + '">' +
        '<span class="mbti-tile-fig">' + mbtiFigHTML(t, '') + '</span>' +
        '<span class="mbti-tile-t">' + t + '</span></button>';
    }
    return g + '</div>';
  }

  function renderMbti() {
    if (mbtiState.step >= 0) {
      var q = MBTI_Q[mbtiState.step], n = MBTI_Q.length;
      return '<div class="hero"><p class="kicker">MBTI 검사 · ' + (mbtiState.step + 1) + ' / ' + n + '</p></div>' +
        '<section class="panel"><div class="mbti-prog"><i style="width:' + Math.round((mbtiState.step + 1) / n * 100) + '%"></i></div>' +
        '<p class="panel-k">🧩 둘 중에 더 나 같은 쪽은?</p>' +
        '<div class="mbti-opt">' +
        '<button type="button" data-opt="0">' + esc(q[0]) + '</button>' +
        '<button type="button" data-opt="1">' + esc(q[2]) + '</button>' +
        '</div><div class="mbti-step"><button type="button" class="mbti-back" data-act="back">' + (mbtiState.step === 0 ? '그만두기' : '이전') + '</button>' +
        '<span class="mbti-count">' + (mbtiState.step + 1) + ' / ' + n + '</span></div></section>';
    }
    if (mbtiState.res) return mbtiResultHTML(mbtiState.res);
    return '<div class="hero"><p class="kicker">성격 한 조각</p><h1 class="script">MBTI 성격</h1>' +
      '<p class="sub">이미 아는 유형을 누르거나, 검사로 찾아보세요.</p></div>' +
      '<section class="panel tone"><p class="panel-k">🔤 내 유형을 알고 있나요?</p>' +
      '<p class="panel-t">네 글자를 그대로 누르면 바로 풀이가 열려요.</p>' + mbtiGridHTML('') + '</section>' +
      '<section class="panel"><p class="panel-k">🧩 모르겠다면 · 검사로 찾기</p>' +
      '<p class="panel-t">두 선택지 중 더 나 같은 쪽을 고르면 돼요. 1분이면 끝나요.</p>' +
      '<button type="button" class="btn-gold" data-act="start">MBTI 검사 시작하기</button></section>';
  }

  function bindMbti() {
    var body = document.getElementById('mbti-body');
    if (!body) return;
    function paint() { body.innerHTML = renderMbti(); }
    body.addEventListener('click', function (ev) {
      var t = ev.target;
      while (t && t !== body && !(t.getAttribute && (t.getAttribute('data-act') || t.getAttribute('data-opt') !== null || t.getAttribute('data-type')))) t = t.parentNode;
      if (!t || t === body) return;
      var act = t.getAttribute('data-act');
      var opt = t.getAttribute('data-opt');
      var ty = t.getAttribute('data-type');
      if (act === 'start') {
        mbtiState.step = 0; mbtiState.ans = []; mbtiState.view = null;
        paint(); return;
      }
      if (act === 'back') {
        if (mbtiState.step <= 0) { mbtiState.step = -1; } else { mbtiState.step--; mbtiState.ans.length = mbtiState.step; }
        paint(); return;
      }
      if (act === 'retest') {
        mbtiState.view = null; mbtiState.res = null; mbtiState.step = 0; mbtiState.ans = []; mbtiState.all = false;
        set('mbti.res', '');
        paint(); return;
      }
      if (act === 'mine') { mbtiState.view = null; paint(); return; }
      if (act === 'all') { mbtiState.all = !mbtiState.all; paint(); return; }
      if (opt !== null && opt !== undefined && mbtiState.step >= 0) {
        var q = MBTI_Q[mbtiState.step];
        var letter = String(opt) === '0' ? q[1] : q[3];
        mbtiState.ans[mbtiState.step] = letter;
        if (mbtiState.step + 1 >= MBTI_Q.length) {
          var r = mbtiCalc(mbtiState.ans);
          mbtiState.res = r;
          set('mbti.res', JSON.stringify(r));
          mbtiState.step = -1;
        } else {
          mbtiState.step++;
        }
        paint(); return;
      }
      if (ty && MBTI_T[ty]) {
        if (t.hasAttribute && t.hasAttribute('data-pr')) {
          mbtiState.view = ty;
          paint(); return;
        }
        if (mbtiState.res) { mbtiState.view = ty; paint(); return; }
        mbtiState.res = { type: ty, pct: null };
        set('mbti.res', JSON.stringify(mbtiState.res));
        paint(); return;
      }
    });
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 점수 막대: 처음엔 비어 있고, 화면 가운데 부근에 들어오는 순간 .play를 붙여
     0에서부터 차례로 차오르며 반짝이게. 탭을 열 때마다 막대 노드가 새로 만들어지므로 그때마다 다시 재생된다. */
  var barIO = null, barMO = null;
  function armBars() {
    var root = document.getElementById('view'); if (!root) return;
    var bars = root.querySelectorAll('.bar'), i;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (i = 0; i < bars.length; i++) {
      var b = bars[i];
      if (b.getAttribute('data-bw')) continue;
      if (b.querySelector && !b.querySelector('i.on')) continue;
      b.setAttribute('data-bw', '1');
      if (calm || !window.IntersectionObserver) { b.classList.add('play'); continue; }
      if (!barIO) barIO = new window.IntersectionObserver(function (ents) {
        for (var k = 0; k < ents.length; k++) {
          if (ents[k].isIntersecting) { ents[k].target.classList.add('play'); barIO.unobserve(ents[k].target); }
        }
      }, { threshold: 0.2, rootMargin: '-8% 0px -12% 0px' });
      barIO.observe(b);
    }
  }
  /* 해석 글 가독성: 본문의 첫 문장·따옴표 문구·문장부호를 규칙적으로 강조 (브라우저 DOM에서만) */
  var PT_SEL = '.panel-t,.script-s,.pf-q,.pf-close,.mbti-note,.line>span:not(.mark),.pf-k';
  function prettyTxt(t) {
    if (!t || t.length < 6) return t;
    function mark(x) {
      x = x.replace(/(“[^”]{1,80}”|‘[^’]{1,80}’|"[^"]{1,80}")/g, '<span class="pq">$1</span>');
      x = x.replace(/([?!…]+)/g, '<span class="pmark">$1</span>');
      x = x.replace(/(\d),(\d)/g, '$1\u0001$2');
      x = x.replace(/,/g, '<span class="pcomma">,</span>');
      return x.replace(/\u0001/g, ',');
    }
    var m = /^([\s\S]{2,120}?[.?!])(?=\s|$)/.exec(t), lead = '', rest = t;
    if (m) { lead = m[1]; rest = t.slice(lead.length); }
    return (lead ? '<span class="lead">' + mark(lead) + '</span>' : '') + mark(rest);
  }
  function prettyHTML(html) {
    var parts = String(html).split(/(<[^>]*>)/), i;
    for (i = 0; i < parts.length; i++) if (i % 2 === 0 && parts[i]) parts[i] = prettyTxt(parts[i]);
    return parts.join('');
  }
  function prettifyView(root) {
    if (!root || !root.querySelectorAll) return;
    var els = root.querySelectorAll(PT_SEL), i;
    for (i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute('data-pt')) continue;
      el.setAttribute('data-pt', '1');
      var h = el.innerHTML;
      if (h) el.innerHTML = prettyHTML(h);
    }
  }

  function watchBars() {
    var root = document.getElementById('view');
    armBars();
    prettifyView(root);
    if (root && window.MutationObserver && !barMO) {
      barMO = new window.MutationObserver(function () { armBars(); prettifyView(root); });
      barMO.observe(root, { childList: true, subtree: true });
    }
  }

  function show(tab) {
    current = tab;
    try { sessionStorage.setItem('saju.tab', tab); } catch (e) { }
    var view = document.getElementById('view');
    if (tab === 'today') { view.innerHTML = renderToday(); bindToday(); }
    else if (tab === 'tarot') { view.innerHTML = renderTarot(); bindTarot(); }
    else if (tab === 'gunghap') { view.innerHTML = renderGunghap(); bindGunghap(); }
    else if (tab === 'star') { view.innerHTML = renderStar(); }
    else if (tab === 'tojeong') { view.innerHTML = renderTojeong(); bindTojeong(); }
    else if (tab === 'mbti') {
      if (!mbtiState.res) mbtiState.res = mbtiLoad();
      view.innerHTML = '<div id="mbti-body"></div>';
      document.getElementById('mbti-body').innerHTML = renderMbti();
      bindMbti();
    }
    else if (tab === 'lotto') { view.innerHTML = renderLotto(); bindLotto(); }
    else if (tab === 'palm') {
      palmState.line = get('palm.line') || 'life'; palmState.hand = get('palm.hand') || 'right';
      palmState.res = palmFullLoad(); palmFullState.step = -1;
      palmState.photo = get('palm.photo') || null;
      palmState.ai = palmAiLoad(); palmState.aiLoading = false; palmState.aiErr = '';
      view.innerHTML = renderPalm(); bindPalm();
    }
    else { view.innerHTML = renderSaju(); bindSaju(); }
    var navs = document.querySelectorAll('.seg');
    for (var i = 0; i < navs.length; i++) navs[i].classList.toggle('on', navs[i].getAttribute('data-tab') === tab);
    watchBars();
    window.scrollTo(0, 0);
  }

  function bindSaju() {
    var e = document.getElementById('edit-me');
    if (e) e.addEventListener('click', function () { openSetup(true); });
    var rm = document.getElementById('redo-me');
    if (rm) rm.addEventListener('click', redoSaju);

    var dwFlow = document.getElementById('dw-flow');
    if (dwFlow) {
      var dwList = daewoonData();
      dwFlow.addEventListener('click', function (ev) {
        var t = ev.target;
        while (t && t !== dwFlow && !(t.classList && t.classList.contains('flow-card'))) t = t.parentNode;
        if (!t || t === dwFlow) return;
        var i = parseInt(t.getAttribute('data-i'), 10);
        if (isNaN(i) || !dwList || !dwList[i]) return;
        var cards = dwFlow.children;
        for (var k = 0; k < cards.length; k++) cards[k].classList.toggle('now', k === i);
        document.getElementById('dw-desc').innerHTML = daewoonDesc(dwList[i]);
      });
      var gBtns = document.querySelectorAll('#dw .seg-mini button');
      for (var gi = 0; gi < gBtns.length; gi++) {
        gBtns[gi].addEventListener('click', function () {
          set('saju.gender', this.getAttribute('data-g'));
          show('saju');
          var dw = document.getElementById('dw');
          if (dw && dw.scrollIntoView) dw.scrollIntoView({ block: 'center' });
        });
      }
    }

    var swFlow = document.getElementById('sw-flow');
    if (swFlow) {
      var swList = seunList();
      swFlow.addEventListener('click', function (ev) {
        var t = ev.target;
        while (t && t !== swFlow && !(t.classList && t.classList.contains('flow-card'))) t = t.parentNode;
        if (!t || t === swFlow) return;
        var i = parseInt(t.getAttribute('data-i'), 10);
        if (isNaN(i) || !swList || !swList[i]) return;
        var cards = swFlow.children;
        for (var k = 0; k < cards.length; k++) cards[k].classList.toggle('now', k === i);
        document.getElementById('sw-desc').innerHTML = seunDesc(swList[i]);
      });
    }
  }

  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    setTimeout(function () { t.classList.remove('show'); }, 1800);
  }

  function setGenderUI(g) {
    var btns = document.querySelectorAll('#s-gender button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('on', btns[i].getAttribute('data-g') === g);
    }
  }

  /* 사주 다시 입력하기: 한 번 확인한 뒤 기존 값이 채워진 입력 화면으로 (사주 값만 새로 받고 타로 등 다른 기록은 그대로) */
  function redoSaju() {
    var msg = '사주를 다시 입력할까요?\n지금 넣은 이름·생년월일·시간을 새로 넣게 돼요. 오늘 뽑은 타로 같은 다른 기록은 그대로 남아요.';
    var ok = true;
    if (window.confirm) { try { ok = window.confirm(msg); } catch (e) { ok = true; } }
    if (!ok) return;
    openSetup(true);
  }

  function openSetup(edit) {
    document.getElementById('setup').classList.add('show');
    document.getElementById('s-name').value = P.name;
    setGenderUI(get('saju.gender') || 'f');
    var direct = document.getElementById('s-direct');
    var wheel = document.getElementById('s-date');
    var btn = document.getElementById('s-mode');
    if (direct && !direct.hidden) { direct.hidden = true; wheel.hidden = false; btn.textContent = '직접 입력'; }
    calState.s = get('saju.cal') === 'l' ? 'l' : 's';
    leapState.s = calState.s === 'l' && get('saju.leap') === '1';
    setCalUI('s');
    var showDate = (calState.s === 'l' && P.lunar) ? P.lunar : P.birth;
    initDateWheels('s', showDate, P.hour);
    syncLeap('s');
    document.getElementById('setup-title').textContent = edit ? '내 정보 고치기' : '앨리스 사주에 오신 걸 환영해요';
  }

  function bindSetup() {
    document.getElementById('s-mode').addEventListener('click', function () { toggleDateMode('s'); });
    var gBtns = document.querySelectorAll('#s-gender button');
    for (var gi = 0; gi < gBtns.length; gi++) {
      gBtns[gi].addEventListener('click', function () {
        setGenderUI(this.getAttribute('data-g'));
      });
    }
    var calBtns = document.querySelectorAll('#s-cal button');
    for (var ci = 0; ci < calBtns.length; ci++) {
      calBtns[ci].addEventListener('click', function () { switchCal('s', this.getAttribute('data-c')); });
    }
    var leapBtn = document.getElementById('s-leap');
    if (leapBtn) leapBtn.addEventListener('click', function () {
      leapState.s = !leapState.s;
      syncLeap('s');
      fillDayWheel('s', parseInt(wheelVal(document.getElementById('s-day')), 10));
    });
    document.getElementById('s-save').addEventListener('click', function () {
      var n = document.getElementById('s-name').value.trim();
      var b = readDateAny('s');
      var h = readWheelHour('s');
      var gEl = document.querySelector('#s-gender button.on');
      var g = gEl ? gEl.getAttribute('data-g') : 'f';
      if (!b) { toast('생년월일을 확인해 주세요'); return; }
      var solar = toSolarDate('s', b);
      if (!solar) { toast('음력 날짜를 다시 확인해 주세요'); return; }
      var yy = parseInt(solar.split('-')[0], 10);
      if (yy < 1930 || yy > 2050) { toast('1930년부터 2050년까지 볼 수 있어요'); return; }
      set('saju.name', n); set('saju.birth', solar); set('saju.hour', h); set('saju.gender', g);
      set('saju.cal', calState.s);
      set('saju.lunar', calState.s === 'l' ? b : '');
      set('saju.leap', calState.s === 'l' && leapState.s ? '1' : '0');
      P.name = n; P.birth = solar; P.hour = h;
      P.cal = calState.s; P.lunar = calState.s === 'l' ? b : ''; P.leap = calState.s === 'l' && leapState.s;
      var bb = solar.split('-');
      my = pillars(parseInt(bb[0], 10), parseInt(bb[1], 10), parseInt(bb[2], 10),
        h === '' ? null : parseInt(h.split(':')[0], 10));
      document.getElementById('setup').classList.remove('show');
      show('today');
      toast('사주를 등록했어요');
    });
    document.getElementById('s-skip').addEventListener('click', function () {
      document.getElementById('setup').classList.remove('show');
    });
  }

  /* 첫 진입 인트로 스플래시: 같은 세션에서는 다시 보지 않는다 (?splash=1 강제로 보기, ?nosplash=1 끄기) */
  function initSplash() {
    var sp = document.getElementById('splash');
    if (!sp || !sp.parentNode) return;
    var q = '';
    try { q = String(location.search || ''); } catch (e) { q = ''; }
    var force = q.indexOf('splash=1') >= 0, nos = q.indexOf('nosplash=1') >= 0;
    var seen = false;
    try { seen = sessionStorage.getItem('saju.splash') === '1'; } catch (e) { }
    if (nos || (seen && !force)) { sp.parentNode.removeChild(sp); return; }
    try { sessionStorage.setItem('saju.splash', '1'); } catch (e) { }
    function done() { if (sp.parentNode) sp.parentNode.removeChild(sp); }
    sp.addEventListener('click', function () { sp.classList.add('skip'); done(); });
    setTimeout(done, 2300);
  }

  /* 로고 전환 효과: 인트로 스플래시와 같은 로고를 화면 가운데에 잠깐(약 1.45초) 띄웠다가 포커스 아웃으로 걷어 낸다.
     터치로 건너뛰기, prefers-reduced-motion에서는 효과 없이 바로 전환. 빠른 연속 호출도 안전. */
  var SPLASH_HTML = '<div class="spl-glow" aria-hidden="true"></div>' +
    '<div class="spl-core"><div class="spl-emblem"><img src="icon-192.png" alt="앨리스 사주 로고"></div>' +
    '<div class="spl-logo">앨리스 사주</div><div class="spl-sub">오늘의 기운</div></div>';
  var splashReplayTimer = null;
  function splashReplay(ms, cb) {
    var i, olds = document.querySelectorAll('.splash-replay');
    for (i = 0; i < olds.length; i++) if (olds[i].parentNode) olds[i].parentNode.removeChild(olds[i]);
    if (splashReplayTimer) { clearTimeout(splashReplayTimer); splashReplayTimer = null; }
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (calm || !document.createElement || !document.body) { if (cb) cb(); return; }
    var sp = document.createElement('div');
    sp.id = 'splash';
    sp.className = 'replay splash-replay';
    sp.setAttribute('role', 'presentation');
    sp.innerHTML = SPLASH_HTML;
    document.body.appendChild(sp);
    var finished = false;
    function end() {
      if (finished) return; finished = true;
      if (splashReplayTimer) { clearTimeout(splashReplayTimer); splashReplayTimer = null; }
      if (sp.parentNode) sp.parentNode.removeChild(sp);
      if (cb) cb();
    }
    sp.addEventListener('click', end);
    splashReplayTimer = setTimeout(end, ms || 1450);
  }

  /* 상단 로고를 누르면 어느 탭에서든: 로고 전환 효과 → 오늘(홈) 탭, 맨 위로.
     document 수준 위임이라 탭을 다시 그려도, 로고 안 자식(img·글씨·✦)을 눌러도 잡힌다. */
  function goHome() {
    show('today');
    window.scrollTo(0, 0);
    splashReplay(1450);
  }
  function initBrand() {
    document.addEventListener('click', function (ev) {
      var t = ev.target, hit = null;
      if (t && t.closest) hit = t.closest('#brand-home');
      while (!hit && t && t !== document) {
        if (t.id === 'brand-home' || (t.getAttribute && t.getAttribute('id') === 'brand-home')) { hit = t; break; }
        t = t.parentNode;
      }
      if (!hit) return;
      goHome();
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadProfile();
    initSplash();
    initBrand();
    bindSetup();
    var navs = document.querySelectorAll('.seg');
    for (var i = 0; i < navs.length; i++) {
      navs[i].addEventListener('click', function () {
        var t = this.getAttribute('data-tab');
        if (!my && (t === 'gunghap' || t === 'saju' || t === 'star' || t === 'palm')) { openSetup(false); return; }
        show(t);
      });
    }
    var startTab = 'today';
    try { startTab = sessionStorage.getItem('saju.tab') || 'today'; } catch (e) { }
    if (!my && (startTab === 'gunghap' || startTab === 'saju' || startTab === 'star' || startTab === 'palm')) startTab = 'today';
    show(startTab);
    if (!my) openSetup(false);
  });
})();

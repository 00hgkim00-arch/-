var CA = (function(){
  'use strict';

  /* ---------------- utils ---------------- */
  function hash(s){
    var h = 2166136261;
    for(var i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rngFrom(seed){
    var s = (seed >>> 0) || 1;
    return function(){
      s ^= s << 13; s >>>= 0;
      s ^= s >> 17;
      s ^= s << 5;  s >>>= 0;
      return s / 4294967296;
    };
  }
  function pick(rng, arr){ return arr[Math.floor(rng()*arr.length) % arr.length]; }
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function rint(rng,a,b){ return a + Math.floor(rng()*(b-a+1)); }
  function esc(s){
    return String(s==null?'':s).replace(/[&<>"']/g, function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function fmt(n){
    n = Math.round(Number(n)||0);
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* ---------------- elements ---------------- */
  var ELEMENTS = {
    fire:     { name:'화염',  noun:'불꽃',   color:'#ff7a3d', color2:'#ffd76b', icon:'🔥',
                kw:['불꽃','불길','화염','불을','불덩','불티','용암','화산','잿더미','태양','촛불','횃불','모닥불','홍염','작열','열기','불바다','burn','flame','fire','lava','solar','ember'],
                attack:['불티가 튄다','잿더미가 되어라','타올라라'], wit:'그을음만 남았다' },
    ice:      { name:'냉기',  noun:'서리',   color:'#7dd3fc', color2:'#c7f2ff', icon:'❄️',
                kw:['얼음','빙결','냉기','서리','눈보라','빙하','동결','한기','절대영도','눈송이','빙판','ice','frost','freeze','snow','glacier'],
                attack:['얼어붙어라','숨을 멈춰라','서리가 내린다'], wit:'얼어붙은 채로 끝났다' },
    thunder:  { name:'번개',  noun:'뇌전',   color:'#facc15', color2:'#fff7b0', icon:'⚡',
                kw:['번개','뇌전','전격','벼락','낙뢰','전기','감전','폭풍','천둥','뇌명','lightning','thunder','storm','volt'],
                attack:['번쩍여라','감전되어라','하늘이 갈라진다'], wit:'한 번의 낙뢰로 정리됐다' },
    dark:     { name:'어둠',  noun:'심연',   color:'#a855f7', color2:'#e9d5ff', icon:'🌑',
                kw:['어둠','그림자','심연','암흑','저주','흑막','사념','공허','망각','악몽','dark','shadow','void','abyss','curse'],
                attack:['어둠에 잠겨라','빛을 삼킨다','그림자가 웃는다'], wit:'그림자에 삼켜졌다' },
    light:    { name:'빛',    noun:'성광',   color:'#fde68a', color2:'#fffbeb', icon:'✨',
                kw:['빛','신성','성광','천사','광선','찬란','정화','성스','후광','광휘','light','holy','radiance','angel','shine'],
                attack:['눈이 멀어라','정화한다','성광이 내린다'], wit:'눈이 부신 채로 끝났다' },
    poison:   { name:'독',    noun:'맹독',   color:'#84cc16', color2:'#d9f99d', icon:'☠️',
                kw:['독','맹독','역병','산성','부식','독니','독침','독액','세균','감염','poison','venom','acid','plague','toxic'],
                attack:['스며들어라','녹아내려라','숨이 막힌다'], wit:'체력이 녹아내렸다' },
    machine:  { name:'기계',  noun:'강철',   color:'#94a3b8', color2:'#e2e8f0', icon:'⚙️',
                kw:['기계','로봇','강철','톱니','엔진','원자로','사이보그','안드로이드','드론','총포','대포','철갑','기관','mech','robot','steel','cannon','gear','cyber'],
                attack:['작동 개시','과열된다','강철이 움직인다'], wit:'계산대로 부품이 나갔다' },
    time:     { name:'시간',  noun:'시간',   color:'#5eead4', color2:'#ccfbf1', icon:'⏳',
                kw:['시간','시계','모래시계','되감','과거','미래','정지','영원','시한','시간선','time','clock','chrono','rewind','eternal'],
                attack:['시간이 멈춘다','너무 늦었다','한 박자 지났다'], wit:'시간이 허락되지 않았다' },
    space:    { name:'공간',  noun:'차원',   color:'#818cf8', color2:'#e0e7ff', icon:'🌌',
                kw:['공간','차원','균열','순간이동','워프','중력','블랙홀','은하','성간','우주','별','혜성','유성','portal','space','warp','gravity','galaxy','cosmic','star'],
                attack:['차원이 열린다','여기는 네 자리가 아니다','거리가 접힌다'], wit:'있던 자리에 없었다' },
    mind:     { name:'정신',  noun:'환각',   color:'#f472b6', color2:'#fce7f3', icon:'🌀',
                kw:['정신','최면','환각','꿈','기억','뇌','정신력','사념','공포','광기','hypno','dream','mind','psych','illusion'],
                attack:['네가 본 건 환각이다','기억을 지운다','무너져라'], wit:'싸운 기억조차 흐릿하다' },
    sound:    { name:'음파',  noun:'공명',   color:'#22d3ee', color2:'#cffafe', icon:'📢',
                kw:['음파','소리','노래','비명','함성','공명','진동','고막','음률','선율','sound','sonic','song','scream','resonance'],
                attack:['고막이 찢어진다','공명하라','소리가 무기다'], wit:'고막이 먼저 항복했다' },
    water:    { name:'물',    noun:'해일',   color:'#38bdf8', color2:'#e0f2fe', icon:'🌊',
                kw:['물','파도','해일','바다','심해','수류','빗물','홍수','물대포','크라켄','고래','water','wave','tide','ocean','sea','flood'],
                attack:['쓸려가라','파도가 덮친다','숨을 못 쉬겠지'], wit:'쓸려 나갔다' },
    earth:    { name:'대지',  noun:'암석',   color:'#d97706', color2:'#fde68a', icon:'🪨',
                kw:['대지','바위','돌','산','흙','암석','지진','골렘','모래','철벽','earth','rock','stone','quake','sand'],
                attack:['땅이 갈라진다','짓눌려라','무너진다'], wit:'땅에 박혔다' },
    wind:     { name:'바람',  noun:'회오리', color:'#a7f3d0', color2:'#f0fdfa', icon:'🍃',
                kw:['바람','회오리','돌풍','질풍','폭풍우','날개','비행','선풍','wind','gale','tornado','storm','wing','fly'],
                attack:['날아가라','바람이 벤다','흔적도 없이'], wit:'흔적도 없이 사라졌다' },
    physical: { name:'물리',  noun:'칼날',   color:'#cbd5e1', color2:'#f8fafc', icon:'🗡️',
                kw:['검','칼','주먹','창','도끼','격투','권법','발차기','근력','완력','기사','전사','용병','sword','fist','punch','blade','spear','axe'],
                attack:['정면으로 간다','한 방에 끝낸다','막아 봐라'], wit:'정직하게 맞고 쓰러졌다' },
    arcane:   { name:'비전',  noun:'비전',   color:'#c084fc', color2:'#f3e8ff', icon:'🔮',
                kw:['마법','마도','주문','룬','마법진','비전','마탐','소환진','arcane','magic','spell','rune'],
                attack:['주문이 완성된다','마법진이 빛난다','규칙을 다시 쓴다'], wit:'마법진 앞에서 무릎을 꿇었다' }
  };
  var ELEMENT_ORDER = ['fire','ice','thunder','dark','light','poison','machine','time','space','mind','sound','water','earth','wind','arcane','physical'];

  /* ---------------- tiers ---------------- */
  var TIERS = [
    { t:0, label:'소박',   desc:'일상의 존재',     stat:'하찮지만 무해하지는 않다' },
    { t:1, label:'숙련',   desc:'훈련된 자',       stat:'한 분야를 파고든 실력자' },
    { t:2, label:'정예',   desc:'이름이 알려진 자', stat:'판을 바꾸는 전력' },
    { t:3, label:'재앙',   desc:'한 지역을 지우는 자', stat:'도시 단위의 위협' },
    { t:4, label:'신화',   desc:'이야기 속 존재',   stat:'신화에 기록된 힘' },
    { t:5, label:'초월',   desc:'세계의 규칙 밖',   stat:'무대 자체가 다르다' }
  ];
  var TIER_SIGNALS = [
    { t:5, w:['우주','은하','성간','차원','전능','창조','개념','태초','종말','초월','블랙홀','평행우주','다중우주','세계 그 자체','우주 그 자체','시간의 지배','별을 삼키','별을 먹','섭리','존재 그 자체','전지전능','창세','우주적'] },
    { t:4, w:['신화','신','크툴루','아자토스','니알라토텝','슈브니구라스','엘더갓','엘더 갓','펜리르','요르문간드','수르트','오딘','토르','제우스','하데스','타이탄','드래곤','용','마왕','대마왕','파멸','재앙신','심연의','지고','천사장','악마왕','뱀파이어 로드','고대신','외신','구신'] },
    { t:3, w:['기사단장','대마법사','여왕','왕','장군','용사','현자','대장','사령관','크라켄','괴수','거인','골렘','리치','드래곤나이트','수호자','전설','태고','고대','군주','대주교','성기사'] },
    { t:2, w:['기사','마법사','검객','궁수','도적','사냥꾼','무사','승려','권투','격투','해적','용병','왕자','공주','사제','연금술사','소환사','전사','버서커','암살자','음유시인','마도사','저격수','기병','졸병','상급'] },
    { t:1, w:['견습','초보','시민','농부','학생','아이','소녀','소년','요리사','의사','상인','청년','노인','아저씨','아주머니','할아버지','할머니','광부','어부','택배','알바'] },
    { t:0, w:['고무오리','고무 오리','오리','햄스터','고양이','강아지','두부','인형','연필','지우개','청소기','라면','컵','빵','감자','돌멩이','풀잎','나비','개미','달팽이','곰인형','봉제인형','먼지','양말','숟가락'] }
  ];

  /* ---------------- gimmicks ---------------- */
  var GIMMICKS = {
    immune:   { name:'무효',    kw:['안 통','통하지','안통','무효','면역','튕겨','씹히','상처 안','데미지 0','무시한다','불통','immune','nullify damage'], wit:'정말로 안 통했다' },
    reflect:  { name:'반사',    kw:['반사','되돌려','돌려준','되돌리','리플렉','reflect'], wit:'때린 쪽이 더 아팠다' },
    absorb:   { name:'흡수',    kw:['흡수','빨아들','먹어치','삼켜서','갈취','강탈','absorb','drain'], wit:'맞을수록 커졌다' },
    revive:   { name:'부활',    kw:['부활','되살','불사','죽지 않','리저렉','revive','undying'], wit:'한 번 죽은 걸로 끝나지 않았다' },
    execute:  { name:'즉사',    kw:['즉사','죽음의 눈','한 방에 죽','목을 따','심장을','절명','일격필살','execute','instant kill'], wit:'한 끗 차이에서 목이 날아갔다' },
    mutate:   { name:'변이',    kw:['치즈','바꾸','변이','변형','개구리로','송사리로','무기로','돌로 바','mutate','transform','polymorph'], wit:'상대 무기가 치즈가 된 순간 게임이 끝났다' },
    pierce:   { name:'관통',    kw:['관통','꿰뚫','방어무시','방어 무시','뚫고','뚫는','pierce','armor break'], wit:'방어력은 장식이었다' },
    dot:      { name:'지속피해', kw:['독','맹독','역병','출혈','부식','산성','태운','불꽃이 붙','poison','bleed','burn'], wit:'서서히 곪아 들어갔다' },
    stun:     { name:'기절',    kw:['기절','얼려','빙결','마비','감전','경직','충격파','stun','freeze','paralyze'], wit:'한 대도 못 때리고 얻어맞았다' },
    evade:    { name:'회피',    kw:['회피','피한','무형','그림자','사라졌','깜빡','회피','evade','dodge','invisible'], wit:'끝까지 잡히지 않았다' },
    growth:   { name:'성장',    kw:['강해진','성장','점점','흡수할수록','배가','무한히 강','커진','growth','escalate'], wit:'시간이 지날수록 격차가 벌어졌다' },
    summon:   { name:'소환',    kw:['소환','부하','분신','클론','복제','군단','사역마','summon','clone','legion'], wit:'혼자 싸운 게 아니었다' },
    lifesteal:{ name:'흡혈',    kw:['피를 빨','흡혈','생명력','체력을 회복','피의 갈증','lifesteal','vampire'], wit:'내 피로 회복하는 걸 막을 수 없었다' },
    regen:    { name:'재생',    kw:['재생','회복','치유','낫는다','자가수복','리제너','heal','regenerate'], wit:'깎아도 깎아도 다시 차올랐다' },
    barrier:  { name:'방벽',    kw:['방어막','실드','보호막','장벽','결계','방패','shield','barrier'], wit:'방벽을 뚫는 데 턴을 다 썼다' },
    counter:  { name:'반격',    kw:['반격','카운터','받아치','counter'], wit:'때릴수록 손해였다' },
    thorns:   { name:'가시',    kw:['가시','닿으면 다친','찔리','thorn','spike'], wit:'때린 쪽 손이 더 남아나지 않았다' },
    rewind:   { name:'되감기',  kw:['되감','시간을 되','리와인드','과거로','rewind'], wit:'죽음조차 되감겼다' },
    extraTurn:{ name:'이중행동', kw:['두 번','이중','두번 행동','속도가 두','시간 가속','extra turn'], wit:'턴을 두 번 쓰는 쪽이 이긴다' },
    nullify:  { name:'봉인',    kw:['봉인','무력화','마법을 지우','능력을 지우','침묵','silence','seal'], wit:'상대 스킬이 봉인된 순간 끝났다' }
  };
  var GIMMICK_ORDER = ['immune','reflect','absorb','revive','execute','mutate','pierce','dot','stun','evade','growth','summon','lifesteal','regen','barrier','counter','thorns','rewind','extraTurn','nullify'];

  /* ---------------- forms & weapons ---------------- */
  var FORMS = [
    { f:'bird',   kw:['오리','닭','거위','새','독수리','까마귀','병아리','펭귄','백조','참새','부엉이','앵무'] },
    { f:'fish',   kw:['고래','상어','물고기','잉어','돌고래','문어','오징어','해파리','크라켄','미꾸라지'] },
    { f:'mech',   kw:['로봇','기계','사이보그','안드로이드','드론','탱크','메카','자판기','청소기','토스터','믹서'] },
    { f:'orb',    kw:['별','태양','달','블랙홀','구체','핵','혜성','유성','안구','눈알','달걀','전구','공'] },
    { f:'slime',  kw:['슬라임','젤리','점액','두부','푸딩','액체','물방울','반죽'] },
    { f:'undead', kw:['해골','스켈레톤','좀비','망령','유령','리치','사령','시체','귀신','해적 유령'] },
    { f:'dragon', kw:['드래곤','와이번','용','비룡','뱀'] },
    { f:'humanoid', kw:['기사','마법사','검객','궁수','도적','사냥꾼','무사','승려','왕','여왕','장군','용사','현자','사제','용병','권투','격투','해적','소년','소녀','아이','아저씨','할머니','학생','요리사','의사','연금술사','소환사','암살자','음유시인','신','천사','악마','사람','인간','전사','마도사'] },
    { f:'beast',  kw:['늑대','호랑이','사자','곰','여우','판다','고양이','강아지','개','말','코끼리','햄스터','토끼','쥐','괴수','티라노','공룡','비스트'] }
  ];
  var WEAPONS = [
    { w:'scythe', kw:['낫','사신','수확'] },
    { w:'axe',    kw:['도끼','해머','망치','철퇴','둔기'] },
    { w:'spear',  kw:['창','랜스','할버드','트라이던트','작살'] },
    { w:'bow',    kw:['활','석궁','저격','총','권총','소총'] },
    { w:'staff',  kw:['지팡이','완드','스태프','마법봉','홀','책','마도서'] },
    { w:'fist',   kw:['주먹','권투','복싱','권법','격투','발차기','손톱','발톱','이빨','킥','펀치','맨손'] },
    { w:'sword',  kw:['검','칼','블레이드','세이버','레이피어','대검','도'] }
  ];

  /* ---------------- text helpers ---------------- */
  var PARTICLES = ['에게서','에서는','이라는','이라고','으로는','으로','에게','에서','부터','까지','처럼','보다','라는','라고','이랑','한테','께서','을','를','이','가','은','는','의','에','도','로','와','과','만','랑','요'];
  function stripParticle(t){
    for(var i=0;i<PARTICLES.length;i++){
      var p = PARTICLES[i];
      if(t.length > p.length + 1 && t.slice(-p.length) === p) return t.slice(0, -p.length);
    }
    return t;
  }
  function isVerby(t){
    if(t.length < 2) return false;
    return /(하는|되는|인|한|된|할|될|하며|하고|하지|하던|스러운|로운|같은|없는|있는|않는|못하는)$/.test(t)
        || (/[가는]$/.test(t) && t.length >= 3)
        || /다$/.test(t);
  }
  function tokenize(text){
    return String(text).toLowerCase()
      .replace(/[^\uAC00-\uD7A3a-zA-Z0-9\s]/g,' ')
      .split(/\s+/).filter(Boolean);
  }
  function cleanTokens(text){
    var raw = tokenize(text), out = [];
    for(var i=0;i<raw.length;i++){
      var t = stripParticle(raw[i]);
      if(!t || t.length < 2) continue;
      if(isVerby(t)) continue;
      if(/^(아무|모든|전부|아주|매우|너무|정말|완전|거의|그냥|스스로|스스로의|안|못|더|제일|가장|어떤|이런|저런|그런)$/.test(t)) continue;
      out.push(t);
    }
    if(!out.length){
      var f = raw.filter(function(x){ return !isVerby(x); });
      out = f.length ? f : raw.slice(0,1);
    }
    return out;
  }

  var NAME_STOP = ['무한히','아무','모든','전부','정말','아주','매우','너무','완전','그냥','스스로','거의','다시','이미','아직','천개의'];
  var THING_HEAD = /(검|칼|도끼|창|활|총|지팡이|완드|낫|망치|해머|방패|주먹|숟가락|연필)/;

  function nounOf(raw){
    if(isVerby(raw)) return null;
    var t = stripParticle(raw);
    if(!t || t.length < 2) return null;
    return t;
  }

  function makeName(src){
    var raw = tokenize(src);
    if(!raw.length) return '무명';
    var head = null, headIdx = -1;
    for(var i=raw.length-1;i>=0;i--){
      var t = nounOf(raw[i]);
      if(t && NAME_STOP.indexOf(t) < 0){ head = t; headIdx = i; break; }
    }
    if(!head){ head = stripParticle(raw[raw.length-1]) || '무명'; headIdx = raw.length-1; }
    if(head.length < 2) head = '무명';

    var name = head;
    if(headIdx >= 1){
      var prev = nounOf(raw[headIdx-1]);
      if(prev && NAME_STOP.indexOf(prev) < 0){
        if(prev.length + head.length + 1 <= 17) name = prev + ' ' + head;
      } else if(headIdx >= 2){
        var prev2 = nounOf(raw[headIdx-2]);
        if(prev2 && NAME_STOP.indexOf(prev2) < 0 && !THING_HEAD.test(prev2)){
          if(prev2.length + head.length + 1 <= 17) name = prev2 + ' ' + head;
        }
      }
    }
    return name.slice(0,18);
  }

  var ONE_TAIL = ['을','를','이','가','은','는','의','에','도','로','만','과','와','야','아','랑','께','서'];
  function oneCharHit(tokens, k){
    for(var i=0;i<tokens.length;i++){
      var t = tokens[i];
      if(t === k) return true;
      if(t.length <= 3 && t.charAt(0) === k && ONE_TAIL.indexOf(t.slice(1)) >= 0) return true;
    }
    return false;
  }
  function hits(text, tokens, kws){
    var n = 0;
    for(var i=0;i<kws.length;i++){
      var k = kws[i];
      if(k.length <= 1){ if(oneCharHit(tokens, k)) n++; }
      else if(text.indexOf(k) >= 0) n++;
    }
    return n;
  }
  function firstIdx(text, tokens, kws){
    var best = -1;
    for(var i=0;i<kws.length;i++){
      var k = kws[i], p = -1;
      if(k.length <= 1){ p = oneCharHit(tokens, k) ? 0 : -1; }
      else p = text.indexOf(k);
      if(p >= 0 && (best < 0 || p < best)) best = p;
    }
    return best;
  }

  /* ---------------- analysis ---------------- */
  function analyze(text){
    var src = String(text||'').trim();
    var lower = src.toLowerCase();
    var toks = tokenize(lower);

    // tier: highest signal present, evidence kept for the UI
    var tier = -1, tierEv = [];
    for(var i=0;i<TIER_SIGNALS.length;i++){
      var sig = TIER_SIGNALS[i];
      var h = hits(lower, toks, sig.w);
      if(h > 0){
        if(sig.t > tier){
          tier = sig.t;
          tierEv = sig.w.filter(function(k){ return k.length>1 ? lower.indexOf(k)>=0 : oneCharHit(toks,k); });
        } else if(sig.t === tier){
          tierEv = tierEv.concat(sig.w.filter(function(k){ return k.length>1 ? lower.indexOf(k)>=0 : oneCharHit(toks,k); }));
        }
      }
    }
    if(tier < 0) tier = 0;
    // descriptor boosts
    if(/(전설|태고|고대|천년|영원|절대|궁극|최강|전능|파멸)/.test(lower)) tier = Math.min(5, tier + 1);
    if(/우주|차원|개념|초월/.test(lower)) tier = Math.max(tier, 4);
    if(/(전설|태고|고대)/.test(lower) && tier < 2) tier = 1;

    // element scoring: hit count first, earlier mention wins ties
    var elScores = {}, best = 'physical', bestScore = 0;
    for(var e=0;e<ELEMENT_ORDER.length;e++){
      var key = ELEMENT_ORDER[e], el = ELEMENTS[key];
      var s = hits(lower, toks, el.kw);
      var fi = s > 0 ? firstIdx(lower, toks, el.kw) : -1;
      var sc = s * 1000 - (fi < 0 ? 0 : fi);
      elScores[key] = sc;
      if(sc > bestScore){ bestScore = sc; best = key; }
    }
    if(bestScore <= 0) bestScore = 0;
    var second = null, secondScore = 0;
    for(var e2=0;e2<ELEMENT_ORDER.length;e2++){
      var k2 = ELEMENT_ORDER[e2];
      if(k2 === best) continue;
      if(elScores[k2] > secondScore){ secondScore = elScores[k2]; second = k2; }
    }
    if(bestScore > 0 && secondScore < bestScore * 0.7) second = null;
    if(bestScore <= 0) second = null;

    // gimmicks
    var gims = [];
    for(var g=0;g<GIMMICK_ORDER.length;g++){
      var gid = GIMMICK_ORDER[g], G = GIMMICKS[gid];
      var gh = hits(lower, toks, G.kw);
      if(gh > 0){
        var strong = /(완벽|전부|모두|절대|아무|완전|100%|무조건|전체|영원)/.test(lower) ? 1 : 0;
        gims.push({ id:gid, name:G.name, wit:G.wit, score: gh + strong, strength: clamp(1 + gh + strong, 1, 3) });
      }
    }
    gims.sort(function(a,b){ return b.score - a.score; });
    gims = gims.slice(0, 4);

    var kept = cleanTokens(src);
    var core = kept.slice(-1)[0] || '무명';
    var name = makeName(src);
    if(core.length < 2) core = name;

    // form & weapon (head noun wins over incidental words in the description)
    var form = 'humanoid', fBest = 0;
    var nameToks = name.toLowerCase().split(' ');
    for(var fi=0;fi<FORMS.length;fi++){
      for(var fk=0;fk<FORMS[fi].kw.length;fk++){
        var kw0 = FORMS[fi].kw[fk];
        for(var nt=0;nt<nameToks.length;nt++){
          var tok0 = nameToks[nt];
          var ok = kw0.length >= 2 ? (tok0 === kw0 || tok0.indexOf(kw0) >= 0) : (tok0 === kw0);
          if(ok){ form = FORMS[fi].f; fBest = 99; break; }
        }
        if(fBest === 99) break;
      }
      if(fBest === 99) break;
    }
    if(fBest !== 99){
      for(var fi2=0;fi2<FORMS.length;fi2++){
        var fh = hits(lower, toks, FORMS[fi2].kw);
        if(fh > fBest){ fBest = fh; form = FORMS[fi2].f; }
      }
    }
    var wtext = lower.replace(/검은|검정|검붉/g, ' ');
    var weapon = 'none', wBest = 0;
    for(var wi=0;wi<WEAPONS.length;wi++){
      var wh = hits(wtext, toks, WEAPONS[wi].kw);
      if(wh > wBest){ wBest = wh; weapon = WEAPONS[wi].w; }
    }
    if(weapon === 'none' && form === 'humanoid' && tier >= 2) weapon = 'sword';
    if(weapon === 'none' && form === 'mech') weapon = 'cannon';

    // originality
    var uniq = {}, uniqN = 0;
    for(var u=0;u<kept.length;u++){ if(!uniq[kept[u]]){ uniq[kept[u]] = 1; uniqN++; } }
    var bonus = 0;
    bonus += Math.min(10, Math.round(uniqN * 1.4));
    bonus += Math.min(8, gims.length * 3);
    if(src.length >= 8 && src.length <= 60) bonus += 4;
    if(/[a-zA-Z]/.test(src)) bonus += 2;
    if(/[,·]/.test(src)) bonus += 1;
    bonus = clamp(bonus, 0, 26);

    return {
      text: src, lower: lower, tokens: toks, kept: kept,
      tier: tier, tierLabel: TIERS[tier].label, tierDesc: TIERS[tier].desc, tierEv: tierEv.slice(0,4),
      element: best, element2: second, elScores: elScores,
      gimmicks: gims, form: form, weapon: weapon,
      core: core, name: name, bonus: bonus, uniq: uniqN
    };
  }

  /* ---------------- skills ---------------- */
  var ELEMENT_SKILLS = {
    fire:     { name:'화룡염격', kind:'strike', power:1.8, cd:3, status:'burn', fx:'explosion', desc:'불기둥을 세워 태운다. 3턴 화상.' },
    ice:      { name:'절대영도 창', kind:'strike', power:1.7, cd:3, status:'chill', fx:'projectile', desc:'얼음 창을 꽂아 2턴간 속도를 깎는다.' },
    thunder:  { name:'뇌명 낙뢰', kind:'multi', power:0.72, hits:3, cd:3, status:'shock', fx:'beam', desc:'세 갈래 낙뢰. 감전 확률.' },
    dark:     { name:'심연의 손', kind:'strike', power:1.85, cd:3, status:'weaken', fx:'explosion', desc:'바닥에서 손이 솟아 공격력을 깎는다.' },
    light:    { name:'성광 심판', kind:'strike', power:1.7, cd:3, status:'heal', fx:'beam', desc:'빛으로 때리고 동시에 체력을 회복한다.' },
    poison:   { name:'역병의 숨결', kind:'dot', power:0.7, cd:3, status:'poison', fx:'projectile', desc:'맹독을 새겨 4턴간 최대 HP를 갉아먹는다.' },
    machine:  { name:'오버드라이브 캐논', kind:'pierce', power:1.65, cd:3, status:'none', fx:'projectile', desc:'방어력을 무시하는 포격.' },
    time:     { name:'시간 절단', kind:'strike', power:1.6, cd:3, status:'haste', fx:'slash', desc:'한 순간을 잘라낸다. 다음 턴이 빨라진다.' },
    space:    { name:'차원 균열', kind:'pierce', power:1.75, cd:3, status:'none', fx:'explosion', desc:'공간을 찢어 방어를 무시한다.' },
    mind:     { name:'환각 미궁', kind:'control', power:0.85, cd:4, status:'confuse', fx:'projectile', desc:'환각으로 2턴간 행동을 흐트러뜨린다.' },
    sound:    { name:'공명 파열', kind:'multi', power:0.62, hits:4, cd:3, status:'none', fx:'beam', desc:'네 번의 음파로 갈라놓는다.' },
    water:    { name:'해일 강타', kind:'strike', power:1.75, cd:3, status:'slow', fx:'explosion', desc:'파도로 덮쳐 속도를 떨어뜨린다.' },
    earth:    { name:'대지 분쇄', kind:'strike', power:1.8, cd:3, status:'guard', fx:'explosion', desc:'땅을 들어 내리친다. 방어력이 올라간다.' },
    wind:     { name:'회오리 참격', kind:'multi', power:0.7, hits:3, cd:3, status:'none', fx:'slash', desc:'세 번의 칼바람.' },
    physical: { name:'연계', kind:'multi', power:0.66, hits:3, cd:3, status:'none', fx:'slash', desc:'쉬지 않고 세 번 때린다.' },
    arcane:   { name:'비전 폭발', kind:'strike', power:1.8, cd:3, status:'none', fx:'explosion', desc:'마법진을 터뜨려 방어를 비틀어 버린다.' }
  };

  var GIMMICK_SKILLS = {
    immune:   { name:'불통의 막', kind:'shield', power:0.7, cd:4, fx:'shield', desc:'2턴간 들어오는 피해를 70% 무효화한다. 그냥 안 통한다.' },
    reflect:  { name:'되돌리는 거울', kind:'reflect', power:0.7, cd:4, fx:'shield', desc:'2턴간 받은 피해의 40%를 되돌려 보낸다.' },
    absorb:   { name:'흡수의 손아귀', kind:'absorb', power:1.35, cd:3, fx:'projectile', desc:'피해의 70%를 체력으로 빨아들인다.' },
    revive:   { name:'불사의 재림', kind:'buff', power:0, cd:6, fx:'buff', desc:'체력 25% 회복 + 이번 전투 한 번 더 되살아날 준비.' },
    execute:  { name:'죽음의 눈', kind:'exec', power:1.2, cd:4, fx:'beam', desc:'대상 HP가 32% 이하면 즉시 처형한다.' },
    mutate:   { name:'변이의 손길', kind:'mutate', power:0.9, cd:3, fx:'projectile', desc:'적의 무기를 치즈로 바꾼다. 적 공격력 -26%(중첩).' },
    pierce:   { name:'방어무시 일격', kind:'pierce', power:2.0, cd:3, fx:'slash', desc:'방어력을 완전히 무시하고 때린다.' },
    dot:      { name:'맹독 각인', kind:'dot', power:0.55, cd:3, fx:'slash', desc:'3턴 맹독. 턴마다 최대 HP 7% 피해.' },
    stun:     { name:'빙결의 손', kind:'control', power:0.8, cd:4, fx:'projectile', desc:'65% 확률로 1턴 기절시킨다.' },
    evade:    { name:'그림자 산책', kind:'buff', power:0, cd:4, fx:'buff', desc:'2턴간 회피 +45%, 반격 태세.' },
    growth:   { name:'무한 성장', kind:'buff', power:0, cd:4, fx:'buff', desc:'공격력 +40%. 이후 매턴 공격력이 더 오른다.' },
    summon:   { name:'분신 소환', kind:'summon', power:0.95, cd:4, fx:'summon', desc:'분신을 소환해 매턴 추가타를 넣는다.' },
    lifesteal:{ name:'피의 갈증', kind:'absorb', power:1.55, cd:3, fx:'slash', desc:'피해의 55%를 회복한다.' },
    regen:    { name:'재생의 빛', kind:'heal', power:0, cd:3, fx:'heal', desc:'최대 HP의 28%를 회복한다.' },
    barrier:  { name:'수정 방벽', kind:'shield', power:0.35, cd:4, fx:'shield', desc:'최대 HP 30%의 보호막을 만든다.' },
    counter:  { name:'반격 태세', kind:'buff', power:0, cd:4, fx:'buff', desc:'2턴간 방어력 +40%, 피격 시 60% 확률로 반격.' },
    thorns:   { name:'가시 갑옷', kind:'buff', power:0, cd:4, fx:'shield', desc:'3턴간 피격 피해의 30%를 되돌린다.' },
    rewind:   { name:'시간 되감기', kind:'heal', power:0, cd:5, fx:'heal', desc:'체력을 35% 되감아 회복한다.' },
    extraTurn:{ name:'이중 행동', kind:'buff', power:0, cd:4, fx:'buff', desc:'다음 2턴간 행동 횟수 +1.' },
    nullify:  { name:'능력 봉인', kind:'control', power:0.95, cd:4, fx:'beam', desc:'적의 스킬을 2턴 봉인하고 30% 피해를 준다.' }
  };

  var TIER_ULT = ['반격','필살','오의','재앙','신격','종언'];

  var UTIL_SKILLS = [
    { name:'기세', kind:'buff', power:0, cd:4, fx:'buff', key:'atkup', desc:'공격력 +30%, 3턴간.' },
    { name:'버티기', kind:'shield', power:0, cd:4, fx:'shield', key:'guard', desc:'최대 HP 16% 보호막과 피해 감소.' },
    { name:'집중', kind:'buff', power:0, cd:4, fx:'buff', key:'defup', desc:'방어력 +45%, 2턴간.' }
  ];

  /* ---------------- passive values ---------------- */
  function passivesFrom(gims, el, tier){
    var out = [];
    for(var i=0;i<gims.length && out.length<2;i++){
      var g = gims[i], s = g.strength; // 1..3
      switch(g.id){
        case 'immune':   out.push({ id:'immune', name:'불통', desc:'받는 피해 ' + (24+s*11) + '%를 무효화한다.', chance:(24+s*11)/100 }); break;
        case 'reflect':  out.push({ id:'reflect', name:'반사', desc:'받은 피해의 ' + (14+s*9) + '%를 되돌려준다.', pct:(14+s*9)/100 }); break;
        case 'absorb':   out.push({ id:'absorb', name:'흡수', desc:'가한 피해의 ' + (12+s*7) + '%를 회복한다.', pct:(12+s*7)/100 }); break;
        case 'revive':   out.push({ id:'revive', name:'불사', desc:'쓰러지면 최대 HP 35%로 한 번 되살아난다.', once:true }); break;
        case 'execute':  out.push({ id:'execute', name:'즉사', desc:'상대 HP 26% 이하 공격 시 ' + (18+s*10) + '% 확률로 처형한다.', threshold:0.26, chance:(18+s*10)/100 }); break;
        case 'mutate':   out.push({ id:'mutate', name:'변이', desc:'공격 적중 시 적 공격력 -' + (5+s*3) + '%(중첩).', per:(5+s*3)/100 }); break;
        case 'pierce':   out.push({ id:'pierce', name:'관통', desc:'공격의 ' + (20+s*12) + '% 확률로 방어력을 무시한다.', chance:(20+s*12)/100 }); break;
        case 'dot':      out.push({ id:'dot', name:'부식', desc:'적중 시 3턴 지속피해를 남긴다.', pct:(2+s*0.7)/100 }); break;
        case 'stun':     out.push({ id:'stun', name:'마비', desc:'적중 시 ' + (10+s*7) + '% 확률로 상대를 기절시킨다.', chance:(10+s*7)/100 }); break;
        case 'evade':    out.push({ id:'evade', name:'회피', desc:'공격을 ' + (8+s*6) + '% 확률로 흘린다.', chance:(8+s*6)/100 }); break;
        case 'growth':   out.push({ id:'growth', name:'성장', desc:'매턴 공격력 +' + (3+s*2) + '%.', per:(3+s*2)/100 }); break;
        case 'summon':   out.push({ id:'summon', name:'소환', desc:'매턴 분신이 공격력의 ' + (18+s*10) + '%만큼 추가타.', dmg:(18+s*10)/100 }); break;
        case 'lifesteal':out.push({ id:'lifesteal', name:'흡혈', desc:'가한 피해의 ' + (10+s*7) + '%를 회복한다.', pct:(10+s*7)/100 }); break;
        case 'regen':    out.push({ id:'regen', name:'재생', desc:'매턴 최대 HP의 ' + (3+s*2) + '%를 회복한다.', pct:(3+s*2)/100 }); break;
        case 'barrier':  out.push({ id:'barrier', name:'방벽', desc:'전투 시작 시 최대 HP ' + (16+s*8) + '%의 보호막.', pct:(16+s*8)/100 }); break;
        case 'counter':  out.push({ id:'counter', name:'반격', desc:'피격 시 ' + (18+s*10) + '% 확률로 반격한다.', chance:(18+s*10)/100 }); break;
        case 'thorns':   out.push({ id:'thorns', name:'가시', desc:'받은 피해의 ' + (12+s*8) + '%를 되돌려준다.', pct:(12+s*8)/100 }); break;
        case 'rewind':   out.push({ id:'rewind', name:'되감기', desc:'HP 30% 이하가 되면 한 번 22% 회복한다.', once:true }); break;
        case 'extraTurn':out.push({ id:'extraTurn', name:'이중행동', desc:'매턴 ' + (8+s*5) + '% 확률로 한 번 더 행동.', chance:(8+s*5)/100 }); break;
        case 'nullify':  out.push({ id:'nullify', name:'봉인', desc:'피격 시 ' + (6+s*4) + '% 확률로 상대 스킬을 1턴 봉인.', chance:(6+s*4)/100 }); break;
      }
    }
    return out;
  }

  /* ---------------- lines ---------------- */
  var LINES = {
    win:['이 정도면 충분하다','설정이 이겼다','다음은 누구지'],
    lose:['설정이 부족했다','아직 안 끝났다','다시 적어 보내라']
  };
  function buildLines(a, rng){
    var el = ELEMENTS[a.element];
    var name = a.name;
    return {
      intro: pick(rng, [ name + ', 간다.', name + ' 등장.', '설정대로 간다. ' + name + '.', '무대는 내 것이다.']),
      attack: el.attack.concat([name + '의 일격', '한 박자 빠르다']),
      skill: ['스킬: {s}', name + '의 {s}!', '{s} 발동'],
      hurt: ['크윽','버틴다','아직이다','이 정도로?'],
      win: pick(rng, LINES.win),
      lose: pick(rng, LINES.lose)
    };
  }

  /* ---------------- fighter factory ---------------- */
  var SCALE = [1, 1.7, 2.9, 5.2, 9, 16];

  function makeFighter(text, opts){
    opts = opts || {};
    var a = analyze(text);
    var seed = hash(a.text + '|' + (opts.salt || ''));
    var rng = rngFrom(seed);
    var t = a.tier;
    var mult = 1 + a.bonus / 100;

    var hp  = Math.round(150 * SCALE[t] * (0.92 + rng()*0.18) * mult);
    var atk = Math.round(21 * Math.pow(SCALE[t], 1.04) * (0.9 + rng()*0.2) * mult);
    var def = Math.round(9 * SCALE[t] * (0.85 + rng()*0.3) * mult);
    var spd = Math.round(10 + 2.4*t + rng()*8);

    var el = ELEMENTS[a.element];
    var el2 = a.element2 ? ELEMENTS[a.element2] : null;

    var passives = passivesFrom(a.gimmicks, a.element, t);

    // skills: 시그니처(기믹) → 속성기 → 필살기
    var skills = [];
    var usedNames = {};
    var gimSkillIds = a.gimmicks.map(function(g){ return g.id; });
    for(var i=0;i<gimSkillIds.length && skills.length<1;i++){
      var gs = GIMMICK_SKILLS[gimSkillIds[i]];
      if(gs && !usedNames[gs.name]){
        usedNames[gs.name] = 1;
        skills.push(cloneSkill(gs, a, rng, 'gimmick', gimSkillIds[i]));
      }
    }
    var es = ELEMENT_SKILLS[a.element];
    if(es && !usedNames[es.name]){
      usedNames[es.name] = 1;
      skills.push(cloneSkill(es, a, rng, 'element', a.element));
    }
    // ultimate
    var ultName = a.core.length >= 2 ? (a.core + '의 ' + TIER_ULT[t]) : ('무명의 ' + TIER_ULT[t]);
    if(usedNames[ultName]) ultName = ultName + ' II';
    skills.push({
      name: ultName, kind:'strike', power: 2.45 + t*0.07, cd:5, status: el2 ? 'dual' : 'none',
      fx:'explosion', desc: el.noun + '의 힘을 한 점에 모아 내리친다.',
      src:'ultimate'
    });
    // third slot fallback for warriors without a gimmick
    if(skills.length < 3){
      var util = UTIL_SKILLS[Math.floor(rng()*UTIL_SKILLS.length)];
      skills.push(cloneSkill(util, a, rng, 'util', util.key));
    }
    skills = skills.slice(0,3);

    var tier_ult_index = t;
    var title = makeTitle(a, rng, el);

    var visual = {
      form: a.form, weapon: a.weapon,
      color: el.color, color2: el.color2, color3: el2 ? el2.color : null,
      element: a.element, element2: a.element2,
      size: 0.82 + t*0.075 + rng()*0.08,
      horns: /(뿔|악마|용|드래곤|마왕)/.test(a.lower),
      wings: /(날개|천사|용|드래곤|새|오리|박쥐)/.test(a.lower),
      crown: t >= 4,
      eyes: t >= 3 ? 2 : 2,
      extraEyes: /(천 개의 눈|여러 눈|눈이 많|눈알)/.test(a.lower)
    };

    var f = {
      uid: 'w' + (seed % 100000),
      raw: a.text,
      name: a.name,
      title: title,
      tier: t,
      tierLabel: TIERS[t].label,
      tierDesc: TIERS[t].desc,
      element: a.element,
      elementName: el.name,
      element2: a.element2,
      element2Name: el2 ? el2.name : null,
      color: el.color, color2: el.color2,
      stats: { hp:hp, atk:atk, def:def, spd:spd },
      bonus: a.bonus,
      gimmicks: a.gimmicks,
      passives: passives,
      skills: skills,
      lines: buildLines({name:a.name, element:a.element}, rng),
      visual: visual,
      form: a.form,
      weapon: a.weapon,
      tags: buildTags(a),
      source: opts.source || 'builtin',
      boss: !!opts.boss
    };
    if(opts.boss){
      f.stats.hp = Math.round(f.stats.hp * 1.18);
      f.stats.atk = Math.round(f.stats.atk * 1.1);
      f.title = 'BOSS · ' + f.title;
    }
    return f;
  }

  function cloneSkill(s, a, rng, src, key){
    return {
      name: s.name, kind: s.kind, power: s.power, hits: s.hits || 1, cd: s.cd,
      status: s.status || 'none', fx: s.fx || 'slash', desc: s.desc || '',
      src: src, key: key
    };
  }

  function makeTitle(a, rng, el){
    var n = a.name, e = el.noun;
    if(a.element === 'physical'){
      e = { fist:'주먹', bow:'화살', spear:'창끝', axe:'도끼날', staff:'주문', scythe:'낫날', sword:'칼날', cannon:'포신', none:'맨몸' }[a.weapon] || '맨몸';
    }
    var eul = e + part(e, '을/를');
    var pools = {
      0: ['소박한 ' + n, '동네의 ' + n, '의외로 단단한 ' + n, '무해해 보이는 ' + n],
      1: [eul + ' 다루는 숙련자', '견습을 마친 ' + n, n + ', 1인분은 하는', e + '의 초보'],
      2: [e + '의 정예', eul + ' 부리는 자', '이름이 알려진 ' + n, e + '의 계승자'],
      3: [e + '의 재앙', '멈추지 않는 ' + e, n + ', 지역 하나를 지우는', eul + ' 먹어치우는 것'],
      4: [e + '의 신화', '신화가 된 ' + e, n + ', 이야기 속 존재', eul + ' 거느린 신'],
      5: [eul + ' 초월한 자', e + ' 그 자체', n + ', 무대가 다른', '규칙 밖의 ' + n]
    };
    return pick(rng, pools[a.tier] || pools[0]);
  }

  function buildTags(a){
    var out = [];
    out.push('T' + a.tier + ' ' + TIERS[a.tier].label);
    out.push(ELEMENTS[a.element].name);
    if(a.element2) out.push(ELEMENTS[a.element2].name);
    for(var i=0;i<a.gimmicks.length && out.length<6;i++) out.push(a.gimmicks[i].name);
    return out;
  }

  /* ---------------- presets & rivals ---------------- */
  var PRESETS = {
    solo: ['시간을 베는 촛불 기사','우주 고래','아무 공격도 안 통하는 고무 오리','적의 무기를 치즈로 바꾸는 마법사','천 개의 눈을 가진 심해 크라켄'],
    p1: ['시간을 베는 촛불 기사','은퇴한 전설의 검객','복제되는 그림자 도적','모든 걸 되감는 모래시계 수도승'],
    p2: ['우주 고래','무한히 성장하는 슬라임','모든 공격을 반사하는 거울 기사','태양을 삼킨 검은 드래곤']
  };

  var RIVALS = {
    0: ['녹슨 숟가락을 든 급식실의 왕','아무 공격도 안 통하는 고무 오리','끝없이 복제되는 두부 병사','분노한 햄스터 권투선수'],
    1: ['녹슨 검을 든 은퇴한 용병','불꽃을 부르는 붉은 마도사','세 번 회피하는 그림자 도적','재생하는 슬라임 기사'],
    2: ['천 개의 눈을 가진 심해 크라켄','망자를 되살리는 역병 사제','모든 공격을 반사하는 거울 기사','강철 톱니의 대형 골렘'],
    3: ['도시를 지우는 폭풍의 거인','저주를 옮기는 역병의 군주','시간을 되감는 모래시계 사령관','검은 태양을 부르는 화염 마왕'],
    4: ['우주의 끝에서 온 별을 삼키는 재앙','시간의 틈에 사는 무형의 사냥꾼','신화의 종말을 부르는 뇌전의 신','차원을 찢는 공허의 드래곤'],
    5: ['시간의 끝에서 기다리는 검은 태양 아자토스','은하를 접는 우주의 지배자','모든 개념을 지우는 공허 그 자체','무한히 되살아나는 세계의 종언']
  };

  function rivalFor(playerTier, round, runSalt){
    // offsets: 0,0,0,0,1,1(boss)
    var offs = [0,0,0,0,1,1];
    var t = clamp(playerTier + offs[Math.min(round-1, offs.length-1)], 0, 5);
    var pool = RIVALS[t] || RIVALS[0];
    var seed = hash('rival|' + playerTier + '|' + round + '|' + (runSalt || ''));
    var rng = rngFrom(seed);
    var text = pick(rng, pool);
    return makeFighter(text, { boss: round === 6, salt:'rival' + round + (runSalt||''), source:'builtin' });
  }

  /* ---------------- verdict (승패 총평) ---------------- */
  function hasBatchim(s){
    s = String(s||'');
    if(!s.length) return false;
    var c = s.charCodeAt(s.length-1);
    if(c < 0xAC00 || c > 0xD7A3) return false;
    return (c - 0xAC00) % 28 !== 0;
  }
  function josa(word, pair){
    var parts = pair.split('/');
    return word + (hasBatchim(word) ? parts[0] : parts[1]);
  }
  function part(word, pair){
    var parts = pair.split('/');
    return hasBatchim(word) ? parts[0] : parts[1];
  }

  function verdict(ctx){
    var W = ctx.winner, L = ctx.loser;
    var diff = W.tier - L.tier;
    var out = [];
    var wB = '<b>' + esc(W.name) + '</b>';
    var lB = '<b>' + esc(L.name) + '</b>';
    var wJ = wB + part(W.name, '은/는');
    var lJ = lB + part(L.name, '은/는');
    var lObj = lB + part(L.name, '을/를');
    var lSubj = lB + part(L.name, '이/가');
    var wSubj = wB + part(W.name, '이/가');

    // 1) scale framing
    if(diff >= 2){
      out.push('스케일부터 보자. ' + wJ + ' T' + W.tier + ' ' + W.tierLabel + ', ' + lJ + ' T' + L.tier + ' ' + L.tierLabel + '. ' + diff + '단계 차이는 전술로 메울 수 있는 게 아니다.');
    } else if(diff === 1){
      out.push(wJ + ' T' + W.tier + ', ' + lObj + ' T' + L.tier + '. 한 단계 차이면 충분했다.');
    } else if(diff === 0){
      out.push('둘 다 T' + W.tier + ' ' + W.tierLabel + '. 같은 무대였으니 승부는 설정의 밀도에서 갈렸다.');
    } else {
      out.push('T' + L.tier + ' ' + L.tierLabel + '인 ' + lObj + ' T' + W.tier + ' ' + W.tierLabel + '인 ' + wSubj + ' 잡았다. 스케일이 전부는 아니라는 증거다.');
    }

    // 2) decisive gimmick / skill
    var keyGim = W.gimmicks && W.gimmicks[0];
    var mv = ctx.mvpSkill;
    if(keyGim && mv && mv.name){
      out.push('결정타는 <b>' + esc(mv.name) + '</b> — ' + esc(mv.desc || '') + ' 거기에 <b>' + esc(keyGim.name) + '</b> 기믹까지: ' + esc(keyGim.wit) + '.');
    } else if(keyGim){
      out.push('<b>' + esc(keyGim.name) + '</b> 기믹이 그대로 통했다 — ' + esc(keyGim.wit) + '.');
    } else if(mv && mv.name){
      out.push('결정타는 <b>' + esc(mv.name) + '</b>. ' + esc(mv.desc || ''));
    }

    // 3) numbers + loser's best try
    var third = ctx.turns + '턴 만에 끝났고, ' + wB + '의 남은 체력은 ' + Math.round(ctx.winnerHpPct) + '%.';
    if(ctx.loserMvp && ctx.loserMvp.name){
      third += ' ' + lJ + ' <b>' + esc(ctx.loserMvp.name) + '</b>로 ' + fmt(ctx.loserMvp.damage) + ' 피해까지는 냈지만 거기까지였다.';
    }
    out.push(third);

    // 4) witty closer
    var el = ELEMENTS[W.element] || ELEMENTS.physical;
    if(ctx.mode === 'duel'){
      out.push('결론: ' + el.wit + '. 설정을 고쳐 다시 보내든가.');
    } else if(ctx.streak >= 3){
      out.push(el.wit + '. ' + ctx.streak + '연승, 아레나가 슬슬 심심해한다.');
    } else {
      out.push(el.wit + '.');
    }
    return out.join(' ');
  }

  /* ---------------- public ---------------- */
  return {
    ELEMENTS:ELEMENTS, ELEMENT_ORDER:ELEMENT_ORDER, TIERS:TIERS, GIMMICKS:GIMMICKS,
    PRESETS:PRESETS, RIVALS:RIVALS,
    analyze:analyze, makeFighter:makeFighter, rivalFor:rivalFor, verdict:verdict,
    esc:esc, fmt:fmt, hash:hash, rngFrom:rngFrom, clamp:clamp, pick:pick, josa:josa
  };
})();

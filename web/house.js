'use strict';
const outfit = (pic, full = false) =>
  pic < 6 ? 'f' + pic + '.svg' : (full ? 'maid' : 'mini') + (pic === 6 ? '' : pic) + '.png';
function portrait(f, c = '') {
  return (
    '<span class="av portrait ' +
    c +
    '" style="--tone:' +
    colors[f.pic] +
    '"><img alt="" src="' +
    outfit(f.pic) +
    '" class="' +
    (f.pic >= 6 ? 'zoom' : '') +
    '"></span>'
  );
}
function actor(f) {
  return '<img class="doll" alt="" src="' + outfit(f.pic) + '">';
}
function lastLine(id) {
  let m;
  for (let k = state.log.length - 1; k >= 0; k--) {
    if (state.log[k].room === id) {
      m = state.log[k];
      break;
    }
  }
  return m
    ? '<span class="lastLine"><time>' + time(m.at) + '</time>' + e(m.text.slice(0, 32)) + '</span>'
    : '';
}
function residentsPanel() {
  const g = getGroup() || getGroup(state.houseId);
  modal(
    '邀请入住',
    '<p>住进「' +
      e(g.name) +
      '」的伙伴可以看到群里的近期消息。新住户默认不连接 API。</p><div class="rosterGrid">' +
      Home.residents
        .map(([name], i) => {
          const f = state.fish.find((f) => f.pic === 6 + i),
            joined = f && g.members.includes(f.id);
          return button(
            joined ? 'room:' + f.id : 'join:' + i,
            actor({ pic: i + 6 }) +
              '<b>' +
              e(f?.name || name) +
              '</b><small>' +
              species[i + 6] +
              '</small><span>' +
              (joined ? '去房间' : '＋ 入住') +
              '</span>',
            '',
            'tenant ' + (joined ? 'joined' : ''),
          );
        })
        .join('') +
      '</div>' +
      button('new', '自定义伙伴', 'plus', 'new'),
  );
}
function joinHome(i) {
  const g = getGroup() || getGroup(state.houseId);
  let f = state.fish.find((f) => f.pic === 6 + i);
  if (!f) {
    if (state.fish.length >= 24) return toast('最多可添加 24 位伙伴。');
    f = Home.resident(i, uid());
    if (state.fish.some((x) => x.name === f.name)) f.name += '·家';
    state.fish.push(f);
    Tide.init(state);
  }
  if (!g.members.includes(f.id)) g.members.push(f.id);
  save();
  route(g.id);
  toast('欢迎 ' + f.name + ' 入住！');
  document.querySelector('.people .row').scrollLeft = 9999;
  document.querySelector('.residents').scrollLeft = 9999;
}
const localMode = (f) => f.provider === 'local';
function connectionLabel(f) {
  return !available(f) ? '灵魂离线' : localMode(f) ? '演示' : '已配置';
}
function soulPanel() {
  modal(
    '灵魂连接',
    '<p>角色和模型可以自由搭配。密钥只在本次运行中有效。编辑另一位伙伴时可复用已配置的连接。实际连通性以回复为准。</p>' +
      button('toggleDemo', (state.demo === false ? '开启' : '关闭') + '离线演示', '', 'secondary') +
      '<p>' +
      (state.demo === false ? '未连接时仅保留本地触碰和装扮。' : '演示角色使用预写对白，不调用模型。') +
      '</p>' +
      state.fish
        .map((f) =>
          button(
            'do:edit~' + f.id,
            portrait(f) +
              '<div><b>' +
              e(f.name) +
              '</b><small>' +
              e(connectionLabel(f) + ' · ' + (f.model || '未连接 API')) +
              '</small></div>' +
              ic('pencil', 17),
            '',
            'contact',
          ),
        )
        .join(''),
  );
}
const priv = () => !group() && fish(room).pic >= 6;
const mode = () => (!priv() ? 'chat' : cabin().view || 'live');
const themeIndex = () =>
  cabin().theme ?? (group() ? 1 : ([0, 1, 2, 2, 3, 2, 0, 1][fish(room).pic - 6] ?? 1));
let returnGroup = '',
  actionTimer,
  eyeTimer,
  talkTimer,
  dayTimer,
  gestureCount = 0;
function statusOf(f) {
  if (typing === f.name) return '输入中';
  if (!available(f)) return '离线';
  if (!f.energy) return '安静';
  if (!Tide.awake(f)) return '休息';
  const m = cabin().moods[f.id];
  return m || ['开心', '读书', '看云', '玩耍', '悠闲', '听歌', '品茶', '画画'][f.pic - 6] || '在线';
}
const sprig =
  '<svg viewBox="0 0 50 30" aria-hidden="true"><path d="M3 5Q23 22 48 23" fill="none" stroke="currentColor"/><path d="M19 16Q5 16 3 4Q17 3 19 16M33 21Q18 15 25 3Q34 8 33 21M32 20Q24 30 11 24Q20 17 32 20"/></svg>';
function topbar() {
  const m = mode();
  if (group())
    return (
      '<div class="headLeft">' +
      ib('chats', 'menu', '聊天列表') +
      '</div><div class="roomTitle"><strong>' +
      sprig +
      e(getGroup().name) +
      sprig +
      '</strong><small>' +
      pool().length +
      ' 位伙伴可聊 · ' +
      (members().every(localMode) ? (state.demo === false ? '灵魂离线' : '离线演示') : '群聊') +
      '</small></div><div class="headRight">' +
      (auto ? button('auto', '暂停 ' + left, 'pause', 'chip') : '') +
      ib('options', 'ellipsis', '客厅菜单') +
      '</div>'
    );
  const f = fish(room);
  return (
    '<div class="headLeft">' +
    ib('backRoom', 'chevron-left', '返回群聊') +
    '<b>' +
    e(f.name) +
    '</b><i class="signal ' +
    (!available(f) ? 'away' : localMode(f) ? 'demo' : '') +
    '"></i></div><div class="headRight">' +
    (invited ? button('invite', '停止主动', 'pause', 'chip') : '') +
    (priv()
      ? ib(
          m === 'chat' ? 'live' : 'chat',
          m === 'chat' ? 'sparkles' : 'messages-square',
          m === 'chat' ? '进入陪伴' : '查看聊天记录',
        )
      : '') +
    ib('bond', 'heart', '关系手账') +
    ib('options', 'settings', '房间菜单') +
    '</div>'
  );
}
function roomMenu() {
  const g = group();
  const items = [
    ['souls', '灵魂连接', 'waves'],
    ...(g ? [['residents', '邀请入住', 'circle-plus']] : []),
    ...(g
      ? [
          ['editGroup', '群聊设置', 'users'],
          ['round', '围观一轮', 'message-circle-more'],
          ['auto', auto ? '停止漫聊' : '自动漫聊', 'play'],
        ]
      : [
          ['edit:' + room, '模型与人设', 'pencil'],
          ['invite', invited ? '停止主动' : '主动搭话', 'mail'],
        ]),
    ...(priv()
      ? [
          ['live', '沉浸陪伴', 'sparkles'],
          ['chat', '聊天记录', 'messages-square'],
          ['watch', '自由观察', 'eye'],
        ]
      : []),
    ['decorate', '更换主题', 'palette'],
    ['journal', '养成手账', 'book-heart'],
    ['mem', '回忆舱', 'shell'],
    ['bond', '伙伴关系', 'heart'],
    ['settings', '应用设置', 'sliders-horizontal'],
    ['credits', '关于与署名', 'info'],
  ];
  modal(
    g ? '客厅菜单' : '房间菜单',
    '<div class="tiles">' +
      items.map(([a, t, i]) => button('do:' + a.replace(':', '~'), t, i, 'tile')).join('') +
      '</div><p>离线模式使用本地预写对白。连接模型后，主动聊天也会消耗接口额度。</p>',
  );
}
function scene() {
  if (!group()) return priv() ? privateStage() : '';
  const r = cabin(),
    list = members();
  return (
    '<div class="people ' +
    (r.showAll ? 'spread' : '') +
    '"><div class="row">' +
    list
      .map((f) =>
        button(
          'room:' + f.id,
          portrait(f) +
            '<div><b style="color:' +
            colors[f.pic] +
            '">' +
            e(f.name) +
            '</b><small><i class="signal ' +
            (!available(f) ? 'away' : localMode(f) ? 'demo' : '') +
            '"></i><span data-presence="' +
            f.id +
            '">' +
            (available(f) && Tide.awake(f) && f.energy ? (localMode(f) ? '演示 · ' : '在线 · ') : '') +
            '</span><span data-mood="' +
            f.id +
            '">' +
            statusOf(f) +
            '</span></small></div>',
          '',
          'peer',
          '进入 ' + f.name + ' 的房间',
        ),
      )
      .join('') +
    '</div>' +
    ib('roster', 'chevron-down', '成员与状态') +
    '</div>' +
    '<div class="glass ' +
    (r.fold ? 'fold' : '') +
    '"><div class="stageBackdrop"></div>' +
    lightDust() +
    '<div class="stageTools">' +
    button('decorate', ['海景洋馆', '客厅', '月下听潮', '暮色书房'][themeIndex()], 'house', 'plaque') +
    ib('fold', r.fold ? 'chevron-down' : 'chevron-up', r.fold ? '展开客厅' : '收起客厅') +
    '</div>' +
    '<div class="residents" style="--size:' +
    Math.min(5, list.length) +
    '">' +
    list
      .map((f, i) =>
        button('room:' + f.id, actor(f) + '<i>♪</i>', '', 'actor', '进入 ' + f.name + ' 的房间').replace(
          'class="actor"',
          'class="actor" style="--delay:-' + i * 1.23 + 's" data-id="' + f.id + '"',
        ),
      )
      .join('') +
    '</div></div>'
  );
}
function lightDust() {
  return (
    '<div class="motes">' +
    Array.from(
      { length: 15 },
      (_, i) =>
        '<i style="left:' +
        ((i * 17 + 3) % 100) +
        '%;top:' +
        ((i * 31 + 15) % 100) +
        '%;animation-delay:-' +
        i * 0.79 +
        's"></i>',
    ).join('') +
    '</div>'
  );
}
const gifts = [
  ['🫖', '热茶', '茶还冒着热气呢，一起喝吧。'],
  ['🐚', '贝壳', '听，里面还有海浪的声音！'],
  ['💐', '鲜花', '我把它放在窗前。明天醒来就能看见了。'],
  ['📚', '书', '这一本我们一起读，好吗？'],
  ['🍰', '蛋糕', '谢谢！第一口留给你。'],
  ['✨', '星星', '今晚的窗台多了一颗星。'],
];
function keepsakes() {
  return (
    '<div class="keepsakes">' +
    (cabin().gifts || []).map((i) => button('look:' + i, gifts[i][0], '', 'token', gifts[i][1])).join('') +
    '</div>'
  );
}
const waves =
  '<svg class="waves" viewBox="0 0 205 60" fill="currentColor" aria-hidden="true"><path opacity=".25" d="M0 60Q48 31 111 42Q155 51 182 24L205 20V60Z"/><path opacity=".36" d="M32 60Q111 33 148 44Q190 56 205 30V60Z"/><path d="M163 37L166 12H173L177 34M164 9L170 3L175 9ZM117 23Q122 15 132 21Q124 14 117 18Q110 13 101 18Q113 17 117 23M81 31Q86 26 91 28Q85 23 81 27Q76 24 71 27Z"/></svg>';
function privateStage() {
  const f = fish(room),
    ds = f.pic === 6;
  return (
    '<div class="boudoir">' +
    lightDust() +
    keepsakes() +
    '<div class="figure" data-char="' +
    f.pic +
    '"><div class="sway"><img alt="" src="' +
    outfit(f.pic, true) +
    '">' +
    (ds ? '<canvas id="expression" width="218" height="143"></canvas>' : '') +
    '</div>' +
    (ds
      ? [
          ['head', '摸摸头'],
          ['face', '戳脸'],
          ['hand', '牵手'],
          ['tail', '鲸尾'],
          ['rhand', '打招呼'],
        ]
          .map(([area, label]) => button('pat:' + area, '', '', 'point ' + area, label))
          .join('')
      : button('pat:head', '', '', 'point wholeHead', '打招呼') +
        button('pat:hand', '', '', 'point wholeHand', '互动')) +
    '</div>' +
    '<div class="sceneBtns">' +
    ib('gift', 'gift', '送礼物') +
    '<div>' +
    ib('decorate', 'shirt', '切换主题与表情') +
    ib('watch', 'eye-off', '隐藏界面') +
    '</div></div>' +
    '<div class="ribbon">' +
    ic('ship-wheel', 24) +
    waves +
    '<div class="speaker">' +
    ic(ds ? 'waves' : 'sparkles', 20) +
    e(f.name) +
    '<small>' +
    connectionLabel(f) +
    '</small></div><div class="dialogue" aria-live="polite"></div></div>' +
    ib('live', 'eye', '恢复界面') +
    '<div id="feeling"></div></div>'
  );
}
function foot() {
  return (
    '<div class="chips">' +
    (busy ? button('stop', '停止回复', 'square', 'stop') : '') +
    (target ? button('target', '@' + e(fish(target)?.name), 'x', 'chip') : '') +
    '</div><form id="compose">' +
    ib('tools', 'plus', '更多功能') +
    '<div class="field"><input id="draft" maxlength="500" autocomplete="off" aria-label="消息" placeholder="输入消息…" value="' +
    e(drafts[room]) +
    '">' +
    ib('emoji', 'smile', '表情') +
    (group() ? ib('mention', 'at-sign', '点名') : '') +
    '</div><button class="send" aria-label="发送" title="发送">' +
    ic('send', 20) +
    '</button></form>'
  );
}
function toolsPanel() {
  const items = [
    ['topic', '抛个话题', 'dice-5'],
    ['mem', '回忆舱', 'shell'],
    ['bond', '关系', 'heart'],
    ...(group()
      ? [
          ['round', '围观一轮', 'message-circle-more'],
          ['auto', auto ? '暂停' : '自动漫聊', 'play'],
          ['mention', '点名', 'at-sign'],
        ]
      : [
          ['invite', invited ? '停止主动' : '主动搭话', 'mail'],
          ['journal', '养成手账', 'book-heart'],
          ['edit~' + room, '人设', 'pencil'],
        ]),
  ];
  modal(
    '聊天工具',
    '<div class="tiles">' + items.map(([a, t, i]) => button('do:' + a, t, i, 'tile')).join('') + '</div>',
  );
}
const atlas = new Image();
atlas.src = 'mood.png';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let mood = 0;
atlas.addEventListener('load', () => {
  if (document.querySelector('#expression')) paintFace(mood);
});
function paintFace(v = 0, mouth = false) {
  const cvs = $('#expression');
  if (!cvs || !atlas.naturalWidth) return;
  const ctx = cvs.getContext('2d');
  ctx.clearRect(0, 0, 218, 143);
  if (!v && !mouth) return;
  const sourceX = [165, 421, 677, 933, 1189, 1445];
  const patch = (index, sy, dx, dy, w, h, scale) => {
    const buffer = document.createElement('canvas');
    buffer.width = w;
    buffer.height = h;
    const c = buffer.getContext('2d');
    c.drawImage(
      atlas,
      sourceX[index % 6] - w / (scale * 2),
      Math.floor(index / 6) * 256 + sy - h / (scale * 2),
      w / scale,
      h / scale,
      0,
      0,
      w,
      h,
    );
    c.globalCompositeOperation = 'destination-in';
    c.scale(w / 2, h / 2);
    const fade = c.createRadialGradient(1, 1, 0.73, 1, 1, 1);
    fade.addColorStop(0, '#000');
    fade.addColorStop(1, 'transparent');
    c.fillStyle = fade;
    c.fillRect(0, 0, 2, 2);
    ctx.drawImage(buffer, dx, dy);
  };
  if (v) patch(v, 116, 6, 1, 206, 96, 1.73);
  if (v || mouth) patch(mouth ? 4 : v, 146, 64, 72, 90, 62, 1.68);
}
function emote(index, animate = false) {
  clearInterval(talkTimer);
  const cvs = $('#expression'),
    from = mood;
  mood = index;
  if (cvs && from !== index && !reduced()) {
    const old = cvs.cloneNode(false);
    old.removeAttribute('id');
    old.className = 'oldFace';
    old.getContext('2d').drawImage(cvs, 0, 0);
    cvs.parentNode.querySelector('.oldFace')?.remove();
    cvs.after(old);
    old
      .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 155, easing: 'ease-out' })
      .finished.then(() => old.remove());
    cvs.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 145 });
  }
  paintFace(index);
  if (!animate || reduced() || !$('#expression')) return;
  let ticks = 0;
  talkTimer = setInterval(() => {
    ticks++;
    paintFace(mood, ticks % 2 === 1);
    if (ticks >= 8) clearInterval(talkTimer);
  }, 155);
}
function blink() {
  clearTimeout(eyeTimer);
  if (!$('#expression')) return;
  eyeTimer = setTimeout(
    () => {
      if (!document.hidden && !reduced() && [0, 1, 17].includes(mood)) {
        paintFace(2);
        eyeTimer = setTimeout(() => {
          paintFace(mood);
          blink();
        }, 145);
      } else blink();
    },
    3100 + Math.random() * 2400,
  );
}
function sayHere(text, v = 0, animate = false) {
  const el = $('.dialogue');
  if (!el) return;
  el.textContent = text;
  el.scrollTop = 0;
  emote(v, animate);
}
function updateScene(start = false) {
  for (const node of document.querySelectorAll('[data-mood]')) {
    const f = fish(node.dataset.mood);
    node.textContent = statusOf(f);
    node.previousElementSibling.textContent =
      available(f) && Tide.awake(f) && f.energy ? (localMode(f) ? '演示 · ' : '在线 · ') : '';
  }
  for (const node of document.querySelectorAll('.actor')) {
    node.classList.toggle('chatting', fish(node.dataset.id)?.name === typing);
  }
  if (!priv()) return;
  const m = state.log.filter((m) => m.room === room).at(-1);
  if (!available(fish(room)) && !m) {
    sayHere('灵魂离线。点右上角设置，连接模型后就能聊天啦。', 0);
    return;
  }
  if (lastErr) {
    $('.dialogue').dataset.key = 'pending';
    sayHere(lastErr, 11);
    return;
  }
  if (typing) {
    $('.dialogue').dataset.key = 'pending';
    sayHere('正在想怎么回答你…', 21);
    return;
  }
  if (start || (m?.id || '') !== $('.dialogue').dataset.key) {
    const txt = m?.from === 'me' ? '你刚才说「' + m.text + '」' : m?.text || Home.welcome(fish(room).pic);
    sayHere(txt, Home.expression(txt), !start && m?.from !== 'me');
    $('.dialogue').dataset.key = m?.id || '';
  }
}
function mountScene() {
  clearTimeout(eyeTimer);
  clearInterval(talkTimer);
  clearTimeout(actionTimer);
  gestureCount = 0;
  const main = $('main'),
    t = themeIndex(),
    v = mode();
  main.className = (group() ? 'common' : 'private') + ' ' + v;
  main.style.setProperty('--art', 'url(' + Home.themes[t][1] + '.png)');
  main.style.setProperty('--accent', group() ? '#64784b' : Home.themes[t][2]);
  main.dataset.style = t;
  if (priv() && fish(room).pic !== 6) main.style.setProperty('--accent', colors[fish(room).pic]);
  updateScene(true);
  blink();
}
function decorate() {
  const f = fish(room);
  modal(
    '房间装扮',
    '<div class="themes">' +
      Home.themes
        .map(([name, pic], i) =>
          button(
            'theme:' + i,
            '<img src="' +
              pic +
              '.png" alt=""><b>' +
              name +
              '</b>' +
              (themeIndex() === i ? ic('check', 16) : ''),
            '',
            'choice t' + i,
          ),
        )
        .join('') +
      '</div>' +
      (priv() && f.pic === 6
        ? '<h3>试试表情</h3><div class="emotions">' +
          Home.titles
            .map((t, i) =>
              button(
                'mood:' + i,
                '<i style="background-position:' +
                  (i % 6) * 20 +
                  '% ' +
                  Math.floor(i / 6) * 33.333 +
                  '%"></i>' +
                  t,
                '',
                'emotion',
              ),
            )
            .join('') +
          '</div>'
        : '') +
      '<p>主题只影响本会话的布景与配色，聊天与记忆不变。</p>',
  );
}
function pat(area) {
  if (busy) return;
  const f = fish(room),
    b = Tide.bond(state, room, room, 'me')[0];
  const reactions = {
    head: [
      ['诶？是想摸摸头吗？', 3],
      ['好舒服呀，再陪我坐一会儿吧。', 16],
      ['再摸下去，呆毛要翘起来啦！', 12],
    ],
    face: [
      ['唔，脸颊可不是小面团。', 14],
      ['这回换我戳你啦！', 23],
    ],
    hand: [['手给你。我们去窗边看看海？', 13]],
    rhand: [['欢迎回来，主人！', 6]],
    tail: [
      ['呀！尾巴也在跟你打招呼呢。', 10],
      ['嘘，让小鲸鱼歇一会儿吧。', 15],
    ],
  };
  let opts = reactions[area] || reactions.head;
  if (f.pic !== 6) opts = [[Home.lines[f.pic - 6][area === 'head' ? 1 : 2], 1]];
  if (b >= 35 && area === 'head') opts = [['是你呀。今天也一起看落日吧。', 17], ...opts];
  const [s, v] = opts[gestureCount++ % opts.length];
  effect(s, v, '♡');
}
function effect(text, v, mark) {
  sayHere(text, v);
  const el = $('#feeling');
  if (!el) return;
  el.textContent = mark;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
  const figure = $('.figure');
  figure.classList.remove('hello');
  void figure.offsetWidth;
  figure.classList.add('hello');
  if (!reduced()) {
    const tilt = mark === '♡' ? (v === 10 ? 3 : -2) : 1.5;
    figure.querySelector('.sway').animate(
      [
        { rotate: '0deg', translate: '0 0' },
        { rotate: tilt + 'deg', translate: '0 1.4%' },
        { rotate: -tilt * 0.48 + 'deg', translate: '0 -0.8%' },
        { rotate: '0deg', translate: '0 0' },
      ],
      { duration: 820, easing: 'ease-in-out' },
    );
  }
  clearTimeout(actionTimer);
  actionTimer = setTimeout(() => {
    figure.classList.remove('hello');
    gestureCount = 0;
    if (!busy) emote(0);
  }, 2300);
}
function roomAction(a, id) {
  switch (a) {
    case 'souls':
      stop();
      soulPanel();
      break;
    case 'toggleDemo':
      stop();
      state.demo = state.demo === false;
      save();
      draw();
      soulPanel();
      break;
    case 'residents':
      stop();
      residentsPanel();
      break;
    case 'join':
      joinHome(+id);
      break;
    case 'options':
      roomMenu();
      break;
    case 'tools':
      toolsPanel();
      break;
    case 'do':
      sheet.close();
      act(...id.split('~'));
      break;
    case 'backRoom':
      route(returnGroup || state.houseId);
      break;
    case 'roster':
      modal(
        '客厅伙伴',
        members()
          .map((f) =>
            button(
              'room:' + f.id,
              portrait(f) +
                '<b>' +
                e(f.name) +
                '</b><small>' +
                statusOf(f) +
                ' · ' +
                e(label(f)) +
                '</small>',
              '',
              'contact',
            ),
          )
          .join('') + button('do:editGroup', '编辑群聊与成员', 'users', 'secondary'),
      );
      break;
    case 'fold':
      cabin().fold = !cabin().fold;
      save();
      $('.glass').classList.toggle('fold', cabin().fold);
      $('[data-a="fold"]').outerHTML = ib(
        'fold',
        cabin().fold ? 'chevron-down' : 'chevron-up',
        cabin().fold ? '展开客厅' : '收起客厅',
      );
      break;
    case 'chat':
    case 'live':
    case 'watch':
      sheet.close();
      cabin().view = a;
      save();
      draw();
      break;
    case 'pat':
      pat(id);
      break;
    case 'decorate':
      decorate();
      break;
    case 'theme':
      cabin().theme = Number(id);
      sheet.close();
      save();
      draw();
      break;
    case 'mood':
      sheet.close();
      if (mode() !== 'live') {
        cabin().view = 'live';
        draw();
      }
      clearTimeout(actionTimer);
      gestureCount = 0;
      $('.figure').classList.remove('hello');
      emote(+id);
      break;
    case 'emoji':
      modal(
        '选择表情',
        '<div class="stickers">' +
          Array.from('😊🥰😂🥹😺😴😮😋🤔😳🤗😎🌊🐳🍵🌙🌸🍰☀✨🎉💙💐💌')
            .map((t) => button('stamp:' + t, t, '', 'stamp'))
            .join('') +
          '</div>',
      );
      break;
    case 'stamp': {
      sheet.close();
      const d = $('#draft');
      d.setRangeText(id, d.selectionStart, d.selectionEnd, 'end');
      drafts[room] = d.value;
      d.focus();
      break;
    }
    case 'gift':
      modal(
        '送一件小礼物',
        '<div class="tiles">' +
          gifts.map(([g, t], i) => button('give:' + i, '<span>' + g + '</span>' + t, '', 'tile')).join('') +
          '</div><p>礼物免费，最近三种会留在房间里。点它就能再看一次回应。</p>',
      );
      break;
    case 'give':
    case 'look': {
      sheet.close();
      if (busy) {
        toast('等这句话说完再送吧。');
        break;
      }
      if (a === 'give') {
        cabin().gifts = [+id, ...(cabin().gifts || []).filter((n) => n !== +id)].slice(0, 3);
        save();
        $('.keepsakes').outerHTML = keepsakes();
      }
      const [mark, , s] = gifts[+id];
      effect(s, 16, mark);
      break;
    }
    case 'credits':
      modal(
        '同檐 · 0.3.0',
        '<p>非官方、非商业同人体验版。预设角色默认离线，各模型名称归对应权利人所有。头像不代表已经连接对应模型。</p><h3>设计与素材</h3><p>鲸娘原型 · 上善无形<br>女仆设计及 AI 娘原设计 · ZipZipPipe<br>https://www.pixiv.net/artworks/148186519<br>DeepSeek 角色改编采用 CC BY-NC-SA 4.0<br>https://creativecommons.org/licenses/by-nc-sa/4.0/</p><p>基于提供的立绘、表情和概念稿制作交互与动态展示。其他美术素材不随代码 MIT 授权。图标来自 Lucide。</p>',
      );
      break;
    default:
      return false;
  }
  return true;
}

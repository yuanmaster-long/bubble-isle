'use strict';
const { providers, colors, species, stages, steps, choose, stage, day } = Pond;
const $ = (s) => document.querySelector(s),
  sheet = $('#sheet'),
  root = $('#isle');
const e = (v) => String(v ?? '').replace(/[<>&"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const ic = (s, n = 19) =>
  '<svg aria-hidden="true" class="ic" width="' +
  n +
  '" height="' +
  n +
  '" viewBox="0 0 24 24">' +
  (icons[s] || '') +
  '</svg>';
const button = (a, label, icon = '', c = '', title = '') =>
  '<button type="button" class="' +
  c +
  '" data-a="' +
  a +
  '" ' +
  (title ? 'title="' + e(title) + '" aria-label="' + e(title) + '"' : '') +
  '>' +
  (icon ? ic(icon) : '') +
  label +
  '</button>';
const ib = (a, icon, title) => button(a, '', icon, 'ib', title);
const key = 'bubbleisle.v1',
  keys = new Map(),
  drafts = {},
  delays = new Map();
let state = JSON.parse(localStorage.getItem(key) || 'null') || Pond.start();
let room = 'bay',
  selected = state.fish[0].id,
  headTab = 'growth',
  target = '',
  busy = false,
  auto = false,
  left = 0,
  generation = 0,
  timer,
  controller,
  toastTimer,
  typing = '',
  lastErr = '',
  revealed = 60;
state.groups ??= [{ id: 'bay', name: '珊瑚小湾', members: state.fish.map((f) => f.id), topic: '' }];
const getGroup = (id = room) => state.groups.find((g) => g.id === id);
const members = () => state.fish.filter((x) => getGroup()?.members.includes(x.id));
const group = () => !!getGroup(),
  fish = (id) => state.fish.find((x) => x.id === id),
  mobile = () => innerWidth <= 780;
const uid = () => crypto.randomUUID();
function save() {
  if (state.log.length > 1600) {
    const old = state.log
      .slice(0, -1400)
      .filter((m) => m.pin)
      .slice(-100);
    state.log = [...old, ...state.log.slice(-1400)];
  }
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    toast('本地存储已满，最新消息未能保存。');
  }
}
function today() {
  if (state.day !== day()) {
    state.calls = 0;
    state.day = day();
    save();
  }
}
function time(t) {
  return new Date(t).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
}
function date(t) {
  return new Date(t).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) + ' ' + time(t);
}
const av = (f, c = '') =>
  '<span class="av ' +
  c +
  '" style="--tone:' +
  colors[f.pic] +
  '"><img alt="" src="f' +
  f.pic +
  '.svg"></span>';
function brand() {
  return '<div class="brand"><div class="brandpic"><img src="f0.svg" alt=""></div><div>泡泡屿<small>BUBBLE ISLE</small></div></div>';
}
function toast(t) {
  const n = $('#toast');
  if (sheet.open) {
    let err = $('#error');
    if (err) {
      err.textContent = t;
      err.scrollIntoView({ block: 'nearest' });
      return;
    }
  }
  n.textContent = t;
  n.className = 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (n.className = ''), 3300);
}
const label = (f) =>
  f.provider === 'local'
    ? '离线'
    : !keys.has(f.id)
      ? '待连接'
      : f.provider === 'openai'
        ? 'GPT'
        : f.provider === 'deepseek'
          ? 'DeepSeek'
          : f.model;
const available = (f) => f.provider === 'local' || keys.has(f.id);
const pool = () => members().filter((f) => available(f) && f.energy > 0);
function groups() {
  return (
    '<div class="listLabel">我的群聊' +
    ib('make', 'plus', '新建群聊') +
    '</div>' +
    state.groups
      .map((g) =>
        button(
          'room:' + g.id,
          '<span class="roomname">' +
            e(g.name) +
            '</span><span class="num">' +
            g.members.length +
            '</span>',
          'messages-square',
          'rowbtn ' + (room === g.id ? 'active' : ''),
        ),
      )
      .join('')
  );
}
function makeGroup(edit = false) {
  stop();
  const orig = edit ? getGroup() : null;
  if (!orig && state.groups.length >= 15) return toast('最多可建 15 个群聊。');
  modal(
    orig ? '群聊设置' : '新建群聊',
    '<form id="groupform"><label>群名称<input name="title" required maxlength="16" value="' +
      e(orig?.name) +
      '" placeholder="比如 深夜食堂"></label><label>本群专属设定<textarea name="topic" maxlength="450" rows="3" placeholder="比如 你们是一家海边咖啡馆的合伙人。">' +
      e(orig?.topic) +
      '</textarea></label><h3>选择群成员 · 至少两位</h3>' +
      state.fish
        .map(
          (f) =>
            '<label class="member"><input type="checkbox" name="member" value="' +
            f.id +
            '" ' +
            (!orig || orig.members.includes(f.id) ? 'checked' : '') +
            '>' +
            av(f) +
            e(f.name) +
            '<small>' +
            e(label(f)) +
            '</small></label>',
        )
        .join('') +
      '<p>本群有独立的消息和收藏。加入后，新成员使用的模型可读取这个群近期的记录。活跃值和人设由同一角色共用。</p><div class="buttons">' +
      button('close', '取消', '', 'secondary') +
      '<button class="primary">' +
      (orig ? '保存修改' : '创建群聊') +
      '</button></div></form>',
  );
  $('#groupform').onsubmit = (ev) => {
    ev.preventDefault();
    const form = new FormData(ev.target),
      ids = form.getAll('member'),
      name = form.get('title').trim();
    if (ids.length < 2) return toast('请至少选两条鱼。');
    if (!name || state.groups.some((g) => g.name === name && g.id !== orig?.id))
      return toast('给这个群起一个不重复的名字吧。');
    const next = { id: orig?.id || uid(), name, members: ids, topic: form.get('topic').trim() };
    if (orig) Object.assign(orig, next);
    else state.groups.push(next);
    save();
    route(next.id);
  };
}
function side() {
  return (
    brand() +
    groups() +
    '<div class="listLabel">私聊伙伴' +
    ib('new', 'plus', '添加小鱼') +
    '</div><div class="contacts">' +
    contacts() +
    '</div>' +
    '<div class="sidefoot">' +
    button('new', '添加小鱼', 'circle-plus', 'new') +
    button('settings', '鱼塘设置', 'settings-2', 'rowbtn') +
    '<div class="quota">' +
    ic('waves', 17) +
    ' 今日 API 用量 <b>' +
    state.calls +
    ' / ' +
    state.limit +
    ' 次</b></div></div>'
  );
}
function contacts() {
  return state.fish
    .map((f) =>
      button(
        'room:' + f.id,
        av(f) +
          '<div><b>' +
          e(f.name) +
          '</b><small>' +
          e(label(f)) +
          ' · 活跃 ' +
          f.energy +
          '</small></div><span class="dot ' +
          (!available(f) || !f.energy ? 'off' : '') +
          '"></span>',
        '',
        'contact ' + (room === f.id ? 'active' : ''),
      ),
    )
    .join('');
}
function topbar() {
  return (
    '<div class="barTitle">' +
    ib('chats', 'menu', '选择群聊或私聊') +
    (group() ? '<div class="bayIcon">' + ic('waves', 23) + '</div>' : av(fish(room))) +
    '<div><strong>' +
    (group() ? e(getGroup().name) : e(fish(room).name)) +
    '</strong><small>' +
    (group()
      ? members().length +
        ' 位鱼友 · ' +
        (members().every((f) => f.provider === 'local') ? '离线小剧场' : pool().length + ' 位参与接话')
      : '悄悄话 · ' + e(label(fish(room)))) +
    '</small></div></div>' +
    '<div class="barActs">' +
    (group()
      ? ib('editGroup', 'users', '群聊设置') +
        button(
          'auto',
          auto ? '暂停 · ' + left : '自动漫聊',
          auto ? 'pause' : 'play',
          'auto ' + (auto ? 'live' : ''),
        )
      : '') +
    ib('journal', 'book-heart', '养成手账') +
    ib('settings', 'settings-2', '鱼塘设置') +
    '</div>'
  );
}
function aquarium() {
  const list = group() ? members() : [fish(room)];
  return (
    '<div class="glass"><div class="sea"></div>' +
    Array.from(
      { length: 19 },
      (_, i) =>
        '<i class="bubble" style="left:' +
        ((19 * i + 2) % 100) +
        '%;--n:' +
        (4 + (i % 6) * 2) +
        'px;animation-duration:' +
        (5 + (i % 7)) +
        's;animation-delay:-' +
        i * 3.7 +
        's"></i>',
    ).join('') +
    list
      .map((f, i) => {
        const coords =
          list.length <= 3
            ? [
                [18, 52],
                [52, 38],
                [81, 57],
              ]
            : list.length === 4
              ? [
                  [14, 42],
                  [38, 63],
                  [61, 32],
                  [84, 54],
                ]
              : [
                  [12, 37],
                  [31, 62],
                  [49, 32],
                  [68, 62],
                  [87, 35],
                  [50, 75],
                ];
        const pos =
          list.length === 1
            ? [50, 46]
            : list.length === 2
              ? [
                  [27, 43],
                  [73, 55],
                ][i]
              : coords[i];
        return (
          '<button data-a="select:' +
          f.id +
          '" style="left:' +
          pos[0] +
          '%;top:' +
          pos[1] +
          '%;--t:' +
          i +
          ';--dir:' +
          (i % 3 === 2 ? -1 : 1) +
          '" class="swim ' +
          (list.length > 3 ? 'tiny ' : '') +
          (list.length > 5 ? 'six ' : '') +
          '" title="查看' +
          e(f.name) +
          '的养成记录"><img src="f' +
          f.pic +
          '.svg" alt=""><span>' +
          e(f.name) +
          '</span></button>'
        );
      })
      .join('') +
    '</div>'
  );
}
function bubble(m) {
  const mine = m.from === 'me',
    f = fish(m.from);
  return (
    '<article id="m-' +
    m.id +
    '" class="message ' +
    (mine ? 'mine' : '') +
    '">' +
    (mine
      ? '<div class="me">' + ic('sailboat', 22) + '</div>'
      : button('select:' + f.id, av(f), '', 'face', f.name)) +
    '<div class="words"><div class="who">' +
    (mine
      ? e(state.voice)
      : '<b style="color:' + colors[f.pic] + '">' + e(f.name) + '</b><em>' + e(m.via) + '</em>') +
    '<time>' +
    time(m.at) +
    '</time></div><div class="msgrow"><div class="say">' +
    e(m.text) +
    '</div>' +
    (!m.example
      ? button(
          'pin:' + m.id,
          '',
          'star',
          'pin ' + (m.pin ? 'pinned' : ''),
          m.pin ? '取消收藏' : '收藏为本房间的回忆',
        )
      : '') +
    '</div></div></article>'
  );
}
function thread() {
  const list = state.log.filter((m) => m.room === room);
  return (
    (list.length > revealed ? button('older', '加载更早的消息', '', 'older') : '') +
    (list.length
      ? list.slice(-revealed).map(bubble).join('')
      : group()
        ? '<div class="empty">' +
          ic('messages-square', 25) +
          '<b>' +
          e(getGroup().name) +
          '</b><p>新群有自己的上下文。发第一句话，或点「围观一轮」。</p></div>'
        : '<div class="empty">' +
          ic('lock-keyhole', 24) +
          '<b>只有你和' +
          e(fish(room).name) +
          '</b><p>这里的消息不会传入群聊。</p></div>') +
    (typing ? '<div class="loading">' + e(typing) + ' 正在吐泡泡<i>···</i></div>' : '') +
    (lastErr
      ? '<div class="fault">' +
        e(lastErr) +
        ' ' +
        button('retry', '再试一次', 'rotate-ccw', 'link') +
        '</div>'
      : '')
  );
}
function foot() {
  return (
    '<div class="chips">' +
    button('topic', '抛个话题', 'dice-5', 'chip') +
    (group()
      ? button('round', '围观一轮', 'message-circle-more', 'chip') +
        button(
          'mention',
          target ? '@' + e(fish(target)?.name) : '点名',
          'at-sign',
          'chip ' + (target ? 'marked' : ''),
        )
      : '') +
    (busy ? button('stop', '停止', 'square', 'stop') : '') +
    '</div><form id="compose"><input id="draft" maxlength="500" autocomplete="off" placeholder="' +
    (target ? '对 ' + e(fish(target)?.name) + ' 说…' : group() ? '和小鱼们聊点什么…' : '写一句悄悄话…') +
    '" value="' +
    e(drafts[room]) +
    '"><button class="send" title="发送" aria-label="发送">' +
    ic('send-horizontal', 21) +
    '</button></form>'
  );
}
function profile() {
  const f = fish(selected),
    k = stage(f.xp),
    next = steps[k + 1] || f.xp;
  const msgs = state.log.filter((m) => !m.example && (m.from === selected || m.room === selected)),
    pins = msgs.filter((m) => m.pin);
  const list =
    headTab === 'growth' ? msgs.filter((m) => m.from === selected) : headTab === 'saved' ? pins : msgs;
  return (
    '<div class="panelTop"><h2>' +
    ic('book-heart', 21) +
    '养成手账</h2>' +
    ib('edit:' + f.id, 'pencil', '人设与模型') +
    '</div>' +
    '<div class="switcher">' +
    state.fish
      .map((q) => button('focus:' + q.id, av(q), '', selected === q.id ? 'focus' : '', q.name))
      .join('') +
    '</div>' +
    '<div class="bio" style="--tone:' +
    colors[f.pic] +
    '">' +
    av(f, 'big') +
    '<div><b>' +
    e(f.name) +
    '</b><small>' +
    species[f.pic] +
    ' · ' +
    e(label(f)) +
    '</small></div>' +
    button('room:' + f.id, '', 'message-circle-heart', 'ib', '私聊') +
    '</div>' +
    '<div class="level"><b>Lv.' +
    (k + 1) +
    ' ' +
    stages[k] +
    '</b><span>' +
    f.xp +
    (k < 4 ? ' / ' + next : '') +
    ' 成长值</span></div><div class="track"><i style="width:' +
    (k === 4 ? 100 : (100 * (f.xp - steps[k])) / (next - steps[k])) +
    '%"></i></div>' +
    '<div class="energy"><label for="energy">' +
    ic('sparkles', 17) +
    '活跃值</label><output id="value">' +
    f.energy +
    '</output></div><input id="energy" type="range" min="0" max="100" value="' +
    f.energy +
    '" style="--n:' +
    f.energy +
    '%"><div class="quiet"><span>潜水</span><span>话痨</span></div><p id="explain">' +
    explain(f) +
    '</p>' +
    button(
      'edit:' + f.id,
      f.provider === 'local' ? '连接 AI · 编辑人设' : '模型与人设',
      'unplug',
      'setup',
    ) +
    '<div class="tabs">' +
    [
      ['growth', '成长记录'],
      ['logs', '发言回看'],
      ['saved', '收藏'],
    ]
      .map(([a, b]) => button('tab:' + a, b, '', headTab === a ? 'chosen' : ''))
      .join('') +
    '</div><div class="entries">' +
    (headTab === 'growth'
      ? diary(f, list)
      : list.slice().reverse().map(entry).join('') || '<p>暂时没有记录。</p>') +
    '</div>'
  );
}
function explain(f) {
  return !f.energy
    ? '只在私聊或被点名时回复。'
    : !available(f)
      ? '本次尚未输入密钥，暂不参与群聊。'
      : '漫聊时轮到它，约等 ' + Math.round(Pond.interval(f) / 1000) + ' 秒。值越高越容易接话。';
}
function entry(m) {
  return button(
    'jump:' + m.id,
    '<small>' +
      date(m.at) +
      ' · ' +
      (getGroup(m.room) ? e(getGroup(m.room).name) : m.from === 'me' ? '我的私信' : '私聊') +
      '</small><span>' +
      e(m.text) +
      '</span>',
    '',
    'entry',
  );
}
function diary(f, list) {
  const milestones = state.stats[f.id] || [];
  return (
    (list.length
      ? '<div class="counts"><b>' + f.xp + '</b> 次发言　<b>' + milestones.length + '</b> 个里程碑</div>'
      : '') +
    milestones
      .slice()
      .reverse()
      .map(
        (s) =>
          '<div class="moment">' +
          ic('sprout', 16) +
          '<div><b>' +
          e(s.what) +
          '</b><small>' +
          date(s.at) +
          '</small>' +
          (state.log.some((m) => m.id === s.mid) ? button('jump:' + s.mid, e(s.text), '', 'clip') : '') +
          '</div></div>',
      )
      .join('') +
    '<div class="moment">' +
    ic('shell', 16) +
    '<div><b>' +
    e(f.name) +
    ' 来到泡泡屿</b><p>每发一条聊天消息 +1，开场对白不计。' +
    (f.xp === 0 ? '试试「围观一轮」。' : '') +
    '</p></div></div>'
  );
}
function draw() {
  today();
  root.innerHTML =
    '<aside>' +
    side() +
    '</aside><main><header>' +
    topbar() +
    '</header>' +
    aquarium() +
    '<div id="stream">' +
    thread() +
    '</div><footer>' +
    foot() +
    '</footer></main><section>' +
    profile() +
    '</section>';
  bottom();
}
function bottom() {
  const v = $('#stream');
  v.scrollTop = v.scrollHeight;
}
function refresh() {
  $('aside').innerHTML = side();
  $('header').innerHTML = topbar();
  $('section').innerHTML = profile();
  $('#stream').innerHTML = thread();
  $('.chips').outerHTML = foot().split('<form')[0];
  bottom();
  if (sheet.open && sheet.dataset.page === 'journal') $('.sheetprofile').innerHTML = profile();
}
function modal(title, body, page = '') {
  if (sheet.open) sheet.close();
  sheet.dataset.page = page;
  sheet.innerHTML =
    '<div class="modalTitle"><b>' +
    e(title) +
    '</b>' +
    ib('close', 'x', '关闭') +
    '</div>' +
    body +
    '<div id="error" role="alert"></div>';
  sheet.showModal();
  sheet.scrollTop = 0;
}
function journal() {
  modal('我的小鱼', '<div class="sheetprofile">' + profile() + '</div>', 'journal');
}
function select(id, open = false) {
  selected = id;
  headTab = 'growth';
  if (innerWidth <= 990 || open) journal();
  else $('section').innerHTML = profile();
}
function route(id) {
  stop();
  sheet.close();
  room = id;
  target = '';
  lastErr = '';
  revealed = 60;
  if (!getGroup(id)) selected = id;
  else if (!getGroup(id).members.includes(selected)) selected = getGroup(id).members[0];
  draw();
}

let retryId = '';
const waits = new Map();
window.replyBridge = (id, status, body) => {
  const task = waits.get(id);
  if (task) task({ status, body });
};
async function model(f, channel, signal) {
  today();
  if (state.calls >= state.limit) throw Error('今天的 API 请求次数已用完。可以在鱼塘设置中调整。');
  const secret = keys.get(f.id);
  if (!secret) throw Error('请打开这条鱼的人设页，重新输入本次使用的密钥。');
  const url = f.provider === 'compatible' ? f.url : providers[f.provider].url;
  const payload = JSON.stringify(Pond.request(f, channel, state));
  state.calls++;
  save();
  let status, body;
  try {
    if (window.Isle) {
      const id = uid();
      ({ status, body } = await new Promise((ok, fail) => {
        waits.set(id, ok);
        signal.addEventListener(
          'abort',
          () => {
            waits.delete(id);
            Isle.cancel(id);
            fail(Error('已结束请求'));
          },
          { once: true },
        );
        Isle.chat(id, url, secret, payload);
      }).finally(() => waits.delete(id)));
    } else {
      const compat = f.provider === 'compatible';
      const res = await fetch(compat ? url : '/reply/' + f.provider, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret },
        body: payload,
        signal,
        redirect: 'error',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      status = res.status;
      body = await res.text();
    }
  } catch {
    throw Error('网络连接失败。请检查网络与接口设置。自定义接口在电脑浏览器中需要支持 CORS。');
  }
  if (status !== 200)
    throw Error(
      {
        401: '密钥无效',
        403: '账号或地区不可用',
        404: '请检查模型名或接口地址',
        429: '额度或调用频率受限',
        402: '账户余额不足',
        0: '连接失败，请检查网络与接口地址',
      }[status] || '接口返回 ' + status + '，请检查模型及访问权限。',
    );
  return Pond.answer(f.provider, JSON.parse(body));
}
function stop() {
  generation++;
  auto = false;
  busy = false;
  typing = '';
  clearTimeout(timer);
  controller?.abort();
  controller = null;
  for (const [t, end] of delays) {
    clearTimeout(t);
    end();
  }
  delays.clear();
  if ($('header')) refresh();
}
function wait(ms) {
  return new Promise((ok) => {
    const t = setTimeout(() => {
      delays.delete(t);
      ok();
    }, ms);
    delays.set(t, ok);
  });
}
function storeMsg(m) {
  state.log.push(m);
  if (m.from !== 'me') {
    const f = fish(m.from),
      marks = (state.stats[f.id] ??= []);
    const a = stage(f.xp);
    f.xp++;
    function mark(what) {
      if (!marks.some((s) => s.what === what))
        marks.push({ what, at: m.at, mid: m.id, text: m.text.slice(0, 70) });
    }
    if (getGroup(m.room)) mark('第一次在群里冒泡');
    else mark('第一次悄悄话');
    if (a !== stage(f.xp)) {
      mark('升级到「' + stages[stage(f.xp)] + '」');
      toast(f.name + ' 获得新称号 · ' + stages[stage(f.xp)]);
    }
    if (m.via !== '离线') mark('第一次使用模型回复');
  }
  save();
}
function recent() {
  return state.log.filter((m) => m.room === room).at(-1)?.from;
}
async function speak(f, gen) {
  if (!f || gen !== generation) return false;
  const channel = room;
  busy = true;
  typing = f.name;
  lastErr = '';
  refresh();
  const abort = new AbortController();
  controller = abort;
  const deadline = setTimeout(() => abort.abort(), 45000);
  try {
    let text;
    if (f.provider === 'local') {
      await wait(850 + Math.random() * 650);
      text = Pond.offline(f, channel, state);
    } else text = await model(f, channel, abort.signal);
    if (gen !== generation) return false;
    storeMsg({ id: uid(), from: f.id, text, room: channel, via: label(f), at: Date.now() });
    return true;
  } catch (err) {
    if (gen === generation) {
      auto = false;
      lastErr = f.name + ' · ' + (abort.signal.aborted ? '等待模型超时。' : err.message);
      retryId = f.id;
    }
    return false;
  } finally {
    clearTimeout(deadline);
    if (gen === generation) {
      busy = false;
      typing = '';
      controller = null;
      refresh();
    }
  }
}
async function round(first = null, forceTwo = false) {
  const g = generation;
  const a = first || choose(pool(), forceTwo ? recent() : '') || choose(pool(), '');
  if (!a) {
    toast('还没有活跃的小鱼，调高活跃值或连接模型后再试。');
    return;
  }
  if ((await speak(a, g)) && g === generation && group() && (forceTwo || !first)) {
    const b = choose(pool(), a.id);
    if (b) await speak(b, g);
  }
}
function loop() {
  if (!auto) return;
  if (left <= 0 || pool().length < 2) {
    stop();
    toast('漫聊结束，小鱼们休息啦。');
    return;
  }
  const g = generation;
  const f = choose(pool(), recent()) || choose(pool(), '');
  timer = setTimeout(async () => {
    if (g !== generation || !auto || document.hidden) return;
    if (!available(f) || !f.energy || pool().length < 2) {
      loop();
      return;
    }
    if ((await speak(f, g)) && g === generation && auto) {
      left--;
      refresh();
      loop();
    }
  }, Pond.interval(f));
}
function send(text) {
  if (!text.trim()) return;
  const f = group()
    ? fish(target) || members().find((q) => text.startsWith('@' + q.name + ' ') || text === '@' + q.name)
    : fish(room);
  stop();
  lastErr = '';
  target = '';
  drafts[room] = '';
  storeMsg({ from: 'me', text: text.trim().slice(0, 500), room, at: Date.now(), id: uid() });
  $('footer').innerHTML = foot();
  refresh();
  if (!mobile()) $('#draft').focus();
  round(f);
}
function config(f) {
  stop();
  const create = !f;
  if (create && state.fish.length >= 6) return toast('小湾最多容纳 6 条小鱼。');
  const x = f || {
    name: '',
    pic: state.fish.length,
    energy: 55,
    persona: '',
    model: '',
    provider: 'local',
    url: '',
  };
  const picker = Object.entries(providers)
    .map(
      ([id, v]) =>
        '<option value="' + id + '" ' + (id === x.provider ? 'selected' : '') + '>' + v.name + '</option>',
    )
    .join('');
  modal(
    create ? '领养小鱼' : '人设与模型',
    '<form id="editor">' +
      (create
        ? '<p>' +
          (group()
            ? '新伙伴将加入「' + e(getGroup().name) + '」，可以读取该群近期聊天。'
            : '新伙伴将只出现在私聊列表，可在群聊设置里邀请入群。') +
          '</p>'
        : '') +
      '<div class="portraits">' +
      colors
        .map(
          (_, i) =>
            '<label><input type="radio" name="pic" value="' +
            i +
            '" ' +
            (i === x.pic ? 'checked' : '') +
            '>' +
            av({ pic: i }) +
            '</label>',
        )
        .join('') +
      '</div>' +
      '<label>昵称<input name="name" required maxlength="10" value="' +
      e(x.name) +
      '" placeholder="给新朋友起个名字"></label>' +
      '<label>性格与说话习惯<textarea name="persona" rows="2" maxlength="600" placeholder="喜欢聊音乐，偶尔讲冷笑话…">' +
      e(x.persona) +
      '</textarea></label>' +
      '<label>活跃值　<output id="v2">' +
      x.energy +
      '</output><input type="range" name="energy" min="0" max="100" value="' +
      x.energy +
      '" style="--n:' +
      x.energy +
      '%"></label>' +
      '<label>对话来源<select id="provider" name="provider">' +
      picker +
      '</select></label><div id="connection"></div><div class="buttons">' +
      button('close', '取消', '', 'secondary') +
      '<button class="primary">保存设置</button></div></form>',
  );
  function connection() {
    const p = $('#provider').value,
      meta = providers[p],
      same = p === x.provider,
      custom = p === 'compatible',
      has = keys.has(x.id) && same;
    $('#connection').innerHTML =
      p === 'local'
        ? '<p>预写对白与关键词匹配，不使用模型。昵称、外观和活跃值生效，自定义人设由真实模型使用。</p>'
        : (custom
            ? '<label>完整 HTTPS 地址<input type="url" name="url" required placeholder="https://你的服务/v1/chat/completions" value="' +
              e(same ? x.url : '') +
              '"></label>'
            : '<p>请求仅发往 ' + e(new URL(meta.url).hostname) + '</p>') +
          '<label>模型名<input required name="model" maxlength="120" value="' +
          e(same ? x.model : meta.model) +
          '"></label><label>API Key · 仅本次使用<input type="password" autocapitalize="off" spellcheck="false" autocomplete="off" name="secret" maxlength="600" ' +
          (has ? '' : 'required') +
          ' placeholder="' +
          (has ? '留空沿用本次密钥' : '粘贴此服务的 API 密钥') +
          '"></label>' +
          '<p>模型可能收费。保存后发送消息或围观时，该服务会收到这条鱼的人设、当前房间最近 10 条非开场消息与最多 3 条更早的收藏。群消息可被群内不同服务读取，私聊只发给这条鱼选用的服务。切换服务后也会带入该房间历史。' +
          (custom ? '仅使用可信端点。电脑端需要 CORS。' : '') +
          '</p>';
  }
  $('#provider').onchange = connection;
  connection();
  $('#editor').onsubmit = (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(ev.target));
    data.name = data.name.trim();
    if (!data.name || state.fish.some((q) => q.id !== x.id && q.name === data.name))
      return toast('请使用未重复的昵称。');
    const p = data.provider,
      custom = p === 'compatible',
      id = x.id || uid(),
      secret = data.secret?.trim();
    if (p !== 'local') {
      if (!data.model.trim()) return toast('请填写模型名');
      if (custom) {
        const u = new URL(data.url);
        if (
          u.protocol !== 'https:' ||
          u.username ||
          u.password ||
          u.search ||
          u.hash ||
          !u.pathname.endsWith('/chat/completions')
        )
          return toast('请填写可信的 HTTPS 地址，末尾为 /chat/completions。');
        if (!secret && data.url !== x.url) return toast('更换地址时需重新输入对应的密钥。');
      }
      if (secret && !/^[!-~]+$/.test(secret)) return toast('密钥中不能含空格或换行。');
      if (!secret && (p !== x.provider || !keys.has(id))) return toast('请输入 API Key。');
      if (secret) keys.set(id, secret);
    } else keys.delete(id);
    const next = {
      id,
      pic: +data.pic,
      energy: +data.energy,
      persona: data.persona.trim(),
      name: data.name,
      provider: p,
      model: data.model?.trim() || '',
      url: custom ? data.url : '',
      xp: x.xp || 0,
    };
    if (create) {
      state.fish.push(next);
      if (group()) getGroup().members.push(next.id);
    } else Object.assign(x, next);
    selected = id;
    headTab = 'growth';
    save();
    sheet.close();
    draw();
    toast('已保存 · ' + data.name + ' · ' + providers[p].name);
  };
}
function settings() {
  stop();
  today();
  modal(
    '鱼塘设置',
    '<form id="prefs"><label>我的昵称<input required maxlength="12" name="voice" value="' +
      e(state.voice) +
      '"></label><div class="settingsRow"><label>每日 API 请求上限<input type="number" min="0" max="300" required name="limit" value="' +
      state.limit +
      '"></label><label>每次自动漫聊条数<input type="number" min="2" max="30" required name="max" value="' +
      state.autoMax +
      '"></label></div><p>本机今天已尝试 ' +
      state.calls +
      ' 次，包括失败的请求。仅为本地限次，清空应用数据会重置，不等于金额限额。离线演示不计费。</p>' +
      '<h3>小鱼与模型</h3>' +
      state.fish
        .map((f) =>
          button(
            'edit:' + f.id,
            av(f) + e(f.name) + '<small>' + e(label(f)) + '</small>' + ic('chevron-right', 16),
            '',
            'settingfish',
          ),
        )
        .join('') +
      '<p>点选小鱼可配置 DeepSeek、GPT 或其他兼容接口。模型密钥仅在内存，重新打开需重填。聊天、人设和收藏保存在本机，最多保留约 1,600 条消息。关闭或切到后台会停止自动漫聊。</p>' +
      button('clear', '清空本会话记录', 'trash-2', 'danger') +
      '<div class="buttons">' +
      button('forget', '清除本次密钥', '', 'secondary') +
      '<button class="primary">保存设置</button></div></form>',
  );
  $('#prefs').onsubmit = (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(ev.target));
    state.limit = +data.limit;
    state.autoMax = +data.max;
    state.voice = data.voice.trim() || '岛主';
    save();
    sheet.close();
    draw();
  };
}
function act(a, id) {
  if (a === 'room') route(id);
  if (a === 'make') makeGroup();
  if (a === 'editGroup') makeGroup(true);
  if (a === 'select') select(id);
  if (a === 'focus') {
    selected = id;
    headTab = 'growth';
    if (sheet.open) journal();
    else $('section').innerHTML = profile();
  }
  if (a === 'new') config();
  if (a === 'edit') config(fish(id));
  if (a === 'journal') journal();
  if (a === 'close') sheet.close();
  if (a === 'settings') settings();
  if (a === 'clear') {
    const title = getGroup()?.name || fish(room).name;
    modal(
      '清空「' + title + '」的聊天？',
      '<p>只删除本机当前会话的消息、收藏和对应的手账摘录，保留人设、成长值和其他会话。此操作无法撤销，已发往服务商的数据不受影响。</p><div class="buttons">' +
        button('close', '取消', '', 'secondary') +
        button('confirmClear', '确认清空', 'trash-2', 'primary') +
        '</div>',
    );
  }
  if (a === 'confirmClear') {
    const ids = new Set(state.log.filter((m) => m.room === room).map((m) => m.id));
    state.log = state.log.filter((m) => m.room !== room);
    for (const id of Object.keys(state.stats))
      state.stats[id] = state.stats[id].filter(
        (s) => !ids.has(s.mid) && state.log.some((m) => m.id === s.mid),
      );
    drafts[room] = '';
    lastErr = '';
    target = '';
    save();
    sheet.close();
    draw();
    toast('本会话已清空。');
  }
  if (a === 'forget') {
    keys.clear();
    sheet.close();
    draw();
    toast('本次密钥已清空');
  }
  if (a === 'tab') {
    headTab = id;
    const el = sheet.open ? $('.sheetprofile') : $('section');
    el.innerHTML = profile();
  }
  if (a === 'chats')
    modal(
      '我的鱼塘',
      groups() +
        '<div class="listLabel">私聊伙伴</div>' +
        contacts() +
        button('new', '添加小鱼', 'plus', 'new'),
    );
  if (a === 'stop') stop();
  if (a === 'auto') {
    if (auto || busy) {
      stop();
      return;
    }
    if (pool().length < 2) return toast('漫聊需要至少两条已就绪且活跃值大于 0 的小鱼。');
    auto = true;
    left = state.autoMax;
    refresh();
    loop();
    toast('漫聊已开启 · 最多 ' + left + ' 条，离开页面自动暂停。');
  }
  if (a === 'retry') {
    stop();
    if (fish(retryId) && (!group() || getGroup().members.includes(retryId))) round(fish(retryId));
  }
  if (a === 'round') {
    stop();
    if (pool().length < 2) return toast('围观需要两位活跃伙伴。');
    round(null, true);
  }
  if (a === 'topic') {
    stop();
    modal('抛个话题', Pond.topics.map((t, i) => button('seed:' + i, t, 'sparkles', 'seed')).join(''));
  }
  if (a === 'seed') {
    sheet.close();
    send(Pond.topics[+id]);
  }
  if (a === 'mention')
    modal(
      '点名一位小鱼',
      members()
        .map((f) =>
          button('target:' + f.id, av(f) + e(f.name) + '<small>' + e(label(f)) + '</small>', '', 'contact'),
        )
        .join('') + button('target', '取消点名', '', 'secondary'),
    );
  if (a === 'target') {
    target = id || '';
    sheet.close();
    $('footer').innerHTML = foot();
    $('#draft').focus();
  }
  if (a === 'older') {
    const s = $('#stream'),
      v = s.scrollHeight;
    revealed += 60;
    s.innerHTML = thread();
    s.scrollTop = s.scrollHeight - v;
  }
  if (a === 'pin') {
    const m = state.log.find((o) => o.id === id);
    m.pin = !m.pin;
    save();
    const s = $('#stream'),
      v = s.scrollTop;
    refresh();
    s.scrollTop = v;
    toast(m.pin ? '已收藏，仅供当前房间回忆。' : '已取消收藏');
  }
  if (a === 'jump') {
    const m = state.log.find((o) => o.id === id);
    if (!m) return;
    route(m.room);
    revealed = state.log.length;
    $('#stream').innerHTML = thread();
    const el = $('#m-' + id);
    el.scrollIntoView({ block: 'center' });
    el.classList.add('glow');
  }
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-a]');
  if (b) {
    ev.preventDefault();
    act(...b.dataset.a.split(':'));
  } else if (ev.target === sheet && ev.target.getBoundingClientRect().top > ev.clientY) sheet.close();
});
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.id === 'draft') drafts[room] = el.value;
  if (el.type === 'range') {
    el.style.setProperty('--n', el.value + '%');
    if (el.id === 'energy') {
      const f = fish(selected);
      f.energy = +el.value;
      el.parentNode.querySelector('output').textContent = f.energy;
      el.parentNode.querySelector('#explain').textContent = explain(f);
      save();
      $('aside').innerHTML = side();
      $('header').innerHTML = topbar();
      if (auto && !busy) {
        clearTimeout(timer);
        if (pool().length < 2) {
          stop();
          toast('漫聊暂停，需要两条活跃小鱼');
        } else loop();
      }
    } else $('#v2').textContent = el.value;
  }
});
document.addEventListener('submit', (ev) => {
  if (ev.target.id === 'compose') {
    ev.preventDefault();
    send($('#draft').value);
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
window.back = () => {
  if (sheet.open) {
    sheet.close();
    return true;
  }
  if (!group()) {
    route('bay');
    return true;
  }
  return false;
};
sheet.addEventListener('close', () => {
  if (!sheet.open) sheet.innerHTML = '';
});
save();
draw();
window.pondPause = stop;

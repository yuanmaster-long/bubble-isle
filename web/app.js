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
const stored = localStorage.getItem(key);
let state = JSON.parse(stored || 'null') || Pond.start();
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
Home.upgrade(state, !stored);
room = state.houseId;
selected = state.fish[0].id;
Tide.init(state);
const getGroup = (id = room) => state.groups.find((g) => g.id === id);
const members = () => state.fish.filter((x) => getGroup()?.members.includes(x.id));
const group = () => !!getGroup(),
  fish = (id) => state.fish.find((x) => x.id === id),
  mobile = () => innerWidth <= 780;
const uid = () => crypto.randomUUID();
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    toast('本地存储已满，最新消息未能保存。');
  }
}
function today() {
  if (state.day !== day()) {
    state.calls = 0;
    state.usage = { actual: 0, estimated: 0, attempts: {} };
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
const av = portrait;
function brand() {
  return '<div class="brand"><div class="brandpic"><img src="mini.png" alt=""></div><div>同檐<small>UNDER ONE ROOF</small></div></div>';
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
const available = (f) => (f.provider === 'local' ? state.demo !== false : keys.has(f.id));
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
            lastLine(g.id) +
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
    if (ids.length < 2) return toast('请至少选两位伙伴。');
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
    ib('new', 'plus', '添加伙伴') +
    '</div><div class="contacts">' +
    contacts() +
    '</div>' +
    '<div class="sidefoot">' +
    button('residents', '邀请入住', 'circle-plus', 'new') +
    button('souls', '灵魂连接', 'waves', 'rowbtn') +
    button('settings', '应用设置', 'settings-2', 'rowbtn') +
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
          '</small>' +
          lastLine(f.id) +
          '</div><span class="dot ' +
          (!available(f) || !f.energy ? 'off' : localMode(f) ? 'demo' : '') +
          '"></span>',
        '',
        'contact ' + (room === f.id ? 'active' : ''),
      ),
    )
    .join('');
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
    (mine ? '' : button((group() ? 'room:' : 'select:') + f.id, av(f), '', 'face', f.name)) +
    '<div class="words"><div class="who">' +
    (mine
      ? e(state.voice)
      : '<b style="color:' +
        colors[f.pic] +
        '">' +
        e(f.name) +
        '</b><em>' +
        e(m.via === '离线' || m.via === '开场' ? '' : m.via) +
        '</em>') +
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
function dateHeading(at) {
  const date = new Date(at);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return '今天';
  today.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return '昨天';
  return date.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
}
function messages(list) {
  let previous = '';
  return list
    .slice(-revealed)
    .map((m) => {
      const day = dateHeading(m.at);
      const divider = day === previous ? '' : '<div class="daymark">' + day + '</div>';
      previous = day;
      return divider + bubble(m);
    })
    .join('');
}
function historyPanel() {
  const list = state.log.filter((m) => m.room === room).reverse();
  modal(
    '聊天记录 · ' + e(fish(room).name),
    '<div class="findBar"><input id="findText" type="search" placeholder="搜索消息内容" aria-label="搜索消息内容">' +
      '<label><input type="checkbox" id="savedOnly">仅收藏</label></div><p id="resultCount"></p><div id="matches"></div>',
  );
  const field = $('#findText'),
    pinned = $('#savedOnly');
  function filterMessages() {
    const term = field.value.trim().toLowerCase();
    const results = list.filter((m) => (!pinned.checked || m.pin) && m.text.toLowerCase().includes(term));
    $('#resultCount').textContent = results.length
      ? '共 ' + results.length + ' 条 · 点消息查看上下文'
      : '没有匹配的消息';
    const box = $('#matches');
    let shown = 0;
    function more() {
      box.querySelector('.older')?.remove();
      const page = results.slice(shown, shown + 40);
      box.insertAdjacentHTML(
        'beforeend',
        page
          .map((m) =>
            button(
              'jump:' + m.id,
              '<small>' +
                e(m.from === 'me' ? state.voice : fish(room).name) +
                '　' +
                dateHeading(m.at) +
                ' ' +
                time(m.at) +
                (m.pin ? '　★' : '') +
                '</small><span>' +
                e(m.text) +
                '</span>',
              '',
              'hit',
            ),
          )
          .join(''),
      );
      shown += page.length;
      if (shown < results.length) {
        const next = document.createElement('button');
        next.className = 'older';
        next.textContent = '更多结果';
        next.onclick = more;
        box.append(next);
      }
    }
    box.replaceChildren();
    more();
  }
  field.oninput = pinned.onchange = filterMessages;
  filterMessages();
  field.focus();
}
function thread() {
  const list = state.log.filter((m) => m.room === room);
  return (
    (list.length > revealed ? button('older', '加载更早的消息', '', 'older') : '') +
    (list.length
      ? group()
        ? list.slice(-revealed).map(bubble).join('')
        : messages(list)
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
    (typing ? '<div class="loading">' + e(typing) + ' 正在输入<i>···</i></div>' : '') +
    (lastErr
      ? '<div class="fault">' +
        e(lastErr) +
        ' ' +
        button('retry', '再试一次', 'rotate-ccw', 'link') +
        '</div>'
      : '')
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
    '%"><div class="quiet"><span>安静</span><span>话痨</span></div><p id="explain">' +
    explain(f) +
    '</p>' +
    button(
      'edit:' + f.id,
      f.provider === 'local' ? '连接 AI · 编辑人设' : '模型与人设',
      'unplug',
      'setup',
    ) +
    '<div class="pairs">' +
    button('exportCard:' + f.id, '分享人设', 'feather', 'chip') +
    button('bond', '关系手账', 'heart', 'chip') +
    '</div>' +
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
      : '漫聊时轮到她，约等 ' + Math.round(Pond.interval(f) / 1000) + ' 秒。值越高越容易接话。';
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
    ' 来到同檐</b><p>每发一条聊天消息 +1，开场对白不计。' +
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
    scene() +
    '<div id="stream">' +
    thread() +
    '</div>' +
    (!group() ? button('latest', '回到最新', 'chevron-down', 'newest') : '') +
    '<footer>' +
    foot() +
    '</footer></main><section>' +
    profile() +
    '</section>';
  mountScene();
  $('#stream').onscroll = showLatest;
  bottom();
}
function bottom() {
  const v = $('#stream');
  v.scrollTop = v.scrollHeight;
}
function showLatest() {
  const list = $('#stream');
  $('.newest')?.classList.toggle('shown', list.scrollHeight - list.scrollTop - list.clientHeight > 100);
}
function refresh() {
  const stream = $('#stream');
  const reading =
    !group() && mode() === 'chat' && stream.scrollHeight - stream.scrollTop - stream.clientHeight > 80;
  const scroll = stream.scrollTop;
  $('aside').innerHTML = side();
  $('header').innerHTML = topbar();
  $('section').innerHTML = profile();
  $('#stream').innerHTML = thread();
  $('.chips').outerHTML = foot().split('<form')[0];
  updateScene();
  if (reading) stream.scrollTop = scroll;
  else bottom();
  showLatest();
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
  modal('我的伙伴', '<div class="sheetprofile">' + profile() + '</div>', 'journal');
}
function select(id, open = false) {
  selected = id;
  headTab = 'growth';
  if (innerWidth <= 990 || open) journal();
  else $('section').innerHTML = profile();
}
function route(id) {
  if (priv() && mode() === 'watch') {
    cabin().view = 'live';
    save();
  }
  if (group() && !getGroup(id)) returnGroup = room;
  stop();
  sheet.close();
  room = id;
  target = '';
  lastErr = '';
  revealed = 60;
  if (!getGroup(id)) {
    selected = id;
    if (priv()) cabin().view = 'chat';
  } else if (!getGroup(id).members.includes(selected)) selected = getGroup(id).members[0];
  draw();
}

let retryId = '';
const waits = new Map();
window.replyBridge = (id, status, body) => {
  const task = waits.get(id);
  if (task) task({ status, body });
};
async function model(f, channel, signal, initiative) {
  today();
  if (state.calls >= state.limit) throw Error('今天的 API 请求次数已用完。可以在应用设置中调整。');
  const secret = keys.get(f.id);
  if (!secret) throw Error('请打开这位伙伴的人设页，重新输入本次使用的密钥。');
  const url = f.provider === 'compatible' ? f.url : providers[f.provider].url;
  const request = Pond.request(f, channel, state, initiative);
  const payload = JSON.stringify(request),
    stamp = state.day;
  const hold = Tide.reserve(state, payload, request.max_tokens || request.max_output_tokens);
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
      const res = await fetch(
        compat || location.protocol === 'chrome-extension:' ? url : '/reply/' + f.provider,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + secret },
          body: payload,
          signal,
          redirect: 'error',
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
        },
      );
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
  const data = JSON.parse(body);
  if (stamp === state.day) {
    Tide.settle(state, hold, data.usage);
    save();
  }
  return Pond.answer(f.provider, data);
}
let invited = false,
  inviteTimer;
function invite() {
  if (invited || busy) {
    stop();
    return;
  }
  today();
  const f = fish(room);
  if (!f) return;
  if (!available(f) || !Tide.eligible(state, f))
    return toast('当前未就绪、休息中或主动额度已用完。请查看人设里的作息和限次。');
  const r = cabin();
  if (r.unanswered) return toast('上次主动消息还没回复，先聊一句再开启吧。');
  invited = true;
  refresh();
  const g = generation;
  toast('前台等候 ' + f.delay + ' 分钟后尝试搭话，最多主动发一条。');
  function attempt() {
    today();
    if (!invited || g !== generation) return;
    if (document.hidden || sheet.open || !Tide.eligible(state, f) || r.unanswered || busy) {
      stop();
      return;
    }
    if (Math.random() * 100 >= f.reach) {
      inviteTimer = setTimeout(attempt, f.delay * 60000);
      return;
    }
    invited = false;
    speak(f, g, true);
  }
  inviteTimer = setTimeout(attempt, f.delay * 60000);
}
function stop() {
  clearTimeout(inviteTimer);
  invited = false;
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
  Tide.record(state, m);
  if (m.from === 'me') cabin().unanswered = false;
  if (m.from !== 'me') {
    const f = fish(m.from),
      marks = (state.stats[f.id] ??= []);
    const a = stage(f.xp);
    f.xp++;
    function mark(what) {
      if (!marks.some((s) => s.what === what))
        marks.push({ what, at: m.at, mid: m.id, text: m.text.slice(0, 70) });
    }
    if (getGroup(m.room)) mark('第一次在群里发言');
    else mark('第一次悄悄话');
    if (a !== stage(f.xp)) {
      mark('升级到「' + stages[stage(f.xp)] + '」');
      toast(f.name + ' 获得新称号 · ' + stages[stage(f.xp)]);
    }
    if (f.provider !== 'local') mark('第一次使用模型回复');
  }
  save();
}
function recent() {
  return state.log.filter((m) => m.room === room).at(-1)?.from;
}
async function speak(f, gen, initiative = false) {
  if (!f || gen !== generation) return false;
  if (!available(f)) {
    toast('灵魂离线，请在模型与人设中连接 API 或开启演示。');
    return false;
  }
  const channel = room;
  if (initiative) {
    today();
    if (!Tide.eligible(state, f)) return false;
    state.usage.attempts[f.id] = (state.usage.attempts[f.id] || 0) + 1;
    save();
  }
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
      text = Pond.offline(f, channel, state, initiative);
    } else text = await model(f, channel, abort.signal, initiative);
    if (gen !== generation) return false;
    if (initiative && !group()) cabin().unanswered = true;
    storeMsg({
      id: uid(),
      from: f.id,
      text,
      room: channel,
      via: (initiative ? '主动 · ' : '') + label(f),
      at: Date.now(),
    });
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
    toast('还没有活跃的伙伴，调高活跃值或连接模型后再试。');
    return;
  }
  if ((await speak(a, g)) && g === generation && group() && (forceTwo || !first)) {
    const b = choose(pool(), a.id);
    if (b) await speak(b, g);
  }
}
function livePool() {
  today();
  return pool()
    .filter((f) => Tide.eligible(state, f))
    .map((f) => ({ ...f, energy: (f.energy * f.reach) / 100 }));
}
function loop() {
  if (!auto) return;
  const list = livePool();
  if (left <= 0 || list.length < 2) {
    stop();
    toast(left <= 0 ? '本轮漫聊结束。' : '活跃伙伴不足两位，请检查作息与主动限额。');
    return;
  }
  const g = generation;
  const last = recent(),
    turn = choose(list, last) || choose(list, '');
  const f = fish(turn.id);
  timer = setTimeout(async () => {
    if (g !== generation || !auto) return;
    if (document.hidden || sheet.open) {
      stop();
      return;
    }
    if (livePool().length < 2 || !Tide.eligible(state, f)) {
      loop();
      return;
    }
    const ok = await speak(f, g, true);
    if (g === generation && auto) {
      if (!ok) {
        stop();
        return;
      }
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
  if (f && !available(f)) {
    toast('灵魂离线，请先连接模型或开启演示。');
    return;
  }
  if (!f && !pool().length) {
    toast('暂无可回应的伙伴，请检查模型和活跃度。');
    return;
  }
  stop();
  lastErr = '';
  target = '';
  drafts[room] = '';
  storeMsg({ from: 'me', text: text.trim().slice(0, 500), room, at: Date.now(), id: uid() });
  $('footer').innerHTML = foot();
  refresh();
  bottom();
  if (!mobile()) $('#draft').focus();
  round(f);
}
function config(f) {
  stop();
  const create = !f;
  if (create && state.fish.length >= 24) return toast('最多可添加 24 位伙伴。');
  const x = f || {
    name: '',
    pic: state.fish.length % 9,
    energy: 55,
    persona: '',
    model: '',
    provider: 'local',
    url: '',
  };
  const sources = state.fish.filter((f) => f.id !== x.id && keys.has(f.id) && f.provider !== 'local');
  const picker = Object.entries(providers)
    .map(
      ([id, v]) =>
        '<option value="' + id + '" ' + (id === x.provider ? 'selected' : '') + '>' + v.name + '</option>',
    )
    .join('');
  modal(
    create ? '添加伙伴' : '人设与模型',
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
      traitsPanel(x) +
      (sources.length
        ? '<label>复用本次连接<select name="reuse" id="reuse"><option value="">独立配置</option>' +
          sources
            .map((f) => '<option value="' + f.id + '">' + e(f.name + ' · ' + f.model) + '</option>')
            .join('') +
          '</select></label>'
        : '') +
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
          '<p>模型可能收费。保存后发送消息或围观时，该服务会收到这位伙伴的人设、当前房间近期对话、相关回忆、摘要、收藏和关系数值。群消息可被群内不同服务读取，私聊只发给这位伙伴选用的服务。切换服务后也会带入该房间历史。' +
          (custom ? '仅使用可信端点。电脑端需要 CORS。' : '') +
          '</p>';
  }
  if ($('#reuse'))
    $('#reuse').onchange = () => {
      const f = fish($('#reuse').value);
      $('#provider').disabled = !!f;
      if (f) {
        $('#provider').value = f.provider;
        $('#connection').innerHTML =
          '<p>保存后沿用 ' +
          e(f.name) +
          ' 本次的模型与密钥。会话和记忆仍独立。后续修改各自生效。服务将收到本房间上下文，可能产生费用。</p>';
      } else {
        $('#provider').value = x.provider;
        connection();
      }
    };
  $('#provider').onchange = connection;
  connection();
  $('#editor').onsubmit = (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(ev.target));
    data.name = data.name.trim();
    if (!data.name || state.fish.some((q) => q.id !== x.id && q.name === data.name))
      return toast('请使用未重复的昵称。');
    const source = sources.find((f) => f.id === data.reuse);
    if (source)
      Object.assign(data, {
        provider: source.provider,
        model: source.model,
        url: source.url,
        secret: keys.get(source.id),
      });
    const p = data.provider,
      custom = p === 'compatible',
      id = x.id || uid(),
      secret = data.secret?.trim();
    if (p !== 'local') {
      if (!data.model.trim()) return toast('请填写模型名');
      if (custom) {
        let u;
        try {
          u = new URL(data.url);
        } catch {
          return toast('请填写有效的 HTTPS 接口地址。');
        }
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
      ...Tide.traits(data),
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
    '应用设置',
    '<form id="prefs"><label>我的昵称<input required maxlength="12" name="voice" value="' +
      e(state.voice) +
      '"></label><div class="settingsRow"><label>每日 API 请求上限<input type="number" min="0" max="300" required name="limit" value="' +
      state.limit +
      '"></label><label>每次自动漫聊条数<input type="number" min="2" max="30" required name="max" value="' +
      state.autoMax +
      '"></label></div><p>本机今天已尝试 ' +
      state.calls +
      ' 次，包括失败的请求。仅为本地限次，清空应用数据会重置，不等于金额限额。离线演示不计费。</p>' +
      '<div class="settingsRow">' +
      inputLine('会话字符上限', 'chars', state.chars, 1600, 12000) +
      inputLine('日 Token 预算', 'tokens', state.tokenLimit, 0, 5000000) +
      '</div><p>今日服务商已报 ' +
      ink(state.usage.actual) +
      ' Token，另有 ' +
      ink(state.usage.estimated) +
      ' 估算或待结算。发送前按请求字节及输出上限预留，费用以服务商为准。</p>' +
      button('importCard', '导入角色卡', 'plus', 'new') +
      '<h3>伙伴与模型</h3>' +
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
      '<p>点选伙伴可配置 DeepSeek、GPT 或其他兼容接口。模型密钥仅在内存，重新打开需重填。聊天、人设和收藏保存在本机，最多保留约 1,600 条消息。关闭或切到后台会停止自动漫聊。</p>' +
      button('clear', '清空本会话记录', 'trash-2', 'danger') +
      '<div class="buttons">' +
      button('forget', '清除本次密钥', '', 'secondary') +
      '<button class="primary">保存设置</button></div></form>',
  );
  $('#prefs').onsubmit = (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(ev.target));
    state.limit = +data.limit;
    state.chars = +data.chars;
    state.tokenLimit = +data.tokens;
    state.autoMax = +data.max;
    state.voice = data.voice.trim() || '屋主';
    save();
    sheet.close();
    draw();
  };
}
function act(a, id) {
  if (roomAction(a, id)) return;
  if (
    [
      'mem',
      'note',
      'memorySwitch',
      'lock',
      'drop',
      'erase',
      'bond',
      'change',
      'pick',
      'preview',
      'exportCard',
      'importCard',
      'loadCard',
      'copyCard',
      'invite',
    ].includes(a)
  )
    return more(a, id);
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
      '<p>只删除本机当前会话的消息、收藏、关系、回忆与对应的手账摘录，保留人设、成长值和其他会话。此操作无法撤销，已发往服务商的数据不受影响。</p><div class="buttons">' +
        button('close', '取消', '', 'secondary') +
        button('confirmClear', '确认清空', 'trash-2', 'primary') +
        '</div>',
    );
  }
  if (a === 'confirmClear') {
    Tide.reset(state, room);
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
      '我的会话',
      groups() +
        '<div class="listLabel">私聊伙伴</div>' +
        contacts() +
        button('residents', '邀请入住', 'circle-plus', 'new') +
        button('new', '自定义伙伴', 'plus', 'new') +
        button('souls', '灵魂连接', 'waves', 'rowbtn') +
        button('settings', '应用设置', 'settings', 'rowbtn'),
    );
  if (a === 'stop') stop();
  if (a === 'auto') {
    if (auto || busy) {
      stop();
      return;
    }
    if (livePool().length < 2) return toast('漫聊需要两位可主动发言的伙伴。请检查作息、活跃值与每日上限。');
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
      '点名一位伙伴',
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
  if (a === 'latest') bottom();
  if (a === 'history') historyPanel();
  if (a === 'older') {
    const s = $('#stream'),
      v = s.scrollHeight - s.scrollTop;
    revealed += 60;
    s.innerHTML = thread();
    s.scrollTop = s.scrollHeight - v;
  }
  if (a === 'pin') {
    const m = state.log.find((o) => o.id === id);
    if (m.omit) return toast('这条原话已从模型上下文排除，可另外手写回忆。');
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
    if (m.room === room && !group()) {
      sheet.close();
      cabin().view = 'chat';
      revealed = Math.max(60, state.log.filter((m) => m.room === room).length);
      draw();
      const target = document.getElementById('m-' + id);
      target.scrollIntoView({ block: 'center' });
      target.classList.add('glow');
      showLatest();
      return;
    }
    if (!getGroup(m.room)) Tide.room(state, m.room).view = 'chat';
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
      if (invited && !f.energy) stop();
      if (auto && !busy) {
        clearTimeout(timer);
        if (pool().length < 2) {
          stop();
          toast('漫聊暂停，需要两位活跃伙伴');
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
    if (priv() && mode() === 'watch') act('live');
    else route(returnGroup || state.houseId);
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

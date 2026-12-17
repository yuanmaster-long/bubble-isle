'use strict';
function ink(n) {
  return Number(n).toLocaleString('zh-CN');
}
function cabin() {
  return Tide.room(state, room);
}
function heading() {
  return getGroup()?.name || fish(room).name;
}
function inputLine(title, n, v, min, max) {
  return (
    '<label>' +
    title +
    '<input type="number" required name="' +
    n +
    '" value="' +
    +v +
    '" min="' +
    min +
    '" max="' +
    max +
    '"></label>'
  );
}
function vessel(title, body) {
  modal(title, body, 'vessel');
}
function smartActions() {
  const r = cabin();
  return (
    button('mem', '回忆' + (r.notes.length ? ' ' + r.notes.length : ''), 'shell', 'chip ocean') +
    button('bond', '关系', 'heart', 'chip rose')
  );
}
function memories(q = '') {
  stop();
  const r = cabin();
  vessel(
    '回忆舱 · ' + heading(),
    '<div class="lagoon"><div>' +
      ic('shell', 29) +
      '<div><strong>' +
      r.notes.length +
      ' 段回忆</strong><small>' +
      r.notes.filter((n) => n.locked).length +
      ' 条锁定 · 仅限本会话</small></div></div>' +
      button('note', '写一条', 'plus', 'primary') +
      '</div>' +
      '<div class="controls">' +
      button(
        'memorySwitch',
        r.enabled ? '记忆已开启' : '记忆已暂停',
        r.enabled ? 'power' : 'pause',
        'switch ' + (r.enabled ? 'on' : ''),
      ) +
      button('preview', '查看上下文', 'eye', 'switch') +
      '</div>' +
      '<p>' +
      (r.enabled
        ? '每 12 条生成一次本地摘录。以“记住”或“我喜欢”开头可留下回忆。锁定后优先保留。'
        : '已暂停提取和调用回忆，模型仍可阅读本房间近期对话。') +
      '</p>' +
      '<input id="findMemo" type="search" aria-label="搜索回忆" placeholder="搜索文字或话题" maxlength="100" value="' +
      e(q) +
      '"><div id="memoList"></div>',
  );
  function fill() {
    const term = $('#findMemo').value.toLowerCase().trim(),
      notes = r.notes.filter((n) => n.text.toLowerCase().includes(term));
    $('#memoList').innerHTML =
      notes
        .slice()
        .sort((a, b) => Number(b.locked) - Number(a.locked) || b.last - a.last)
        .map(
          (n) =>
            '<div class="memoryCard"><div class="noteTitle">' +
            ic(n.locked ? 'lock-keyhole' : n.kind === '阶段摘录' ? 'book-open-text' : 'feather', 16) +
            e(n.kind) +
            (n.edited ? ' · 已修订' : '') +
            '<small>' +
            date(n.last) +
            '</small></div><div class="fragment">' +
            e(n.text) +
            '</div><div class="noteFoot"><small>' +
            (n.locked ? '核心记忆' : '重要度 ' + n.score) +
            ' · ' +
            n.hits +
            ' 次记录</small>' +
            (state.log.some((m) => m.room === room && m.id === n.source)
              ? ib('jump:' + n.source, 'arrow-up-right', '查看原话')
              : '') +
            ib('lock:' + n.id, n.locked ? 'bookmark-check' : 'bookmark', n.locked ? '解除锁定' : '锁定') +
            ib('note:' + n.id, 'pencil', '纠正回忆') +
            ib('drop:' + n.id, 'trash-2', '删除回忆') +
            '</div></div>',
        )
        .join('') ||
      '<div class="empty">' +
        ic('shell', 30) +
        '<b>' +
        (term ? '没有找到匹配的回忆' : '从一件小事开始') +
        '</b><p>例如，记住我最喜欢的颜色是雾蓝色。</p></div>';
  }
  $('#findMemo').oninput = fill;
  fill();
}
function noteForm(n) {
  vessel(
    n ? '纠正回忆' : '写一条回忆',
    '<form id="noteForm"><p>只在「' +
      e(heading()) +
      '」中使用。编辑后原消息仍可回看，但不会再直接作为模型输入。</p><label>回忆内容<textarea name="text" required rows="4" maxlength="200" placeholder="我们约好一起看下一场流星雨。">' +
      e(n?.text) +
      '</textarea></label>' +
      inputLine('重要度（0～100）', 'score', n?.score ?? 75, 0, 100) +
      '<label class="member"><input type="checkbox" name="locked" ' +
      (n?.locked ? 'checked' : '') +
      '>锁定为核心记忆</label><div class="buttons">' +
      button('mem', '返回', '', 'secondary') +
      '<button class="primary">保存回忆</button></div></form>',
  );
  $('#noteForm').onsubmit = (ev) => {
    ev.preventDefault();
    const v = new FormData(ev.target),
      o = { text: v.get('text').trim(), score: +v.get('score'), locked: v.has('locked') };
    if (!o.text) return toast('先写一段回忆吧。');
    if (n) Tide.forget(state, room, n.id, o);
    else {
      const item = Tide.remember(state, room, o.text, o);
      if (!item) return toast('回忆已满，请先清理一些旧记录。');
      item.score = o.score;
      item.locked = o.locked;
    }
    save();
    refresh();
    memories();
  };
}
function participant() {
  return group() ? members() : [fish(room)];
}
function pickerBar(id) {
  return (
    '<div class="pickers">' +
    participant()
      .map((f) =>
        button('pick:' + f.id, av(f) + e(f.name), '', 'pickfish ' + (id === f.id ? 'chosen' : '')),
      )
      .join('') +
    '</div>'
  );
}
function preview(id) {
  const f = participant().find((q) => q.id === id) || participant()[0],
    ctx = Tide.context(state, f, room);
  vessel(
    '上下文预览',
    pickerBar(f.id) +
      '<p>本地预览，不发送请求。下列会话数据约占 ' +
      ink(JSON.stringify(ctx).length) +
      ' / ' +
      ink(state.chars) +
      ' 字符，人设和群设定单独计算。关系顺序为亲近、信任、熟悉、默契。</p><pre class="peek">' +
      e(JSON.stringify(ctx, null, 2)) +
      '</pre>' +
      button('mem', '返回回忆舱', 'chevron-left', 'secondary'),
  );
  sheet.dataset.pick = 'preview';
}
const human = (id) => (id === 'me' ? state.voice : fish(id)?.name || '离岛伙伴');
function bonds(id) {
  stop();
  const f = participant().find((q) => q.id === id) || participant()[0],
    r = cabin();
  const targets = [
    'me',
    ...participant()
      .map((x) => x.id)
      .filter((x) => x !== f.id),
  ];
  const body = targets
    .map((t) => {
      const values = Tide.bond(state, room, f.id, t);
      return (
        '<div class="memoryCard"><div class="noteFoot"><b>' +
        e(f.name) +
        '　→　' +
        e(human(t)) +
        '</b>' +
        ib('change:' + f.id + '~' + t, 'sliders-horizontal', '调整关系') +
        '</div><div class="meters">' +
        values
          .map(
            (x, i) =>
              '<div><small>' +
              Tide.axes[i] +
              ' <strong>' +
              x +
              '</strong></small><div class="track"><i style="width:' +
              x +
              '%"></i></div></div>',
          )
          .join('') +
        '</div></div>'
      );
    })
    .join('');
  vessel(
    '关系手账 · ' + heading(),
    pickerBar(f.id) +
      '<div class="mood">' +
      ic('smile', 18) +
      e(f.name) +
      ' · ' +
      e(r.moods[f.id] || '自在') +
      ' <small>角色模拟</small></div>' +
      body +
      '<p>箭头从发言者指向上一位伙伴。系统根据接话与关键词调整数值，只影响本会话。没有互动也不会扣分。</p><h3>相处纪事</h3>' +
      (r.events
        .filter((x) => x.who === f.id)
        .slice(0, 8)
        .map(
          (x) =>
            '<div class="eventline"><small>' +
            date(x.at) +
            '</small>' +
            e(human(x.to)) +
            ' · ' +
            e(x.text) +
            '</div>',
        )
        .join('') || '<p>下一次接话，就能写下第一段纪事。</p>'),
  );
  sheet.dataset.pick = 'bond';
}
function changeBond(pair) {
  const [id, t] = pair.split('~'),
    values = Tide.bond(state, room, id, t);
  vessel(
    human(id) + ' → ' + human(t),
    '<form id="adjust"><div class="settingsRow">' +
      Tide.axes.map((k, i) => inputLine(k, i, values[i], 0, 100)).join('') +
      '</div><label>此刻的心情<select name="mood">' +
      ['自在', '雀跃', '温柔', '困倦', '好奇', '害羞']
        .map((v) => '<option ' + (v === cabin().moods[id] ? 'selected' : '') + '>' + v + '</option>')
        .join('') +
      '</select></label><p>下次发言后，角色心情会继续随内容更新。</p><div class="buttons"><button class="primary">保存关系</button></div></form>',
  );
  $('#adjust').onsubmit = (ev) => {
    ev.preventDefault();
    const data = new FormData(ev.target);
    for (let i = 0; i < 4; i++) values[i] = +data.get(i);
    cabin().moods[id] = data.get('mood');
    Tide.event(cabin(), id, t, '手动调整关系', Date.now());
    save();
    bonds(id);
  };
}
function traitsPanel(f) {
  const t = Tide.traits(f);
  return (
    '<details class="traits"><summary>表达、作息与记忆</summary><label>语言风格<input name="style" maxlength="120" placeholder="说话轻快，偶尔押韵" value="' +
    e(t.style) +
    '"></label><label>兴趣爱好<input name="likes" maxlength="120" value="' +
    e(t.likes) +
    '" placeholder="海洋、摄影、烘焙"></label><div class="settingsRow">' +
    inputLine('建议回复字数', 'length', t.length, 15, 180) +
    inputLine('记忆周期（天）', 'retention', t.retention, 7, 365) +
    inputLine('起床时刻（时）', 'wake', t.wake, 0, 23) +
    inputLine('休息时刻（时）', 'rest', t.rest, 0, 23) +
    inputLine('主动意愿（0～100）', 'reach', t.reach, 0, 100) +
    inputLine('每日主动上限', 'cap', t.cap, 0, 30) +
    inputLine('私聊间隔（分钟）', 'delay', t.delay, 1, 180) +
    '</div><p>起床与休息同一时间代表全天。主动意愿影响漫聊选人和私聊尝试概率，设为 0 关闭主动行为。手动发送仍可正常接话。记忆周期越长，普通回忆淡化越慢。</p></details>'
  );
}
function cardWindow(f) {
  stop();
  const code = f ? JSON.stringify(Tide.card(f), null, 2) : '';
  vessel(
    f ? '分享人设 · ' + f.name : '导入角色卡',
    '<p>' +
      (f
        ? '只导出人格与行为设置。请检查自己填写的文字，避免分享个人信息。'
        : '粘贴同檐角色卡。新伙伴仅出现在私聊列表，默认离线，不继承原角色的接口与历史。') +
      '</p><textarea id="cardText" rows="11" maxlength="8000" ' +
      (f ? 'readonly' : '') +
      '>' +
      e(code) +
      '</textarea><div class="buttons">' +
      (f
        ? button('copyCard', '复制角色卡', 'bookmark', 'primary')
        : button('loadCard', '导入为新伙伴', 'plus', 'primary')) +
      '</div>',
  );
}
function more(a, id) {
  const n = cabin().notes.find((q) => q.id === id);
  switch (a) {
    case 'mem':
      memories();
      break;
    case 'memorySwitch':
      cabin().enabled = !cabin().enabled;
      cabin().batch = [];
      save();
      memories();
      break;
    case 'note':
      noteForm(n);
      break;
    case 'preview':
      preview(selected);
      break;
    case 'pick':
      if (sheet.dataset.pick === 'preview') preview(id);
      else bonds(id);
      break;
    case 'bond':
      bonds(selected);
      break;
    case 'change':
      changeBond(id);
      break;
    case 'lock':
      n.locked = !n.locked;
      save();
      memories();
      break;
    case 'drop':
      vessel(
        '删除回忆？',
        '<p>原聊天仍在本机。直接提取的原话会排除出模型上下文。独立摘录与其他消息仍需分别管理。</p><div class="buttons">' +
          button('mem', '返回', '', 'secondary') +
          button('erase:' + id, '确认删除', '', 'primary') +
          '</div>',
      );
      break;
    case 'erase':
      Tide.forget(state, room, id);
      save();
      refresh();
      memories();
      break;
    case 'exportCard':
      cardWindow(fish(id));
      break;
    case 'importCard':
      cardWindow();
      break;
    case 'copyCard': {
      const text = $('#cardText');
      text.select();
      text.setSelectionRange(0, text.value.length);
      try {
        if (document.execCommand('copy')) {
          sheet.close();
          toast('已复制角色卡');
          break;
        }
      } catch {}
      toast('请长按文本复制。');
      break;
    }
    case 'loadCard': {
      if (state.fish.length >= 24) return toast('最多添加 24 位伙伴。');
      try {
        const f = Tide.importCard($('#cardText').value);
        if (state.fish.some((x) => x.name === f.name)) return toast('昵称已存在，请修改卡片中的 name。');
        state.fish.push(f);
        save();
        route(f.id);
        toast('已导入 ' + f.name);
      } catch (err) {
        toast(err.message);
      }
      break;
    }
    case 'invite':
      invite();
      break;
  }
}

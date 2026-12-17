import test from 'node:test';
import assert from 'node:assert/strict';
import P from './web/core.js';
import T from './web/tide.js';
function pond() {
  const s = T.init(P.start()),
    f = s.fish[0];
  let seq = 0;
  const put = (room, from, text) => {
    const m = { room, from, text, at: Date.now(), id: 'm' + seq++ };
    s.log.push(m);
    T.record(s, m);
    return m;
  };
  return { s, f, put };
}
test('0.1 数据升级只执行一次，例句不影响关系', () => {
  const s = P.start();
  for (let i = 0; i < 12; i++)
    s.log.push({
      id: 'a' + i,
      at: Date.now(),
      room: 'bay',
      from: i % 2 ? 'f0' : 'me',
      text: '第' + i + '句',
    });
  T.init(s);
  assert.equal(s.rooms.bay.notes.length, 1);
  assert.equal(T.bond(s, 'bay', 'f0', 'me')[2], 12);
  const before = JSON.stringify(s);
  T.init(s);
  assert.equal(JSON.stringify(s), before);
});
test('三千句长对话、跨房间隔离、回忆锁定和字符上限', () => {
  const { s, f, put } = pond();
  put('f0', 'me', '记住我们在鲸湾见面');
  const r = T.room(s, 'f0');
  r.notes[0].locked = true;
  for (let i = 0; i < 3000; i++) put('f0', i % 2 ? 'f0' : 'me', '潮声回信' + i + '。'.repeat(56));
  s.log = s.log.slice(-1400);
  s.chars = 1600;
  put('f0', 'me', '还记得鲸湾吗？');
  const ctx = T.context(s, f, 'f0');
  assert.ok(ctx.阶段摘录.length);
  assert.equal(r.notes.length, 90);
  assert.equal(ctx.长期回忆[0].记录, '记住我们在鲸湾见面');
  assert.ok(r.notes.find((n) => n.locked).hits > 1);
  assert.equal(ctx.最近对话.at(-1).text, '还记得鲸湾吗？');
  assert.ok(JSON.stringify(ctx).length <= 1600);
  assert.match(P.offline(f, 'f0', s), /鲸湾见面/);
  for (const room of ['bay', 'f1'])
    assert.doesNotMatch(JSON.stringify(P.request(f, room, s)), /鲸湾|潮声回信/);
  put('f0', 'me', '\x01'.repeat(500));
  const last = T.context(s, f, 'f0');
  assert.ok(last.最近对话.length && JSON.stringify(last).length <= 1600);
});
test('纠正后不再发送原话和直接复述，暂停后不录入，重置只清本房间', () => {
  const { s, f, put } = pond();
  const a = put('f0', 'me', '记住我的猫叫小银');
  a.pin = true;
  put('f0', 'f0', P.offline(f, 'f0', s));
  const r = T.room(s, 'f0');
  T.forget(s, 'f0', a.note, { text: '我的猫叫阿福', locked: true, score: 90 });
  const data = () => JSON.stringify(T.context(s, f, 'f0'));
  assert.doesNotMatch(data(), /小银/);
  assert.match(data(), /阿福/);
  r.enabled = false;
  put('f0', 'me', '记住今天星期二');
  assert.equal(r.notes.length, 1);
  assert.doesNotMatch(data(), /阿福/);
  r.enabled = true;
  T.forget(s, 'f0', a.note);
  assert.doesNotMatch(data(), /阿福/);
  T.reset(s, 'f0');
  assert.equal(s.log.length, 3);
  assert.ok(!s.rooms.f0);
});
test('同样时长内常提的事衰减更慢，手记不被自动替换', () => {
  const { s } = pond();
  const n = T.remember(s, 'bay', '夏天的海');
  const later = n.last + 80 * 86400000;
  const w = T.weight(n, later);
  n.hits++;
  assert.ok(T.weight(n, later) > w);
  n.locked = true;
  assert.equal(T.weight(n, later), 100);
  for (let i = 1; i < 90; i++) T.remember(s, 'bay', String(i));
  assert.equal(T.remember(s, 'bay', '过量'), null);
});
test('角色卡白名单、导入后独立身份和离线模式', () => {
  const { f } = pond();
  Object.assign(f, { url: 'private-url', secret: 'private-key', provider: 'deepseek', style: '简短' });
  const raw = JSON.stringify(T.card(f));
  assert.doesNotMatch(raw, /private-|deepseek/);
  const next = T.importCard(raw);
  assert.notEqual(next.id, f.id);
  assert.equal(next.provider, 'local');
  assert.equal(next.style, '简短');
  assert.throws(() => T.importCard('{}'));
});
test('指向上一位说话者的关系与心情，群聊和私聊分别记录', () => {
  const { s, put } = pond();
  put('bay', 'f0', '谢谢你');
  put('bay', 'f1', '一起去玩吧！');
  assert.equal(T.bond(s, 'bay', 'f1', 'f0')[0], 15);
  assert.equal(T.bond(s, 'bay', 'f0', 'f1')[0], 12);
  assert.equal(T.room(s, 'bay').moods.f1, '雀跃');
  assert.equal(T.room(s, 'f1').events.length, 0);
});
test('跨午夜作息、主动次数与 Token 预留结算', () => {
  const { s, f } = pond();
  Object.assign(f, { wake: 20, rest: 4, cap: 1 });
  const h = (x) => new Date(2026, 3, 1, x);
  assert.ok(T.eligible(s, f, h(22)) && T.eligible(s, f, h(2)));
  assert.ok(!T.eligible(s, f, h(4)));
  s.usage.attempts[f.id] = 1;
  assert.ok(!T.eligible(s, f, h(22)));
  s.tokenLimit = 200;
  assert.throws(() => T.reserve(s, '长', 180));
  assert.equal(s.calls, 0);
  const held = T.reserve(s, '好', 90);
  assert.equal(s.usage.estimated, 157);
  T.settle(s, held, { total_tokens: 26 });
  assert.equal(s.usage.actual, 26);
  assert.equal(s.usage.estimated, 0);
  const second = T.reserve(s, 'Hi', 80);
  T.settle(s, second);
  assert.equal(s.usage.estimated, second);
  s.limit = s.calls;
  assert.throws(() => T.reserve(s, '', 1));
});

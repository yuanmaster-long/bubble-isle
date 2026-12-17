import test from 'node:test';
import assert from 'node:assert/strict';
import Home from './web/home.js';
import Tide from './web/tide.js';
import Pond from './web/core.js';
test('旧版迁移保留成员、群与私聊记录，二次打开不重复', () => {
  const s = Pond.start();
  s.groups = [{ id: 'bay', members: ['f0', 'f1'], name: '旧客厅' }];
  s.fish[0].name = 'DeepSeek';
  s.log.push({ id: 'priv', from: 'me', room: 'f0', text: '月光饼干', at: Date.now() });
  Tide.init(s);
  Tide.remember(s, 'f0', '月光饼干');
  Home.upgrade(s, false);
  Home.upgrade(s, false);
  assert.equal(s.fish.length, 6);
  assert.equal(s.groups.length, 2);
  assert.equal(s.log.at(-1).id, 'priv');
  assert.notEqual(s.fish[0].name, s.fish[3].name);
  assert(!JSON.stringify(Tide.context(s, s.fish[0], s.houseId)).includes('月光饼干'));
});
test('八位预设独立导入，不携带密钥或连接', () => {
  assert.equal(Home.residents.length, 8);
  assert.equal(Home.titles.length, 24);
  for (let i = 0; i < 8; i++) {
    const f = Home.resident(i, 'demo' + i);
    f.secret = 'private';
    f.provider = 'openai';
    const g = Tide.importCard(JSON.stringify(Tide.card(f)));
    assert.equal(g.pic, 6 + i);
    assert.equal(g.provider, 'local');
    assert.equal(g.secret, undefined);
    assert.ok(Home.welcome(g.pic));
    assert.ok(Home.response(g, [], true, false) || i < 3);
  }
});
test('默认客厅三位，语气和心情可区分', () => {
  const s = Home.upgrade(Pond.start(), true);
  assert.equal(s.fish.length, 3);
  assert(s.fish.every((f) => f.provider === 'local'));
  assert.equal(Home.expression('晚安'), 19);
  assert.equal(
    new Set(s.fish.map((f) => Home.response(f, [{ from: 'me', text: '下午好' }], true, false))).size,
    3,
  );
});

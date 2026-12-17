import test from 'node:test';
import assert from 'node:assert/strict';
import P from './web/core.js';
import { createPond } from './serve.mjs';
test('活跃度影响选人和等待时间，潜水与上一位说话者都跳过', () => {
  const { fish } = P.start();
  fish[2].energy = 0;
  assert.equal(
    P.choose(fish, 'f0', () => 0.99),
    fish[1],
  );
  assert.equal(
    P.choose(fish, 'f1', () => 0.99),
    fish[0],
  );
  assert.equal(
    P.choose(fish, 'me', () => 0),
    fish[0],
  );
  assert.equal(
    P.choose(fish, 'me', () => 0.99),
    fish[1],
  );
  assert(P.interval(fish[0]) > P.interval(fish[1]));
  assert.equal(P.choose([fish[2]], 'me'), null);
});
test('群之间、群私之间和不同私聊之间均隔离，第二条鱼能收到上一条发言', () => {
  const s = P.start(),
    [a, b] = s.fish;
  a.provider = 'deepseek';
  b.provider = 'openai';
  s.groups.push({ id: 'teahouse', members: ['f0', 'f1'], name: '茶馆', topic: '茶话会' });
  for (const room of ['f0', 'f1', 'bay', 'teahouse'])
    s.log.push({ from: 'me', room, text: 'message-' + room, pin: true });
  s.log.push({ from: a.id, room: 'teahouse', text: 'DeepSeek回答' });
  const json = JSON.stringify(P.request(b, 'teahouse', s));
  assert.match(json, /DeepSeek回答/);
  assert.match(json, /茶话会/);
  assert.doesNotMatch(json, /message-bay|message-f0|message-f1|薄荷/);
  const dm = JSON.stringify(P.request(a, 'f0', s));
  assert.doesNotMatch(dm, /DeepSeek回答|message-f1|message-teahouse|message-bay|茶话会/);
  assert.match(dm, /message-f0/);
  assert.equal(P.request(b, 'bay', s).store, false);
  assert.equal(P.request(a, 'bay', s).thinking.type, 'disabled');
});
test('上下文窗口最多带三十二条近期消息与三条更早的收藏，开场样本排除', () => {
  const s = P.start(),
    f = s.fish[0];
  f.provider = 'openai';
  for (let i = 0; i < 60; i++) s.log.push({ from: 'me', room: 'bay', text: 'entry-' + i, pin: i < 5 });
  const data = JSON.parse(P.request(f, 'bay', s).input);
  assert.equal(data.最近对话.length, 32);
  assert.equal(data.收藏的回忆.length, 3);
  assert.equal(data.最近对话[0].text, 'entry-28');
  assert.equal(data.收藏的回忆[0].text, 'entry-2');
});
test('解包 DeepSeek 和 OpenAI 两种响应，空响应不冒充成功', () => {
  assert.equal(P.answer('deepseek', { choices: [{ message: { content: '一' } }] }), '一');
  assert.equal(
    P.answer('openai', {
      output: [{ type: 'reasoning' }, { content: [{ type: 'output_text', text: '二' }] }],
    }),
    '二',
  );
  assert.throws(() => P.answer('openai', {}));
});
test('转发仅接受同源请求和两个固定目标，无需真实密钥', async (t) => {
  let endpoints = [];
  const server = createPond(async (url, opts) => {
    endpoints.push(url);
    assert.equal(opts.redirect, 'error');
    return new Response('{}');
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  function send(kind, origin = base) {
    return fetch(base + '/reply/' + kind, {
      method: 'POST',
      headers: { origin, Authorization: 'Bearer fake-example' },
      body: JSON.stringify({ model: 'demo' }),
    });
  }
  assert.equal((await send('openai', 'https://example.org')).status, 403);
  assert.equal((await send('other')).status, 403);
  assert.equal((await send('openai')).status, 200);
  assert.equal((await send('deepseek')).status, 200);
  assert.deepEqual(endpoints, [
    'https://api.openai.com/v1/responses',
    'https://api.deepseek.com/chat/completions',
  ]);
});

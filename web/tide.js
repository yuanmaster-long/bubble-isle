'use strict';
// Portable state engine. All persisted associations and memories are scoped to a single room.
const Tide = (() => {
  const DAY = 86400000;
  const clamp = (x, a = 0, b = 100) => Math.min(b, Math.max(a, Math.round(Number(x) || 0)));
  const clip = (s, n) =>
    Array.from(typeof s === 'string' ? s.trim() : '')
      .slice(0, n)
      .join('');
  const code = () =>
    globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
  const defaults = {
    style: '',
    likes: '',
    length: 60,
    reach: 45,
    rest: 23,
    wake: 8,
    cap: 5,
    retention: 60,
    delay: 10,
  };
  const axes = ['亲近', '信任', '熟悉', '默契'];
  function traits(x = {}) {
    const v = { ...defaults, ...x };
    return {
      style: clip(v.style, 120),
      likes: clip(v.likes, 120),
      length: clamp(v.length, 15, 180),
      reach: clamp(v.reach),
      rest: clamp(v.rest, 0, 23),
      wake: clamp(v.wake, 0, 23),
      cap: clamp(v.cap, 0, 30),
      retention: clamp(v.retention, 7, 365),
      delay: clamp(v.delay, 1, 180),
    };
  }
  function card(f) {
    return {
      format: 'bubble-isle/persona@1',
      name: clip(f.name, 10),
      pic: clamp(f.pic, 0, 13),
      energy: clamp(f.energy),
      persona: clip(f.persona, 600),
      ...traits(f),
    };
  }
  function importCard(raw) {
    if (raw.length > 8000) throw Error('角色卡超过 8,000 字符');
    let obj;
    try {
      obj = JSON.parse(raw);
    } catch {
      throw Error('请粘贴完整的角色卡 JSON');
    }
    if (obj?.format !== 'bubble-isle/persona@1' || !clip(obj.name, 10))
      throw Error('无法识别这份同檐角色卡');
    return { ...card(obj), id: code(), provider: 'local', model: '', url: '', xp: 0 };
  }
  function init(s) {
    s.rooms ??= {};
    s.chars ??= 5400;
    s.tokenLimit ??= 50000;
    s.usage ??= { actual: 0, estimated: 0, attempts: {} };
    for (const f of s.fish) Object.assign(f, traits(f));
    if (!s.v2) {
      for (const m of s.log) if (!m.example) record(s, m, true);
      s.v2 = 2;
    }
    return s;
  }
  function room(s, id) {
    s.rooms ??= {};
    return (s.rooms[id] ??= { notes: [], bonds: {}, batch: [], events: [], moods: {}, enabled: true });
  }
  function reset(s, id) {
    delete s.rooms[id];
    s.log = s.log.filter((m) => m.room !== id);
    for (const f of s.fish)
      s.stats[f.id] = (s.stats[f.id] || []).filter((mark) => s.log.some((m) => m.id === mark.mid));
  }
  function remember(s, id, text, opt = {}) {
    const r = room(s, id);
    text = clip(text, 200);
    if (!text) return null;
    const at = opt.at || Date.now(),
      kind = opt.kind || '手记';
    let n = r.notes.find((x) => x.text === text && x.kind === kind && x.author === opt.author);
    if (n) {
      n.hits++;
      n.last = at;
      n.source = opt.source || n.source;
      return n;
    }
    if (r.notes.length >= 90) {
      const victims = r.notes
        .filter((x) => !x.locked && x.kind !== '手记' && !x.edited)
        .sort((a, b) => weight(a, at) - weight(b, at));
      if (!victims.length) return null;
      forget(s, id, victims[0].id);
    }
    n = {
      id: code(),
      kind,
      text,
      score: clamp(opt.score ?? 70),
      at,
      last: at,
      hits: 1,
      locked: !!opt.locked,
      source: opt.source,
      author: opt.author,
    };
    r.notes.unshift(n);
    return n;
  }
  function forget(s, id, nid, change) {
    const r = room(s, id),
      n = r.notes.find((n) => n.id === nid);
    if (!n) return;
    for (const m of s.log)
      if (m.room === id && m.note === nid) {
        m.omit = true;
        m.pin = false;
        if (r.previous?.id === m.id) r.previous.text = '';
      }
    if (change) {
      n.text = clip(change.text, 200);
      n.score = clamp(change.score);
      n.locked = !!change.locked;
      n.edited = true;
      n.last = Date.now();
    } else r.notes = r.notes.filter((o) => o !== n);
  }
  function weight(n, now = Date.now(), life = 60) {
    if (n.locked) return 100;
    const age = Math.max(0, now - n.last) / DAY;
    return Math.round(n.score * Math.exp(-age / (life * (0.4 + n.score / 100) * (1 + Math.log2(n.hits)))));
  }
  function terms(text) {
    const hit = new Set();
    for (const item of text.toLowerCase().match(/[a-z0-9]{2,}|[一-鿿]+/g) || []) {
      if (/^[a-z0-9]/.test(item)) hit.add(item);
      else for (let i = 1; i < item.length; i++) hit.add(item.slice(i - 1, i + 1));
    }
    return hit;
  }
  function rank(s, id, query, life = 60, now = Date.now()) {
    const r = room(s, id);
    if (!r.enabled) return [];
    const q = terms(query);
    return r.notes
      .map((n) => {
        let common = 0;
        for (const word of terms(n.text)) if (q.has(word)) common++;
        return { n, common, value: weight(n, now, life) + common * 45 + (n.locked ? 100 : 0) };
      })
      .filter((v) => v.value >= 8)
      .sort((a, b) => b.value - a.value || b.n.last - a.n.last);
  }
  function bond(s, id, who, to) {
    const r = room(s, id);
    return ((r.bonds[who] ??= {})[to] ??= [12, 15, 0, 5]);
  }
  function event(r, who, to, text, at) {
    r.events.unshift({ who, to, text, at });
    r.events.length = Math.min(40, r.events.length);
  }
  function excerpt(n) {
    const line = n.text.replace(/^请?(?:记住|记一下)[，,:：\s]*/, '') || n.text;
    return clip(line, 100);
  }
  function record(s, m, legacy = false) {
    if (m.example) return;
    const r = room(s, m.room);
    if (r.enabled) {
      const fact =
        m.from === 'me' &&
        !/[?？]$/.test(m.text.trim()) &&
        /^(?:请?记住|请?记一下|我(?:最|不|很)?(?:喜欢|讨厌|叫|的生日|的名字|习惯|希望)|以后叫我|我们约好|别忘了)/.test(
          m.text,
        );
      if (fact && !legacy) {
        const n = remember(s, m.room, m.text, {
          at: m.at,
          score: 85,
          kind: '约定与偏好',
          author: 'me',
          source: m.id,
        });
        if (n) m.note = n.id;
      }
      if (!legacy && !fact && m.from === 'me') {
        const match = rank(s, m.room, m.text, 60, m.at).find(
          (v) =>
            (v.common >= 2 || (v.common >= 1 && /记得|还记|上次|以前/.test(m.text))) &&
            v.n.kind !== '阶段摘录',
        );
        if (match) {
          match.n.hits++;
          match.n.last = m.at;
        }
      }
      if (m.from !== 'me') {
        const quoted = r.notes.find(
          (n) =>
            n.kind !== '阶段摘录' &&
            (m.text.includes('「' + excerpt(n) + '」') ||
              (n.text.length >= 4 && m.text.includes(n.text.slice(0, 100)))),
        );
        if (quoted) m.note = quoted.id;
      }
      // Extractive, provider-free digest. Keep identifiers until the batch closes.
      r.batch.push(m.id);
      if (r.batch.length >= 12) {
        const ids = new Set(r.batch);
        r.batch = [];
        const batch = s.log.filter(
          (x) => x.room === m.room && ids.has(x.id) && !x.omit && !x.note && !x.example,
        );
        const users = batch.filter((x) => x.from === 'me'),
          last = batch.filter((x) => x.from !== 'me').at(-1);
        const parts = [...new Set([users[0], users.at(-1), last].filter(Boolean))].map(
          (x) =>
            (x.from === 'me' ? '屋主' : s.fish.find((f) => f.id === x.from)?.name || '伙伴') +
            '「' +
            clip(x.text, 45) +
            '」',
        );
        if (parts.length) remember(s, m.room, parts.join(' · '), { at: m.at, kind: '阶段摘录', score: 42 });
      }
    }
    const prev = r.previous;
    if (m.from !== 'me') {
      const f = s.fish.find((v) => v.id === m.from);
      const mood = /开心|哈哈|太棒|庆祝|好耶|！/.test(m.text)
        ? '雀跃'
        : /睡|困|晚安/.test(m.text)
          ? '困倦'
          : /陪|慢慢|别怕|没关系/.test(m.text)
            ? '温柔'
            : '自在';
      r.moods[m.from] = mood;
      if (prev && prev.from !== m.from && f) {
        const b = bond(s, m.room, m.from, prev.from),
          before = b[2];
        b[0] = clamp(b[0] + (/谢谢|喜欢|开心|好棒/.test(prev.text) ? 3 : 1));
        b[1] = clamp(b[1] + (/答应|约好|信任|谢谢/.test(prev.text) ? 2 : before % 10 === 0 ? 1 : 0));
        b[2] = clamp(b[2] + 2);
        b[3] = clamp(b[3] + (/一起|我们|好呀|同意/.test(prev.text + m.text) ? 3 : 1));
        if (before === 0 || [10, 30, 60, 90].some((x) => before < x && b[2] >= x))
          event(r, m.from, prev.from, before ? '熟悉度达到 ' + b[2] : '第一次接话', m.at);
      }
    }
    r.previous = { from: m.from, text: clip(m.text, 100), id: m.id };
  }
  function context(s, f, id) {
    const r = room(s, id),
      mem = r.enabled;
    const who = (x) =>
      x === 'me' ? '屋主(' + s.voice + ')' : s.fish.find((z) => z.id === x)?.name || '伙伴';
    const list = s.log.filter((m) => m.room === id && !m.example && !m.omit),
      group = s.groups.find((g) => g.id === id);
    const people = ['me', ...(group?.members || [])].filter((x) => x !== f.id);
    const ctx = {
      下一位: f.name,
      心情: r.moods[f.id] || '自在',
      关系: people.map((y) => [who(y), ...bond(s, id, f.id, y)]),
      长期回忆: [],
      阶段摘录: [],
      收藏的回忆: [],
      最近对话: [],
    };
    const max = clamp(s.chars || 5400, 1600, 12000);
    const add = (key, item, front = false, budget = max) => {
      const a = ctx[key];
      a[front ? 'unshift' : 'push'](item);
      if (JSON.stringify(ctx).length <= budget) return true;
      a[front ? 'shift' : 'pop']();
      return false;
    };
    const msg = (m) => ({ speaker: who(m.from), text: clip(m.text, 500) });
    const query = list
      .slice(-4)
      .map((m) => m.text)
      .join(' ');
    let k = list.length;
    if (k) {
      const latest = msg(list[--k]);
      while (!add('最近对话', latest, true) && latest.text.length)
        latest.text = clip(latest.text, Math.floor(Array.from(latest.text).length * 0.8));
    }
    if (mem) {
      const ranked = rank(s, id, query, f.retention);
      for (const { n } of ranked) {
        if (n.kind === '阶段摘录' || ctx.长期回忆.length >= 6) continue;
        if (n.source === list.at(-1)?.id && !n.edited) continue;
        add('长期回忆', { 记录: n.text, 核心: n.locked }, false, max * 0.7);
      }
      for (const m of list
        .slice(0, -4)
        .filter((m) => m.pin)
        .slice(-3))
        add('收藏的回忆', msg(m), false, max * 0.8);
      for (const { n } of ranked.filter((t) => t.n.kind === '阶段摘录').slice(0, 2))
        add('阶段摘录', n.text, false, max * 0.85);
    }
    while (k && ctx.最近对话.length < 32) {
      const m = list[--k];
      if (mem && m.pin && ctx.收藏的回忆.some((v) => v.text === msg(m).text && v.speaker === who(m.from)))
        continue;
      if (!add('最近对话', msg(m), true)) break;
    }
    return ctx;
  }
  function awake(f, now = new Date()) {
    const h = now.getHours();
    return f.wake === f.rest || (f.wake < f.rest ? h >= f.wake && h < f.rest : h >= f.wake || h < f.rest);
  }
  function eligible(s, f, now = new Date()) {
    return f.energy > 0 && f.reach > 0 && awake(f, now) && (s.usage.attempts[f.id] || 0) < f.cap;
  }
  function reserve(s, payload, cap) {
    if (s.calls >= s.limit) throw Error('今日请求次数已达上限。');
    const cost = new TextEncoder().encode(payload).length + cap + 64;
    if (s.usage.actual + s.usage.estimated + cost > s.tokenLimit)
      throw Error('本机 Token 预算不足，请在应用设置中检查。');
    s.calls++;
    s.usage.estimated += cost;
    return cost;
  }
  function settle(s, cost, usage) {
    const count = usage?.total_tokens;
    if (Number.isSafeInteger(count) && count > 0) {
      s.usage.estimated = Math.max(0, s.usage.estimated - cost);
      s.usage.actual += count;
    }
  }
  return {
    excerpt,
    init,
    room,
    reset,
    remember,
    forget,
    weight,
    rank,
    context,
    record,
    bond,
    event,
    axes,
    traits,
    card,
    importCard,
    awake,
    eligible,
    reserve,
    settle,
    clip,
  };
})();
if (typeof module !== 'undefined') module.exports = Tide;

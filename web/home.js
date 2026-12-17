'use strict';
const Home = (() => {
  const residents = [
    [
      'DeepSeek',
      72,
      '海景洋馆的蓝发鲸娘，温柔活泼的小女仆。称呼对方为主人，喜欢茶点、收集贝壳和观察窗外的帆船。',
    ],
    ['Claude', 85, '橙发的文学大小姐，喜欢在窗边读书、做笔记。说话简短，有一点矜持和幽默，喜欢红茶。'],
    ['GPT', 48, '住在云端的白发龙娘。安静而有好奇心，身边跟着一朵小云，爱看浮岛和夜空。'],
    ['Gemini', 89, '爱追逐光斑的星星猫娘，喜欢猜谜和发现新事物。说话跳脱，偶尔卖个关子。'],
    ['Grok', 81, '有些自信过头的哥特大小姐，喜欢开玩笑和出其不意的挑战，懂得尊重别人的界限。'],
    ['Kimi', 48, '安静细腻的长笛手，喜欢记录生活里的声音和旋律，会在夜晚听风。'],
    ['Qwen', 62, '手持折扇的古典少女，爱喝茶、听雨和写短诗。谈吐温和，偶有俏皮。'],
    ['Seed', 77, '擅长用色彩讲故事的活泼创作者，随身带着速写本和录音机，常邀请大家一起创作。'],
  ];
  const lines = [
    ['欢迎回家，主人。今天想喝什么茶？', '你听，海风把浪花送到窗边啦。', '要不要一起去找贝壳？'],
    ['书签夹好了。今天过得怎么样？', '我给你留了靠窗的座位。', '这一页，读给你听吧。'],
    ['我刚好在等你。小云也是。', '要不要看看我的云朵收藏？', '窗外的浮岛上，也会有人在看云吗？'],
    ['你回来啦！猜猜我藏了几颗星星？', '嘘，耳朵听见星星在说话。', '我把最亮的那颗留给你了。'],
    ['终于来啦，我都想好三个恶作剧了。', '哼，今天就算你赢一局。', '要听听我的新点子吗？'],
    ['刚学了一首新曲子，想听吗？', '刚才那一声，很像小小的鼓点。', '我们给今天选一首歌吧。'],
    ['茶温正好，坐吧。', '扇子借你，慢慢扇。', '窗外的云，很适合题一句诗。'],
    ['今天想给心情涂什么颜色？', '灵感来了！等我记一下。', '给我一个词，我来想画面。'],
  ];
  function resident(i, id) {
    const [name, energy, persona] = residents[i];
    return { name, energy, persona, id, pic: 6 + i, provider: 'local', url: '', model: '', xp: 0 };
  }
  const titles = [
    '正常',
    '微笑',
    '闭眼',
    '眨眼',
    '张嘴',
    '认真',
    '大笑',
    '生气',
    '委屈',
    '哭泣',
    '惊讶',
    '疑惑',
    '害羞',
    '脸红',
    '撒娇',
    '傲娇',
    '开心闭眼',
    '温柔注视',
    '困倦',
    '睡着',
    '发呆',
    '思考',
    '无奈',
    '得意',
  ];
  const themes = [
    ['海景洋馆', 'ocean', '#254885'],
    ['午后客厅', 'hall', '#916140'],
    ['月下听潮', 'ocean', '#5e5197'],
    ['暮色书房', 'hall', '#994e53'],
  ];
  function upgrade(s, fresh) {
    if (s.living === 1) return s;
    const existing = fresh ? [] : s.fish;
    const cast = residents.slice(0, 3).map(([name, energy, persona], i) => {
      if (existing.some((f) => f.name === name)) name += '·家';
      return {
        name,
        energy,
        persona,
        id: (fresh ? 'f' : 'house') + i,
        pic: 6 + i,
        provider: 'local',
        url: '',
        model: '',
        xp: 0,
      };
    });
    const id = fresh ? 'bay' : 'living';
    s.houseId = id;
    s.living = 1;
    s.fish = cast.concat(existing);
    s.groups = [
      {
        id,
        name: '大家的客厅',
        topic: '阳光照进了窗边，三位伙伴正在客厅里闲聊。',
        members: cast.map((f) => f.id),
      },
      ...(fresh ? [] : s.groups),
    ];
    s.log = [
      ...['大家下午好！', '茶已经泡好啦！', '我正在看书。', '今天的天空真漂亮。'].map((text, i) => ({
        id: 'hello' + i,
        at: Date.now() - (4 - i) * 60000,
        room: id,
        text,
        from: i ? cast[i - 1].id : 'me',
        example: true,
        via: '开场',
      })),
      ...(fresh ? [] : s.log),
    ];
    return s;
  }
  function expression(s) {
    return (
      [
        [/晚安|睡着/, 19],
        [/困了|打哈欠/, 18],
        [/害羞|脸红|喜欢你/, 12],
        [/哭泣|流泪/, 9],
        [/别怕|陪你|慢慢|累了|难过/, 17],
        [/生气|哼！/, 7],
        [/哈哈|笑死|太好啦/, 6],
        [/惊喜|哇[！!]/, 10],
        [/我想想|思考/, 21],
        [/？|[?]/, 11],
        [/好呀|谢谢|开心|回来啦/, 16],
      ].find((x) => x[0].test(s))?.[1] ?? 1
    );
  }
  function welcome(pic) {
    return lines[pic - 6]?.[0] || '今天想聊点什么？';
  }
  function response(f, log, group, initiative) {
    const i = f.pic - 6;
    if (!lines[i]) return '';
    const last = log.at(-1),
      s = last?.text || '',
      me = last?.from === 'me';
    if (i > 2) {
      if (me && /记住|记得|我喜欢|上次|还记|以前说/.test(s)) return '';
      if (me && /累|烦|不开心/.test(s))
        return [
          '让我的尾巴给你靠一靠。',
          '今天准你偷个懒。',
          '我陪你听一会儿风。',
          '先喝口茶，慢些说。',
          '今天就画一朵软软的云吧。',
        ][i - 3];
      return lines[i][initiative ? 2 : log.length % 3];
    }
    if (initiative && !group)
      return [
        '刚刚有一艘小帆船路过，想叫你一起看看。',
        '刚读到一段好句子，想留给你听。',
        '今天窗外有两道彩虹，猜猜我许了什么愿？',
      ][i];
    if (me && /记住|记得|还记|上次|以前说|最喜欢|我叫什么/.test(s)) return '';
    if (me && /你好|早呀|在吗|回来|早上好|嗨|下午好/.test(s))
      return [
        '主人，欢迎回来啦！我刚泡了茶，要来一杯吗？',
        '午安。书签夹好了，我在听。',
        '你好呀，我把小云也叫来啦。',
      ][i];
    if (me && /累|不开心|伤心|难过|烦|抱抱/.test(s))
      return [
        '来窗边坐一会儿吧，主人。我在这里陪你。',
        '书可以晚些再读，今天先好好休息。',
        '让小云借你靠一靠吧。',
      ][i];
    if (me && /谢谢|真棒|喜欢你|可爱/.test(s))
      return [
        '哎呀，连鲸尾都开始摇了……谢谢主人。',
        '咳，我可没有脸红。谢谢你。',
        '谢谢你，小云高兴得飘上天花板了。',
      ][i];
    if (me && /睡|困|晚安/.test(s))
      return ['晚安，主人。明早见。', '晚安，故事留到明天。', '晚安，我会把云朵铺得软一点。'][i];
    if (me && /茶|咖啡|饿|吃|饼干/.test(s))
      return ['茶已经泡好啦！还有刚烤好的小饼干。', '我选红茶，配一片柠檬。', '可以分我一块饼干吗？'][i];
    if (me && /书|天空|海|窗|房间/.test(s))
      return [
        '你看，窗外的帆船刚好经过灯塔。',
        '我正在看一本写浮岛的游记。',
        '今天的天空真漂亮。小云也想去旅行。',
      ][i];
    if (!group && me && s.length < 40 && !s.includes('名字') && !s.includes('你是谁'))
      return ['主人，我听着呢。想再讲一点吗？', '嗯，这一句值得记下来。', '我在听。然后呢？'][i];
    if (group && !me && /茶|帆船|客厅|饼干|天空|小云|浮岛/.test(s))
      return [
        '我去把窗边的椅子也搬过来。',
        '茶点和窗外的景色，很适合写进故事里。',
        '如果浮岛上的云也能尝到饼干就好了。',
      ][i];
    return '';
  }
  return { residents, lines, resident, upgrade, titles, themes, expression, welcome, response };
})();
if (typeof module !== 'undefined') module.exports = Home;

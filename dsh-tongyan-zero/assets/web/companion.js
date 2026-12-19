/*
 * Floating Zero companion for DSH (loaded inside companion.html's iframe).
 * Mounts the original Web/zero.js half-body animation and adds a small bubble.
 * Task awareness is opt-in (?aware=1): it only reads metadata
 * (session id / turn / running|completed / timestamp) from /tongyan/api/task-state.
 */
(function () {
  'use strict'

  var img = document.getElementById('zeroImg')
  var figure = document.getElementById('figure')
  var bubble = document.getElementById('bubble')
  var whale = window.WhaleZero

  if (whale && img && figure) whale.mount(figure, img)

  function act(name, arg) {
    try { if (whale && whale.act) whale.act(name, arg) } catch (_) {}
  }

  var hideTimer = 0
  function say(text, ms) {
    if (!bubble || !text) return
    bubble.textContent = text
    bubble.classList.add('show')
    if (hideTimer) clearTimeout(hideTimer)
    hideTimer = setTimeout(function () { bubble.classList.remove('show') }, ms || 6000)
    act('talk', Math.min(4, Math.max(1, text.length / 12)))
  }

  var aware = false
  try { aware = new URLSearchParams(location.search).get('aware') === '1' } catch (_) {}

  var DONE_LINES = [
    '收工啦，辛苦了。',
    '那件事做完了，我看见了。',
    '做完啦。歇一会儿吧。',
    '刚才那个任务收尾了。',
    '忙完了？我还在这儿呢。',
  ]
  var RUNNING_LINES = [
    '还在忙呢，慢慢来。',
    '我在这儿陪你一会儿。',
    '有件事正在跑，我不吵你。',
  ]

  var running = 0
  var seen = null
  var lastSnap = null

  function keyOf(c) { return String(c.sessionId) + '#' + String(c.turn) + '@' + String(c.at) }

  function applySnapshot(data) {
    if (!data || !data.ok) return
    var items = Array.isArray(data.items) ? data.items : []
    var list = Array.isArray(data.completions) ? data.completions : []
    var nowRunning = 0
    for (var i = 0; i < items.length; i++) if (items[i] && items[i].status === 'running') nowRunning++
    running = nowRunning

    if (seen === null) {
      seen = new Set()
      for (var j = 0; j < list.length; j++) seen.add(keyOf(list[j]))
    } else {
      for (var k = 0; k < list.length; k++) {
        var c = list[k]
        if (!c) continue
        var key = keyOf(c)
        if (seen.has(key)) continue
        seen.add(key)
        if (typeof c.at === 'number' && c.at > (lastSnap ? lastSnap.now : 0)) {
          say(DONE_LINES[Math.floor(Math.random() * DONE_LINES.length)], 7000)
        }
      }
    }
    lastSnap = data
  }

  function poll() {
    if (!aware) return
    fetch('/tongyan/api/task-state', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null })
      .then(function (data) { if (data) applySnapshot(data) })
      .catch(function () {})
  }

  if (aware) {
    poll()
    setInterval(function () { if (!document.hidden) poll() }, 6000)
    document.addEventListener('visibilitychange', function () { if (!document.hidden) poll() })
  }

  if (figure) {
    figure.addEventListener('pointerdown', function (e) {
      act('pet')
      if (e.button !== 0) return
      if (aware) {
        if (running > 0) say(RUNNING_LINES[Math.floor(Math.random() * RUNNING_LINES.length)], 4000)
        else say('现在没在忙。我在呢。', 3000)
      } else {
        say('嗯？我在这儿。', 2600)
      }
    })
  }

  /* ---- background themes: four code-drawn SVGs under zero-bg/ ---- */
  var THEMES = [
    { id: 'white', label: '白色', swatch: '#f7fbff' },
    { id: 'black', label: '黑色', swatch: '#0b0d11' },
    { id: 'tech-black', label: '高科技黑', swatch: 'linear-gradient(135deg, #02101c, #0a9bd0)' },
    { id: 'blue', label: '蓝色', swatch: '#1a66d8' },
  ]
  var THEME_KEY = 'tongyan.zero.theme'
  var themeBar = document.getElementById('themeBar')

  function applyTheme(id) {
    if (!id) return
    document.documentElement.setAttribute('data-theme', id)
    if (themeBar) {
      var btns = themeBar.querySelectorAll('button')
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-theme') === id ? 'true' : 'false')
      }
    }
  }

  function isTheme(id) { return THEMES.some(function (t) { return t.id === id }) }

  function initThemes() {
    var current = 'tech-black'
    try {
      var wanted = new URLSearchParams(location.search).get('theme')
      if (wanted && isTheme(wanted)) current = wanted
      else {
        var saved = localStorage.getItem(THEME_KEY)
        if (saved && isTheme(saved)) current = saved
      }
    } catch (_) {}
    if (themeBar) {
      THEMES.forEach(function (t) {
        var b = document.createElement('button')
        b.type = 'button'
        b.title = '背景：' + t.label
        b.setAttribute('aria-label', '背景：' + t.label)
        b.setAttribute('data-theme', t.id)
        b.style.background = t.swatch
        b.addEventListener('click', function () {
          try { localStorage.setItem(THEME_KEY, t.id) } catch (_) {}
          applyTheme(t.id)
        })
        themeBar.appendChild(b)
      })
    }
    applyTheme(current)
  }
  initThemes()

  setTimeout(function () { say('我在呢。', 2600) }, 700)
})()

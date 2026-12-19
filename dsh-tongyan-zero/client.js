/*
 * dsh-tongyan-zero client half: a right-sidebar tab running the 同檐 · 零号
 * half-body animation (the original web/zero.js + zero.png) with four
 * code-drawn backgrounds, and a one-click 「零号」 button in the composer row.
 * No Tongyan app, no chat, no storage.
 */
window.__ModuleLoader__.load({
  id: 'dsh-tongyan-zero',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const PANEL_ID = 'dsh-tongyan-zero'
    const KIND = 'tongyan-zero'

    /* ------------------------------------------------ right sidebar tab body */

    function RightPane() {
      return h('div', {
        style: { position: 'relative', display: 'flex', height: '100%', minHeight: 0, width: '100%' },
      },
        h('iframe', {
          src: '/tongyan-zero/companion.html',
          title: '同檐 · 零号',
          allowTransparency: 'true',
          style: {
            flex: '1 1 auto', width: '100%', height: '100%', minHeight: '360px',
            border: '0', display: 'block', background: 'transparent',
          },
        }),
      )
    }

    /* ------------------------------------------------------------- apply */

    function apply(ctx) {
      const borderL2 = 'var(--dsw-alias-border-l2, rgba(127,127,127,.35))'
      const labelSecondary = 'var(--dsw-alias-label-secondary, #9aa0a6)'

      const OpenZeroButton = () => h('button', {
        type: 'button',
        title: '打开同檐 · 零号',
        'aria-label': '打开同檐 · 零号',
        'data-dsh-tongyan-zero-open': '',
        onClick: () => { try { ctx.sidebarRight.openTab(KIND) } catch (e) {} },
        style: {
          display: 'inline-flex', alignItems: 'center', gap: '4px',
          height: '24px', padding: '0 9px', borderRadius: '999px',
          border: '1px solid ' + borderL2, background: 'transparent',
          color: labelSecondary, cursor: 'pointer', font: 'inherit',
          fontSize: '12px', lineHeight: '18px', whiteSpace: 'nowrap',
        },
      }, '零号')

      ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
        name: 'conversation.input.left', id: 'dsh-tongyan-zero-open', order: 40,
        label: '同檐 · 零号',
      }, OpenZeroButton))

      ctx.effect(() => ctx.sidebarRightTabs.register({
        id: PANEL_ID,
        kind: KIND,
        priority: 'extension',
        title: () => '同檐 · 零号',
        guide: [{
          id: KIND,
          order: 60,
          title: () => '同檐 · 零号',
          description: () => '同檐里那个会眨眼、会晃的零号，只放动画',
        }],
      }), 'dsh-tongyan-zero: right sidebar tab type')

      ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab', key: PANEL_ID,
      }, RightPane))
    }

    return {
      name: 'dsh-tongyan-zero',
      inject: ['slots', 'sidebarRightTabs', 'sidebarRight'],
      apply,
    }
  },
})

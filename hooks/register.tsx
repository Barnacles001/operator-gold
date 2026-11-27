import { atom, read, update } from 'claude-code'
import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SILK_MOVING, SILK_STILL } from './scene'

// Black and gold silk: the lines wave while a turn runs, and rest when idle.
const busy = atom({ plugin: 'operator-gold', key: 'busy' } as const, false)

const { theme, problems } = makeColors({
  label: 'Operator Gold',
  only: 'dark',
  roles: { accent: '#d4a64a', danger: '#e0604f', success: '#7fb069', warning: '#e8a33d', pro: '#b48ee0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0a0a0c',
        'surface-1': '#131210',
        'surface-2': '#1a1814',
        'surface-3': '#211e18',
        'text-primary': '#f6f0e2',
        'text-secondary': '#d6cbb4',
        'text-muted': '#a99c84',
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'operator-silk', glass: { blur: 20, tint: '#0a0a0c', opacity: 0.55 } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await update($, busy, () => false)
    const set = await $.theme.set(LOOK)

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    return next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      await update($, busy, () => true)
    }

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      await update($, busy, () => false)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const isBusy = await read($, busy)

    return <Svg source={isBusy ? SILK_MOVING : SILK_STILL} alt="Gold silk lines on black" />
  })
}

import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/vue'
import { Motion } from '@/components'
import { nextTick } from 'vue'
import { PanSession } from '@/features/gestures/pan/PanSession'
import { nextFrame, nextFrames, pointerDown, pointerMove, pointerUp, pointerUpOn } from '@/features/gestures/__tests__/utils'

function makePointerEvent(
  type: string,
  { pointerId, pointerType = 'mouse', pageX = 0, pageY = 0 }: { pointerId?: number, pointerType?: string, pageX?: number, pageY?: number } = {},
) {
  return new (window as any).PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    isPrimary: true,
    button: 0,
    pointerId,
    pointerType,
    clientX: pageX,
    clientY: pageY,
  }) as PointerEvent
}

function sendPointer(
  target: EventTarget,
  type: string,
  pointerId: number,
  pageX: number,
  pointerType = 'mouse',
) {
  const event = makePointerEvent(type, { pointerId, pointerType, pageX, pageY: 100 })
  target.dispatchEvent(event)
  return event
}

afterEach(() => {
  // End any session a failing assertion left stranded so it can't hold the
  // global drag lock into the next test.
  pointerUp(0, 0)
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 })
})

describe('pan session reliability (upstream sync)', () => {
  it('ends the gesture when a descendant stopPropagations pointerup (#2794)', async () => {
    const wrapper = render(Motion, {
      props: { drag: true, dragMomentum: false },
      attrs: { 'data-testid': 'box' },
    })
    await nextTick()
    const box = wrapper.getByTestId('box')

    pointerDown(box, 0, 0)
    pointerMove(100, 0)
    await nextFrames(2)
    expect(box.style.transform).toContain('100px')

    // A descendant handler swallowing pointerup must not strand the session.
    box.addEventListener('pointerup', e => e.stopPropagation())
    pointerUpOn(box, 100, 0)

    pointerMove(150, 0)
    await nextFrames(2)
    expect(box.style.transform).toContain('100px')
  })

  it('flushes a pending pointermove before pointerup', async () => {
    const points: number[] = []
    const wrapper = render(Motion, {
      props: {
        drag: true,
        dragMomentum: false,
        onDrag: (_e: PointerEvent, info: { point: { x: number } }) => points.push(info.point.x),
      },
      attrs: { 'data-testid': 'box' },
    })
    await nextTick()
    const box = wrapper.getByTestId('box')

    pointerDown(box, 0, 0)
    pointerMove(50, 0)
    await nextFrames(2)
    expect(points.at(-1)).toBe(50)

    // Browsers flush coalesced moves right before pointerup; no frame runs
    // between the last move and the up.
    pointerMove(100, 0)
    pointerUp(100, 0)
    await nextFrames(2)

    expect(points.at(-1)).toBe(100)
  })

  it('settles window scroll before storing the next pointer point', async () => {
    const points: number[] = []
    const wrapper = render(Motion, {
      props: {
        drag: true,
        dragMomentum: false,
        onDrag: (_e: PointerEvent, info: { point: { y: number } }) => points.push(info.point.y),
      },
      attrs: { 'data-testid': 'box' },
    })
    await nextTick()
    const box = wrapper.getByTestId('box')

    pointerDown(box, 0, 0)
    pointerMove(0, 10)
    await nextFrames(2)

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 100 })
    pointerMove(0, 120)
    await nextFrames(2)
    expect(points.at(-1)).toBe(120)

    window.dispatchEvent(new Event('scroll'))
    await nextFrames(2)

    expect(points.at(-1)).toBe(120)
  })

  it('measures flick velocity from the flick, not the pointer-down point', async () => {
    let endVelocityX = 0
    const wrapper = render(Motion, {
      props: {
        drag: true,
        dragMomentum: false,
        onDragEnd: (_e: PointerEvent, info: { velocity: { x: number } }) => {
          endVelocityX = info.velocity.x
        },
      },
      attrs: { 'data-testid': 'box' },
    })
    await nextTick()
    const box = wrapper.getByTestId('box')

    // Press, hold still well past the 100ms velocity window, then flick.
    pointerDown(box, 0, 0)
    await new Promise(resolve => setTimeout(resolve, 300))
    pointerMove(50, 0)
    await nextFrame()
    pointerMove(100, 0)
    await nextFrame()
    pointerUp(100, 0)
    await nextFrames(2)

    // Flick of 50px in one frame (~16ms) ≈ 3000 px/s; diluted by the hold
    // it would read ≈ 100px / 300ms ≈ 300 px/s.
    expect(endVelocityX).toBeGreaterThan(1500)
  })
})

describe('pan session pointer ownership (#4156)', () => {
  it('only ends on the release of the pointer that started it', async () => {
    const moves: number[] = []
    const ends: Array<[number, number]> = []
    const down = makePointerEvent('pointerdown', { pointerId: 2, pointerType: 'touch', pageX: 100, pageY: 100 })
    const session = new PanSession(down, {
      onMove: (_, { offset }) => moves.push(offset.x),
      onEnd: (event, { offset }) => ends.push([(event as PointerEvent).pointerId, offset.x]),
    })

    sendPointer(window, 'pointermove', 2, 135, 'touch')
    await nextFrame()

    sendPointer(window, 'pointerdown', 1, 320)
    sendPointer(window, 'pointermove', 1, 330)
    sendPointer(window, 'pointerup', 1, 320)
    await nextFrame()

    expect(ends).toEqual([])
    expect(moves.at(-1)).toBe(35)

    sendPointer(window, 'pointerup', 2, 135, 'touch')
    expect(ends).toEqual([[2, 35]])
    session.end()
  })

  it('ends on any release when the starting event has no pointerId', () => {
    const down = new Event('pointerdown') as PointerEvent
    Object.assign(down, { isPrimary: true, button: 0, pageX: 100, pageY: 100 })

    let sessionEnds = 0
    const session = new PanSession(down, {
      onSessionEnd: () => sessionEnds++,
    })

    sendPointer(window, 'pointermove', 1, 120)
    sendPointer(window, 'pointerup', 1, 120)

    expect(sessionEnds).toBe(1)
    session.end()
  })

  it('a press by a second pointer ends the first pointer drag', async () => {
    const onDragEnd = vi.fn()
    const wrapper = render(Motion, {
      props: { drag: true, dragMomentum: false, onDragEnd },
      attrs: { 'data-testid': 'box' },
    })
    await nextTick()
    const box = wrapper.getByTestId('box')

    sendPointer(box, 'pointerdown', 2, 0, 'touch')
    sendPointer(window, 'pointermove', 2, 30, 'touch')
    await nextFrames(2)
    expect(box.style.transform).toContain('30px')

    sendPointer(box, 'pointerdown', 1, 100)
    await nextFrames(2)
    expect(onDragEnd).toHaveBeenCalledTimes(1)

    sendPointer(window, 'pointermove', 2, 60, 'touch')
    await nextFrames(2)
    expect(box.style.transform).toContain('30px')
    expect(box.style.transform).not.toContain('60px')

    sendPointer(window, 'pointerup', 1, 100)
    await nextFrames(2)
  })
})

describe('pan session selection scrolling (#4053)', () => {
  it('only prevents selection for mouse drags inside a scroller', () => {
    const scroller = document.createElement('div')
    scroller.style.overflowY = 'auto'
    const element = scroller.appendChild(document.createElement('div'))
    document.body.appendChild(scroller)

    try {
      const down = makePointerEvent('pointerdown', { pointerId: 1, pageX: 100 })
      const drag = new PanSession(down, {}, { element })
      expect(sendPointer(window, 'pointermove', 2, 105).defaultPrevented).toBe(false)
      expect(sendPointer(window, 'pointermove', 1, 105).defaultPrevented).toBe(true)
      drag.end()

      const touchDown = makePointerEvent('pointerdown', { pointerId: 2, pointerType: 'touch', pageX: 100 })
      const touch = new PanSession(touchDown, {}, { element })
      expect(sendPointer(window, 'pointermove', 2, 105, 'touch').defaultPrevented).toBe(false)
      touch.end()

      const outsideDown = makePointerEvent('pointerdown', { pointerId: 3, pageX: 100 })
      const outside = new PanSession(outsideDown, {}, { element: scroller })
      expect(sendPointer(window, 'pointermove', 3, 105).defaultPrevented).toBe(false)
      outside.end()

      const pan = new PanSession(down, {})
      expect(sendPointer(window, 'pointermove', 1, 105).defaultPrevented).toBe(false)
      pan.end()
    }
    finally {
      scroller.remove()
    }
  })
})

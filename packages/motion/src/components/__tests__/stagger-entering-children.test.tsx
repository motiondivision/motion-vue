/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { Transition, defineComponent, nextTick, onMounted, ref } from 'vue'
import { stagger } from 'framer-motion/dom'
import { Motion } from '@/components'
import { injectMotion } from '@/components/context'
import type { MotionState } from '@/state/motion-state'
import { delay } from '@/shared/test'

/**
 * Regression coverage for https://github.com/motiondivision/motion-vue/issues/323
 *
 * `enteringChildren` is meant to describe the children entering in the current
 * commit. The parent never resets it after a commit, and a motion element
 * leaving through a plain Vue `<Transition>` was never unmounted because it was
 * still connected when `onUnmounted` ran. Both keep stale children in the
 * parent's set, so every later child's `delayChildren` stagger grows.
 */

const childVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.05 } },
}

const parentVariants = {
  hidden: {},
  visible: { transition: { delayChildren: stagger(0.1) } },
}

const STAGGER_MS = 100

const transitionStubs = {
  stubs: {
    Transition: false,
    TransitionGroup: false,
  },
}

function createFirstUpdateRecorder() {
  const firstUpdates: number[] = []
  const record = (index: number) => () => {
    if (firstUpdates[index] === undefined)
      firstUpdates[index] = performance.now()
  }
  return { firstUpdates, record }
}

function offsetsFromFirst(times: number[]) {
  const first = Math.min(...times)
  return times.map(time => Math.round(time - first))
}

function expectStaggeredOffsets(measured: number[], label: string) {
  expect(measured[0], `${label} first child`).toBeLessThan(80)
  expect(measured[1] - measured[0], `${label} second child`).toBeGreaterThan(STAGGER_MS * 0.6)
  expect(measured[1] - measured[0], `${label} second child`).toBeLessThan(STAGGER_MS * 1.6)
  expect(measured[2] - measured[0], `${label} third child`).toBeGreaterThan(STAGGER_MS * 1.6)
  expect(measured[2] - measured[0], `${label} third child`).toBeLessThan(STAGGER_MS * 2.6)
}

describe('stagger of children entering after mount (#323)', () => {
  it('keeps the first-mount stagger', async () => {
    const { firstUpdates, record } = createFirstUpdateRecorder()

    const App = defineComponent({
      setup() {
        return () => (
          <Motion variants={parentVariants} initial="hidden" animate="visible">
            {[0, 1, 2].map(i => (
              <Motion key={i} variants={childVariants} onUpdate={record(i)} />
            ))}
          </Motion>
        )
      },
    })

    mount(App)
    await delay(600)

    expect(firstUpdates).toHaveLength(3)
    expectStaggeredOffsets(offsetsFromFirst(firstUpdates), 'first mount')
  })

  it('a child mounted after its siblings has no stale stagger delay', async () => {
    const { firstUpdates, record } = createFirstUpdateRecorder()
    const showLate = ref(false)
    let addedAt = 0

    const App = defineComponent({
      setup() {
        onMounted(() => {
          setTimeout(() => {
            addedAt = performance.now()
            showLate.value = true
          }, 400)
        })
        return () => (
          <Motion variants={parentVariants} initial="hidden" animate="visible">
            {[0, 1, 2].map(i => (
              <Motion key={i} variants={childVariants} onUpdate={record(i)} />
            ))}
            {showLate.value
              ? <Motion key="late" variants={childVariants} onUpdate={record(3)} />
              : null}
          </Motion>
        )
      },
    })

    mount(App)
    await delay(1200)

    const delayAfterAdd = Math.round(firstUpdates[3] - addedAt)
    // Expected 0. With stale siblings this is 3 * 100ms.
    expect(delayAfterAdd).toBeLessThan(80)
  })

  it('a descendant toggled by its own component leaves no stale siblings', async () => {
    const { firstUpdates, record } = createFirstUpdateRecorder()
    const added: number[] = []

    // Neither child is rendered by the motion parent, so the parent's own
    // onUpdated never runs for either round.
    const Inner = defineComponent({
      setup() {
        const showFirst = ref(false)
        const showSecond = ref(false)
        onMounted(async () => {
          await delay(400)
          showFirst.value = true
          await delay(300)
          added[1] = performance.now()
          showSecond.value = true
        })
        return () => (
          <>
            {showFirst.value ? <Motion variants={childVariants} onUpdate={record(0)} /> : null}
            {showSecond.value ? <Motion variants={childVariants} onUpdate={record(1)} /> : null}
          </>
        )
      },
    })

    const App = defineComponent({
      setup() {
        return () => (
          <Motion variants={parentVariants} initial="hidden" animate="visible">
            <Inner />
          </Motion>
        )
      },
    })

    mount(App)
    await delay(1200)

    const delayAfterAdd = Math.round(firstUpdates[1] - added[1])
    // Expected 0. A stale first child would make this 1 * 100ms.
    expect(delayAfterAdd).toBeLessThan(80)
  })

  it('a plain Vue Transition batch leaves no stale children behind', async () => {
    const { firstUpdates, record } = createFirstUpdateRecorder()
    const round = ref(0)
    const rounds = 3
    let parentState: MotionState | undefined

    const Probe = defineComponent({
      setup() {
        parentState = injectMotion(null)
        return () => null
      },
    })

    const App = defineComponent({
      setup() {
        onMounted(async () => {
          await delay(400)
          for (let next = 1; next <= rounds; next++) {
            round.value = next
            await nextTick()
            await delay(500)
          }
        })
        return () => (
          <Motion variants={parentVariants} initial="hidden" animate="visible">
            <Probe />
            <Transition mode="out-in" duration={150}>
              <div key={round.value}>
                {[0, 1, 2].map(i => (
                  <Motion
                    key={i}
                    variants={childVariants}
                    onUpdate={record(round.value * 3 + i)}
                  />
                ))}
              </div>
            </Transition>
          </Motion>
        )
      },
    })

    mount(App, { attachTo: document.body, global: transitionStubs })
    await delay(2200)

    for (let r = 1; r <= rounds; r++) {
      const times = [0, 1, 2].map(i => firstUpdates[r * 3 + i])
      expect(times.every(time => time !== undefined), `round ${r} mounted`).toBe(true)
      expectStaggeredOffsets(offsetsFromFirst(times), `round ${r}`)
    }

    // Only the current batch may remain in the parent's child set.
    expect(parentState?.visualElement.children.size).toBe(3)
  }, 20000)
})

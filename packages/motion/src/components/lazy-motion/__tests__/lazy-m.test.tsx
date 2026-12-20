import { motionValue } from 'framer-motion/dom'
import { describe, expect, it, vi } from 'vitest'
import { m } from '../../motion/m'
import { render } from '@testing-library/vue'
import { defineComponent, nextTick } from 'vue'
import { LazyMotion } from '@/components/lazy-motion'
import { domAnimation, domMax } from '@/features'
import type { FeatureBundle } from '@/features/dom-animation'

describe('lazy feature loading with m component', () => {
  it('doesn\'t animate without loaded features', async () => {
    const promise = new Promise((resolve) => {
      const x = motionValue(0)
      const onComplete = () => resolve(x.get())
      const Component = defineComponent({
        setup() {
          return () => (
            <m.div
              animate={{ x: 20 }}
              transition={{ duration: 0.01 }}
              style={{ x }}
              onAnimationComplete={onComplete}
            />
          )
        },
      })

      const wrapper = render(Component)
      setTimeout(() => resolve(x.get()), 50)
    })
    return expect(promise).resolves.not.toBe(20)
  })

  it('does animate with synchronously-loaded domAnimation', async () => {
    const promise = new Promise((resolve) => {
      const x = motionValue(0)
      const onComplete = () => resolve(x.get())

      const Component = defineComponent({
        setup() {
          return () => (
            <LazyMotion features={domAnimation}>
              <m.div
                animate={{ x: 20 }}
                transition={{ duration: 0.01 }}
                style={{ x }}
                onAnimationComplete={onComplete}
              />
            </LazyMotion>
          )
        },
      })

      const wrapper = render(Component)
    })

    return expect(promise).resolves.toBe(20)
  })

  it('does animate with synchronously-loaded domMax', async () => {
    const promise = new Promise((resolve) => {
      const x = motionValue(0)
      const onComplete = () => resolve(x.get())

      const Component = defineComponent({
        setup() {
          return () => (
            <LazyMotion features={domMax}>
              <m.div
                animate={{ x: 20 }}
                transition={{ duration: 0.01 }}
                style={{ x }}
                onAnimationComplete={onComplete}
              />
            </LazyMotion>
          )
        },
      })

      const wrapper = render(Component)
    })

    return expect(promise).resolves.toBe(20)
  })

  it('supports nested feature sets', async () => {
    const promise = new Promise((resolve) => {
      const x = motionValue(0)
      const onComplete = () => resolve(x.get())

      const Component = defineComponent({
        setup() {
          return () => (
            <LazyMotion features={domMax}>
              <m.div
                animate={{ x: 20 }}
                transition={{ duration: 0.01 }}
                style={{ x }}
                onAnimationComplete={onComplete}
              />
            </LazyMotion>
          )
        },
      })

      const wrapper = render(Component)
    })

    return expect(promise).resolves.toBe(20)
  })

  it('doesn\'t throw without strict mode', async () => {
    const promise = new Promise((resolve) => {
      const x = motionValue(0)
      const onComplete = () => resolve(x.get())

      const Component = defineComponent({
        setup() {
          return () => (
            <LazyMotion features={domMax}>
              <m.div
                animate={{ x: 20 }}
                transition={{ duration: 0.01 }}
                style={{ x }}
                onAnimationComplete={onComplete}
              />
            </LazyMotion>
          )
        },
      })

      const wrapper = render(Component)
    })

    return expect(promise).resolves.toBe(20)
  })

  it('doesn\'t leave a rejected async features load unhandled', async () => {
    const onUnhandled = vi.fn()
    process.on('unhandledRejection', onUnhandled)

    const Component = defineComponent({
      setup() {
        return () => (
          <LazyMotion features={() => Promise.reject(new Error('Failed to load'))}>
            <m.div>Hello</m.div>
          </LazyMotion>
        )
      },
    })

    const wrapper = render(Component)
    await new Promise(resolve => setTimeout(resolve, 20))
    process.off('unhandledRejection', onUnhandled)

    expect(onUnhandled).not.toHaveBeenCalled()
    expect(wrapper.getByText('Hello')).toBeTruthy()
    wrapper.unmount()
  })

  it('animates after async loading', async () => {
    const promise = new Promise((resolve) => {
      const x = motionValue(0)
      const onComplete = () => resolve(x.get())

      const Component = defineComponent({
        setup() {
          return () => (
            <LazyMotion features={() => import('@/features/dom-animation').then(mod => mod.domAnimation)}>
              <m.div
                animate={{ x: 20 }}
                transition={{ duration: 0.01 }}
                style={{ x }}
                onAnimationComplete={onComplete}
              />
            </LazyMotion>
          )
        },
      })

      const wrapper = render(Component)
    })

    return expect(promise).resolves.toBe(20)
  })
})

describe('lazy feature loading with a bound motion value', () => {
  function gate() {
    let resolve!: (value: FeatureBundle) => void
    const promise = new Promise<FeatureBundle>((done) => {
      resolve = done
    })
    return { promise, resolve }
  }

  it('keeps a value changed before the features load', async () => {
    const x = motionValue(0)
    const features = gate()
    const Component = defineComponent({
      setup() {
        return () => (
          <LazyMotion features={() => features.promise}>
            <m.div style={{ x }} data-testid="box" />
          </LazyMotion>
        )
      },
    })
    const wrapper = render(Component)
    await nextTick()

    x.set(200)
    features.resolve(domAnimation)
    await features.promise

    await vi.waitFor(() => {
      expect(x.get()).toBe(200)
      expect(wrapper.getByTestId('box').style.transform).toBe('translateX(200px)')
    })
  })

  it('a value changed before the features load wins over initial', async () => {
    const x = motionValue(0)
    const features = gate()
    const Component = defineComponent({
      setup() {
        return () => (
          <LazyMotion features={() => features.promise}>
            <m.div initial={{ x: 100 }} style={{ x }} data-testid="box" />
          </LazyMotion>
        )
      },
    })
    const wrapper = render(Component)
    await nextTick()

    x.set(200)
    features.resolve(domAnimation)
    await features.promise

    await vi.waitFor(() => {
      expect(x.get()).toBe(200)
      expect(wrapper.getByTestId('box').style.transform).toBe('translateX(200px)')
    })
  })

  it('still starts from initial when the value has not changed', async () => {
    const x = motionValue(0)
    const features = gate()
    const Component = defineComponent({
      setup() {
        return () => (
          <LazyMotion features={() => features.promise}>
            <m.div initial={{ x: 100 }} style={{ x }} data-testid="box" />
          </LazyMotion>
        )
      },
    })
    render(Component)
    await nextTick()

    features.resolve(domAnimation)
    await features.promise

    await vi.waitFor(() => expect(x.get()).toBe(100))
  })
})

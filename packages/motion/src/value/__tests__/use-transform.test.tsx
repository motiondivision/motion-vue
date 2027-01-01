import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { Motion } from '@/components'
import { defineComponent, onMounted, ref } from 'vue'
import { useTransform } from '@/value/use-transform'
import { delay } from '@/shared/test'
import { motionValue } from 'framer-motion/dom'

describe('useTransform', () => {
  it('should update when reactive value changes', async () => {
    const Component = defineComponent({
      setup() {
        const x = ref(0)
        const transform = useTransform(() => {
          return x.value
        })
        onMounted(() => {
          x.value = 100
        })
        return () => {
          return <Motion style={{ x: transform }} />
        }
      },
    })
    const wrapper = mount(Component)
    await delay(100)
    expect(wrapper.html()).toContain('100')
  })

  it('should support reactive inputRange (single output)', async () => {
    const x = motionValue(50)
    const inputRange = ref([0, 100])
    const opacity = useTransform(x, inputRange, [0, 1])

    await delay(50)
    expect(opacity.get()).toBe(0.5)

    // Change input range
    inputRange.value = [0, 50]
    await delay(50)
    expect(opacity.get()).toBe(1)
  })

  describe('accelerate propagation', () => {
    it('should propagate accelerate config from input to output with no input range', () => {
      const x = motionValue(0)
      x.accelerate = {
        factory: () => ({ stop: () => {} }) as any,
        times: [0, 1],
        keyframes: [0, 1],
        ease: (v: number) => v,
        duration: 1,
      }

      const opacity = useTransform(x, [0, 1, 0])

      expect(opacity.accelerate!.times).toEqual([0, 0, 0.5, 1, 1])
      expect(opacity.accelerate!.keyframes).toEqual([0, 0, 1, 0, 0])
    })

    it('should propagate accelerate config to each output of an output map with no input range', () => {
      const x = motionValue(0)
      x.accelerate = {
        factory: () => ({ stop: () => {} }) as any,
        times: [0, 1],
        keyframes: [0, 1],
        ease: (v: number) => v,
        duration: 1,
      }

      const { opacity } = useTransform(x, { opacity: [0, 1, 0] })

      expect(opacity.accelerate!.times).toEqual([0, 0, 0.5, 1, 1])
      expect(opacity.accelerate!.keyframes).toEqual([0, 0, 1, 0, 0])
    })

    it('should propagate accelerate config from input to output for range transform', () => {
      const x = motionValue(0)
      const mockAccelerate = {
        factory: () => ({ stop: () => {} }) as any,
        times: [0, 1],
        keyframes: [0, 1],
        ease: (v: number) => v,
        duration: 1,
      }
      x.accelerate = mockAccelerate

      const opacity = useTransform(x, [0, 1], [0, 1])

      expect(opacity.accelerate).toBeDefined()
      expect(opacity.accelerate!.times).toEqual([0, 0, 1, 1])
      expect(opacity.accelerate!.keyframes).toEqual([0, 0, 1, 1])
      expect(opacity.accelerate!.isTransformed).toBe(true)
      expect(opacity.accelerate!.factory).toBe(mockAccelerate.factory)
    })

    it('should not propagate accelerate when transformer is a function', () => {
      const x = motionValue(0)
      x.accelerate = {
        factory: () => ({ stop: () => {} }) as any,
        times: [0, 1],
        keyframes: [0, 1],
        ease: (v: number) => v,
        duration: 1,
      }

      const doubled = useTransform(x, v => v * 2)

      expect(doubled.accelerate).toBeUndefined()
    })

    it('should not propagate accelerate when clamp is false', () => {
      const x = motionValue(0)
      x.accelerate = {
        factory: () => ({ stop: () => {} }) as any,
        times: [0, 1],
        keyframes: [0, 1],
        ease: (v: number) => v,
        duration: 1,
      }

      const opacity = useTransform(x, [0, 1], [0, 1], { clamp: false })

      expect(opacity.accelerate).toBeUndefined()
    })

    it('should not propagate accelerate when a mixer is provided', () => {
      const x = motionValue(0)
      x.accelerate = {
        factory: () => ({ stop: () => {} }) as any,
        times: [0, 1],
        keyframes: [0, 1],
        ease: (v: number) => v,
        duration: 1,
      }

      const filter = useTransform(x, [0, 1], ['blur(0px)', 'blur(10px)'], {
        mixer: () => () => 'blur(5px)',
      })

      expect(filter.accelerate).toBeUndefined()
    })

    it('should not propagate accelerate when already transformed', () => {
      const x = motionValue(0)
      x.accelerate = {
        factory: () => ({ stop: () => {} }) as any,
        times: [0, 1],
        keyframes: [0, 1],
        ease: (v: number) => v,
        duration: 1,
        isTransformed: true,
      }

      const opacity = useTransform(x, [0, 1], [0, 1])

      expect(opacity.accelerate).toBeUndefined()
    })

    it('should use resolved inputRange value when inputRange is a ref', () => {
      const x = motionValue(0)
      const mockAccelerate = {
        factory: () => ({ stop: () => {} }) as any,
        times: [0, 1],
        keyframes: [0, 1],
        ease: (v: number) => v,
        duration: 1,
      }
      x.accelerate = mockAccelerate

      const inputRange = ref([0, 100])
      const opacity = useTransform(x, inputRange, [0, 1])

      expect(opacity.accelerate).toBeDefined()
      expect(opacity.accelerate!.times).toEqual([0, 0, 100, 1])
      expect(opacity.accelerate!.keyframes).toEqual([0, 0, 1, 1])
    })

    it('should pad an ease array to match the endpoint times', () => {
      const easeFn = (v: number) => v
      const x = motionValue(0)
      x.accelerate = {
        factory: () => ({ stop: () => {} }) as any,
        times: [0, 1],
        keyframes: [0, 1],
        ease: easeFn,
        duration: 1,
      }

      const opacity = useTransform(x, [0, 1], [0, 1], { ease: [easeFn] })

      expect(opacity.accelerate!.ease).toEqual([easeFn, easeFn])
    })
  })

  describe('multi-output transform', () => {
    it('should transform single input to multiple outputs', () => {
      const x = motionValue(0)
      const result = useTransform(x, [0, 100], {
        opacity: [0, 1],
        scale: [0.5, 1],
      })

      expect(result).toHaveProperty('opacity')
      expect(result).toHaveProperty('scale')
      expect(result.opacity.get()).toBe(0)
      expect(result.scale.get()).toBe(0.5)
    })

    it('should update multiple outputs when input changes', async () => {
      const x = motionValue(0)
      const result = useTransform(x, [0, 100], {
        opacity: [0, 1],
        scale: [0.5, 1],
      })

      x.set(50)
      await delay(50)
      expect(result.opacity.get()).toBe(0.5)
      expect(result.scale.get()).toBe(0.75)

      x.set(100)
      await delay(50)
      expect(result.opacity.get()).toBe(1)
      expect(result.scale.get()).toBe(1)
    })

    it('should support reactive inputRange with multi-output', async () => {
      const x = motionValue(50)
      const inputRange = ref([0, 100])
      const result = useTransform(x, inputRange, {
        opacity: [0, 1],
        scale: [0.5, 1],
      })

      await delay(50)
      expect(result.opacity.get()).toBe(0.5)
      expect(result.scale.get()).toBe(0.75)

      // Change input range
      inputRange.value = [0, 50]
      await delay(50)
      expect(result.opacity.get()).toBe(1)
      expect(result.scale.get()).toBe(1)
    })

    it('should work with transform options (clamp)', () => {
      const x = motionValue(150)
      const result = useTransform(
        x,
        [0, 100],
        {
          opacity: [0, 1],
          scale: [0.5, 1],
        },
        { clamp: true },
      )

      // Values should be clamped
      expect(result.opacity.get()).toBe(1)
      expect(result.scale.get()).toBe(1)
    })

    it('should work with transform options (clamp: false)', () => {
      const x = motionValue(150)
      const result = useTransform(
        x,
        [0, 100],
        {
          opacity: [0, 1],
          scale: [0.5, 1],
        },
        { clamp: false },
      )

      // Values should extrapolate beyond range
      expect(result.opacity.get()).toBeGreaterThan(1)
      expect(result.scale.get()).toBeGreaterThan(1)
    })

    it('should work in Motion component', async () => {
      const Component = defineComponent({
        setup() {
          const x = motionValue(0)
          const transformed = useTransform(x, [0, 100], {
            opacity: [0, 1],
            scale: [0.5, 1],
          })

          onMounted(() => {
            x.set(100)
          })

          return () => {
            return (
              <Motion
                style={{
                  opacity: transformed.opacity,
                  scale: transformed.scale,
                  x,
                }}
              />
            )
          }
        },
      })

      const wrapper = mount(Component)
      await delay(100)

      const element = wrapper.element as HTMLElement
      expect(element.style.opacity).toBe('1')
    })

    it('should handle non-numeric output ranges', async () => {
      const x = motionValue(0)
      const result = useTransform(x, [0, 100], {
        backgroundColor: ['#000000', '#ffffff'],
        borderRadius: ['0px', '10px'],
      })

      // Framer Motion converts colors to rgba format
      expect(result.backgroundColor.get()).toBe('rgba(0, 0, 0, 1)')
      expect(result.borderRadius.get()).toBe('0px')

      x.set(50)
      await delay(50)
      // At 50%, should be middle gray
      const bgColor = result.backgroundColor.get() as string
      expect(bgColor).toBe('rgba(180, 180, 180, 1)')
      expect(result.borderRadius.get()).toBe('5px')
    })
  })

  describe('without an input range', () => {
    it('should spread the input range evenly across the output range', async () => {
      const progress = motionValue(0.25)
      const opacity = useTransform(progress, [0, 1, 0])

      expect(opacity.get()).toBe(0.5)

      progress.set(0.5)
      await delay(50)
      expect(opacity.get()).toBe(1)

      progress.set(0.75)
      await delay(50)
      expect(opacity.get()).toBe(0.5)
    })

    it('should accept transform options in place of the input range', async () => {
      const progress = motionValue(1.5)
      const x = useTransform(progress, [0, 100], { clamp: false })

      expect(x.get()).toBe(150)
    })

    it('should accept an ease array as the only option', async () => {
      const progress = motionValue(0.5)
      const x = useTransform(progress, [0, 100], { ease: [v => v * v] })

      expect(x.get()).toBe(25)
    })

    it('should hold a single output value', async () => {
      const progress = motionValue(0.5)
      const opacity = useTransform(progress, [0.3])

      expect(opacity.get()).toBe(0.3)
    })

    it('should map each output of an output map from its own input range', async () => {
      const progress = motionValue(0.5)
      const { opacity, scale } = useTransform(progress, {
        opacity: [0, 1],
        scale: [0.5, 1.5, 2],
      })

      expect(opacity.get()).toBe(0.5)
      expect(scale.get()).toBe(1.5)
    })

    it('should accept options with an output map and no input range', async () => {
      const progress = motionValue(2)
      const { opacity } = useTransform(progress, { opacity: [0, 0.5] }, { clamp: false })

      expect(opacity.get()).toBe(1)
    })

    it('should keep an empty output map when an input range and options are passed', () => {
      const progress = motionValue(0.5)
      const result = useTransform(progress, [0, 100], {}, { clamp: false })

      expect(result).toEqual({})
    })
  })
})

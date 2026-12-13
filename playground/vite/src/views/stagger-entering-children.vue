<script setup lang="ts">
import { ref } from 'vue'
import { motion, stagger } from 'motion-v'

// Reproduction for https://github.com/motiondivision/motion-vue/issues/323
const list = {
  hidden: {},
  visible: { transition: { delayChildren: stagger(0.1) } },
}
const item = {
  hidden: { opacity: 0, x: -16 },
  visible: { opacity: 1, x: 0 },
}

const count = ref(3)
const pages: Record<string, string[]> = { a: ['A1', 'A2', 'A3'], b: ['B1', 'B2', 'B3'] }
const page = ref('a')
const plainPage = ref('a')
const log = ref<string[]>([])

function report(label: string, root: string) {
  const before = new Set(document.querySelectorAll(`${root} li`))
  function read() {
    const added = [...document.querySelectorAll(`${root} li`)].filter(
      element => !before.has(element),
    )
    if (!added.length) {
      requestAnimationFrame(read)
      return
    }
    const delays = added.map(element =>
      Math.round(
        Math.max(
          0,
          ...element.getAnimations().map(animation => animation.effect?.getTiming().delay ?? 0),
        ),
      ),
    )
    log.value.push(`${label}: new items delayed by [${delays.join(', ')}] ms`)
  }
  requestAnimationFrame(read)
}

function add() {
  report(`add item ${count.value + 1}`, '#case-1')
  count.value++
}

function swap() {
  report(`swap to ${page.value === 'a' ? 'b' : 'a'}`, '#case-2')
  page.value = page.value === 'a' ? 'b' : 'a'
}

function swapPlain() {
  report(`plain swap to ${plainPage.value === 'a' ? 'b' : 'a'}`, '#control')
  plainPage.value = plainPage.value === 'a' ? 'b' : 'a'
}
</script>

<template>
  <div style="padding: 40px">
    <h3>Case 1: add an item to a mounted list</h3>
    <button
      id="add"
      @click="add"
    >
      Add item
    </button>
    <motion.ul
      id="case-1"
      :variants="list"
      initial="hidden"
      animate="visible"
    >
      <motion.li
        v-for="index in count"
        :key="index"
        :variants="item"
      >
        Item {{ index }}
      </motion.li>
    </motion.ul>

    <h3>Case 2: swap items under a Vue Transition</h3>
    <button
      id="swap"
      @click="swap"
    >
      Swap
    </button>
    <motion.ul
      id="case-2"
      :variants="list"
      initial="hidden"
      animate="visible"
    >
      <Transition
        name="swap"
        mode="out-in"
      >
        <div :key="page">
          <motion.li
            v-for="label in pages[page]"
            :key="label"
            :variants="item"
          >
            {{ label }}
          </motion.li>
        </div>
      </Transition>
    </motion.ul>

    <h3>Control: the same swap without a Transition</h3>
    <button
      id="swap-plain"
      @click="swapPlain"
    >
      Swap
    </button>
    <motion.ul
      id="control"
      :variants="list"
      initial="hidden"
      animate="visible"
    >
      <div :key="plainPage">
        <motion.li
          v-for="label in pages[plainPage]"
          :key="label"
          :variants="item"
        >
          {{ label }}
        </motion.li>
      </div>
    </motion.ul>

    <pre id="log">{{ log.join('\n') }}</pre>
  </div>
</template>

<style>
.swap-leave-active {
  transition: opacity 150ms;
}

.swap-leave-to {
  opacity: 0;
}
</style>

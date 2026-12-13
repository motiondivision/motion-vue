import type { Options } from 'motion-v'
import type { HTMLAttributes } from 'vue'

// A consumer augmentation makes TypeScript check the merged bases even with skipLibCheck.
declare module '@vue/runtime-dom' {
  interface HTMLAttributes {
    'data-example'?: string
  }
}

const native: HTMLAttributes = {
  style: null,
  onDrag: (event: DragEvent) => { event.preventDefault() },
}
const gesture: Options = {
  onDrag: (event, info) => {
    event.preventDefault()
    void info.point
  },
}
void native
void gesture

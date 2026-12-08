# Motion 15.0.1 升级对照

本次对照以 motion-vue `a4ae751`（v2.13.0）为基线，比较上游 [v14.14.0 与 v15.0.1](https://github.com/motiondivision/motion/compare/v14.14.0...v15.0.1)，共 227 个提交。目标包含 [v15.0.0](https://github.com/motiondivision/motion/commit/0b8435c46c2df9ce778405c86a4d04466a5f98e0) 与 [v15.0.1](https://github.com/motiondivision/motion/commit/00dc9a024f3793fdd8f1d7b377cf61d0fd274db4)。本次不修改 motion-v 的版本号，也不发版。

## 逐项评估

| 上游变化 | 评估 | Vue 对应实现与依据 |
| --- | --- | --- |
| `framer-motion` 与 `motion-dom` 版本 | 必须跟进 | [上游比较](https://github.com/motiondivision/motion/compare/v14.14.0...v15.0.1) 与 [本地依赖](../../packages/motion/package.json)。两者更新至 `~15.0.1`，lockfile 只修改这三个包及其依赖记录。 |
| `motion-utils` 版本 | 必须跟进 | 上游 15.x 最新稳定为 [15.0.0](https://www.npmjs.com/package/motion-utils/v/15.0.0)（无 15.0.1）。本地 `~14.7.0` 更新至 `~15.0.0`。 |
| SVG 值写入 style | 必须跟进 | [上游提交](https://github.com/motiondivision/motion/commit/f6244cd4f99b13596c97a360941449251b4de828)。上游组件现在通过 `addSVGValue` 绑定，浏览器支持为 CSS 属性时写 style，不再写 attribute。motion-vue 的值更新同样经过该路径，原有 [SVG 回归](../../packages/motion/src/components/__tests__/svg.test.ts) 在 15.x 下失败，已改为断言 style 写入；首帧仍由 `buildSVGAttrs` 生成 attribute，与上游首帧的静态回退一致。 |
| `pathLength` 默认 dash 间距与 `pathOffset` | 必须跟进 | 同一[上游提交](https://github.com/motiondivision/motion/commit/f6244cd4f99b13596c97a360941449251b4de828)。`buildSVGAttrs` 仍默认间距为 1 且总写 `stroke-dashoffset="0"`，而 15.x 的 `getSVGValueRender` 使用 `1 - pathLength` 且没有 `pathOffset` 时不写 offset。motion-vue 自己在 [createSVGStyles](../../packages/motion/src/state/style.ts) 生成首帧，已按 effect 规则归一化，并新增首帧回归。 |
| 相对 `dragConstraints`（含 `onMeasureDragConstraints` 之后） | 必须跟进 | [上游修复](https://github.com/motiondivision/motion/commit/850db9b9c14e8a6d5e0094131932836a31acb0ea)、[边界修复](https://github.com/motiondivision/motion/commit/b265c329b57929cb437abdcaad88bbf01f8aa113) 与 [回归测试](https://github.com/motiondivision/motion/commit/6fba280a9c1180ae403fa486015a2f2913485c78)。motion-vue 移植了上游 drag 实现，旧代码在 `onMeasureDragConstraints` 返回约束后永久跳过 rebase，导致相对约束落在错误的坐标。已在 [VisualElementDragControls](../../packages/motion/src/features/gestures/drag/VisualElementDragControls.ts) 与 [constraints](../../packages/motion/src/features/gestures/drag/utils/constraints.ts) 按上游重写，新增 [回归测试](../../packages/motion/src/features/gestures/drag/__tests__/drag-sync.test.ts)。 |
| `LazyMotion` 异步 features 加载失败 | 必须跟进 | [上游修复](https://github.com/motiondivision/motion/commit/ead4fd5f14f459bc16cc36739a19cef36083a0dc)。motion-vue 的 [LazyMotion](../../packages/motion/src/components/lazy-motion/index.ts) 同样支持函数或 Promise 形式的异步 features，原实现丢弃 rejection，失败时产生 unhandled rejection。已传入 `noop` rejection handler，并新增 [回归测试](../../packages/motion/src/components/lazy-motion/__tests__/lazy-m.test.tsx)，该测试在未修复时真实失败。 |
| `AnimatePresence` 退出子元素 `inert` | 建议跟进 | [上游提交](https://github.com/motiondivision/motion/commit/027511c51bcf3cf97912af0e1498ea55a34f71ea) 在 React `PopChild` 中实现。motion-vue 的 [AnimatePresence](../../packages/motion/src/components/animate-presence/AnimatePresence.vue) 基于 Vue `Transition`/`TransitionGroup`，没有对应的 `PopChild` 生命周期。这是可访问性功能增补，不是升级兼容性要求，本次未实现。 |
| 首帧 `opacity: 0` 渲染为 `0.001` | 建议跟进 | [上游提交](https://github.com/motiondivision/motion/commit/ed6bc1562c8bf6eabbf85b0ffcf77ad43e9b1c38) 修改 framer-motion 的 React `use-visual-state`。motion-vue 的首帧值由 [resolveInitialValues](../../packages/motion/src/state/utils.ts) 与 [createStyles](../../packages/motion/src/state/style.ts) 自行生成，不经过该模块，因此没有自动继承。该优化影响 SSR/首次绘制语义，本次未实现。 |
| `motion/react` 按需异步加载 layout 与 drag | 无需跟进 | [上游提交](https://github.com/motiondivision/motion/commit/9d9860d89b0ff9e800a17559a30e7eff0e75d86e)、[后续实现](https://github.com/motiondivision/motion/commit/dee785233b251e7c9bfec21f47094eb5d00b5231)。这是 React 组件首次需要 feature 时的动态 import。motion-vue 的 renderer 与 features 由 `FeatureBundle` 同步提供，LazyMotion 只负责注入已加载的 bundle，没有按需 fetch 路径。 |
| drag 在代码到达前的 early press | 无需跟进 | [上游提交](https://github.com/motiondivision/motion/commit/bd7e9064ac50798af8d12b30169310653be649a6) 服务于上述异步 fetch。motion-vue 的 drag feature 在 bundle 中同步存在，不存在“press 早于 drag 代码”的窗口。 |
| `domDrag` 与 `domLayout` 拆包 | 无需跟进 | [上游提交](https://github.com/motiondivision/motion/commit/139959341e75605a63b461642c5bc8b901efbc2a) 从 framer-motion 根入口新增两个 bundle，服务于 React 的异步加载与体积优化。motion-vue 暴露自己的 `domAnimation`/`domMax`，不从 framer-motion 根入口导入，无对应 API。 |
| `AnimatePresence` 按需加载 exit feature | 无需跟进 | [上游提交](https://github.com/motiondivision/motion/commit/4a6fb217c04b4578ccd745c1096edbfc5c82eb11)、[布局测量拆分](https://github.com/motiondivision/motion/commit/1e2600b3c21004297fb54337776451b167bd7c3f)。motion-vue 的 [domAnimation](../../packages/motion/src/features/dom-animation.ts) 与 [domMax](../../packages/motion/src/features/dom-max.ts) 都包含 `ExitFeature`，不存在缺失 exit 的组件入口。 |
| 移除顶层副作用（含移除 `tslib`） | 无需跟进 | [上游提交](https://github.com/motiondivision/motion/commit/8e6cec958c81cc949a7b073bb176f3d1615f8a3d)。motion-vue 只使用具名导出，scale corrector 由 [ProjectionFeature](../../packages/motion/src/features/layout/projection.ts) 显式注册，不依赖导入副作用。升级后 build 与全部单测通过。 |
| 共享 `MotionNode` 动画引擎 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/960c23072650948e7ecc5e3fc7d122d5d9951d79)、[MotionNode](https://github.com/motiondivision/motion/commit/89ef737f01ffdf4871c2f8aeb059bc9b149ffa70)。`VisualElement` 改为继承 `MotionNode`，但 motion-vue 依赖的 `mount`/`unmount`/`update`/`getValue`/`values`/`render`/`animationState`/`projection` 仍在。构建、单测与 E2E 均通过。 |
| `VisualElement` 移除 `renderState`/`build`/`renderInstance` | 已支持 | [MotionNode 重构](https://github.com/motiondivision/motion/commit/89ef737f01ffdf4871c2f8aeb059bc9b149ffa70) 后这些方法由节点写函数替代。motion-vue 的 [createSVGStyles/createStyles](../../packages/motion/src/state/style.ts) 一直直接调用 `buildHTMLStyles`/`buildSVGAttrs`，不依赖这些实例方法；drag 的 `visualElement.render()` 由 `MotionNode.render()` 保留。 |
| 布局 layers 与 `will-change` | 已支持 | [will-change](https://github.com/motiondivision/motion/commit/38d5408f6cfc454342885cd85f79cfdb2d3675e6)、[layer 启动决策](https://github.com/motiondivision/motion/commit/7847f5db1c13058a9b8ed92758e3ec1062829c66) 等改动都在 `motion-dom` 的 projection node 内。motion-vue 通过 `HTMLProjectionNode` 使用同一实现，无需 Vue 适配。 |
| `inView` 共享 IntersectionObserver | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/ce2e7a8095ab719f9ef7c226cfe41314a307cc96)、[后续调整](https://github.com/motiondivision/motion/commit/35824b423c875f61863f2ba6935912827536dcb7)。motion-vue 的 [useInView](../../packages/motion/src/utils/use-in-view.ts) 调用 `framer-motion/dom` 的 `inView`，自动继承。 |
| 停止无订阅者的容器 scroll 轮询 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/45b9c9cc07d385368bb0abfe1131aae489782b28)。motion-vue 的 `useScroll` 调用 `framer-motion/dom` 的 `scroll`，自动继承。 |
| 指数记数法数值解析 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/f400312a750aa359e00dc79a8cfc2ecb6a4befd9)、[单位修复](https://github.com/motiondivision/motion/commit/f21ef40b54bb3c0ac8ad4e23878ad764f12a45a0)。`mixComplex` 由 `motion-dom` 提供，motion-vue 无需改动。 |
| `Reorder.Board` handoff 与 drag 测量修复 | 无需跟进 | [上游提交](https://github.com/motiondivision/motion/commit/6f20d764b41ec6846146a2db7dc60ed75af47aed) 修改 React `Reorder.Board` 的异步 drag 路径。motion-vue 的 `Reorder.Group`/`Item` 是独立 Vue 实现，drag feature 同步可用。 |
| 移除 `AsyncMotionValueAnimation`、`NativeAnimationExtended`、`renderHTML`、`renderSVG` 导出 | 无需跟进 | [motion-dom index](https://github.com/motiondivision/motion/blob/v15.0.1/packages/motion-dom/src/index.ts)。motion-vue 的导入清单不包含这些符号；升级后构建与类型检查通过。 |
| `animateMotionValue`/`animateTarget` 改由 `with-playback` 导出 | 已支持 | [motion-dom index](https://github.com/motiondivision/motion/blob/v15.0.1/packages/motion-dom/src/index.ts) 保留同名导出。motion-vue 的 drag 使用 `animateMotionValue`，构建和 drag 测试通过。 |
| projection `willUpdate` 新增 `isUnmount` 参数 | 已支持 | [上游 types](https://github.com/motiondivision/motion/blob/v15.0.1/packages/motion-dom/src/projection/node/types.ts)。新参数可选，motion-vue 的既有调用保持兼容。 |

## 实现内容

- [依赖](../../packages/motion/package.json)：`framer-motion` 与 `motion-dom` 升至 `~15.0.1`，`motion-utils` 升至 `~15.0.0`；lockfile 只保留这三个包及其依赖关系的变化。
- [SVG 首帧](../../packages/motion/src/state/style.ts)：`pathLength` 存在且未给 `pathSpacing` 时使用 `1 - pathLength`；未给 `pathOffset` 时移除 `strokeDashoffset`，与 15.x 的 `getSVGValueRender` 一致。
- [drag 约束](../../packages/motion/src/features/gestures/drag/VisualElementDragControls.ts)：相对约束直接使用给定值，不再测量布局后回加再 rebase；删除 `hasMutatedConstraints` 与 `rebaseAxisConstraints`。未定义的边不写入约束对象，保留 `dragTransition` 的回退。
- [LazyMotion](../../packages/motion/src/components/lazy-motion/index.ts)：函数与 Promise 两种异步 features 都传入 `noop` rejection handler。
- [文档](../../CLAUDE.md)：集成版本说明更新为 15.x。
- 回归测试：[SVG style 与 path 默认值](../../packages/motion/src/components/__tests__/svg.test.ts)、[相对 drag 约束](../../packages/motion/src/features/gestures/drag/__tests__/drag-sync.test.ts)、[LazyMotion 失败加载](../../packages/motion/src/components/lazy-motion/__tests__/lazy-m.test.tsx)。

## 已执行的验证

验证环境为 macOS arm64、Node 24.22.1、pnpm 9.15.0。命令从仓库根目录运行。

| 命令 | 实际结果 |
| --- | --- |
| `pnpm build` | exit 0，motion 与 plugins 构建成功，声明生成无 TypeScript 诊断。 |
| `pnpm --filter motion-v exec vitest run --dom` | exit 0，43 个文件通过，333 passed、1 skipped、0 failed。基线为 43 个文件，330 passed、1 skipped。 |
| `pnpm --filter motion-v exec vitest run --typecheck.only --typecheck.tsconfig tsconfig.public-types.json src/components/__tests__/fx.test-d.ts` | exit 0，1 个公开类型测试通过，零类型错误。 |
| `CI=1 pnpm exec playwright test --workers=2 --retries=0 --reporter=line` | exit 0，Chromium 与 WebKit 共 138 项，135 passed、3 skipped、0 failed。 |
| `pnpm size` | exit 0，9 passed、0 failed。 |
| 变更 TypeScript 与 Vue 文件的 `pnpm exec eslint` | exit 0，无诊断。 |
| `pnpm install --frozen-lockfile --offline --ignore-scripts` | exit 0，lockfile 与 `package.json` 一致。 |

red/green 证据：

- 新增的相对 drag 约束测试在旧 drag 实现上失败，收到 `translateX(60px)`，期望 `50px`；移植上游修复后通过。
- 新增的 LazyMotion rejection 测试在移除 `noop` handler 后失败，`unhandledRejection` 被调用一次；加回后通过。
- 原 SVG 回归在 15.x 上两项失败，因为动态值改写到 style；更新断言后通过。

单元测试的一个既有 skip 位于 [press 测试](../../packages/motion/src/features/gestures/press/__tests__/press.test.ts)。E2E 的三个既有 skip 位于 [animate-view 测试](../../tests/animate-view.spec.ts)，原因是 WebKit 不暴露 View Transition pseudo-element animations。本次没有新增 skip。

## Gzip 体积与预算

[体积脚本](../../packages/motion/vite.size.config.mjs) 独立构建九个生产入口，打包 Motion 依赖，externalize Vue 与 VueUse，再 gzip。[门禁](../../packages/motion/scripts/bundlesize.mjs) 按未取整字节与预算比较，显示的 kB 为字节除以 1024。

| 入口 | 14.14 字节 | 15.0.1 字节 | 增量 | 15.0.1 kB | 原预算 kB | 最终预算 kB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| motion | 47189 | 51425 | +4236 | 50.22 | 46.14 | 50.27 |
| m | 5447 | 5510 | +63 | 5.38 | 5.37 | 5.44 |
| m + domAnimation | 31581 | 33761 | +2180 | 32.97 | 30.90 | 33.02 |
| m + domMax | 47336 | 51576 | +4240 | 50.37 | 46.28 | 50.42 |
| animate | 25460 | 28384 | +2924 | 27.72 | 24.93 | 27.77 |
| useAnimate | 25837 | 28749 | +2912 | 28.08 | 25.29 | 28.13 |
| scroll | 3830 | 3855 | +25 | 3.76 | 3.81 | 3.81 |
| useScroll | 5558 | 5646 | +88 | 5.51 | 5.48 | 5.57 |
| WAAPI animate | 3236 | 3248 | +12 | 3.17 | 3.18 | 3.18 |

四个组件入口的预算采用仓库已有 `suggestedMaxSize` 公式，向上取整到 0.01 kB 后加 0.05 kB。`useScroll` 因超出原预算也按同一公式调整。其余入口维持原预算。

## 未解决与未纳入本次改动

- `AnimatePresence` 退出子元素 `inert`：Vue 的 `Transition` 实现需要单独的生命周期与回归测试，本次未实现。
- 首帧 `opacity: 0` 渲染为 `0.001`：motion-vue 的初始值与 SSR 路径独立于上游 React 的 `use-visual-state`，本次未实现。
- 上游新增的 `framer-motion/async`、`framer-motion/async-client`、`domDrag`、`domLayout` 入口属于 React 异步加载与拆包能力，motion-vue 当前没有对应公开 API，未纳入。
- 本次未修改 motion-v 的版本号，未发版、未打 tag、未发布 npm。

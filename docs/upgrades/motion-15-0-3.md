# Motion 15.0.3 升级对照

本次对照以 motion-vue `d24d3a5`（v2.14.1）为基线，比较上游 [v15.0.2 与 v15.0.3](https://github.com/motiondivision/motion/compare/v15.0.2...v15.0.3)，共 70 个提交，包含合并、版本与 changelog 提交。目标版本为 [v15.0.3](https://github.com/motiondivision/motion/commit/98447b3b9c455f06ab9d3fbe3694f6ba55b2adeb)。本次不修改 motion-v 的版本号，也不发版。

## 逐项评估

| 上游变化 | 评估 | Vue 对应实现与依据 |
| --- | --- | --- |
| `framer-motion` 与 `motion-dom` 版本 | 必须跟进 | [上游比较](https://github.com/motiondivision/motion/compare/v15.0.2...v15.0.3) 中 [`framer-motion@15.0.3`](https://github.com/motiondivision/motion/blob/v15.0.3/packages/framer-motion/package.json) 依赖 [`motion-dom@15.0.3`](https://github.com/motiondivision/motion/blob/v15.0.3/packages/motion-dom/package.json) 与 `motion-utils@15.0.0`。本地 [依赖](../../packages/motion/package.json) 更新至 `~15.0.3`，lockfile 只修改这两个包及 `framer-motion` 的 `motion-dom` 依赖记录。 |
| `motion-utils` 版本 | 无需跟进 | 上游最新稳定仍为 [15.0.0](https://www.npmjs.com/package/motion-utils/v/15.0.0)，15.0.3 的 `framer-motion` 与 `motion-dom` 也都声明 `motion-utils: 15.0.0`。本地保持 `~15.0.0`。 |
| 同元素同计时的 WAAPI 值合并为一个动画，以及 `animate()` 启动优化（合成 keyframe 复用、延迟 tween 生成器、key 排序） | 已支持 | [共享 keyframe](https://github.com/motiondivision/motion/commit/7563616ae410d404e931247084167d367dda5dba)、[flat inputs](https://github.com/motiondivision/motion/commit/45e70d1f5dce4cb5a07eca2925ba19f18ceee99b)、[合并 WAAPI](https://github.com/motiondivision/motion/commit/2ff7160f688ff424cd49e029bf408e30933c883e)、[启动时加入](https://github.com/motiondivision/motion/commit/cf1bac8733c97d061353e3ee57cf8d93df5e0fd0)、[无法合并时分开](https://github.com/motiondivision/motion/commit/a4e444f65a0cfe7a9a3a836637f5cbc1b8198a3c)、[审查修复](https://github.com/motiondivision/motion/commit/dd826d3b58d6f6d11e860a24d17aa1c176648481)、[每秒速度](https://github.com/motiondivision/motion/commit/61119c45e2c5de21892a95fde5ec4a6932f6c1a0)，对应 [PR #4163](https://github.com/motiondivision/motion/pull/4163)。改动都在 `motion-dom` 的 `MultiValueAnimation`、`track` 与 `TransformAnimation` 内部。motion-vue 经 `createScopedAnimate`（[use-animate.ts](../../packages/motion/src/animation/hooks/use-animate.ts)）、`animateVisualElement`（[animation-controls.ts](../../packages/motion/src/animation/hooks/animation-controls.ts)）和 `animateMotionValue`（[VisualElementDragControls.ts](../../packages/motion/src/features/gestures/drag/VisualElementDragControls.ts)）进入同一实现，没有副本，升级依赖后自动生效。 |
| `FollowAnimation` 与 `follow-value` 复用数值 tween、暴露采样字段 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/bd502722102aa6341fb305fc79ac9eb59dc5668b) 修改 `packages/motion-dom/src/animation/FollowAnimation.ts` 与 `value/follow-value.ts`。motion-vue 的 [use-spring.ts](../../packages/motion/src/value/use-spring.ts) 调用 `motion-dom` 的 `attachFollow`，没有副本；升级后自动继承。 |
| 无单位的 SVG 长度（`cx`、`cy`、`r`、`rx`、`ry`）在 Firefox 以 `px` 动画 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/e941641680e1b0ce93dc50d0a9585fbd4664507c)、[PR #4165](https://github.com/motiondivision/motion/pull/4165)。改动只在 `motion-dom` 的 `effects/style/index.ts`：作为 style 写入时补 `px`，作为 attribute 时保持无单位。motion-vue 的首帧仍由 [createSVGStyles](../../packages/motion/src/state/style.ts) 的 `buildSVGAttrs` 生成 attribute，动态更新走 `motion-dom` 的 `addSVGValue` / `getSVGValueRender`，与上游首帧约定一致，无需改动。 |
| `animate` timeline 的 `playTo` 在帧越过目标时不再派发目标之后的 marker | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/4d544bcacd03cb995aebdddc8437fe2cde35b06b)、[PR #4181](https://github.com/motiondivision/motion/pull/4181)。改动在 `framer-motion` 的 `animation/timeline/index.ts`。motion-vue 在 [有效导出](../../packages/motion/src/index.ts) 中直接转出 `framer-motion/dom` 的 `animate` 与 `createScopedAnimate`，没有 timeline 副本，升级后自动生效。 |
| `AnimatePresence` 在最后一个等待中的消费者卸载后结束退出 | 无需跟进 | changelog 列出该修复（[v15.0.3 changelog](https://github.com/motiondivision/motion/blob/v15.0.3/CHANGELOG.md)），但 `v15.0.2..v15.0.3` 的源码 diff 没有改动 `packages/framer-motion/src/components/AnimatePresence` 或相关 `motion-dom` 文件；上游 issue [#4176](https://github.com/motiondivision/motion/issues/4176) 仍为 open。没有可移植的上游实现。motion-vue 使用自己的 [exit-session.ts](../../packages/motion/src/components/animate-presence/exit-session.ts) 管理 pending consumer，本次不改动。 |
| `drag` / `pan` 只响应发起手势的指针的移动与释放，另一个指针按下会结束当前 drag | 必须跟进 | [指针归属](https://github.com/motiondivision/motion/commit/97811f406958ad26229c28bfbfec2bca36e9b426)、[审查修复](https://github.com/motiondivision/motion/commit/8cc4c85bee90de1d80193e74df74bbf91727c463)、[PR #4168](https://github.com/motiondivision/motion/pull/4168)。motion-vue 有两份移植实现：[PanSession.ts](../../packages/motion/src/features/gestures/pan/PanSession.ts) 与 [VisualElementDragControls.ts](../../packages/motion/src/features/gestures/drag/VisualElementDragControls.ts)。已移植 `pointerId` 记录与 `isOtherPointer` 判断，忽略其他指针的 move 与 release；`start()` 发现已有 pan session 时先 `stop()`。新增 [pan-session.test.ts](../../packages/motion/src/features/gestures/pan/__tests__/pan-session.test.ts) 回归覆盖指针归属、无 pointerId 的回退与第二指针按下结束 drag。 |
| 帧循环在回调抛错后继续运行 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/a3fe9fb4658c6314288f75b23cea08766256244e)、[注释修正](https://github.com/motiondivision/motion/commit/3d8a4c199edaf47d2ceccf762022475971eadbb2)、[PR #4150](https://github.com/motiondivision/motion/pull/4150)。改动只在 `motion-dom` 的 `frameloop/render-step.ts` 与 `process-frame.ts`。motion-vue 的 [use-animation-frame.ts](../../packages/motion/src/utils/use-animation-frame.ts) 等位置直接使用 `motion-dom` 的 `frame` / `cancelFrame`，没有副本。 |
| 固定定位 `body` 锁滚动时保留布局坐标 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/4eca2e4ee64bbb748fc99a0056073af25472605e)、[PR #4182](https://github.com/motiondivision/motion/pull/4182)。改动只在 `motion-dom` 的 `projection/node/DocumentProjectionNode.ts`。motion-vue 的 [projection.ts](../../packages/motion/src/features/layout/projection.ts) 构造 `motion-dom` 的 `HTMLProjectionNode`，根节点与 `measureScroll` 都来自 `motion-dom`，无需适配。 |
| 共享布局退出期间统计 layer 不再读取缺失的 projection delta 而抛错 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/1b5c3760b329af54d63cd6e0dc8eb095c815d424)、[审查修复](https://github.com/motiondivision/motion/commit/e0f0050fded3b9cfa545eacc13cc002210defbf7)、[PR #4172](https://github.com/motiondivision/motion/pull/4172)。改动只在 `motion-dom` 的 `projection/node/create-projection-node.ts`。motion-vue 复用 `HTMLProjectionNode`，没有对应副本。 |
| `LazyMotion` strict 违规在 Vite 开发环境直接抛出错误 | 建议跟进 | [上游提交](https://github.com/motiondivision/motion/commit/a8ca0bbcca25a285b62c0cf29a2f113da003a3d3)、[PR #4179](https://github.com/motiondivision/motion/pull/4179)。上游把依赖 `typeof process` 守卫的 `motion-utils` invariant 换成直接 `throw new Error`，并带上 troubleshooting 链接。motion-vue 的 [use-motion-state.ts](../../packages/motion/src/components/motion/use-motion-state.ts) 使用 `hey-listen` invariant，esm 产物直接判断 `process.env.NODE_ENV`，因此现有 strict 测试已经能抛出；本次仍按上游改为直接 `throw new Error` 并保留相同排查链接，不再依赖开发期 helper 的开关，同时更新 [lazy-motion.test.tsx](../../packages/motion/src/components/lazy-motion/__tests__/lazy-motion.test.tsx) 断言错误信息。 |
| `LazyMotion` 异步加载 features 前已变化的绑定 `MotionValue` 保持在当前值 | 必须跟进 | [上游提交](https://github.com/motiondivision/motion/commit/61c3ef28e13b6ad4a254ac74c2935d159e8ddd66)、[审查修复](https://github.com/motiondivision/motion/commit/5b8121f44cf430b7c89a49b90d9e6dda3f558224)、[PR #4169](https://github.com/motiondivision/motion/pull/4169)。上游改了 `framer-motion` 的 `use-visual-state` 与 `motion-dom` 的 `VisualElement` 构造函数；motion-vue 不使用 `use-visual-state`，而是在 [MotionState](../../packages/motion/src/state/motion-state.ts) 自行创建 `latestValues` 并构造 `VisualElement`。基线复现失败：`style={{ x }}` 的元素在 features 加载后 DOM 仍为 `none`；带 `initial={{ x: 100 }}` 时 `x` 从 200 被改回 100。已在 `MotionState` 构造时用 `scrapeHTMLMotionValuesFromProps` / `scrapeSVGMotionValuesFromProps` 与 `resolveMotionValue` 记录初始 `motionValues` 并传入 `visualState`，复用 15.0.3 `VisualElement` 的保留逻辑，并在晚挂载 `VisualElement` 后执行一次 `render()` 同步 DOM。新增 [lazy-m.test.tsx](../../packages/motion/src/components/lazy-motion/__tests__/lazy-m.test.tsx) 三个回归用例。 |
| WebKit 在滚动容器内拖动时由原生选择滚动撑大 `Reorder` 列表 | 必须跟进 | [上游提交](https://github.com/motiondivision/motion/commit/b3fb5ec0f76a7778dcfefda5920c6a7014c7791b)、[预算内写法](https://github.com/motiondivision/motion/commit/5bcbfbced1ea4f8af064ae9908bc7f093085292b)、[PR #4183](https://github.com/motiondivision/motion/pull/4183)。改动在 `motion-dom` 的 `PanSession`：滚动追踪提前到监听注册前，鼠标在滚动容器内拖动时 `pointermove` 使用非 passive 监听并 `preventDefault()`。motion-vue 的 drag / Reorder 共用移植版 [PanSession.ts](../../packages/motion/src/features/gestures/pan/PanSession.ts)，已按上游移植并新增 `defaultPrevented` 回归测试。 |
| drag 释放动画拆分到 `release.ts` / `component.ts`，独立 `drag()` 使用数值 inertia 驱动 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/bd502722102aa6341fb305fc79ac9eb59dc5668b)。组件的 `VisualElementDragControls` 仍通过 `animateMotionValue` 释放，motion-vue 的 drag fork 保持同一路径，无需拆分；公共入口转出的独立 `drag()`（[dom-exports.test.ts](../../packages/motion/src/components/__tests__/dom-exports.test.ts) 验证与 `motion-dom` 同一实现）直接使用上游新实现。 |
| `animationControls` 的懒加载 driver 注入、`m` 入口导出 `useAnimationControls`、feature definitions 初始化调整 | 无需跟进 | [上游提交](https://github.com/motiondivision/motion/commit/bd502722102aa6341fb305fc79ac9eb59dc5668b) 服务于 React 的 `motion/react-m` 懒加载拆包与手动订阅检查。motion-vue 是单一入口，没有 `motion-v/m` 子路径（见 [vite.size.config.mjs](../../packages/motion/vite.size.config.mjs) 说明）；[animation-controls.ts](../../packages/motion/src/animation/hooks/animation-controls.ts) 直接导入 `animateVisualElement` 与 `setTarget`，不需要 driver 注入；motion-dom 的 `AnimationState` 新增字段由 `createAnimationState` 自动返回，Vue 侧无调用变化。 |
| `Reorder.Item` 的 `zIndex` 改用 `useCombineMotionValues`，避免把 `useTransform` 的 mixer 带入懒加载 Reorder | 无需跟进 | [上游提交](https://github.com/motiondivision/motion/commit/bd502722102aa6341fb305fc79ac9eb59dc5668b) 是 React 懒加载 Reorder 的体积优化，并补了行为回归测试。motion-vue 的 [Item.vue](../../packages/motion/src/components/reorder/Item.vue) 使用自己的 `useTransform([point.x, point.y], ...)` 计算同一表达式，没有对应的拆包入口，行为不变。 |
| `MotionStyle` 在 csstype 3.2.4 下与 CSS `pathLength` 类型冲突 | 无需跟进 | [上游提交](https://github.com/motiondivision/motion/commit/ae447bca48e975d9ebfd7dc1cb35ad5a7ad73703)、[PR #4166](https://github.com/motiondivision/motion/pull/4166) 修改 React `CSSProperties` 的 `MotionStyle`。motion-vue 的 [MotionStyleProps](../../packages/motion/src/types/state.ts) 是自定义键集合，不从 React / csstype 的 `CSSProperties` 派生，公开类型测试通过，无需改动。 |
| `motion-dom` 导出重组（`feature-definitions`、`VisualElementDragControls` 改由 `component` 导出、`DragControlOptions` / `expectsResolvedDragConstraints`）与 Motion+ 导出守卫 | 已支持 | [导出重组](https://github.com/motiondivision/motion/commit/bd502722102aa6341fb305fc79ac9eb59dc5668b) 保留 motion-vue 使用的全部具名导出；升级后 `pnpm build` 与公开类型测试通过。Motion+ 导出清单（[da6bccb9](https://github.com/motiondivision/motion/commit/da6bccb9e24b3080df8397801fa86885e15b2847)、[PR #4174](https://github.com/motiondivision/motion/pull/4174)）是上游测试守卫，不参与 npm 运行时代码。 |
| 上游 framer-motion 体积预算上调 | 建议跟进 | 上游预算只覆盖自己的构建产物。motion-vue 有独立门禁；本次升级与适配后六个入口超出原预算，已按 [suggestedMaxSize](../../packages/motion/vite.size.config.mjs) 公式调整，其余三个入口仍低于原预算保持不变。 |
| 上游 dev 页面、Cypress / Jest 测试调整、`cross-spawn` 依赖升级、README / 合作伙伴移除、`react-sync` 注释与 `plans/*` | 无需跟进 | 均为上游仓库的测试基础设施、开发站点、文档或 React 专用入口，不进入运动库运行时；motion-vue 使用自己的单测与 E2E 作为集成验证。 |

## 实现内容

- 依赖：`framer-motion` 与 `motion-dom` 升至 `~15.0.3`，`motion-utils` 保持 `~15.0.0`。lockfile 只有 `framer-motion`、`motion-dom` 的 specifier、版本、integrity 与依赖关系变化，没有其他包漂移。
- pan / drag：[PanSession.ts](../../packages/motion/src/features/gestures/pan/PanSession.ts) 增加发起指针的 `pointerId` 归属判断、滚动容器内鼠标拖动的选择滚动防护，并把滚动追踪提前到指针监听注册前；[VisualElementDragControls.ts](../../packages/motion/src/features/gestures/drag/VisualElementDragControls.ts) 在新的 pointerdown 建立 session 前结束已有 session。
- 懒加载绑定值：[MotionState](../../packages/motion/src/state/motion-state.ts) 记录初始 `MotionValue` 快照并传给 `VisualElement`，在晚挂载后渲染一次，避免异步 features 到达前已变化的值被 `initial` 覆盖或停留在旧 DOM。
- strict：`use-motion-state.ts` 直接抛出带排查链接的错误，保留 `ignoreStrict` 警告分支。
- 体积预算：`motion`、`m`、`m-dom-animation`、`m-dom-max`、`animate`、`use-animate` 六个入口按 `suggestedMaxSize` 公式调整；`scroll`、`use-scroll`、`waapi-animate` 保持原预算。
- 测试：[lazy-m.test.tsx](../../packages/motion/src/components/lazy-motion/__tests__/lazy-m.test.tsx) 新增三个绑定 `MotionValue` 异步加载回归；[pan-session.test.ts](../../packages/motion/src/features/gestures/pan/__tests__/pan-session.test.ts) 新增四个指针归属 / 第二指针按下 / 选择滚动回归；[lazy-motion.test.tsx](../../packages/motion/src/components/lazy-motion/__tests__/lazy-motion.test.tsx) 断言 strict 错误信息。
- 文档：本文件；[CLAUDE.md](../../CLAUDE.md) 的集成版本说明更新为 `~15.0.3`。
- 没有改动 motion-v 的版本号，未发版、未打 tag、未发布 npm。

## 已执行的验证

验证环境为 macOS arm64、Node 24.22.1、pnpm 9.15.0。命令从仓库根目录运行。

| 命令 | 实际结果 |
| --- | --- |
| `pnpm install --frozen-lockfile --ignore-scripts` | exit 0，lockfile 与 `package.json` 一致，安装版本为 framer-motion 15.0.3、motion-dom 15.0.3、motion-utils 15.0.0。 |
| `pnpm build` | exit 0，motion 与 plugins 构建成功，声明生成无 TypeScript 诊断。 |
| `pnpm --filter motion-v exec vitest run --dom` | exit 0，44 个文件通过，344 passed、1 skipped、0 failed。基线为 44 个文件，337 passed、1 skipped；新增 7 个用例。 |
| `pnpm --filter motion-v exec vitest run --typecheck.only --typecheck.tsconfig tsconfig.public-types.json src/components/__tests__/fx.test-d.ts` | exit 0，1 个公开类型测试通过，零类型错误。 |
| `pnpm size` | 首次运行 exit 1，六个入口超预算；调整预算后 exit 0，9 passed、0 failed。 |
| `CI=1 pnpm exec playwright test --workers=2 --retries=0 --reporter=line` | exit 0，Chromium 与 WebKit 共 140 项，137 passed、3 skipped、0 failed。 |
| 变更 TypeScript 文件的 `pnpm exec eslint` | exit 0，无诊断。 |

red/green 证据：

- 新增的 `keeps a value changed before the features load` 与 `a value changed before the features load wins over initial` 在改造前的 `MotionState` 上失败：前者 `x.get()` 为 200 但 DOM `style.transform` 为 `none`；后者 `x.get()` 被重置为 100。改造后三个懒加载绑定值用例全部通过。
- 新增的 pan / drag 指针归属与选择滚动测试在旧 `PanSession` 上缺少 `pointerId` 阻止与 `preventDefault` 路径；移植上游逻辑后通过。
- strict 错误信息断言在改为直接 throw 后通过。

单元测试的一个既有 skip 位于 [press 测试](../../packages/motion/src/features/gestures/press/__tests__/press.test.ts)。E2E 的三个既有 skip 位于 [animate-view 测试](../../tests/animate-view.spec.ts)，原因是 WebKit 不暴露 View Transition pseudo-element animations。本次没有新增 skip。

## Gzip 体积与预算

[体积脚本](../../packages/motion/vite.size.config.mjs) 独立构建九个生产入口，打包 Motion 依赖，externalize Vue 与 VueUse，再 gzip。[门禁](../../packages/motion/scripts/bundlesize.mjs) 按未取整字节与预算比较，显示的 kB 为字节除以 1024。

| 入口 | 15.0.2 字节 | 15.0.3 字节 | 增量 | 15.0.3 kB | 原预算 kB | 最终预算 kB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| motion | 52193 | 53215 | +1022 | 51.97 | 51.02 | 52.02 |
| m | 5510 | 5841 | +331 | 5.70 | 5.44 | 5.76 |
| m + domAnimation | 34517 | 35311 | +794 | 34.48 | 33.76 | 34.54 |
| m + domMax | 52337 | 53351 | +1014 | 52.10 | 51.17 | 52.16 |
| animate | 29148 | 29740 | +592 | 29.04 | 28.52 | 29.10 |
| useAnimate | 29502 | 30114 | +612 | 29.41 | 28.87 | 29.46 |
| scroll | 3855 | 3888 | +33 | 3.80 | 3.81 | 3.81 |
| useScroll | 5646 | 5672 | +26 | 5.54 | 5.57 | 5.57 |
| WAAPI animate | 3248 | 3245 | -3 | 3.17 | 3.18 | 3.18 |

15.0.2 字节取自 [上一份升级对照](motion-15-0-2.md)。15.0.3 字节为本次在同一环境重新测量。六个调整后的预算均采用 `suggestedMaxSize` 公式，向上取整到 0.01 kB 后加 0.05 kB。

## 未解决与未纳入本次改动

- 本次没有修改 motion-v 的版本号，未发版、未打 tag、未发布 npm。
- 上游 changelog 的 `AnimatePresence` 退出项在 v15.0.3 源码中没有对应 diff，且 issue #4176 仍为 open；本次未实现 motion-vue 自己的相关改动，保持与上游 v15.0.3 源码一致。
- 没有运行上游 `motion` 仓库的测试。本次以上游 tag 的源码 diff、上游 PR 说明与 motion-vue 自身验证为准。
- 上游的 size budget、dev 页面、Motion+ 导出守卫与测试基础设施改动只服务于上游仓库，未复制到 motion-vue。

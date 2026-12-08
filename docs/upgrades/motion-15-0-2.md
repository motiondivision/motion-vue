# Motion 15.0.2 升级对照

本次对照以 motion-vue `a3a1ce0`（[PR #321](https://github.com/motiondivision/motion-vue/pull/321)，v2.13.0）为基线，比较上游 [v15.0.1 与 v15.0.2](https://github.com/motiondivision/motion/compare/v15.0.1...v15.0.2)，共 20 个提交，包含版本与 changelog 提交。目标版本为 [v15.0.2](https://github.com/motiondivision/motion/commit/a0edfa4242aa3571eaea010e258e702117a1be6e)。本次不修改 motion-v 的版本号，也不发版。

## 逐项评估

| 上游变化 | 评估 | Vue 对应实现与依据 |
| --- | --- | --- |
| `framer-motion` 与 `motion-dom` 版本 | 必须跟进 | [上游比较](https://github.com/motiondivision/motion/compare/v15.0.1...v15.0.2) 中 `framer-motion@15.0.2` 依赖 `motion-dom@15.0.2`。本地 [依赖](../../packages/motion/package.json) 更新至 `~15.0.2`，lockfile 只修改这两个包及 integrity。 |
| `motion-utils` 版本 | 无需跟进 | 上游最新稳定仍为 [15.0.0](https://www.npmjs.com/package/motion-utils/v/15.0.0)，15.0.2 的依赖也声明 `motion-utils: 15.0.0`。本地保持 `~15.0.0`。 |
| 不同 duration 的 transform 合成为一个 WAAPI 动画 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/291ebcc23bc9217f1d1aee9f81ad797b1ad8f32d)。改动只在 [motion-dom 的 TransformAnimation](https://github.com/motiondivision/motion/blob/v15.0.2/packages/motion-dom/src/animation/waapi/transforms/TransformAnimation.ts)，该模块不从 `motion-dom` 入口导出，也不在 motion-vue 中有副本。motion-vue 的 animation 通过 `createScopedAnimate`（[use-animate.ts](../../packages/motion/src/animation/hooks/use-animate.ts)）与 `animateVisualElement`（[animation-controls.ts](../../packages/motion/src/animation/hooks/animation-controls.ts)）进入同一实现，升级依赖后自动生效。 |
| 任意 easing 下保持精确的 span，其余按帧采样 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/3d5ed669f85ff67090a70edd57a21896fd7c5c75)。同一 `TransformAnimation.ts` 内部策略，无公开 API 变化。 |
| 已结束的 track 在 seek 或变速时重新构建、scroll timeline 不再切分 span、无运动区间不合成 | 已支持 | [上游审查修复](https://github.com/motiondivision/motion/commit/71e18d9823d0df16d21a528015701f9146dcf77e)。motion-vue 的 `useScroll` 走 `framer-motion/dom` 的 scroll 实现，最终使用同一份 `TransformAnimation`。 |
| 共享同一个结束计时器、曲线采样更粗、单值 span 半数采样 | 已支持 | [补齐结束计时器](https://github.com/motiondivision/motion/commit/b883eac6a71c42840c23014713b043dcac5fe6ef)、[单值 span 采样](https://github.com/motiondivision/motion/commit/db2e2d21928d018c8d523f052915a7560e51a6e4)。前者避免同一毫秒结束的动画各起一个 `setTimeout`，后者避免 Safari 因 `linear()` 在主线程运行。两者都是 `motion-dom` 内部实现的性能调整。 |
| 共享 offset 的 transform 直接合成、按索引查找 keyframe、降低合成启动成本 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/b6ddf3858b9c2d94835d9ddaebbde7f0e432349f)、[上游提交](https://github.com/motiondivision/motion/commit/291dd302db863be4d91a58c5816e0acaf319d696)。只在 `compose` 路径内部生效，不改变 motion-vue 的调用方式。 |
| 桌面布局 layer 预算从 400 降到 300 | 已支持 | [上游提交](https://github.com/motiondivision/motion/commit/b166769115edf3baa333353429468f36c74e8d3e)。改动位于 [create-projection-node.ts](https://github.com/motiondivision/motion/blob/v15.0.2/packages/motion-dom/src/projection/node/create-projection-node.ts) 的 `layerBudget`。motion-vue 的 [projection.ts](../../packages/motion/src/features/layout/projection.ts) 直接构造 `motion-dom` 的 `HTMLProjectionNode`，无需适配。 |
| 上游 framer-motion 体积预算随代码增长上调 | 建议跟进 | [上游提交](https://github.com/motiondivision/motion/commit/44c0e43e2d9639b657460cc3de9b90eb3adec427)、[上游提交](https://github.com/motiondivision/motion/commit/0fec44c3786b06ef8f21c835e4030e7d43db3009)。上游预算只覆盖自己的构建产物。motion-vue 有独立体积门禁，升级后五个含 animation 的入口超过原预算，已按仓库的 `suggestedMaxSize` 公式上调。 |
| 上游测试超时、采样与计时敏感测试的稳定化 | 无需跟进 | [超时修正](https://github.com/motiondivision/motion/commit/d413129edc7abc026ed2cf203083a1bed1eb609c)、[统一 30s 超时](https://github.com/motiondivision/motion/commit/dfab190f014d4996b2f711d8089bf7acfdd7eae1)、[两个时序测试稳定化](https://github.com/motiondivision/motion/commit/20ebed480c561984eb110f33423ad784747555fe)、[dragMomentum 等待首帧](https://github.com/motiondivision/motion/commit/27e4518e0b18a6d2203b9caabc757783f426274e)。均为上游测试基础设施。 |
| 上游 dev playground 与 will-change 测试页面调整 | 无需跟进 | [interrupt-spring 页面](https://github.com/motiondivision/motion/commit/20ebed480c561984eb110f33423ad784747555fe)、[will-change 页面](https://github.com/motiondivision/motion/commit/db25d68f64ca79b7ed16f26fd9799f50871db61b) 属于上游 dev 站点与测试夹具，不参与 npm 包。 |
| `CHANGELOG` 的 "Adjusting adaptive acceleration rules" | 已支持 | [上游 changelog](https://github.com/motiondivision/motion/commit/4c605d376efad5d3294e15b466c667ce49ed4ce7)。上游只给出一行摘要，从同版本提交看，对应上面的 layout layer 预算调整与 transform 合成性能调整，均由 `motion-dom` 提供。 |
| `lerna.json`、各包 version 与 gitHead | 必须跟进 | [v15.0.2 版本提交](https://github.com/motiondivision/motion/commit/a0edfa4242aa3571eaea010e258e702117a1be6e)。motion-vue 只跟进 npm 依赖版本，不跟进上游 monorepo 版本。 |

## 实现内容

- 依赖：`framer-motion` 与 `motion-dom` 升至 `~15.0.2`，`motion-utils` 保持 `~15.0.0`。lockfile 只有 `framer-motion` 与 `motion-dom` 的 specifier、版本、integrity 与依赖关系变化，没有其他包漂移。
- 体积预算：`motion`、`m-dom-animation`、`m-dom-max`、`animate`、`use-animate` 五个入口按 `suggestedMaxSize` 调整，其余入口保持原预算。
- 文档：本文件；[CLAUDE.md](../../CLAUDE.md) 的集成版本说明更新为 `~15.0.2`。
- 没有改动 Vue 适配代码。上游 `framer-motion` 包只有版本与体积预算变化，源码无改动；WAAPI transform 合成与布局 layer 预算都位于 `motion-dom` 内部，motion-vue 没有对应副本或包装实现。
- 没有新增测试。本次没有 Vue 侧代码路径变化，行为由 `motion-dom` 自带测试覆盖；motion-vue 的既有单测、类型测试与 E2E 作为集成验证。

## 已执行的验证

验证环境为 macOS arm64、Node 24.22.1、pnpm 9.15.0。命令从仓库根目录运行。

| 命令 | 实际结果 |
| --- | --- |
| `pnpm install --frozen-lockfile --ignore-scripts` | exit 0，lockfile 与 `package.json` 一致，安装版本为 framer-motion 15.0.2、motion-dom 15.0.2、motion-utils 15.0.0。 |
| `pnpm build` | exit 0，motion 与 plugins 构建成功，声明生成无 TypeScript 诊断。 |
| `pnpm --filter motion-v exec vitest run --dom` | exit 0，43 个文件通过，333 passed、1 skipped、0 failed；与 [15.0.1 升级时](motion-15-0-1.md) 的 333 passed、1 skipped 一致。 |
| `pnpm --filter motion-v exec vitest run --typecheck.only --typecheck.tsconfig tsconfig.public-types.json src/components/__tests__/fx.test-d.ts` | exit 0，1 个公开类型测试通过，零类型错误。 |
| `pnpm size` | 首次运行 exit 1，五个 animation 入口超预算；调整预算后 exit 0，9 passed、0 failed。 |
| `CI=1 pnpm exec playwright test --workers=2 --retries=0 --reporter=line` | exit 0，Chromium 与 WebKit 共 138 项，135 passed、3 skipped、0 failed。 |

## Gzip 体积与预算

[体积脚本](../../packages/motion/vite.size.config.mjs) 独立构建九个生产入口，打包 Motion 依赖，externalize Vue 与 VueUse，再 gzip。[门禁](../../packages/motion/scripts/bundlesize.mjs) 按未取整字节与预算比较，显示的 kB 为字节除以 1024。

| 入口 | 15.0.1 字节 | 15.0.2 字节 | 增量 | 15.0.2 kB | 原预算 kB | 最终预算 kB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| motion | 51425 | 52193 | +768 | 50.97 | 50.27 | 51.02 |
| m | 5510 | 5510 | 0 | 5.38 | 5.44 | 5.44 |
| m + domAnimation | 33761 | 34517 | +756 | 33.71 | 33.02 | 33.76 |
| m + domMax | 51576 | 52337 | +761 | 51.11 | 50.42 | 51.17 |
| animate | 28384 | 29148 | +764 | 28.46 | 27.77 | 28.52 |
| useAnimate | 28749 | 29502 | +753 | 28.81 | 28.13 | 28.87 |
| scroll | 3855 | 3855 | 0 | 3.76 | 3.81 | 3.81 |
| useScroll | 5646 | 5646 | 0 | 5.51 | 5.57 | 5.57 |
| WAAPI animate | 3248 | 3248 | 0 | 3.17 | 3.18 | 3.18 |

15.0.1 字节取自 [上一份升级对照](motion-15-0-1.md)。15.0.2 字节为本次在同一环境重新测量。五个调整后的预算均采用 `suggestedMaxSize` 公式，向上取整到 0.01 kB 后加 0.05 kB。

## 未解决与未纳入本次改动

- 本次没有修改 motion-v 的版本号，未发版、未打 tag、未发布 npm。
- 没有运行上游 `motion` 仓库的测试。本次以上游 tag 的源码 diff 与 motion-vue 自身验证为准。
- 上游的 size budget、dev 页面与测试超时改动只服务于上游仓库，未复制到 motion-vue。

# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.15.0] - 2026-12-21

### Changed

-   `animate`: WAAPI animations are grouped where possible.

### Fixed

-   `animate`: unitless SVG values such as `cx` and `r` animate as `px` in Firefox.
-   `animate`: timeline `playTo` stops markers at the target on overshoot.
-   `drag`: only the pointer that started a drag can move or end it.
-   `frame`: the animation loop keeps running after a callback throws.
-   `layout`: a fixed body scroll lock preserves layout coordinates, and shared layout exits no longer throw.
-   `LazyMotion`: motion values bound before async features load keep their value.
-   `Reorder`: wrapped items keep their layout during reorder, and scroll-container drags no longer expand the list in WebKit.

### Dependencies

-   Update `framer-motion` and `motion-dom` to `~15.0.3`.

## [2.14.1] - 2026-12-14

### Fixed

-   `stagger`: children entering in a later batch no longer inherit a stale entering set, keeping `delayChildren` delays correct.
-   `Motion` state unmounts for elements leaving through Vue's `<Transition>` or `<TransitionGroup>`.
-   `types`: motion components accept Vue's native `onDrag` and `style` attribute types.

## [2.14.0] - 2026-12-08

### Changed

-   `SVG`: animated values are written to `style` instead of SVG attributes, and `pathLength`/`pathOffset` defaults match CSS.

### Fixed

-   `drag`: relative `dragConstraints` resolve correctly after `onMeasureDragConstraints`.
-   `LazyMotion`: a rejected async `features` load no longer triggers an unhandled rejection.
-   `animate`: numeric strings in exponent notation parse correctly.

### Performance

-   `useInView` and `useScroll` share observers and stop polling with no subscribers.
-   Transform animations with different durations compose into fewer WAAPI animations.

### Dependencies

-   Update `framer-motion` and `motion-dom` to `~15.0.2`, and `motion-utils` to `~15.0.0`.

## [2.13.0] - 2026-11-18

### Added

-   `motion` components: add a Boolean `fx` prop for marking elements with an `fx` attribute.
-   `layout`: support `mass: "auto"` and preserve spring velocity when interrupted.
-   `spring`: respect velocity with `visualDuration` and `bounce`.

### Fixed

-   `AnimatePresence`: prevent premature removal during duplicate exits and call `onExitComplete` once per exit batch.
-   `pinch`: starting a drag during a snap animation no longer breaks the animation.
-   `motion.create`: preserve custom component prop inference, including required props.

### Dependencies

-   Update `framer-motion` and `motion-dom` to `~14.14.0`.

## [2.12.0] - 2026-11-11

### Added

-   `pinch` and `addPinchListeners`: gesture utilities for pinch and rotate on touch, trackpad and Safari gesture events.
-   `press`: `count`, `hold` and `repeat` options for multi-press, long press and repeating progress.

### Fixed

-   `animate`: a timeline made only of nested sequences is now recognised as a timeline.
-   `Reorder`: auto-scroll now only targets ancestors that can scroll on the drag axis, and clears every scrolled ancestor when the drag ends.

### Performance

-   Animation engine performance improvements.

### Dependencies

-   Update `framer-motion` and `motion-dom` to `~14.11.1`. `motion-utils` stays at `~14.7.0`.

## [2.11.1] - 2026-11-05

### Fixed

-   Children that mount after a parent gesture variant (`whileHover`, `whileInView`, `whileTap`) activates now adopt it.
-   `AnimatePresence`: elements mounted under a hidden ancestor no longer stay stuck at their exit values.

### Dependencies

-   Update `framer-motion` and `motion-dom` to `~14.9.1`. `motion-utils` stays at `~14.7.0`.

## [2.11.0] - 2026-11-03

### Added

-   `Reorder.Item`: use a roving tab index — only the last focused item, or the first rendered one, is in the tab order. When no item is grabbed, arrow keys move focus between rendered items; on `axis="xy"`, Up and Down move focus to the nearest item in the row above or below.

### Fixed

-   `MotionConfig`: forward `skipAnimations` to `motion` components and `v-motion` elements, so descendants actually skip animations.
-   `MotionConfig`: a nested `MotionConfig` that omits `skipAnimations` no longer resets it to `false`; it now keeps the parent value.

### Dependencies

-   Update `framer-motion` and `motion-dom` to `~14.9.0`. `motion-utils` stays at `~14.7.0`.

## [2.10.0] - 2026-10-31

### Added

-   `motion` components: add the `layoutAnchor` prop. Pass `{ x, y }` to choose where on the parent a layout animation is anchored, or `false` to disable relative projection. `motion-dom` already read this option, but it was never forwarded, so centered layouts drifted during parent layout animations.

### Fixed

-   `useTransform`: stop forwarding scroll acceleration when a mixer is supplied. WAAPI cannot invoke a mixer, so the accelerated transform bypassed it.
-   `useTransform`: pad accelerated scroll timeline endpoints so the clamped start and end values are no longer skipped.

### Dependencies

-   Update `framer-motion` and `motion-dom` to `~14.8.0`. `motion-utils` stays at `~14.7.0` because upstream published no `14.8.0`.

## [2.9.0] - 2026-10-28

### Added

-   `Reorder.Item`: make items focusable by default and support keyboard reordering. Press Space to grab or drop, arrow keys to move, and Escape to restore the order from before the grab. Set `tabindex="-1"` to disable the default focus behavior.
-   `Reorder.Group`: pass the moved value as the second argument to `onUpdate:values` listeners.
-   Add `useScopeMotion(domRef, setup, options?)` for scoped animations with reactive options and automatic cleanup.
-   `useScroll`: return `scrollXLength` and `scrollYLength` MotionValues for the maximum scroll offset of each axis.

### Fixed

-   `Reorder`: make edge auto-scroll speed consistent across refresh rates.
-   Resolve initial `x` and `y` values expressed as pixel strings or CSS variables when dragging.
-   Preserve drag direction locking and apply layout-shift compensation only to the dragged axes.
-   End drag gestures correctly when `drag` is disabled mid-gesture, preserving snap and inertia on the original drag axis.
-   Include `layoutScroll` ancestor offsets in ref-based `dragConstraints` and remeasure constraints after those ancestors scroll.
-   Avoid double-counting pending window scroll in drag pointer positions.
-   Fix `layoutId` handoffs to skip the incoming element's initial enter animation and preserve correct snapshots and default styles.
-   Keep `LayoutGroup` membership synchronized when `layout` or `layoutId` changes at runtime.
-   `useInView`: reset to not visible when the observed element is removed or replaced, while preserving the existing `once: true` behavior.

### Dependencies

-   Update `framer-motion` and `motion-dom` to `~14.7.1`, and `motion-utils` to `~14.7.0`.

## [2.2.0] - 2026-03-22

### Added

-   `useTransform`: accelerate propagation on value changes

## [2.1.0] - 2026-03-21

### Added

-   `useScroll`: `ScrollOffset` presets, scroll timeline acceleration, rest pass-through, `MaybeRefOrGetter` options typing.

### Changed

-   `useSpring`: rewrite with `motion-dom` `attachFollow`.

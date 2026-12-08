import { buildHTMLStyles, buildSVGAttrs, camelCaseAttributes, isSVGTag } from 'motion-dom'
import type { HTMLRenderState, SVGRenderState } from 'motion-dom'

function camelToDash(str: string) {
  return str.replace(/([A-Z])/g, match => `-${match.toLowerCase()}`)
}

function createHTMLRenderState(): HTMLRenderState {
  return {
    transform: {},
    transformOrigin: {},
    style: {},
    vars: {},
  }
}

function createSVGRenderState(): SVGRenderState {
  return {
    ...createHTMLRenderState(),
    attrs: {},
  }
}

export function createStyles(
  latestValues: Record<string, any>,
  transformTemplate?: Parameters<typeof buildHTMLStyles>[2],
): Record<string, any> | null {
  const state = createHTMLRenderState()
  buildHTMLStyles(state, latestValues, transformTemplate)
  const result: Record<string, any> = { ...state.style }
  // A template can return no transform: Vue would still write `transform:;`.
  if (result.transform === '')
    delete result.transform
  for (const key in state.vars) {
    result[key] = state.vars[key]
  }
  if (Object.keys(result).length === 0) {
    return null
  }
  return result
}

export function createSVGStyles(
  latestValues: Record<string, any>,
  tag: string,
  styleProp?: Record<string, any>,
): { attrs: Record<string, any>, style: Record<string, any> } {
  const state = createSVGRenderState()
  const values = { ...latestValues }
  /**
   * svgEffect's path dash leaves a gap of `1 - pathLength` and writes no
   * stroke-dashoffset without a pathOffset. buildSVGAttrs still defaults
   * to a gap of 1 and offset 0, so match the effect here.
   */
  if (values.pathLength !== undefined && values.pathSpacing === undefined)
    values.pathSpacing = 1 - Number(values.pathLength)
  const hasPathOffset = values.pathOffset !== undefined
  buildSVGAttrs(state, values, isSVGTag(tag), undefined, styleProp)
  if (!hasPathOffset)
    delete state.attrs.strokeDashoffset
  // Convert camelCase attr keys to dash-case for SVG (matching renderSVG behavior)
  const attrs: Record<string, any> = {}
  for (const key in state.attrs) {
    const attrKey = camelCaseAttributes.has(key) ? key : camelToDash(key)
    attrs[attrKey] = state.attrs[key]
  }
  return {
    attrs,
    style: { ...state.style, ...state.vars } as Record<string, any>,
  }
}

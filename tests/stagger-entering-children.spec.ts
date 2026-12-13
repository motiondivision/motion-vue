import { expect, test } from '@playwright/test'

/**
 * Regression coverage for https://github.com/motiondivision/motion-vue/issues/323
 *
 * Runs the reproduction from the issue: a child added to a mounted staggered
 * list, and the same children swapped under a plain Vue `<Transition>`.
 */
test.describe('stagger of children entering after mount', () => {
  function parseDelays(line: string) {
    const match = line.match(/\[(.*)\] ms/)
    if (!match)
      throw new Error(`No delays in log line: ${line}`)
    return match[1].split(',').map(value => Number.parseInt(value.trim(), 10))
  }

  async function readDelays(page: import('@playwright/test').Page, prefix: string) {
    const log = page.locator('#log')
    await expect(log).toContainText(prefix, { timeout: 5000 })
    const text = await log.innerText()
    const line = text.split('\n').filter(entry => entry.startsWith(prefix)).at(-1)!
    return parseDelays(line)
  }

  function expectDefaultStagger(delays: number[], label: string) {
    expect(delays, `${label} delays`).toHaveLength(3)
    expect(delays[0], `${label} first`).toBeLessThan(40)
    expect(delays[1] - delays[0], `${label} second`).toBeGreaterThan(55)
    expect(delays[1] - delays[0], `${label} second`).toBeLessThan(160)
    expect(delays[2] - delays[0], `${label} third`).toBeGreaterThan(155)
    expect(delays[2] - delays[0], `${label} third`).toBeLessThan(260)
  }

  test('late children use only the batch entering with them', async ({ page }) => {
    await page.goto('/stagger-entering-children', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(800)

    await page.click('#add')
    const added = await readDelays(page, 'add item 4')
    expect(added).toEqual([0])

    const page2 = ['b', 'a', 'b']
    for (const [index, target] of page2.entries()) {
      await page.click('#swap')
      const delays = await readDelays(page, `swap to ${target}`)
      expectDefaultStagger(delays, `swap ${index + 1}`)
      await page.waitForTimeout(400)
    }

    await page.click('#swap-plain')
    const control = await readDelays(page, 'plain swap to b')
    expectDefaultStagger(control, 'control swap')
  })
})

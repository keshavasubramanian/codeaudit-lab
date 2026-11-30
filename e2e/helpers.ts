import { expect, type Locator, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

export const STORAGE_KEY = 'codeaudit-lab-session-v1'
export const NOTE = 'Duplicate check keeps the latest request, not the earliest.'
export const FIXED_CODE = readFileSync(new URL('../python/fixed.py', import.meta.url), 'utf8')
export const BILL_FIXED_CODE = readFileSync(new URL('../python/bill_fixed.py', import.meta.url), 'utf8')
export const GRADES_FIXED_CODE = readFileSync(new URL('../python/grades_fixed.py', import.meta.url), 'utf8')

/** The only place that knows how the fix-lab editor is built (textarea today, CodeMirror later). */
function editorRoot(page: Page): Locator {
  const container = page.locator('[data-testid="fixlab-editor"]')
  return container.or(page.locator('#fixlab-editor')).first()
}

export async function setEditorCode(page: Page, code: string): Promise<void> {
  const root = editorRoot(page)
  await root.waitFor()
  const tag = await root.evaluate((el) => el.tagName)
  if (tag === 'TEXTAREA') {
    await root.fill(code)
    return
  }
  // Rich editor (e.g. CodeMirror): focus the editable area, select all, replace via insertText.
  const editable = root.locator('[contenteditable="true"], textarea').first()
  await editable.click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('Delete')
  await page.keyboard.insertText(code)
}

export async function getEditorCode(page: Page): Promise<string> {
  const root = editorRoot(page)
  const tag = await root.evaluate((el) => el.tagName)
  if (tag === 'TEXTAREA') return root.inputValue()
  const content = root.locator('.cm-content').first()
  return (await content.count()) ? content.innerText() : root.innerText()
}

/** Welcome page: select a challenge card by its title (RSVP is the default). */
export async function pickChallenge(page: Page, title: string): Promise<void> {
  await page.getByRole('radio', { name: title }).check()
}

export async function startAudit(page: Page, challengeTitle?: string): Promise<void> {
  await page.goto('/')
  if (challengeTitle) await pickChallenge(page, challengeTitle)
  await page.getByRole('button', { name: 'Start Code Audit' }).click()
  await expect(page.getByRole('heading', { name: /Audit the AI/ })).toBeVisible()
}

export async function fillAudit(page: Page, note = NOTE, line = 18): Promise<void> {
  await page.getByRole('button', { name: `Flag line ${line}` }).click()
  await page.getByPlaceholder('What looks wrong, and on which line?').first().fill(note)
}

export async function submitAudit(page: Page): Promise<void> {
  await page.getByRole('button', { name: /Submit Findings/ }).click()
  await expect(page.getByRole('heading', { name: /What the red pen found/ })).toBeVisible()
}

/** Fix panel, first step: skip the optional "which checks will fail?" guess. */
export async function skipPrediction(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Skip prediction' }).click()
  await expect(page.getByRole('button', { name: 'Run tests' })).toBeVisible()
}

export async function toReflection(page: Page): Promise<void> {
  // The walkthrough (and the Continue button) appear once the predict card is answered or skipped.
  const skip = page.getByRole('button', { name: 'Skip prediction' })
  if (await skip.isVisible()) await skip.click()
  await page.getByRole('button', { name: 'Continue to Reflection' }).click()
  await expect(page.getByRole('heading', { name: /Before you put the pen down/ })).toBeVisible()
}

export async function finishSession(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Finish Session' }).click()
  await expect(page.getByRole('heading', { name: /Session/ })).toBeVisible()
}

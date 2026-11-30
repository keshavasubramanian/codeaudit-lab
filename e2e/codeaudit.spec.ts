import { expect, test } from '@playwright/test'
import {
  BILL_FIXED_CODE, FIXED_CODE, GRADES_FIXED_CODE, NOTE, STORAGE_KEY, fillAudit, finishSession, getEditorCode, setEditorCode,
  skipPrediction, startAudit, submitAudit, toReflection,
} from './helpers'

test.describe('intro', () => {
  test.use({ reducedMotion: 'no-preference' })
  test('intro plays straight away (no start card, no sound switch); "Skip intro" leads to Welcome', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: /Begin/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Sound (on|off)/ })).toHaveCount(0)
    const skip = page.getByRole('button', { name: 'Skip intro →' })
    await expect(skip).toBeVisible()
    await skip.click()
    await expect(page.getByRole('button', { name: 'Start Code Audit' })).toBeVisible()
  })
})

test('answering the confidence question keeps "Start Code Audit"', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('radio', { name: '2' }).check()
  await expect(page.getByRole('button', { name: 'Start Code Audit' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue where you left off' })).toHaveCount(0)
})

test('reduced motion skips the intro', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Start Code Audit' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Skip intro →' })).toHaveCount(0)
})

test('happy path to Completion includes the student note in the summary', async ({ page }) => {
  await startAudit(page)
  await fillAudit(page)
  await submitAudit(page)
  await toReflection(page)
  await page.getByLabel(/Which issue surprised you most/).fill('The dedupe order.')
  await page.getByRole('group', { name: /how useful was this activity/ }).getByRole('radio', { name: '4' }).check()
  await finishSession(page)
  const summary = page.getByLabel('Feedback summary text')
  await expect(summary).toHaveValue(new RegExp(NOTE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  await expect(summary).toHaveValue(/Usefulness \(1-5\): 4/)
  await expect(page.getByRole('button', { name: 'Copy feedback summary' })).toBeVisible()
})

test('answer key is hidden in facilitator notes until Guided Review', async ({ page }) => {
  await startAudit(page)
  await page.getByRole('button', { name: 'Facilitator notes' }).click()
  await expect(page.getByText(/Hidden until the current participant reaches Guided Review/)).toBeVisible()
  await expect(page.locator('details summary')).toHaveCount(0)
  await page.getByRole('button', { name: 'Hide facilitator notes' }).click()

  await fillAudit(page)
  await submitAudit(page)
  // Still hidden while the predict card is up, so the guess can't be looked up.
  await page.getByRole('button', { name: 'Facilitator notes' }).click()
  await expect(page.locator('.facilitator__panel details')).toHaveCount(0)
  await page.getByRole('button', { name: 'Hide facilitator notes' }).click()
  await skipPrediction(page)
  await page.getByRole('button', { name: 'Facilitator notes' }).click()
  await expect(page.getByText(/Hidden until the current participant/)).toHaveCount(0)
  await expect(page.locator('.facilitator__panel details')).toHaveCount(3)
})

test('back navigation keeps the notes', async ({ page }) => {
  await startAudit(page)
  await fillAudit(page)
  await submitAudit(page)
  await page.getByRole('button', { name: /Back to your findings/ }).click()
  await expect(page.getByRole('heading', { name: /Audit the AI/ })).toBeVisible()
  await expect(page.getByPlaceholder('What looks wrong, and on which line?').first()).toHaveValue(NOTE)
  await submitAudit(page)
  await toReflection(page)
  await page.getByRole('button', { name: /Back to Guided Review/ }).click()
  await expect(page.getByRole('heading', { name: /What the red pen found/ })).toBeVisible()
})

test('submitting with no notes shows a warning and stays on the audit', async ({ page }) => {
  await startAudit(page)
  await page.getByRole('button', { name: /Submit Findings/ }).click()
  await expect(page.getByRole('alert')).toContainText('Jot down at least one observation')
  await expect(page.getByRole('heading', { name: /Audit the AI/ })).toBeVisible()
})

test('reload keeps progress', async ({ page }) => {
  await startAudit(page)
  await fillAudit(page)
  await submitAudit(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: /What the red pen found/ })).toBeVisible()
  await page.getByRole('button', { name: /Back to your findings/ }).click()
  await expect(page.getByPlaceholder('What looks wrong, and on which line?').first()).toHaveValue(NOTE)
})

test('Reset session returns to Welcome and clears storage', async ({ page }) => {
  await startAudit(page)
  await fillAudit(page)
  await submitAudit(page)
  await toReflection(page)
  await finishSession(page)
  await page.getByRole('button', { name: 'Reset session' }).click()
  await expect(page.getByRole('button', { name: 'Start Code Audit' })).toBeVisible()
  const stored = await page.evaluate((k) => localStorage.getItem(k), STORAGE_KEY)
  // Either removed, or rewritten as a fresh welcome-step session with none of the student's text.
  if (stored !== null) {
    expect(stored).not.toContain(NOTE)
    expect(JSON.parse(stored).step).toBe('welcome')
  }
  await page.reload()
  await expect(page.getByRole('button', { name: 'Start Code Audit' })).toBeVisible()
})

test('fix-and-test: AI draft scores 5 of 8, corrected code scores 8 of 8', async ({ page }) => {
  test.setTimeout(240_000)
  await startAudit(page)
  await fillAudit(page)
  await submitAudit(page)
  await skipPrediction(page)

  const score = page.locator('.fixlab-score')
  const run = page.getByRole('button', { name: 'Run tests' })

  expect(await getEditorCode(page)).toContain('def allocate_event_spots')
  await run.click()
  await expect(score).toHaveText(/5 of 8 checks pass/, { timeout: 60_000 })

  await setEditorCode(page, FIXED_CODE)
  await run.click()
  await expect(score).toHaveText(/8 of 8 checks pass — all three issues fixed\./, { timeout: 60_000 })
})

test.describe('challenge chooser', () => {
  test('defaults to the RSVP challenge and lists all three', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('radio')).toHaveCount(3 + 5) // 3 challenges + 5 confidence options
    await expect(page.getByRole('radio', { name: /Event RSVP allocation/ })).toBeChecked()
  })

  test('is hidden once the audit has started; Start over brings it back', async ({ page }) => {
    await startAudit(page, 'Splitting a shared bill')
    await expect(page.locator('code', { hasText: 'def split_bill' }).first()).toBeVisible()
    await page.getByRole('button', { name: 'CodeAudit Lab home' }).click()
    await expect(page.getByRole('radio', { name: /Splitting a shared bill/ })).toHaveCount(0)
    await expect(page.getByText(/Current challenge:/)).toContainText('Splitting a shared bill')
    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Start over' }).click()
    await expect(page.getByRole('radio', { name: /Event RSVP allocation/ })).toBeChecked()
  })

  test('a saved session without challengeId loads as RSVP', async ({ page }) => {
    await page.addInitScript(([key]) => {
      localStorage.setItem(key, JSON.stringify({ step: 'audit', startedAt: new Date().toISOString() }))
    }, [STORAGE_KEY])
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Flag line 18' })).toBeVisible()
    await expect(page.getByText('def allocate_event_spots(capacity, requests):')).toBeVisible()
  })
})

const NEW_CHALLENGES = [
  { title: 'Splitting a shared bill', fn: 'split_bill', line: 22, fixed: BILL_FIXED_CODE, answerTitle: /Tip charged on the tax/ },
  { title: 'Late-penalised grade average', fn: 'course_average', line: 14, fixed: GRADES_FIXED_CODE, answerTitle: /Dropping before penalising/ },
]

for (const c of NEW_CHALLENGES) {
  test(`${c.title}: review shows its answers; draft fails 3 checks, corrected code passes all`, async ({ page }) => {
    test.setTimeout(240_000)
    await startAudit(page, c.title)
    await fillAudit(page, 'Something looks off here.', c.line)
    await submitAudit(page)
    await skipPrediction(page)
    await expect(page.getByRole('heading', { name: c.answerTitle })).toBeVisible()
    await expect(page.getByText(/You flagged line/).first()).toBeVisible()

    const score = page.locator('.fixlab-score')
    const run = page.getByRole('button', { name: 'Run tests' })
    expect(await getEditorCode(page)).toContain(`def ${c.fn}`)
    await run.click()
    await expect(score).toHaveText(/5 of 8 checks pass/, { timeout: 60_000 })
    await expect(page.locator('.fixlab-checks li.is-fail')).toHaveCount(3)

    await setEditorCode(page, c.fixed)
    await run.click()
    await expect(score).toHaveText(/8 of 8 checks pass — all three issues fixed\./, { timeout: 60_000 })

    await page.getByRole('button', { name: 'Facilitator notes' }).click()
    await expect(page.locator('.facilitator__panel details')).toHaveCount(3)
    await page.getByRole('button', { name: 'Hide facilitator notes' }).click()

    await toReflection(page)
    await finishSession(page)
    await expect(page.getByLabel('Feedback summary text')).toHaveValue(new RegExp(`Challenge: ${c.title} \\(${c.fn}\\)`))
  })
}

test.describe('phone width', () => {
  test.use({ viewport: { width: 375, height: 812 } })
  for (const step of ['welcome', 'audit', 'review', 'reflection', 'completion']) {
    test(`${step} page has no sideways scroll at 375 px`, async ({ page }) => {
      await page.addInitScript(([key, s]) => {
        if (!sessionStorage.getItem('seeded')) {
          localStorage.setItem(key, JSON.stringify({ step: s, startedAt: new Date().toISOString(), suspiciousLines: [7, 31] }))
          sessionStorage.setItem('seeded', '1')
        }
      }, [STORAGE_KEY, step])
      await page.goto('/')
      await expect(page.locator('h1').first()).toBeVisible()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    })
  }
})

test.describe('predict before you test', () => {
  const guessBox = (page: import('@playwright/test').Page, name: string) => page.getByRole('checkbox', { name })

  test('guess, run, compare: recap is neutral, survives reload, and lands in the summary', async ({ page }) => {
    test.setTimeout(240_000)
    await startAudit(page)
    await fillAudit(page)
    await submitAudit(page)

    // The predict step comes first, before the walkthrough: no answers, editor, Run or Continue button yet.
    await expect(page.getByRole('group', { name: /Which checks do you think the AI draft will fail/ })).toBeVisible()
    await expect(page.locator('.answer')).toHaveCount(0)
    await expect(page.locator('.full-diff')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Run tests' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Continue to Reflection' })).toHaveCount(0)
    await expect(page.locator('[data-testid="fixlab-editor"]')).toHaveCount(0)

    // One right guess (negative), one wrong guess (zero passes); duplicate and scale are surprises.
    await guessBox(page, 'Capacity −1 confirms nobody').check()
    await guessBox(page, 'Capacity 0 confirms nobody').check()
    await page.getByRole('button', { name: /Lock in my guess/ }).click()

    // Locking in reveals the walkthrough and runs the untouched draft.
    await expect(page.locator('.answer')).toHaveCount(3)
    await expect(page.getByText('Your guess is locked in.')).toBeVisible()
    const recap = page.locator('.fixlab-recap')
    await expect(recap).toContainText('You predicted 1 of the 3 checks that fail.', { timeout: 60_000 })
    await expect(recap).toContainText('2 failures came as a surprise.')
    await expect(recap).toContainText('1 check you expected to fail passed.')
    await expect(recap).not.toContainText(/score|wrong answer|incorrect/i)
    await expect(page.locator('.fixlab-score')).toHaveText(/5 of 8 checks pass/)
    await expect(page.locator('[data-testid="fixlab-editor"]')).toBeVisible()

    // A refresh keeps the guess and the comparison, and does not ask again.
    await page.reload()
    await expect(page.locator('.fixlab-recap')).toContainText('You predicted 1 of the 3 checks that fail.')
    await expect(page.getByRole('group', { name: /Which checks do you think/ })).toHaveCount(0)

    // Fixing the code does not rewrite what the student predicted about the draft.
    await setEditorCode(page, FIXED_CODE)
    await page.getByRole('button', { name: 'Run tests' }).click()
    await expect(page.locator('.fixlab-score')).toHaveText(/8 of 8 checks pass/, { timeout: 60_000 })
    await expect(page.locator('.fixlab-recap')).toContainText('You predicted 1 of the 3 checks that fail.')

    await toReflection(page)
    await finishSession(page)
    const summary = await page.getByLabel('Feedback summary text').inputValue()
    expect(summary).toContain('Prediction before the first run (optional):')
    expect(summary).toContain('Expected to fail: Capacity −1 confirms nobody; Capacity 0 confirms nobody')
    expect(summary).toContain('Actually failed: Capacity −1 confirms nobody;')
    expect(summary).toContain('You predicted 1 of the 3 checks that fail.')
  })

  test('a perfect guess says nothing surprised you', async ({ page }) => {
    test.setTimeout(240_000)
    await startAudit(page)
    await fillAudit(page)
    await submitAudit(page)
    await guessBox(page, 'Capacity −1 confirms nobody').check()
    await guessBox(page, "A student's earliest request wins, even if it arrives later in the list").check()
    await guessBox(page, 'Handles 6,000 unique students quickly').check()
    await page.getByRole('button', { name: /Lock in my guess/ }).click()
    await expect(page.locator('.fixlab-recap')).toContainText('You predicted 3 of the 3 checks that fail. Nothing surprised you.', { timeout: 60_000 })
  })

  test('skipping works: editor appears, no recap, summary says skipped', async ({ page }) => {
    await startAudit(page)
    await fillAudit(page)
    await submitAudit(page)
    await skipPrediction(page)
    await expect(page.locator('[data-testid="fixlab-editor"]')).toBeVisible()
    await expect(page.locator('.fixlab-recap')).toHaveCount(0)
    await toReflection(page)
    await finishSession(page)
    expect(await page.getByLabel('Feedback summary text').inputValue()).toContain('Prediction before the first run (optional): skipped')
  })

  test('the predict step works for the other challenges too', async ({ page }) => {
    await startAudit(page, 'Splitting a shared bill')
    await fillAudit(page, 'Something looks off here.', 22)
    await submitAudit(page)
    await expect(page.getByRole('checkbox')).toHaveCount(8)
    await expect(guessBox(page, 'A $19.99 bill is charged as exactly $19.99')).toBeVisible()
  })

  test('a session that already started editing goes straight to the editor', async ({ page }) => {
    await page.addInitScript(([key]) => {
      if (!sessionStorage.getItem('seeded')) {
        localStorage.setItem(key, JSON.stringify({ step: 'review', startedAt: new Date().toISOString(), fixCode: 'def allocate_event_spots(capacity, requests):\n    return {}' }))
        sessionStorage.setItem('seeded', '1')
      }
    }, [STORAGE_KEY])
    await page.goto('/')
    await expect(page.locator('[data-testid="fixlab-editor"]')).toBeVisible()
    await expect(page.getByRole('group', { name: /Which checks do you think/ })).toHaveCount(0)
    await expect(page.locator('.answer')).toHaveCount(3)
  })

  test.describe('at phone width', () => {
    test.use({ viewport: { width: 375, height: 812 } })
    test('predict card and recap fit without sideways scroll', async ({ page }) => {
      await page.addInitScript(([key]) => {
        if (!sessionStorage.getItem('seeded')) {
          localStorage.setItem(key, JSON.stringify({
            step: 'review', startedAt: new Date().toISOString(),
            prediction: { skipped: false, expectedFail: ['negative', 'zero'], actualFail: ['negative', 'duplicate', 'scale'] },
          }))
          sessionStorage.setItem('seeded', '1')
        }
      }, [STORAGE_KEY])
      await page.goto('/')
      await expect(page.locator('.fixlab-recap')).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    })
  })
})

test.describe('motion', () => {
  // The rest of the suite runs with reduced motion; these tests need the animated path.
  test.use({ reducedMotion: 'no-preference' })
  async function startAnimated(page: import('@playwright/test').Page) {
    await page.goto('/')
    await page.getByRole('button', { name: 'Skip intro →' }).click()
    await page.getByRole('button', { name: 'Start Code Audit' }).click()
    await expect(page.getByRole('heading', { name: /Audit the AI/ })).toBeVisible()
  }

  test('results tick in, and only an all-pass run gets the Reviewed stamp', async ({ page }) => {
    test.setTimeout(240_000)
    await startAnimated(page)
    await fillAudit(page)
    await submitAudit(page)
    await skipPrediction(page)
    await page.getByRole('button', { name: 'Run tests' }).click()
    // While ticking, the score reads "Checking n of 8…" and the not-yet-shown rows are pending.
    await expect(page.locator('.fixlab-score.is-ticking')).toBeVisible({ timeout: 60_000 })
    await expect(page.locator('.fixlab-score')).toHaveText(/5 of 8 checks pass/, { timeout: 60_000 })
    await expect(page.locator('.fixlab-checks li.is-pending')).toHaveCount(0)
    await expect(page.locator('.review-stamp')).toHaveCount(0)

    await setEditorCode(page, FIXED_CODE)
    await page.getByRole('button', { name: 'Run tests' }).click()
    await expect(page.locator('.fixlab-score')).toHaveText(/8 of 8 checks pass/, { timeout: 60_000 })
    await expect(page.locator('.review-stamp')).toBeVisible()
    // Animated path: the walkthrough cards really are animated.
    expect(await page.locator('.answer').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('hand-back')
  })

  test('flagging a line draws a pen circle; unflagging removes it', async ({ page }) => {
    await startAnimated(page)
    const flag = page.getByRole('button', { name: 'Flag line 18' })
    await flag.click()
    await expect(page.getByRole('button', { name: 'Unflag line 18' }).locator('.pen-circle')).toHaveCount(1)
    await page.getByRole('button', { name: 'Unflag line 18' }).click()
    await expect(page.locator('.code-ln .pen-circle')).toHaveCount(0)
  })

  test('with reduced motion: no animations and results appear at once', async ({ page }) => {
    test.setTimeout(240_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await startAudit(page)
    await fillAudit(page)
    await submitAudit(page)
    await skipPrediction(page)
    expect(await page.locator('.answer').first().evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    expect(await page.locator('.page-turn').evaluate((el) => getComputedStyle(el).animationName)).toBe('none')
    await page.getByRole('button', { name: 'Run tests' }).click()
    await expect(page.locator('.fixlab-score')).toHaveText(/5 of 8 checks pass/, { timeout: 60_000 })
    await expect(page.locator('.fixlab-score.is-ticking')).toHaveCount(0)
  })
})

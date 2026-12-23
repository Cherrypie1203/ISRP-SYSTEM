import { test, expect } from '@playwright/test'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Helper to seed localStorage with a fixture and session
async function seedDB(page, fixturePath, userId) {
  const db = fs.readFileSync(fixturePath, 'utf-8')
  // navigate to root, seed localStorage, then reload so AuthProvider picks it up
  await page.goto('/')
  await page.evaluate(({ data, uid }) => {
    localStorage.setItem('isrp_db_v2', data)
    localStorage.setItem('isrp_session', uid)
  }, { data: db, uid: userId })
  await page.reload()
}

// Helper to switch session user only (preserves isrp_db_v2)
async function setSession(page, userId) {
  await page.evaluate((uid) => {
    localStorage.setItem('isrp_session', uid)
  }, userId)
  await page.reload()
}

test.describe('Verify + Stage flow', () => {
  test('chair verifies document and endorses; dean endorses to OVCAA; OVCAA qualifies; CAPP finalizes', async ({ page, baseURL }) => {
    const fixture = path.join(__dirname, 'fixtures', 'db_full.json')

    // Chair: verify document and endorse to dean
    // attach console listeners for debug
    page.on('console', (m) => console.log('PAGE LOG:', m.text()))
    page.on('pageerror', (err) => console.log('PAGE ERROR:', err.message))
    await seedDB(page, fixture, 'usr_chair')
    await page.goto(`${baseURL}/applications/app_cherry`)
    await page.waitForTimeout(500)
    console.log('URL after nav:', page.url())
    const snippet = await page.content()
    console.log('HTML snippet:', snippet.slice(0, 800))
    await page.screenshot({ path: 'e2e/verify-debug-chair.png', fullPage: true })
    await expect(page.locator('text=Endorse to College Dean')).toBeVisible()
    // verify document
    await expect(page.locator('text=TOR-Cherry.pdf')).toBeVisible()
    await page.locator('text=✓ Mark verified').click()
    await expect(page.locator('text=✓ Verified')).toBeVisible()
    // endorse
    await page.locator('text=Endorse to College Dean').click()
    // inspect DB in localStorage to see if stage was updated
    const newStage = await page.evaluate(() => {
      const db = JSON.parse(localStorage.getItem('isrp_db_v2') || '{}')
      const app = (db.applications || []).find(a => a.id === 'app_cherry')
      console.log('DB stage after endorse:', app && app.stage)
      return app && app.stage
    })
    console.log('Node sees stage after endorse:', newStage)
    // reload so updated stage persisted in localStorage is reflected
    await page.waitForTimeout(250)
    await page.reload()

    // Dean: endorse to OVCAA (switch session only, preserve DB updates)
    await setSession(page, 'usr_dept')
    await page.goto(`${baseURL}/applications/app_cherry`)
    // Dean should now see the college endorsement stage (badge) and the OVCAA endorse action
    await expect(page.locator('.badge', { hasText: /^College Dean Review$/ })).toBeVisible()
    await expect(page.locator('text=Endorse to OVCAA')).toBeVisible()
    await page.locator('text=Endorse to OVCAA').click()
    await page.waitForTimeout(250)
    await page.reload()
    await expect(page.locator('.badge', { hasText: /^OVCAA Review$/ })).toBeVisible()

    // OVCAA: mark Qualified
    await setSession(page, 'usr_ovcaa')
    await page.goto(`${baseURL}/applications/app_cherry`)
    await expect(page.locator('text=Mark Qualified → CAPP')).toBeVisible()
    await page.locator('text=Mark Qualified → CAPP').click()
    await page.waitForTimeout(250)
    await page.reload()
    await expect(page.locator('.badge', { hasText: /^CAPP Evaluation$/ })).toBeVisible()

    // CAPP: finalize scores and forward
    await setSession(page, 'usr_capp')
    await page.goto(`${baseURL}/applications/app_cherry`)
    await expect(page.locator('text=Finalize Scores → APC/USAPP')).toBeVisible()
    await page.locator('text=Finalize Scores → APC/USAPP').click()
    await page.waitForTimeout(250)
    await page.reload()
    await expect(page.locator('.badge', { hasText: /^APC \/ USAPP Review$/ })).toBeVisible()
  })
})

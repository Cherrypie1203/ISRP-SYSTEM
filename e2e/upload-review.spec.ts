import { test, expect } from '@playwright/test'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

test.describe('Upload and basic review flow', () => {
  test('faculty can upload a document and see it listed', async ({ page, baseURL }) => {
    // simulate demo session (local mode)
    // capture browser console and page errors for debugging
    page.on('console', (m) => console.log('PAGE LOG:', m.text()))
    page.on('pageerror', (err) => console.log('PAGE ERROR:', err.message))
    // seed a minimal local DB snapshot and session before the app initializes
    const db = fs.readFileSync(path.join(__dirname, 'fixtures', 'db.json'), 'utf-8')
    await page.addInitScript((data) => {
      localStorage.setItem('isrp_db_v2', data)
      localStorage.setItem('isrp_session', 'usr_cherry')
    }, db)
    await page.goto(`${baseURL}/applications/new`)
    // give the app a moment to bootstrap and render, then capture state for debugging
    await page.waitForTimeout(1000)
    const url = page.url()
    console.log('PAGE URL:', url)
    const html = await page.content()
    console.log('HTML snippet:', html.slice(0, 1000))
    await page.screenshot({ path: 'e2e/debug-snap.png', fullPage: true })
    // wait for the Documents section to be available
    await expect(page.locator('text=Supporting Documents')).toBeVisible()

    // upload fixture
    const filePath = path.join(__dirname, 'fixtures', 'sample.pdf')
    const input = page.locator('input[type="file"]')
    await input.setInputFiles(filePath)

    // after upload the filename should appear in the Documents section
    await expect(page.locator('text=sample.pdf')).toBeVisible()
  })
})

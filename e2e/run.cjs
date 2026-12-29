// Browser journeys against the built app. Run `npm run build` first. Needs Playwright with Chromium.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path')
const root = path.join(__dirname, '../dist'), shots = path.join(__dirname, '../.shots'), axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
fs.mkdirSync(shots, { recursive: true })
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
const server = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); fs.readFile(f, (e, b) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'text/plain' }).end(b)) })
let failed = 0
const ok = (c, m) => { if (!c) { failed++; console.log('FAIL', m) } }
const D = 86400000, H = 3600000

async function fresh(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'allow', reducedMotion: 'reduce', timezoneId: 'America/New_York', bypassCSP: true, ...opt }), p = await ctx.newPage()
  p.setDefaultTimeout(6000)
  p.on('pageerror', (e) => ok(false, 'page error ' + e)); p.on('console', (m) => m.type() === 'error' && ok(false, 'console ' + m.text()))
  p.on('request', (r) => ok(/^(http:\/\/localhost|data:|blob:)/.test(r.url()), 'outside request ' + r.url()))
  p.tap2 = (n) => p.getByRole('button', { name: n, exact: true }).click()
  p.see = async (t) => { try { await p.getByText(t).first().waitFor() } catch { ok(false, `not shown: ${t}`); await p.screenshot({ path: `${shots}/fail-${failed}.png` }) } }
  return p
}
async function check(p, name, shot = true) {
  await p.waitForTimeout(60)
  if (shot) await p.screenshot({ path: `${shots}/${name}.png` })
  const r = await p.evaluate(() => {
    const small = [...document.querySelectorAll('button,a.btn,input:not([hidden]),textarea')].map((e) => [e.textContent || e.tagName, e.getBoundingClientRect()]).filter(([, r]) => r.width && (r.height < 43.9 || r.width < 43.9)).map(([t, r]) => `${t} ${r.width | 0}x${r.height | 0}`)
    const cut = [...document.querySelectorAll('button,a.btn')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent)
    return { wide: document.documentElement.scrollWidth - innerWidth, small, cut }
  })
  ok(r.wide <= 0, `${name}: overflows by ${r.wide}`); ok(!r.small.length, `${name}: small targets ${r.small}`); ok(!r.cut.length, `${name}: cut off ${r.cut}`)
  await p.evaluate(axe)
  const v = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], rules: { 'target-size': { enabled: false } } })) // sizes are checked above; the sticky dock confuses this rule
  for (const x of v.violations) ok(false, `${name}: axe ${x.id} ${x.nodes.slice(0, 3).map((n) => n.html.slice(0, 120)).join(' | ')}`)
}
function sample(now) {
  const z = 'America/New_York', a = now - 45 * D, drank = a + 29 * D + 5 * H, restart = now - 12 * D - 7 * H, id = (i) => 'id' + i
  const acts = ['walk', 'eat'], day = (n) => new Date(now - n * D).toISOString().slice(0, 10)
  return { app: 'dope-sauce', version: 1, exportedAt: now, data: {
    settings: { status: 'stopped', risk: 'no', riskAt: a, weeklySpend: 90, triggerTimes: ['Evening'], theme: 'auto', onboarding: 'done', lastExportAt: now },
    streaks: [{ id: 'a', start: a, zone: z, end: drank }, { id: 'b', start: restart, zone: z, end: null }],
    slips: [{ id: 's', streakId: 'a', startedAt: drank, stoppedAt: restart, zone: z, what: 'Work party', trigger: 'Social', plan: 'Drive there, leave early' }],
    cravings: Array.from({ length: 14 }, (_, i) => ({ id: id(i), startedAt: now - (40 - i * 2.7) * D, endedAt: now - (40 - i * 2.7) * D + 6e5, zone: z, strength: 8 - Math.floor(i / 3), trigger: i % 3 ? 'Stress' : 'Bored', actions: [acts[i % 2]], helped: i % 2 ? [] : ['walk'], outcome: i % 5 === 1 ? 'still_strong' : 'passed', note: '' })),
    checkIns: [1, 2, 3].map((n) => ({ id: day(n), at: now - n * D, mood: 4, craving: 3, trigger: 'Stress', note: '' })), pledges: [],
    reasons: [{ id: 'r', text: 'Saturday mornings with Maya', photo: null, order: 1 }], contact: { name: 'Sam', phone: '+1 555 0100', message: 'Can you talk?' },
    milestones: [1, 3, 7].map((d) => ({ id: 'b:' + d, streakId: 'b', days: d, seenAt: now })), notes: [{ id: 'n', text: 'Keep going', writtenAt: now, forDays: 14, openedAt: null }] } }
}
async function seeded(b, url, opt, now = Date.now()) {
  const p = await fresh(b, opt)
  await p.goto(url); await p.tap2('Continue in this browser'); await p.tap2('No'); await p.tap2("I haven't started yet")
  for (let i = 0; i < 4; i++) await p.tap2('Skip for now')
  await p.tap2('Open the app'); await p.tap2('Menu'); await p.getByRole('button', { name: 'Settings' }).click()
  await p.getByLabel('Backup file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(sample(now))) })
  await p.see('Replace everything on this phone?'); await p.tap2('Replace my data'); await p.see('Total sober days')
  return p
}
const menu = async (p, n) => { await p.tap2('Menu'); await p.getByRole('listitem').getByRole('button', { name: n }).click() }

const runs = {
  async journey(b, url) {
    const p = await fresh(b)
    await p.goto(url); await check(p, 'j1-install'); await p.tap2('Continue in this browser')
    await check(p, 'j2-safety'); await p.tap2("I'm not sure"); await p.see('Talk to a doctor before you stop'); await check(p, 'j3-status')
    await p.tap2("I've already stopped")
    await p.getByLabel('Date and time').fill('2099-01-01T10:00'); await p.tap2('Start my counter'); await p.see('That time is in the future')
    const local = await p.evaluate(() => { const d = new Date(Date.now() - 2 * 864e5 - 36e5); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) })
    await p.getByLabel('Date and time').fill(local); await check(p, 'j4-date'); await p.tap2('Start my counter')
    await p.getByLabel('A reason').fill('Clear mornings')
    await p.getByLabel('Photo', { exact: true }).setInputFiles(path.join(root, 'icon-192.png')); await p.see('Photo ready'); await p.tap2('Add reason'); await p.getByLabel('A reason').fill('Typed but not added'); await check(p, 'j5-reasons'); await p.tap2('Continue')
    await p.getByLabel(/Typical weekly/).fill('70'); await p.tap2('Evening'); await check(p, 'j6-spend'); await p.tap2('Continue')
    await p.getByLabel('Name').fill('Sam'); await p.getByLabel('Phone number').fill('(555) 010-0123'); await check(p, 'j7-contact'); await p.tap2('Save and continue')
    await check(p, 'j8-pin'); await p.tap2('Skip for now'); await p.tap2('Open the app')
    await p.see('1 day'); await check(p, 'j9-celebrate'); await p.getByLabel('A note to your future self').fill('You did it'); await p.tap2('Save note and continue')
    await p.see('Total sober days'); ok((await p.locator('.big').innerText()).startsWith('2'), 'counter shows 2'); ok((await p.locator('dd').nth(2).innerText()) === '$20', 'money ' + await p.locator('dd').nth(2).innerText())
    await check(p, 'j10-home')
    await p.tap2("I'm having a craving"); await p.see('left'); await p.see('Typed but not added'); await check(p, 'j11-craving')
    ok(await p.getByRole('link', { name: 'Text Sam' }).getAttribute('href') === "sms:5550100123?&body=Hey%2C%20I'm%20having%20a%20craving.%20Can%20you%20talk%20for%20a%20few%20minutes%3F", 'text link')
    await p.tap2('Walk'); await p.tap2("I'm ready to finish"); await check(p, 'j12-end'); await p.tap2('Still strong'); await check(p, 'j13-strong')
    await p.tap2('Another 10 minutes'); await p.see('10:00 left'); await p.tap2("I'm ready to finish"); await p.tap2('It passed')
    await p.tap2('7'); await p.tap2('Stress'); await p.getByRole('group', { name: 'What helped?' }).getByRole('button', { name: 'Walk' }).click(); await check(p, 'j14-log'); await p.tap2('Save')
    await p.see('Total sober days'); await p.reload(); await p.see('Total sober days')
    await p.tap2("I'm having a craving"); await p.tap2("I'm ready to finish"); await p.tap2('I drank')
    await check(p, 'j15-slip1'); await p.tap2('Continue'); await p.tap2('Social'); await check(p, 'j16-slip2'); await p.tap2('Continue'); await p.getByRole('textbox').fill('leave early'); await check(p, 'j17-slip3'); await p.tap2('Save')
    await p.see('Your 2 sober days still count'); await p.see('Before you stop again'); await check(p, 'j18-restart')
    await p.reload(); await p.see("Whenever you're ready"); await check(p, 'j19-paused'); await p.tap2('Start my counter'); await p.see('First, a safety check'); await p.tap2('No'); await p.tap2("I've already stopped")
    await p.waitForTimeout(100); const soon = await p.evaluate(() => { const d = new Date(Date.now()); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) }); await p.getByLabel('Date and time').fill(soon)
    await p.tap2('Start my counter')
    if (await p.getByText('That overlaps').count()) { failed++; console.log('FAIL restart in the same minute is refused') } else { await p.waitForTimeout(100); const t = await p.locator('dd').allInnerTexts(); ok((await p.locator('.big').innerText()).startsWith('0') && t[0] === '2' && t[1] === '2 days', 'after slip ' + t) }
    await menu(p, 'Insights'); const n = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', timeZone: 'America/New_York' }); await p.getByRole('button', { name: `${n}, drank` }).click(); await p.see('Plan: leave early')
  },
  async screens(b, url) {
    const day = new Date(); day.setUTCHours(23, 30, 0, 0); if (day > Date.now()) day.setUTCDate(day.getUTCDate() - 1)
    await Promise.all([[375, 667, 'light', 1], [390, 844, 'dark', 1], [430, 932, 'light', 1], [375, 667, 'dark', 2]].map(async ([width, height, colorScheme, zoom]) => {
      const p = await seeded(b, url, { viewport: { width, height }, colorScheme }), t = `s-${width}-${colorScheme}-x${zoom}-`
      if (zoom > 1) await p.addStyleTag({ content: 'html{font-size:212.5%!important}' })
      await check(p, t + 'home'); await p.tap2('Menu'); await check(p, t + 'menu'); await p.getByRole('button', { name: /^Help/ }).click(); await check(p, t + 'help')
      for (const n of ['Your valley', 'Insights', 'Milestones', 'Reasons, plans and contact', 'Check in', 'I drank', 'Settings', 'Privacy']) { await menu(p, n); ok(await p.getByRole('button', { name: "I'm having a craving" }).isVisible(), n + ' has craving button'); await check(p, t + n.replace(/ /g, '')) }
      await menu(p, 'Insights'); await p.screenshot({ path: `${shots}/${t}insights-full.png`, fullPage: true })
      await p.see(/cravings averaged/); await p.see(/Stress comes up most/); await p.see(/Walking came before/)
      await p.tap2("I'm having a craving"); await check(p, t + 'craving')
    }))
  },
  async offline(b, url) {
    const p = await seeded(b, url, {})
    await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(async () => { for (const k of await caches.keys()) if ((await (await caches.open(k)).keys()).length >= 8) return true })
    await p.context().setOffline(true); await p.reload(); await p.see('Total sober days')
    const t = Date.now(); await p.tap2("I'm having a craving"); await p.see('Breathe in'); console.log('  craving opened offline in', Date.now() - t, 'ms')
    ok(await p.evaluate(async () => (await document.fonts.load('16px "Figtree Variable"')).length > 0), 'font offline')
    await p.reload(); await p.see('Go back to it'); await p.tap2('Go back to it'); await p.see('9:5')
    await p.tap2("I'm ready to finish"); await p.tap2('It passed'); await p.tap2('Save'); await p.reload(); await p.see('Total sober days'); ok(!await p.getByText('Go back to it').count(), 'saved offline')
    await p.context().setOffline(false)
  },
  async pin(b, url) {
    const p = await seeded(b, url, {}); await menu(p, 'Settings'); await p.tap2('Set a PIN'); await p.getByLabel(/New PIN/).fill('2580'); await p.getByLabel('Same PIN again').fill('2580'); await p.tap2('Set PIN'); await p.getByRole('button', { name: 'Turn off PIN' }).waitFor()
    const [dl] = await Promise.all([p.waitForEvent('download'), p.tap2('Export')]); const f = fs.readFileSync(await dl.path(), 'utf8'); ok(JSON.parse(f).data.settings.lock === null && JSON.parse(f).data.cravings.length === 14, 'export')
    await p.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') }); await p.see(/isn't a Dope Sauce backup/)
    await p.reload(); await p.see('Enter your PIN'); ok(!await p.getByText('Total sober days').count(), 'home hidden'); await check(p, 'p-lock')
    await p.tap2("I'm having a craving"); await p.see('left'); ok(!await p.getByText(/Maya|Sam/).count(), 'private details hidden'); await check(p, 'p-craving-locked')
    await p.tap2("I'm ready to finish"); await p.tap2('I drank'); await p.see('Enter your PIN')
    for (let i = 0; i < 5; i++) { await p.getByLabel('PIN').fill('111' + i); await p.tap2('Unlock'); await p.waitForFunction(() => document.querySelector('input').value === '') }
    await p.see(/Too many tries/); await p.reload(); await p.see(/Too many tries/)
    await p.evaluate(() => localStorage.clear()); await p.reload(); await p.getByLabel('PIN').fill('2580'); await p.tap2('Unlock'); await p.see('Total sober days')
    await menu(p, 'Settings'); await p.tap2('Delete all data'); await p.tap2('Delete everything'); await p.see('Welcome to Dope Sauce'); await p.reload(); await p.see('Welcome to Dope Sauce')
  },
  async flights(b, url) {
    const p = await seeded(b, url, { reducedMotion: 'no-preference' }), gone = () => p.waitForFunction(() => !document.querySelector('.fly'), null, { timeout: 9000 }), shot = async (n, ms) => { await p.waitForTimeout(ms); ok(await p.locator('.fly.big svg').count() > 0, n + ' flies'); await p.screenshot({ path: `${shots}/fly-${n}.png` }) }
    await p.clock.setFixedTime(new Date(new Date().setUTCHours(15, 0, 0, 0))); await p.reload(); await p.see('Total sober days')
    if (await p.getByRole('button', { name: /pledge$/ }).count()) { await p.getByRole('button', { name: /pledge$/ }).click(); await shot('birds', 1300) }
    // Taps go through while something is in the air.
    await menu(p, 'Check in'); await p.tap2('Good'); await p.waitForTimeout(250); await p.screenshot({ path: `${shots}/fly-spark.png` }); await p.tap2('3'); await p.getByRole('button', { name: 'Save check in' }).scrollIntoViewIfNeeded(); await p.tap2('Save check in'); await p.see('You checked in. That is you showing up for yourself.'); ok(await p.evaluate(() => scrollY === 0), 'home opens at the top'); await shot('whale', 1900)
    await menu(p, 'Reasons, plans and contact'); await p.getByLabel('A reason').fill('Me'); await p.tap2('Add reason'); await shot('plane', 1300)
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'flight widens the page')
    await p.getByLabel('If', { exact: true }).fill('someone offers'); await p.getByLabel("I'll", { exact: true }).fill('say no thanks'); await p.tap2('Add plan')
    await menu(p, 'Your valley'); await p.see('41 sober days, 41 trees'); await p.see('Next: a windmill'); await p.getByLabel('What would you like?').fill('Guitar'); await p.getByLabel(/About how much/).fill('800'); await p.tap2('Save goal'); await check(p, 'v-goal'); await p.tap2("I'm having a craving"); await p.see("If someone offers, I'll say no thanks"); ok(!await p.locator('.fly').count(), 'craving mode clears flights'); await p.tap2("I'm ready to finish"); await p.tap2('I opened this by mistake'); await p.see('of $800 for Guitar'); await p.reload(); await p.see('of $800 for Guitar'); await p.waitForTimeout(400); await check(p, 'v-home')
    await gone(); await p.tap2("I'm having a craving"); await p.tap2("I'm ready to finish"); await p.tap2('It passed'); await p.tap2('Save'); await shot('comet', 850); await gone()
    await menu(p, 'I drank'); await p.tap2('Continue'); await p.tap2('Social'); await p.tap2('Continue'); await p.tap2('Save'); ok(!await p.locator('.fly').count(), 'nothing flies after a drink')
    const q = await seeded(b, url, { reducedMotion: 'reduce' }); await menu(q, 'Check in'); await q.tap2('Good'); await q.tap2('3'); await q.tap2('Save check in'); ok(!await q.locator('.fly').count(), 'still with Reduce Motion')
    const m = await fresh(b, { reducedMotion: 'no-preference' }); await m.goto(url); await m.tap2('Continue in this browser'); await m.tap2('No'); await m.tap2("I've already stopped"); await m.getByLabel('Date and time').fill(new Date(Date.now() - 3 * D).toISOString().slice(0, 16)); await m.tap2('Start my counter'); for (let i = 0; i < 4; i++) await m.tap2('Skip for now'); await m.tap2('Open the app'); await m.waitForTimeout(2300); ok(await m.locator('.fly.big svg').count() > 0, 'balloons'); await m.screenshot({ path: `${shots}/fly-balloons.png` })
  },
  async timer(b, url) {
    const p = await fresh(b); await p.clock.install({ time: new Date('2026-03-06T20:00:00-05:00') }); await p.goto(url); await p.tap2('Continue in this browser'); await p.tap2('No'); await p.tap2("I've already stopped"); await p.tap2('Start my counter')
    for (let i = 0; i < 4; i++) await p.tap2('Skip for now'); await p.tap2('Open the app'); await p.see('Total sober days')
    await p.tap2("I'm having a craving"); await p.clock.fastForward(300000); await p.see('5:00 left'); await p.clock.fastForward(301000); await p.see('Ten minutes, done')
    await p.tap2('It passed'); await p.tap2('Save')
    // Crosses the March clock change: 47 real hours is two days.
    await p.clock.setFixedTime(new Date('2026-03-08T20:00:01-04:00')); await p.reload(); await p.see('You got here on'); await p.tap2('Continue'); ok((await p.locator('.big').innerText()).startsWith('2'), 'DST in app: ' + await p.locator('.big').innerText())
  },
}
server.listen(0, async () => {
  const url = `http://localhost:${server.address().port}/`, b = await chromium.launch(), only = process.argv.slice(2)
  await Promise.all(Object.entries(runs).filter(([n]) => !only.length || only.includes(n)).map(async ([n, f]) => { try { await f(b, url); console.log('done', n) } catch (e) { failed++; console.log('FAIL', n, String(e).slice(0, 600)) } }))
  await b.close(); server.close(); console.log(failed ? `${failed} problems` : 'All journeys passed'); process.exit(failed ? 1 : 0)
})

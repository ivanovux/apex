'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const base = 'https://apex.test/apex/'
const read = name => fs.readFileSync(name, 'utf8')
const html = read('index.html')
const api = html.match(/connect-src [^;]*(https:\/\/[\w-]+\.supabase\.co)/)?.[1]

function staticChecks() {
  assert(read('app.html') === html, 'Both entry points must serve the same release')
  assert(api, 'Restrict connections to the project API')
  assert.match(html, /script-src 'self'\s*;/)
  assert.match(html, /object-src 'none'/)
  const scripts = [...html.matchAll(/<script\b([^>]*)>/gi)]
  assert(scripts.length > 0)
  for (const [,attrs] of scripts) assert.match(attrs, /\bsrc="\.\/[\w.-]+\.js(?:\?[^"]*)?"/)
  const assets = [...html.matchAll(/<(?:link|script)\b[^>]*(?:href|src)="\.\/([^"?#]+)/gi)]
  for (const [,file] of assets) assert(fs.statSync(file).size > 0, file)
  const models = fs.readdirSync('models').filter(s => s.endsWith('.glb'))
  for (const id of ['cts', 'ad', 'bj', 'accord', 'e100']) assert(models.includes(id + '.glb'), 'Missing vehicle model: ' + id)
  for (const name of models) {
    const bytes = fs.readFileSync(path.join('models', name))
    assert.equal(bytes.toString('ascii', 0, 4), 'glTF', name)
    assert.equal(bytes.readUInt32LE(8), bytes.length, name)
  }
  for (const file of fs.readdirSync('.').filter(s => /\.(?:html|js|css)$/i.test(s))) {
    if (/sb_secret_[\w-]{12,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|postgres(?:ql)?:\/\/[^/\s]+:[^/\s]+@/i.test(read(file))) {
      throw new Error('Potential private credential in ' + file)
    }
  }
  console.log('Entry points, local assets and client defaults passed')
}

async function browserChecks() {
  const {chromium} = require('playwright-core')
  const browser = await chromium.launch({channel:'chrome', args:['--disable-webgl']})
  try {
    const ctx = await browser.newContext({
      locale:'ru-RU', reducedMotion:'reduce', serviceWorkers:'block',
      viewport:{width:390, height:844}
    })
    const faults = [], calls = []
    const fixture = {id:'fixture',email:'driver@example.invalid',fleet:[],rev:0}
    const journal = new Map()
    let allowMock = false
    await ctx.route('**/*', async route => {
      const req = route.request(), url = new URL(req.url())
      if (url.href.startsWith(base)) {
        const file = url.pathname.slice('/apex/'.length) || 'index.html'
        if (/^(?:[\w-]+\/)*[\w.-]+$/.test(file) && fs.existsSync(file)) {
          return route.fulfill({path:file})
        }
      }
      if (!allowMock || url.origin !== api) {
        faults.push('Unexpected request in ' + (allowMock ? 'account' : 'guest') + ' flow')
        return route.abort()
      }
      const reply = (data = {}) => route.fulfill({status:200, json:data, headers:{
        'Access-Control-Allow-Origin':new URL(base).origin,
        'Access-Control-Allow-Headers':'*', 'Access-Control-Allow-Methods':'POST, OPTIONS'
      }})
      if (req.method() === 'OPTIONS') return reply()
      const body = req.postDataJSON()
      calls.push(url.pathname)
      if (url.pathname === '/auth/v1/otp' && body.email === fixture.email) return reply()
      if (url.pathname === '/auth/v1/verify' && body.email === fixture.email) {
        return reply({user:fixture, access_token:'fixture', refresh_token:'fixture', expires_in:3600})
      }
      if (req.headers().authorization === 'Bearer fixture') {
        if (url.pathname === '/auth/v1/logout') return reply()
        if (body.profile === fixture.id && url.pathname === '/rest/v1/rpc/apex_reminders') return reply()
        if (body.profile === fixture.id && url.pathname === '/rest/v1/rpc/apex_journal') {
          const {action,payload} = body
          if (action === 'me') return reply(fixture)
          if (action === 'save' && payload.rev === fixture.rev) {
            fixture.fleet = payload.fleet
            if (payload.slot) journal.set(payload.slot, payload.journal)
            return reply({rev:++fixture.rev})
          }
          if (action === 'load' && journal.has(payload.slot)) return reply(journal.get(payload.slot))
        }
      }
      faults.push('Unexpected test API call')
      return route.abort()
    })
    const page = await ctx.newPage()
    page.setDefaultTimeout(10000)
    page.on('pageerror', e => faults.push(e.name))
    const q = s => page.locator(s).first()
    const click = s => q(s).click()
    const see = s => q(s).waitFor({state:'visible'})
    await page.goto(base)
    await see('#tour-enter')
    assert.equal(await page.locator('.open-demo').count(), 2)
    await click('.tour-hero .open-demo')
    await see('.vehicle-link')
    await click('#nav a[href="#journal"]')
    await see('[data-event]')
    await click('#nav a[href="#plan"]')
    await see('[data-complete]')
    await see('[data-result]')
    await click('.demo-strip a')
    await see('#tour-enter')
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), [])
    assert.deepEqual(faults, [])
    console.log('Mobile demo, journal, plans and isolation passed')

    allowMock = true
    await page.setViewportSize({width:1440,height:900})
    await page.goto(base + '#login')
    await q('input[name=email]').fill(fixture.email)
    await click('.account-ui form .btn')
    await q('#mail-otp').fill('11111111')
    await click('.account-ui form .btn')
    await click('[data-model^=accord]')
    await click('#new-vehicle [value=passport]')
    await see('#profileform')
    await q('input[name=label]').fill('Test vehicle')
    await click('#profileform .btn')
    await page.locator('#profileform').waitFor({state:'hidden'})
    await page.reload()
    await click('.vehicle-link')
    assert.equal(await q('input[name=label]').inputValue(), 'Test vehicle')
    await click('#close')
    await click('.bar .garage')
    await click('#signout')
    await see('#tour-enter')
    await page.reload()
    await see('#tour-enter')
    assert(calls.includes('/auth/v1/logout'))
    assert.equal(await page.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('apex.auth.'))), false)
    assert.deepEqual(faults, [])
    console.log('Desktop login, passport round trip and logout passed')
  } finally {
    await browser.close()
  }
}
if (process.argv[2] === 'static') staticChecks()
else if (process.argv[2] === 'browser') browserChecks().catch(e => { console.error(e); process.exitCode = 1 })
else throw new Error('Expected static or browser')

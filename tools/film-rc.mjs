import assert from 'node:assert/strict'
import {execFileSync, spawnSync} from 'node:child_process'
import {closeSync, copyFileSync, mkdirSync, openSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs'
import {dirname, join, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const args = process.argv.slice(2)
const live = args.includes('--live')
const dry = args.includes('--dry-run')
const selected = args.includes('--group') ? args[args.indexOf('--group') + 1] : undefined
const groups = ['unit', 'films', 'gallery', 'legacy', 'sound', 'cross', 'delivery']
const expected = [live ? '--live' : '--local', ...(dry ? ['--dry-run'] : []),
  ...(selected ? ['--group', selected] : [])]
assert.deepEqual(args.sort(), expected.sort(), 'Use --local or --live with optional --dry-run and --group NAME')
assert(!selected || groups.includes(selected), 'Choose ' + groups.join(', '))

const site = live ? 'https://mcbradd.github.io/openember-lookbook/' : 'http://127.0.0.1:8241/'
const qa = resolve('.git/qa')
const name = 'film-rc-' + Date.now() + '-' + process.pid
const folder = join(qa, name)
const head = () => execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim()
const revision = head()
assert.match(revision, /^[a-f0-9]{40}$/)
if (live && process.env.REVISION) assert.equal(process.env.REVISION, revision)
const env = {...process.env, SITE: site, REVISION: revision, NODE_PATH: join(qa, 'node_modules')}
for (const key of ['FILM', 'FULL', 'ONLY', 'SMOKE', 'PROBE_SHORT_WARMUP', 'FILM_RIG_SOURCE',
  'FILM_RIG_PIXAL', 'SHOT', 'CHANNEL', 'ENGINES', 'REQUIRE_ALL', 'NODE_TEST_CONTEXT']) delete env[key]

const films = ['still-water', 'last-orders', 'contour', 'forest-delivery', 'salt-circuit']
const checks = []
function add(group, id, args, vars = {}, command = process.execPath) {
  if (selected && selected !== group) return
  const evidence = id === 'sound' ? join(dirname(process.cwd()), name, id) : join(folder, id)
  checks.push({group, id, command, args, vars: {...vars, EVIDENCE: evidence}})
}
function pages(id) {
  add('delivery', id, ['api', 'repos/mcbradd/openember-lookbook/pages/builds/latest',
    '--jq', '[.status, .commit]'], {}, 'gh')
}
if (live) {
  pages('pages-before')
  add('delivery', 'verify', ['tools/verify-film.mjs', ...films])
}
add('unit', 'unit', ['--test', ...['clock', 'scenes', 'inspection', 'evidence', 'rigs', 'rebuild']
  .map(test => 'tests/film-' + test + '.test.mjs')])
add('unit', 'rebuild', ['tools/rebuild-films.mjs', '--check'])
add('sound', 'controls', ['tests/film-sound-controls.cjs'])
for (const film of films) {
  add('films', film, ['tests/film-player.cjs'], {FULL: '1', FILM: film})
}
add('gallery', 'gallery', ['tests/film-gallery.cjs'], {REQUIRE_ALL: '1'})
for (const test of ['interactive-shots', 'scenes', 'clay', 'viewports', 'redline-playback', 'ashfall', 'orrery']) {
  add('legacy', test, ['tests/' + test + '.cjs'], test === 'orrery' ? {CHANNEL: 'chrome'} : {})
}
for (const engine of ['chromium', 'firefox', 'webkit']) {
  add('cross', engine, ['tests/compat.cjs'], {ENGINES: engine})
  add('cross', 'films-' + engine, ['tests/film-engines.cjs'], {ENGINES: engine})
}
if (live) {
  add('sound', 'sound', ['tests/film-sound.cjs', ...films])
  pages('pages-after')
}
assert(checks.length, 'Delivery requires --live')

// These two tests write screenshots to fixed paths under .git/qa.
function archive(id, evidence, started) {
  if (id !== 'gallery' && id !== 'interactive-shots') return
  for (const file of readdirSync(qa)) {
    if (id === 'gallery' ? !/^gallery-.*\.png$/.test(file) : file !== 'landing.png') continue
    const source = join(qa, file)
    if (statSync(source).mtimeMs >= started - 1) copyFileSync(source, join(evidence, file))
  }
}

const report = {site, revision, folder, nodePath: env.NODE_PATH, checks}
if (dry) {
  console.log(JSON.stringify(report, null, 2))
} else {
  mkdirSync(folder, {recursive: true})
  const save = () => writeFileSync(join(folder, 'results.json'), JSON.stringify(report, null, 2))
  save()
  for (const check of checks) {
    const {id, command, args, vars} = check
    const started = Date.now()
    check.started = new Date(started).toISOString()
    check.log = join(folder, id + '.log')
    console.log(check.started, id, check.log)
    try {
      if (id !== 'sound') mkdirSync(vars.EVIDENCE, {recursive: true})
      const log = openSync(check.log, 'wx')
      try {
        const result = spawnSync(command, args, {
          env: {...env, ...vars}, stdio: ['ignore', log, log], windowsHide: true
        })
        check.status = result.status
        check.signal = result.signal
        if (result.error) throw result.error
      } finally {
        closeSync(log)
      }
      archive(id, vars.EVIDENCE, started)
      assert.equal(check.status, 0, 'Failed ' + id)
      if (id.startsWith('pages-')) {
        assert.deepEqual(JSON.parse(readFileSync(check.log, 'utf8')), ['built', revision])
      }
      assert.equal(head(), revision, 'HEAD changed during validation')
    } catch (error) {
      check.error = error.message
      process.exitCode = 1
    }
    check.elapsedMs = Date.now() - started
    console.log(check.error || 'Passed', id, check.elapsedMs + ' ms')
    save()
  }
  console.log(join(folder, 'results.json'))
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const script = fileURLToPath(new URL('../tools/rebuild-films.mjs', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [script, ...args], {encoding: 'utf8', timeout: 5000})

test('rejects unsafe requests before reading source data', t => {
  const folder = mkdtempSync(join(tmpdir(), 'film-target-'))
  t.after(() => rmSync(folder, {recursive: true, force: true}))
  const marker = join(folder, 'keep')
  writeFileSync(marker, 'untouched')
  for (const args of [[], ['--check', '--out', folder], ['--out', folder],
    ['--check', '../other'], ['--check', 'contour', 'contour'], ['--out', '.']]) {
    const result = run(...args)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /Usage|already exists|outside/)
  }
  assert.equal(readFileSync(marker, 'utf8'), 'untouched')
})

test('replays only selected inputs and verifies the same inventory twice', t => {
  const root = mkdtempSync(join(tmpdir(), 'film-replay-'))
  t.after(() => rmSync(root, {recursive: true, force: true}))
  const repo = join(root, 'repo')
  for (const folder of ['tools', 'realtime', 'films', 'contour']) {
    mkdirSync(join(repo, folder), {recursive: true})
  }
  const command = join(repo, 'tools/rebuild-films.mjs')
  cpSync(script, command)
  for (const name of ['shared.css', 'favicon.svg', 'barlow.woff2', 'manrope.woff2',
    'barlowcondensed-LICENSE.txt', 'manrope-LICENSE.txt', 'realtime/clock.mjs',
    'realtime/inspection.mjs', 'realtime/player.js', 'realtime/compositor.js',
    'realtime/film.css', 'films/contour.webp', 'contour/index.html', 'tools/contour.patch']) {
    cpSync(new URL('../' + name, import.meta.url), join(repo, name))
  }
  writeFileSync(join(repo, 'tools/import-film.mjs'), `
    import {readFileSync, writeFileSync} from 'node:fs'
    const [slug, source, check] = process.argv.slice(2)
    if (slug !== 'contour' || !source.endsWith('source')) throw Error('unexpected request')
    const file = new URL('../realtime/scene.js', import.meta.url)
    if (check) {
      if (readFileSync(file, 'utf8') !== slug) throw Error('mismatch')
    } else writeFileSync(file, slug)
    console.log('7 scene.js')
  `)
  const output = join(root, 'preview')
  const replay = (...args) => spawnSync(process.execPath, [command, '--source', join(root, 'source'),
    'contour', ...args], {encoding: 'utf8', timeout: 5000})
  const result = replay('--out', output)
  assert.equal(result.status, 0, result.stderr)
  assert.match(readFileSync(join(output, 'films/index.html'), 'utf8'), /Contour/)
  const inventory = readFileSync(join(output, 'SHA256SUMS'), 'utf8')
  assert.match(inventory, /^[a-f0-9]{64}  shared\.css$/m)
  assert.match(inventory, /^[a-f0-9]{64}  realtime\/scene.js$/m)
  assert.doesNotMatch(inventory, /tools\/|salt-circuit/)
  assert.equal(replay('--out', output).status, 1)
  cpSync(join(output, 'realtime/scene.js'), join(repo, 'realtime/scene.js'))
  const checked = replay('--check')
  assert.equal(checked.status, 0, checked.stderr)
  assert.equal(checked.stdout, inventory)
})

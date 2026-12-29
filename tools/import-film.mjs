import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// node tools/import-film.mjs still-water [source checkout] [--check]
// Salt Circuit owners must redirect studio.js to data/salt-circuit/sim/pixal.glb
// in tools/salt-circuit.patch. The pinned model lives outside portfolio/realtime.
// Apply it to a temporary copy of the pinned scene before checking local edits.
const revision = '829f0edc52d446c8aec7514867f1a012d4b9aac3'
const samples = new Map([
  ['still-water', 720000], ['last-orders', 720000], ['contour', 720000],
  ['forest-delivery', 720000], ['salt-circuit', 891840],
])
const [slug, ...args] = process.argv.slice(2)
const check = args.includes('--check')
const paths = args.filter(arg => arg !== '--check')
if (!samples.has(slug) || paths.length > 1 || paths[0]?.startsWith('-')) {
  throw Error('Usage: node tools/import-film.mjs <film slug> [source checkout] [--check]')
}
const source = resolve(paths[0] ?? 'C:/Projects/ComfUI_Codex')
const output = fileURLToPath(new URL('../realtime/', import.meta.url))
const three = join(source, 'node_modules/three')
const hashes = {
  'three.module.js': '39285d39d35cc2200d6f702a4ecdd72289ee905fdc47efee823b3b254221e25d',
  'three.core.js': 'd1b39908842386771ba74ea324af1e0e9778f9c3667a95fb2e4bef07038519a7',
  'addons/objects/Reflector.js': 'b5240b9cc39185ea5a9dfabad87631e4ff0e4555838c630e1bd56518ec8c3162',
  LICENSE: '8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc',
}
function git(...args) {
  return execFileSync('git', ['--no-replace-objects', '-C', source, ...args], {maxBuffer: 128 * 1024 ** 2})
}
function vendor(name) {
  const path = name === 'LICENSE' ? name : name.replace(/^addons\//, 'examples/jsm/')
  const bytes = readFileSync(join(three, name.startsWith('three.') ? 'build' : '', path))
  if (createHash('sha256').update(bytes).digest('hex') !== hashes[name]) {
    throw Error(`Expected pinned Three.js 0.188.0 file: ${name}`)
  }
  return bytes
}
const files = new Map([['vendor/LICENSE', vendor('LICENSE')]])
function preparePatch() {
  const patch = new URL(`./${slug}.patch`, import.meta.url)
  if (!existsSync(patch)) return
  const staging = mkdtempSync(join(tmpdir(), 'film-import-'))
  const editable = [...files.keys()].filter(name => /^(scenes|capture)\//.test(name))
  try {
    for (const name of editable) {
      const target = join(staging, name)
      mkdirSync(dirname(target), {recursive: true})
      writeFileSync(target, files.get(name))
    }
    execFileSync('git', ['-c', 'core.autocrlf=false', 'apply', '--no-index', fileURLToPath(patch)], {cwd: staging})
    for (const name of editable) files.set(name, readFileSync(join(staging, name)))
  } finally {
    rmSync(staging, {recursive: true, force: true})
  }
}
function moduleFile(name, visited) {
  if (visited.has(name)) return
  visited.add(name)
  if (!/^(scenes|capture|vendor)\/[\w./-]+\.js$/.test(name) || name.includes('..')) {
    throw Error(`Unsupported module: ${name}`)
  }
  const bytes = files.get(name) ?? (name.startsWith('vendor/') ? vendor(name.slice(7)) : git('show', `${revision}:src/realtime/${name}`))
  files.set(name, bytes)
  const code = bytes.toString()
  if (/\bimport\s*\(/.test(code)) throw Error(`Review dynamic imports in ${name}`)
  for (const [, spec] of code.matchAll(/^\s*(?:import|export)\s+(?:[^'";]*?\bfrom\s*)?['"]([^'"]+)['"]/gm)) {
    if (spec === 'three') moduleFile('vendor/three.module.js', visited)
    else if (spec.startsWith('three/addons/')) moduleFile('vendor/' + spec.slice(6), visited)
    else if (spec.startsWith('.')) moduleFile(posix.join(posix.dirname(name), spec), visited)
    else throw Error(`Unsupported import: ${spec}`)
  }
}
function collectModules() {
  const visited = new Set()
  moduleFile('vendor/three.module.js', visited)
  moduleFile(`scenes/${slug}.js`, visited)
}
collectModules()
preparePatch()
collectModules()
const prefix = 'portfolio/realtime/'
const audio = `audio/${slug}.f32`
const data = `data/${slug}/`
const assets = git('ls-tree', '-r', '--name-only', revision, prefix + audio, prefix + data).toString().trim().split('\n')
for (const path of assets) {
  const name = path.slice(prefix.length)
  if (name !== audio && !(name.startsWith(data) && /\.(json|bin|webp|png|txt|glb)$/.test(name))) {
    throw Error(`Unexpected runtime asset: ${path}`)
  }
  files.set(name, git('show', `${revision}:${path}`))
}
if (slug === 'salt-circuit') {
  files.set(data + 'sim/pixal.glb', git('show', `${revision}:site/media/pixal.glb`))
}
if (files.get(audio)?.length !== samples.get(slug) * 2 * 4 || !assets.some(path => path.startsWith(prefix + data))) {
  throw Error('Missing runtime data or incorrect stereo PCM length')
}
// Preflight the entire import before creating anything. Existing edits are conflicts.
const missing = []
for (const [name, bytes] of files) {
  const target = join(output, name)
  if (!existsSync(target)) missing.push(name)
  else if (!readFileSync(target).equals(bytes)) throw Error(`Refusing to overwrite ${name}`)
}
if (check && missing.length) throw Error(`Missing files: ${missing.join(', ')}`)
for (const name of missing) {
  const target = join(output, name)
  mkdirSync(dirname(target), {recursive: true})
  writeFileSync(target, files.get(name), {flag: 'wx'})
}
for (const [name, bytes] of files) console.log(bytes.length, name)
console.log(`${slug} ${revision}: ${files.size} files, ${missing.length} created`)

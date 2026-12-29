import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs'
import {dirname, isAbsolute, join, relative, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
const recipes = ['still-water', 'last-orders', 'contour', 'forest-delivery', 'salt-circuit']
const usage = 'Usage: node tools/rebuild-films.mjs (--check | --out NEW_DIRECTORY) [--source CHECKOUT] [film slugs...]'
const args = process.argv.slice(2)
const selected = new Set()
let source, output, check = false
while (args.length) {
  const arg = args.shift()
  if (arg === '--check' && !check) check = true
  else if (arg === '--source' && !source && args[0] && !args[0].startsWith('-')) source = resolve(args.shift())
  else if (arg === '--out' && !output && args[0] && !args[0].startsWith('-')) output = resolve(args.shift())
  else if (recipes.includes(arg) && !selected.has(arg)) selected.add(arg)
  else throw Error(usage)
}
if (check === Boolean(output)) throw Error(usage)
const slugs = recipes.filter(slug => !selected.size || selected.has(slug))
if (output) {
  if (existsSync(output)) throw Error('Output already exists')
  const parent = realpathSync(dirname(output))
  const location = relative(root, parent)
  if (!isAbsolute(location) && location !== '..' && !location.startsWith('../') && !location.startsWith('..\\')) {
    throw Error('Choose an output outside the repository')
  }
}

const start = performance.now()
const files = new Map()
const shared = ['favicon.svg', 'shared.css', 'barlow.woff2', 'manrope.woff2',
  'barlowcondensed-LICENSE.txt', 'manrope-LICENSE.txt', 'realtime/film.css',
  'realtime/player.js', 'realtime/compositor.js', 'realtime/clock.mjs', 'realtime/inspection.mjs']
const importer = 'tools/import-film.mjs'
const staging = output && mkdtempSync(join(dirname(output), '.film-replay-'))
const base = staging || root

function copy(name) {
  const path = join(root, name)
  if (!lstatSync(path).isFile()) throw Error('Expected local file ' + name)
  if (staging) {
    mkdirSync(dirname(join(base, name)), {recursive: true})
    copyFileSync(path, join(base, name))
  }
  return readFileSync(path)
}

function run(slug, verify) {
  const options = [slug]
  if (source) options.push(source)
  if (verify) options.push('--check')
  const cpu = 'data:text/javascript,' + encodeURIComponent(
    "process.on('exit',()=>{const {user,system}=process.cpuUsage();console.error('Importer CPU ms', (user+system)/1000)})"
  )
  const result = execFileSync(process.execPath, ['--import', cpu, join(base, importer), ...options], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
    env: {...process.env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: ''}
  })
  const names = [...result.matchAll(/^\d+ ([\w./-]+)$/gm)].map(match => match[1])
  if (!names.length || names.some(name => name.includes('..') || name.startsWith('/'))) {
    throw Error('Invalid import inventory for ' + slug)
  }
  return names
}

function inventory() {
  return [...files.keys()].sort().map(name => {
    const bytes = files.get(name) ?? readFileSync(join(base, name))
    return createHash('sha256').update(bytes).digest('hex') + '  ' + name + '\n'
  }).join('')
}

try {
  if (staging) copy(importer)
  for (const name of shared) files.set(name, copy(name))
  const cards = []
  const imports = new Map()
  for (const slug of slugs) {
    const route = slug + '/index.html'
    const page = copy(route)
    files.set(route, page)
    const title = page.toString().match(/<h1>([^<]+)<\/h1>/)?.[1]
    const review = page.includes('In review')
    if (!title || !page.includes('data-film="' + slug + '"') || review !== page.includes('noindex') ||
        !page.includes(review ? 'href="../"' : 'href="../films/#' + slug + '"')) {
      throw Error('Unexpected route or review status for ' + slug)
    }
    const poster = 'films/' + slug + '.webp'
    const thumbnail = existsSync(join(root, poster))
    if (thumbnail) files.set(poster, copy(poster))
    cards.push(`<a id="${slug}" href="../${slug}/">${thumbnail ? `<img src="${slug}.webp" alt="">` : ''}<h2>${title}</h2><span>${review ? 'In review' : 'Published'}</span></a>`)
    if (staging) copy('tools/' + slug + '.patch')
    const names = run(slug, check)
    imports.set(slug, names)
    for (const name of names) files.set('realtime/' + name, null)
  }
  const gallery = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Private film preview</title><link rel="stylesheet" href="../shared.css">
<link rel="stylesheet" href="../realtime/film.css">
<main class="collection"><section><h1>Private film preview</h1><div class="films">
${cards.join('\n')}
</div></section></main></html>
`
  const home = '<!doctype html><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=films/"><a href="films/">Private film preview</a>\n'
  for (const [name, html] of [['index.html', home], ['films/index.html', gallery]]) {
    files.set(name, html)
    if (staging) writeFileSync(join(base, name), html, {flag: 'wx'})
  }
  const sums = inventory()
  for (const [slug, names] of imports) {
    if (run(slug, true).join('\n') !== names.join('\n')) throw Error('Import changed for ' + slug)
  }
  if (sums !== inventory()) throw Error('Inventory changed during verification')
  if (staging) {
    rmSync(join(base, 'tools'), {recursive: true})
    writeFileSync(join(base, 'SHA256SUMS'), sums, {flag: 'wx'})
    if (existsSync(output)) throw Error('Output already exists')
    renameSync(base, output)
  }
  process.stdout.write(sums)
  const {user, system} = process.cpuUsage()
  console.error(`Verified ${slugs.length} films twice, ${files.size} files. Replay CPU ms ${(user + system) / 1000}, elapsed ms ${Math.round(performance.now() - start)}`)
} finally {
  if (staging) rmSync(staging, {recursive: true, force: true})
}

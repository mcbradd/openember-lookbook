import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {films} from '../realtime/clock.mjs'

const approve = process.argv[2] === '--approve'
const [slug, ...shots] = process.argv.slice(approve ? 3 : 2)
const edit = Object.hasOwn(films, slug) && films[slug]
if (!edit || (approve ? shots.length : slug === 'still-water' || shots.length !== edit.cuts.length || shots.some(name => !name.trim() || /[<>&]/.test(name)))) {
  throw Error('Usage: node tools/film-page.mjs <new film slug> <one shot name per cut> | --approve <slug>')
}
const title = slug.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ')
const folder = new URL('../' + slug + '/', import.meta.url)
const entry = new URL('index.html', folder)

function promote() {
  const collection = new URL('../films/index.html', import.meta.url)
  const poster = readFileSync(new URL(slug + '.webp', collection))
  if (poster.length < 20 || poster.toString('ascii', 8, 12) !== 'WEBP') throw Error('Expected rendered WebP thumbnail')
  const route = readFileSync(entry, 'utf8')
  const list = readFileSync(collection, 'utf8')
  const destination = `../films/#${slug}`
  if (!route.includes(`data-film="${slug}"`) || !route.includes(`<h1>${title}</h1>`)) throw Error('Unexpected film route')
  const page = route
    .replace(' · Review —', ' —')
    .replace(/^  <meta name="robots" content="noindex">\r?\n/m, '')
    .replace('href="../" class="return"', `href="${destination}" class="return"`)
    .replace('<span>Gallery</span>', '<span>Films</span>')
    .replace(/^[ \t]*<span class="review">In review<\/span>\r?\n/m, '')
  if (!page.includes(destination) || /noindex|In review|· Review/.test(page)) throw Error('Unexpected review markup')
  const seconds = Math.round(edit.frames / edit.fps)
  const card = `        <a href="../${slug}/" id="${slug}">
          <img src="${slug}.webp" alt="" width="${edit.width}" height="${edit.height}">
          <h2>${title}</h2>
          <span>0:${seconds}</span>
        </a>`
  const marker = '      <div class="films">'
  const cards = list.replace(/^  <meta name="robots" content="noindex">\r?\n/m, '')
  if (!cards.includes(marker) || cards.includes('<template>')) throw Error('Unexpected collection markup')
  const updated = cards.includes(`id="${slug}"`) ? cards : cards.replace(
    /(<div class="films">[\s\S]*?)\n      <\/div>/, (_, films) => films + '\n' + card + '\n      </div>'
  )
  if (!updated.includes(card)) throw Error('Unexpected existing card')
  if (page !== route) writeFileSync(entry, page)
  if (updated !== list) writeFileSync(collection, updated)
}

if (approve) {
  promote()
} else {
  const buttons = shots.map((name, index) =>
    `          <button type="button" data-shot="${index}"${index === 0 ? ' aria-current="true"' : ''}>${name}</button>`
  ).join('\n')
  const template = readFileSync(new URL('../still-water/index.html', import.meta.url), 'utf8')
  const page = template
    .replace(/<title>.*<\/title>/, `<title>${title} · Review — Bradd McBrearty</title>`)
    .replace(/^  <meta name="robots"[^>]+>\r?\n/m, '')
    .replace('</head>', '  <meta name="robots" content="noindex">\n</head>')
    .replace(/<header>[\s\S]*?<\/header>/, `<header>
      <a href="../" class="return"><svg aria-hidden="true"><use href="#arrow"/></svg><span>Gallery</span></a>
      <h1>${title}</h1>
      <span class="review">In review</span>
    </header>`)
    .replaceAll('Still Water', title)
    .replace('data-film="still-water"', `data-film="${slug}"`)
    .replace('width="960" height="544"', `width="${edit.width}" height="${edit.height}"`)
    .replace(/max="239"| \/ 239/g, match => match.replace('239', String(edit.frames - 1)))
    .replace(/^( +<button type="button" data-shot=.*\r?\n)+/m, () => buttons + '\n')

  mkdirSync(folder, {recursive: true})
  writeFileSync(entry, page, {flag: 'wx'})
}

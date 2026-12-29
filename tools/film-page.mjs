import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {films} from '../realtime/clock.mjs'

// Use the first film's player markup for subsequent review routes.
const [slug, ...shots] = process.argv.slice(2)
const edit = Object.hasOwn(films, slug) && films[slug]
if (!edit || slug === 'still-water' || shots.length !== edit.cuts.length || shots.some(name => !name.trim() || /[<>&]/.test(name))) {
  throw Error('Usage: node tools/film-page.mjs <new film slug> <one shot name per cut>')
}
const title = slug.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ')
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

const folder = new URL('../' + slug + '/', import.meta.url)
mkdirSync(folder, {recursive: true})
writeFileSync(new URL('index.html', folder), page, {flag: 'wx'})

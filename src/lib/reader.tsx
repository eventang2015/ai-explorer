import { createRoot } from 'react-dom/client'
import { Lab, Quiz } from '../components/Lab'
import { save, read } from './learn'
import { mountGloss } from './gloss'
const col = document.querySelector<HTMLElement>('.columns')!
const id = col.dataset.id!
try {
  localStorage.setItem('ae-last', id)
} catch {}
let index = 0
const jump = new URLSearchParams(location.search)
const article = document.querySelector('article')!
for (const p of article.querySelectorAll('p')) {
  const match = p.textContent?.trim().match(/^\[\[LAB(?::(\w+))?\]\]$/)
  if (!match) continue
  const host = document.createElement('section')
  host.id = 'lab-' + ++index
  p.replaceWith(host)
  createRoot(host).render(
    <Lab part={match[1] || id} id={id} kind={col.dataset.kind!} title={col.dataset.name!}
      initialFull={index === 1 && jump.has('expand')} />,
  )
}
const quizTitle = [...article.querySelectorAll('h2')].find((el) => el.textContent?.includes('随堂测验'))
if (quizTitle) {
  const host = document.createElement('div')
  let questions = undefined
  const stem = quizTitle.nextElementSibling
  if (stem?.textContent?.trim() === '[[QUIZ]]') stem.replaceWith(host)
  else if (stem) {
    const list = stem.nextElementSibling
    const explanation = list?.nextElementSibling
    const answer = (explanation ?? list?.lastElementChild)?.textContent?.match(
      /答案\s*([ABC])[。．.、\s]+(.*)/s,
    )
    if (answer && list?.tagName === 'UL') {
      questions = [
        {
          q: stem.textContent || '',
          options: Array.from(
            list.querySelectorAll('li'),
            (li) => (li.textContent || '').replace(/^[ABC][.．、]\s*/, '').split(/\n答案\s*[ABC]/)[0],
          ),
          correct: 'ABC'.indexOf(answer[1]),
          why: answer[2],
        },
      ]
      stem.replaceWith(host)
      list.remove()
      explanation?.remove()
    }
  }
  if (host.isConnected) createRoot(host).render(<Quiz id={id} questions={questions} />)
}
void mountGloss()
const input = document.querySelector<HTMLTextAreaElement>('#notes textarea')!
input.value = read(id).note || ''
input.oninput = () => {
  if (save(id, { note: input.value }))
    document.querySelector('#save-message')!.textContent = '已在本浏览器保存'
}
const toggles = document.querySelectorAll<HTMLButtonElement>('.save-star')
const done = document.querySelector<HTMLButtonElement>('.finish')!
function reflect() {
  const state = read(id)
  for (const b of toggles) {
    b.setAttribute('aria-pressed', String(!!state.star))
    b.lastChild!.textContent = state.star ? ' 已收藏' : ' 收藏'
  }
  done.textContent = state.done ? '已学完 · 撤销' : '标记已学完'
  document
    .querySelectorAll('.part')
    .forEach((a, i) =>
      a.classList.toggle(
        'tried',
        state.labs?.includes(['rules', 'features', 'vote'][i]) || !!state.labs?.includes(id),
      ),
    )
}
for (const b of toggles) b.onclick = () => save(id, { star: !read(id).star })
done.onclick = () => save(id, { done: !read(id).done })
window.addEventListener('ae:update', reflect)
reflect()
const collapse = document.querySelector<HTMLButtonElement>('#collapse')!
if (matchMedia('(max-width: 880px)').matches) collapse.setAttribute('aria-expanded', 'false')
collapse.onclick = () =>
  collapse.setAttribute('aria-expanded', String(collapse.getAttribute('aria-expanded') !== 'true'))
const links = document.querySelectorAll('.toc a')
const headers = article.querySelectorAll('h2')
let active = -1
function track() {
  let i = -1
  headers.forEach((h, n) => {
    if (h.getBoundingClientRect().top < 170) i = n
  })
  if (i === active) return
  links[active]?.removeAttribute('aria-current')
  links[i]?.setAttribute('aria-current', 'location')
  const rail = links[i]?.parentElement
  if (rail) rail.scrollTop = (links[i] as HTMLElement).offsetTop - rail.offsetTop - 60
  active = i
}
window.addEventListener('scroll', track, { passive: true })
track()
if (location.hash)
  requestAnimationFrame(() =>
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView(),
  )
if (!location.hash && jump.has('resume'))
  requestAnimationFrame(() => window.scrollTo(0, read(id).scroll || 0))
window.addEventListener('pagehide', () => {
  if (!jump.has('expand')) save(id, { scroll: window.scrollY })
})

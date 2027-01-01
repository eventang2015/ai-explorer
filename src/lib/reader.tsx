import { mountSteps } from './steps'
import { createRoot } from 'react-dom/client'
import { Lab, Quiz } from '../components/Lab'
import { save, read } from './learn'
import { problem } from './practice'
import { mountGloss } from './gloss'
const col = document.querySelector<HTMLElement>('.columns')!
const id = col.dataset.id!
try {
  localStorage.setItem('ae-last', id)
} catch {}
save(id, { visited: Date.now() })
let index = 0
const jump = new URLSearchParams(location.search)
const article = document.querySelector('article')!
const practice: string[][] = JSON.parse(col.dataset.practice || '[]')
function exercise(node: Element, mode: 'predict' | 'transfer') {
  const pair = practice[mode === 'predict' ? 0 : 1]
  if (!pair) return
  const host = document.createElement('div')
  host.id = mode
  if (mode === 'predict') node.before(host)
  else node.after(host)
  createRoot(host).render(<Quiz id={id} mode={mode} questions={[problem(pair)]} />)
}
for (const p of article.querySelectorAll<HTMLElement>('[data-slot]:not([data-slot="QUIZ"])')) {
  const host = document.createElement('section')
  host.id = 'lab-' + ++index
  if (index === (id === '1.01' ? 3 : 1)) exercise(p, 'predict')
  p.replaceWith(host)
  createRoot(host).render(
    <Lab
      part={p.dataset.slot === 'LAB' ? id : p.dataset.slot!}
      id={id}
      kind={col.dataset.kind!}
      title={col.dataset.name!}
      initialFull={index === 1 && jump.has('expand')}
    />,
  )
}
const quizTitle = [...article.querySelectorAll('h2')].find((el) =>
  el.textContent?.includes('随堂测验'),
)
if (quizTitle) {
  const host = document.createElement('div')
  let questions = undefined
  const stem = quizTitle.nextElementSibling
  if (stem?.matches('[data-slot="QUIZ"]')) stem.replaceWith(host)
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
            (li) =>
              (li.textContent || '').replace(/^[ABC][.．、]\s*/, '').split(/\n答案\s*[ABC]/)[0],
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
  if (host.isConnected) {
    host.id = 'quiz'
    createRoot(host).render(<Quiz id={id} questions={questions} />)
    exercise(host, 'transfer')
  }
}
const followup = article.querySelector<HTMLFieldSetElement>('.vote-check')
if (followup) {
  const choices = followup.querySelectorAll('button')
  for (const b of choices)
    b.onclick = () => {
      choices.forEach((choice) => choice.setAttribute('aria-pressed', String(choice === b)))
      followup.querySelector('[role=status]')!.textContent = b.dataset.reason!
    }
  followup.disabled = false
}
mountSteps(article, id, jump)
const recap = document.querySelector<HTMLElement>('#recap')!
function showEvidence() {
  const s = read(id)
  const answered = (['predict', 'quiz', 'transfer'] as const).filter((k) => s[k] !== undefined)
  const passed = answered.filter((k) => s[k]).length
  const attempted =
    col.dataset.kind === '网页'
      ? s.labs?.length
        ? '操作过网页实验'
        : '尚未操作网页实验'
      : s.reproduced
        ? '本机已自报复现'
        : '尚未确认本机复现'
  recap.textContent =
    attempted +
    ' · 自测通过 ' +
    passed +
    ' / 3。' +
    (passed === 3
      ? '试着用一个反例说明本课方法的局限。'
      : answered.length > passed
        ? '回到待复习的题目，对照上一次选择。'
        : '试着记下实验前的猜想和看到的变化。')
}
showEvidence()
window.addEventListener('ae:update', showEvidence)
void mountGloss()
const input = document.querySelector<HTMLTextAreaElement>('#notes textarea')!
input.value = read(id).note || ''
const status = document.querySelector('#save-message')!
status.textContent = '仅保存在本浏览器'
input.oninput = () => {
  status.textContent = save(id, { note: input.value })
    ? '已在本浏览器保存'
    : '未保存，请先复制笔记再离开'
}
input.disabled = false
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
        state.labs?.includes(['rules', 'features', 'vote'][i]) ||
          (col.dataset.kind === '网页' ? !!state.labs?.includes(id) : !!state.reproduced),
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
    if (h.getClientRects().length && h.getBoundingClientRect().top < 170) i = n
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
if (!location.hash && jump.has('resume'))
  requestAnimationFrame(() => window.scrollTo(0, read(id).scroll || 0))

export type Mode = 'predict' | 'quiz' | 'transfer'
export const labels = { predict: '先预测', quiz: '理解原理', transfer: '换个场景' }
export function problem([q, right, wrong, why]: string[]) {
  // Deterministic order so revisiting and the downloadable exercise agree.
  const correct = Array.from(q).reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 2
  return { q, options: correct ? [wrong, right] : [right, wrong], correct, why }
}

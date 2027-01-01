export function distribution(scores: number[], temperature: number) {
  const peak = Math.max(...scores)
  const weights = scores.map((score) => Math.exp((score - peak) / temperature))
  const total = weights.reduce((sum, value) => sum + value, 0)
  return { weights, probabilities: weights.map((value) => value / total) }
}

// Both candidates always have finite scores. Very small probabilities are not zero.
export function percent(p: number) {
  if (p < 0.00001) return '低于 0.001%'
  if (p > 0.99999) return '高于 99.999%'
  return Number((p * 100).toFixed(3)) + '%'
}

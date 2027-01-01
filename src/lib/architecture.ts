export function playback(last: number, mode: number) {
  const ids = Array.from({ length: 10 }, (_, i) => i + 1)
  const second = ids.slice(mode === 0 ? last : mode === 1 ? 0 : last + 1)
  const shown = ids.slice(0, last).concat(second)
  return {
    second,
    duplicate: shown.length - new Set(shown).size,
    missing: ids.filter((n) => !shown.includes(n)),
    shown,
  }
}
export function backpressure(speed: number, mode: number, seconds: number) {
  let outstanding = 0,
    sent = 0,
    delivered = 0,
    stopped = false
  const rows = []
  for (let t = 1; t <= seconds; t++) {
    const added = mode === 1 ? Math.min(10, 20 - outstanding) : 10
    if (mode === 2 && outstanding + added > 20) {
      stopped = true
      rows.push(t + ' 秒 · 下一批会突破 20，取消生产')
      break
    }
    sent += added
    outstanding += added
    delivered += Math.min(outstanding, speed)
    outstanding = Math.max(0, outstanding - speed)
    rows.push(t + ' 秒 · 接纳 ' + added + '，待消费 ' + outstanding)
  }
  return { rows, sent, delivered, outstanding, stopped }
}
export function dag(loop: boolean, fail: boolean) {
  const deps: Record<string, string[]> = {
    查单: [],
    查制度: loop ? ['审批'] : [],
    审批: ['查单', '查制度'],
    写入: ['审批'],
  }
  const done = new Set<string>(),
    rounds: string[] = []
  let reason = ''
  for (;;) {
    const ready = Object.keys(deps).filter((n) => !done.has(n) && deps[n].every((k) => done.has(k)))
    if (!ready.length) {
      reason = done.size === 4 ? '完成' : '检测到循环 · 查制度 → 审批 → 查制度'
      break
    }
    rounds.push('第 ' + (rounds.length + 1) + ' 轮　' + ready.join(' ＋ '))
    if (ready.includes('查制度') && fail) {
      reason = '制度查询失败，汇合条件不足'
      break
    }
    ready.forEach((n) => done.add(n))
  }
  return { reason, rounds }
}
export function schedule(mode: number, n: number) {
  const jobs = [
    ...Array.from({ length: n }, (_, i) => ({ time: 3, tenant: '甲', name: '索引' + (i + 1) })),
    { time: 1, tenant: '甲', name: '甲对话' },
    { time: 2, tenant: '乙', name: '乙助手' },
    { time: 1, tenant: '乙', name: '乙对话' },
  ]
  if (mode === 1) jobs.sort((a, b) => a.time - b.time)
  if (mode === 2) {
    const order = jobs.map((j) => j.tenant)
    const score = jobs.map((j, i) => ({
      j,
      k: order.slice(0, i).filter((t) => t === j.tenant).length * 2 + (j.tenant === '乙' ? 1 : 0),
    }))
    jobs.splice(0, jobs.length, ...score.sort((a, b) => a.k - b.k).map((s) => s.j))
  }
  let time = 0
  return jobs.map((j) => {
    const wait = time
    time += j.time
    return { ...j, wait }
  })
}
export function lateWrites(after: number, check: boolean) {
  const events = [
    { at: after, version: 1, who: 'A' },
    { at: 7, version: 2, who: 'B' },
  ].sort((a, b) => a.at - b.at)
  let value = '空'
  const rows = events.map(({ at, version, who }) => {
    const accept = !check || version === (at < 5 ? 1 : 2)
    if (accept) value = who
    return (
      at + ' 秒　' + who + ' 带代次 ' + version + '，' + (accept ? '写入' : '拒绝') + '，当前值 ' + value
    )
  })
  return { value, rows }
}

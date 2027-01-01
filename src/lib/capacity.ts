export function limits(rate: number, tokens: number) {
  const accepted = Math.min(rate, 60, Math.floor(30000 / tokens))
  const reason =
    rate === accepted
      ? '全部通过'
      : tokens > 30000
        ? '单次过大'
        : accepted === 60 && (accepted + 1) * tokens > 30000
          ? '两项同时不足'
          : accepted === 60
            ? 'RPM 不足'
            : 'TPM 不足'
  return { accepted, reason, used: accepted * tokens }
}
export function queue(burst: number, slots: number, priority = 0, cap = Infinity, seconds = 5) {
  const waiting: { id: number; time: number; vip: boolean }[] = [],
    busy: number[] = []
  const log: { id: number; wait: number; vip: boolean; start: number }[] = []
  let rejected = 0,
    peak = 0,
    id = 0,
    t = 0
  for (; t < seconds || busy.length || waiting.length; t++) {
    for (let j = busy.length - 1; j >= 0; j--) if (busy[j] === t) busy.splice(j, 1)
    if (t < seconds)
      for (let i = 0; i < burst; i++) {
        const job = { id: ++id, time: t, vip: id % 4 === 0 }
        if (waiting.length >= cap + slots - busy.length) rejected++
        else waiting.push(job)
      }
    if (priority) waiting.sort((a, b) => Number(b.vip) - Number(a.vip))
    while (busy.length < slots && waiting.length) {
      const job = waiting.shift()!
      busy.push(t + 2)
      log.push({ id: job.id, wait: t - job.time, vip: job.vip, start: t })
    }
    peak = Math.max(peak, waiting.length)
  }
  return {
    log,
    peak,
    rejected,
    end: t - 1,
    wait: Math.max(...log.map((j) => j.wait)),
    completed: log.filter((j) => j.start + 2 <= seconds).length,
  }
}
export function bill(input: number, output: number, a: number, b: number, fail: number) {
  const cost = (input * a + output * b) / 1000
  return { cost, total: cost * (1 + fail) }
}
export function budget(mode: number) {
  const rows: string[] = []
  let free = 10,
    hold = 0,
    spent = 0
  function record(event: string) {
    rows.push(event + '　可用 ' + free + ' · 冻结 ' + hold + ' · 已扣 ' + spent)
  }
  record('开始')
  free -= 8
  hold += 8
  record('甲预留 8')
  record('乙申请 8，余额不足')
  if (mode === 2) record('甲用量未知，等待对账')
  else {
    spent = mode ? 0 : 6
    free += hold - spent
    hold = 0
    record(mode ? '确认零用量，释放' : '甲结算 6，退回 2')
    if (free >= 8) {
      free -= 8
      hold += 8
      record('乙再次申请成功')
    } else record('乙再次申请被拒')
  }
  return { free, hold, spent, rows }
}

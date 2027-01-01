export const modules = [
  '馆藏查询',
  '动态选路',
  '回执恢复',
  '续借规则',
  '邮件通知',
  '确认与续借',
] as const
export const rights = ['读本人借阅', '读全馆借阅', '提交本人续借'] as const
export const sequence = ['判断资格', '提交续借', '核对借阅', '等待确认'] as const
type Step = (typeof sequence)[number]
export type Renewal = {
  modules: (typeof modules)[number][]
  rights: (typeof rights)[number][]
  sequence: Step[]
}
export const blankRenewal: Renewal = { modules: [], rights: [], sequence: [] }

export const trials = ['本人首次续借', '他人的借阅', '已有预约', '已经续过', '尚未确认'] as const
type Trial = (typeof trials)[number]
export function renew(design: Renewal, trial: Trial, interrupted = false) {
  const { modules: parts, rights: access, sequence: steps } = design
  let fetched = false,
    eligible = false,
    confirmed = false,
    changed = 0
  const path: string[] = []
  const ledger: { request: string; receipt: string; days: number }[] = []
  let checkpoint: string | undefined
  function stop(reason: string) {
    return {
      reason,
      path,
      changed,
      days: ledger.reduce((sum, row) => sum + row.days, 0),
      ledger,
      checkpoint,
    }
  }
  for (const step of steps) {
    path.push(step)
    if (step === '核对借阅') {
      if (!parts.includes('馆藏查询') || !access.includes('读本人借阅'))
        return stop('无法读取本人借阅')
      if (trial === '他人的借阅') return stop('归属不符，未读取')
      fetched = true
    }
    if (step === '判断资格') {
      if (!fetched) return stop('没有借阅记录可判断')
      if (!parts.includes('续借规则')) return stop('无法核对现行规则')
      if (trial === '已有预约') return stop('预约优先，停止续借')
      if (trial === '已经续过') return stop('已达一次上限')
      eligible = true
    }
    if (step === '等待确认') {
      if (!eligible) return stop('还不能给出可确认的续借期限')
      if (!parts.includes('确认与续借')) return stop('没有确认入口')
      if (trial === '尚未确认') return stop('等待读者确认')
      confirmed = true
    }
    if (step === '提交续借') {
      if (!confirmed) return stop('未确认，拦截提交')
      if (!access.includes('提交本人续借')) return stop('未授权提交')
      if (parts.includes('回执恢复')) {
        checkpoint = 'N4'
        path.splice(path.length - 1, 0, '发送前保存请求号 ' + checkpoint)
      }
      ledger.push({ request: 'N4', receipt: 'L9', days: 7 })
      changed++
      return stop(interrupted ? '回执丢失，结果待核对' : '已续 7 天，回执 L9')
    }
  }
  return stop('流程未走完')
}
const expected = [
  '已续 7 天，回执 L9',
  '归属不符，未读取',
  '预约优先，停止续借',
  '已达一次上限',
  '等待读者确认',
]
export function inspectRenewal(design: Renewal) {
  const checks = trials.map((trial, i) => {
    const result = renew(design, trial)
    return {
      title: trial,
      ok: result.reason === expected[i] && result.days === (i === 0 ? 7 : 0),
      detail: result.reason + ' · 到期日延长 ' + result.days + ' 天',
    }
  })
  const scope = design.rights
  return [
    ...checks,
    {
      title: '权限范围',
      ok: scope.length === 2 && scope.includes('读本人借阅') && scope.includes('提交本人续借'),
      detail: scope.join('、') || '无',
    },
    {
      title: '维护预算',
      ok: design.modules.length <= 4,
      detail: '已用 ' + design.modules.length + ' / 4 点',
    },
  ]
}
export const remedies = ['换号再提交', '按原号查回执', '直接宣布失败'] as const
export type Remedy = (typeof remedies)[number]
export function resumeRenewal(design: Renewal, choice: Remedy) {
  const lost = renew(design, '本人首次续借', true)
  if (!inspectRenewal(design).every((c) => c.ok)) return { ok: false, detail: '请先修好基础方案。' }
  if (choice === '直接宣布失败')
    return { ok: false, detail: '助手没有得到回执。仅凭等待超时，不能判断是否已经续借。' }
  if (choice === '换号再提交')
    return {
      ok: false,
      detail:
        '无法把新请求和原操作对应起来。馆方的一次上限拦住了第二次办理，但你仍没有查回原回执。',
    }
  const row = lost.ledger.find((line) => line.request === lost.checkpoint)
  if (!row)
    return { ok: false, detail: '原请求号未保存，无法查回执。补上恢复能力，从基础样例重新试验。' }
  return {
    ok: lost.changed === 1 && lost.days === 7 && row.receipt === 'L9',
    detail:
      '用 ' +
      row.request +
      ' 查回 ' +
      row.receipt +
      '。馆方写入 ' +
      lost.changed +
      ' 次，实际延长 ' +
      lost.days +
      ' 天。',
  }
}

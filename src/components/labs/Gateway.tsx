import { limits, queue, bill } from '../../lib/capacity'
import { Panel } from './Panel'
export function Rate({ extended = false }) {
  return (
    <Panel
      fields={[
        ['本分钟请求', 40, 100, 1],
        ['每次预估 Token', 500, 2000, 100, 50],
        ...(extended ? [['当前秒', 20, 59] as [string, number, number]] : []),
      ]}
      compute={([r, t, s]) => {
        const q = limits(r, t)
        return [
          q.reason + ' · 接受 ' + q.accepted + ' 次，拒绝 ' + (r - q.accepted) + ' 次',
          '固定分钟窗口 · 已用 ' + q.accepted + ' / 60 次 · ' + q.used + ' / 30000 Token',
          '全部放行需 ' +
            r * t +
            ' Token。按同样大小最多还能接 ' +
            Math.min(60 - q.accepted, Math.floor((30000 - q.used) / t)) +
            ' 次。',
          ...(extended
            ? [
                q.accepted < 60 && 30000 - q.used >= t
                  ? '现在还能提交同样的请求'
                  : '下一窗口还有 ' + (60 - s) + ' 秒，假设没有其他流量。',
              ]
            : []),
        ]
      }}
    />
  )
}
export default function Gateway({ id }: { id: string }) {
  if (id === '8.01')
    return (
      <Panel
        fields={[
          ['每次输入 Token', 800, 2000, 0, 100],
          ['每次输出 Token', 200, 800, 0, 50],
          ['每千输入点数', 2, 10],
          ['每千输出点数', 6, 20],
          ['成功前失败次数', 0, 4],
        ]}
        compute={([x, y, a, b, f]) => {
          const r = bill(x, y, a, b, f)
          return [
            '每个成功任务 ' + r.total.toFixed(2) + ' 点 · 每次调用 ' + r.cost.toFixed(2) + ' 点',
            '单次输入 ' + (x * a) / 1000 + ' 点，输出 ' + (y * b) / 1000 + ' 点',
            '固定 1 个成功任务，共 ' + (f + 1) + ' 次尝试。失败假设产生相同用量。',
          ]
        }}
      />
    )
  if (id === '8.02') return <Rate />
  if (id === '8.03')
    return (
      <Panel
        fields={[
          ['小模型复杂度上限', 40, 100, 0, 5],
          ['误分后升级', 1, ['关闭', '开启']],
        ]}
        compute={([threshold, retry]) => {
          const tasks = ['分类', '提取编号', '缺少证据', '双重否定', '综合判断', '受限查单'],
            values = [10, 35, 40, 65, 85, 25]
          let wrong = 0,
            small = 0
          const report = tasks.map((task, i) => {
            const lite = i !== 5 && values[i] <= threshold,
              miss = lite && i >= 2
            if (miss) wrong++
            if (lite) small++
            return (
              task +
              ' · ' +
              values[i] +
              ' → ' +
              (lite
                ? '0.5B' + (miss ? (retry ? ' → 校验失败，升到 1.5B' : ' · 误分') : '')
                : '1.5B' + (i === 5 ? ' · 固定本机' : ''))
            )
          })
          return [
            '6 条均在本机 · 小模型首接 ' + small + ' · 误分 ' + wrong + ' · 升级 ' + retry * wrong,
            '合成规则假设小模型只通过前两题，升级后仍需校验。',
            ...report,
          ]
        }}
      />
    )
  if (id === '8.04')
    return (
      <Panel
        fields={[
          ['每秒到达', 2, 8, 1],
          ['并发位置', 2, 10, 1],
          ['调度', 0, ['先来先服务', '每第 4 单优先']],
        ]}
        compute={([r, n, p]) => {
          const q = queue(r, n, p),
            first = q.log.find((j) => j.wait > 2)
          return [
            '前 5 秒完成 ' + q.completed + ' 单 · ' + q.completed / 5 + ' 单/秒 · 队列峰值 ' + q.peak,
            '连续 5 秒每秒到达一批。每单占位 2 秒，等待超过 2 秒标记超时，仍排完作对照。',
            first
              ? '首个超预算开工的任务 #' + first.id + ' 等了 ' + first.wait + ' 秒'
              : '所有等待均在预算内',
            '最长等待 ' + q.wait + ' 秒 · 总完成时间 ' + q.end + ' 秒',
            ...q.log
              .slice(0, 8)
              .map((j) => '#' + j.id + '　' + j.start + ' 秒开工，等待 ' + j.wait + ' 秒'),
          ]
        }}
      />
    )
  return (
    <Panel
      fields={[
        ['轨迹 T-8', 0, ['缺少依据', '证据完备', '队列拥堵']],
        ['展开到步骤', 4, 4, 1],
      ]}
      compute={([n, k]) => {
        const durations = [n === 2 ? 2000 : 120, 80, 650, n ? 130 : 0],
          labels = ['排队', '检索', '模型', '工具']
        return [
          'T-8 · 总计 ' +
            durations.reduce((a, b) => a + b) +
            ' 毫秒 · 最长 ' +
            labels[durations.indexOf(Math.max(...durations))],
          ...labels
            .slice(0, k)
            .map(
              (s, i) =>
                s +
                '　' +
                durations[i] +
                ' ms · ' +
                [
                  '获得执行位',
                  n ? '取回换货条款' : '未取回换货条款，首次偏离',
                  n ? '提议查单' : '仍建议执行，缺少来源',
                  n ? '只读查单完成' : '证据检查拦截，未调用',
                ][i],
            ),
        ]
      }}
    />
  )
}

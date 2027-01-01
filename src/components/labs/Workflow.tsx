import { follow, receiver } from '../../../labs/07/workflow'
import { Events, Panel } from './Panel'
export default function Workflow({ id }: { id: string }) {
  if (id === '7.01')
    return (
      <Events
        actions={['确认', '通过', '拒绝', '取消', '超时', '回执', '核实']}
        render={(events) => {
          const { state, calls, history } = follow(events)
          return (
            <>
              <strong className="summary">
                {state}　·　调用 {calls} 次
              </strong>
              {history.map((r, i) => (
                <span key={i}>
                  {i + 1}　{r.from} → {r.event} → {r.accepted ? r.state : '拦截，保留' + r.state}
                </span>
              ))}
            </>
          )
        }}
      />
    )
  if (id === '7.02')
    return (
      <Panel
        fields={[
          ['物流耗时（秒）', 3, 9, 1],
          ['制度耗时（秒）', 5, 9, 1],
          ['结束方式', 0, ['均成功', '物流失败', '制度失败']],
        ]}
        compute={([a, b, f]) => [
          '并行等待 ' + Math.max(a, b) + ' 秒 · 顺序等待 ' + (a + b) + ' 秒（都等到结束）',
          '0 秒　查单完成，分派两个只读任务',
          ...[a, b]
            .map((t, i) => ({ t, label: ['物流', '制度'][i] + (f === i + 1 ? '失败' : '成功') }))
            .sort((x, y) => x.t - y.t)
            .map((x) => x.t + ' 秒　' + x.label),
          f ? '材料不足，停止审批' : '汇合条件满足，进入审批',
        ]}
      />
    )
  if (id === '7.03')
    return (
      <Events
        actions={['E1 / S10', 'E1 / S11', 'E2 / S10']}
        render={(events) => {
          const api = receiver()
          const rows = events.map((e, i) => {
            const [key, item] = e.split(' / ')
            const r = api.submit(key, item)
            return (
              <span key={i}>
                {i + 1}　{e}　{r.action}　{r.receipt ?? '请复核内容'}
              </span>
            )
          })
          return (
            <>
              <strong className="summary">甲店共 {api.count()} 张换货单</strong>
              {rows}
            </>
          )
        }}
      />
    )
  return (
    <Panel
      fields={[
        ['通过审批（秒）', 2, 12],
        ['撤权（秒）', 9, 12],
        ['等待期限（秒）', 6, 12],
        ['回执到达（秒）', 8, 12],
        ['超时处理', 0, ['按原号查', '换号重发']],
      ]}
      compute={([a, b, c, d, retry]) => {
        const run = a < Math.min(b, c),
          late = d > c
        return [
          !run
            ? '未执行 · 0 张'
            : d < a
              ? '时序无效，请把回执移到审批之后'
              : late
                ? retry && b > c
                  ? '误重投 · 2 张'
                  : '按原号核对 · 1 张'
                : '收到回执 · 1 张',
          ...[a, b, c, d]
            .map((t, i) => ({ t, name: ['审批并立即检查权限', '撤权', '等待截止', '计划回执'][i] }))
            .sort((x, y) => x.t - y.t)
            .map((x) => x.t + ' 秒　' + x.name),
          '假定首次写入即时成功。同秒撤权或截止优先于首次提交，已提交的回执在截止时仍有效。撤权后禁止再投。',
        ]
      }}
    />
  )
}

import { Panel } from './Panel'
import { schedule, lateWrites } from '../../lib/architecture'
import { budget, queue } from '../../lib/capacity'
import { useState } from 'react'
import syntax from '../../data/syntax.json'
function Syntax() {
  const [n, set] = useState(0)
  const item = syntax.nodes[n]
  return (
    <div className="pad stack">
      <small>TypeScript 编译器生成的语法树快照 · 点击一行定位</small>
      {syntax.nodes.map((node, i) => (
        <button className="case" key={i} aria-pressed={i === n} onClick={() => set(i)}>
          <code>{syntax.source.slice(node.start, node.end)}</code>
        </button>
      ))}
      <div className="summary">
        {item.kind} · 范围 [{item.start}, {item.end}) ·{' '}
        {item.args.length ? '参数 ' + item.args.join('，') : '没有调用参数'}
      </div>
      <pre>
        {syntax.source.slice(0, item.start)}
        <mark>{syntax.source.slice(item.start, item.end)}</mark>
        {syntax.source.slice(item.end)}
      </pre>
    </div>
  )
}
const toggle = ['否', '是']
export default function Operations({ id }: { id: string }) {
  switch (id) {
    case '9.26':
      return (
        <Panel
          fields={[
            ['复杂度', 25, 100],
            ['任务', 0, ['意图分类', '证据问答', '申请换货']],
            ['数据级别', 0, ['普通', '仅限本店', '禁止自动处理']],
          ]}
          compute={([d, t, r]) => [
            r === 2
              ? '停止 · 人工处理'
              : t === 2
                ? '本地受控工作流'
                : (d > 40 || t ? '本机 1.5B' : '本机 0.5B') + (t ? ' ＋ 授权检索' : ''),
            ['可按规则选路', '只允许本机处理', '风险规则优先，跳过后续选择'][r],
            r === 2
              ? '模型调用 0 次'
              : t === 2
                ? '申请需要独立审批与当前授权'
                : t
                  ? '证据需求优先于分数'
                  : '复杂度超过 40 才升级',
          ]}
        />
      )
    case '9.28':
      return (
        <Panel
          fields={[
            ['每秒到达', 6, 20, 1],
            ['并发位置', 2, 10, 1],
            ['等候区上限', 8, 40],
          ]}
          compute={([n, c, l]) => {
            const q = queue(n, c, 0, l)
            return [
              '拒绝 ' + q.rejected + ' 单 · 峰值排队 ' + q.peak + ' 单',
              '连续 5 秒进单，每单占用 2 秒，共 ' + n * 5 + ' 单',
              '接纳 ' + q.log.length + ' 单 · 最久等 ' + q.wait + ' 秒',
              '流量停止后 ' + Math.max(0, q.end - 5) + ' 秒处理完全部已接纳任务',
            ]
          }}
        />
      )
    case '9.29':
      return (
        <Panel
          fields={[
            ['主模型耗时（毫秒）', 900, 1800, 100, 100],
            ['策略', 0, ['立即重试两次', '退避并熔断']],
            ['任务数', 10, 20, 3],
          ]}
          compute={([t, p, n]) => {
            const slow = t > 500,
              attempts = slow ? (p ? 3 : n * 3) : n
            return [
              '共 ' + attempts + ' 次主模型调用 · 每单 ' + (attempts / n).toFixed(2) + ' 次',
              '单次等待上限 500 毫秒，按顺序处理。故障贯穿整批。',
              !slow
                ? '均在时限内完成'
                : p
                  ? '首单失败，退避 200 毫秒再试。第二单首试也失败。连续 3 次失败，熔断本批余下 ' +
                    (n - 2) +
                    ' 单。'
                  : '每单尝试 3 次，全部超时',
              slow ? '全部 ' + n + ' 单转人工，下一批先探测是否恢复' : '无需降级',
            ]
          }}
        />
      )
    case '9.30':
      return (
        <Panel
          fields={[['甲的回执', 0, ['实扣 6', '零用量', '未知']]]}
          compute={([m]) => budget(m).rows}
        />
      )
    case '9.35':
      return (
        <Panel
          fields={[
            ['调度', 0, ['先进先出', '对话优先', '租户轮转']],
            ['甲店索引任务', 3, 7, 1],
          ]}
          compute={([m, n]) => {
            const rows = schedule(m, n)
            return [
              '最久等待 ' + rows.at(-1)!.wait + ' 秒 · 单个位置，全部同时到达',
              ...rows.map(
                (r) => r.tenant + '店 · ' + r.name + '　等 ' + r.wait + ' 秒，处理 ' + r.time + ' 秒',
              ),
            ]
          }}
        />
      )
    case '9.36':
      return (
        <Panel
          fields={[
            ['有效期（秒）', 5, 10, 2],
            ['A 续租时刻', 4, 12, 1],
            ['B 首次尝试', 6, 15, 1],
          ]}
          compute={([ttl, r, b]) => {
            const end = r < ttl ? r + ttl : ttl
            return [
              'A 在 ' + end + ' 秒失效，B 在 ' + Math.max(end, b) + ' 秒接管',
              '0 秒 · A 领取，到期 ' + ttl + ' 秒',
              r + ' 秒 · ' + (r < ttl ? '续租成功' : '续租太晚，拒绝'),
              b + ' 秒 · ' + (b >= end ? 'B 首次领取成功' : 'B 被拒，在到期时再试'),
              '无持有者的间隙 ' + Math.max(0, b - end) + ' 秒',
            ]
          }}
        />
      )
    case '9.37':
      return (
        <Panel
          fields={[
            ['A 交回时刻', 9, 12, 1],
            ['检查代次', 1, toggle],
          ]}
          compute={([t, c]) => {
            const r = lateWrites(t, !!c)
            return [
              '最终结果 ' + r.value,
              '第 5 秒从 A 切到 B，代次从 1 增至 2。相同时刻先处理 A。',
              ...r.rows,
            ]
          }}
        />
      )
    case '9.38':
      return (
        <Panel
          fields={[
            ['每秒写入记录', 100, 500, 10, 10],
            ['复制落后（秒）', 4, 30],
            ['停写窗口（秒）', 2, 30],
            ['每秒追平记录', 100, 500, 10, 10],
          ]}
          compute={([n, d, t, r]) => {
            const lag = n * d,
              remain = Math.max(0, lag - t * r)
            return [
              '复制积压 ' + lag + ' 条 · 追平至少需 ' + Math.ceil(lag / r) + ' 秒',
              '假设原区仍可读，停写后复制继续，窗口末仍有 ' + remain + ' 条未同步。',
              remain
                ? '此刻若丢失原区，最多损失这些未同步记录。继续等待。'
                : '核对写入位点并隔离原主后，才允许切换。',
            ]
          }}
        />
      )
    case '9.43':
      return <Syntax />
    case '9.44':
      return (
        <Panel
          fields={[
            ['可用 Token', 300, 600, 100, 50],
            ['建单函数 160', 1, toggle],
            ['调用方 90', 1, toggle],
            ['测试 130', 0, toggle],
            ['说明 60', 0, toggle],
          ]}
          compute={([n, ...flags]) => {
            const used = flags.reduce((s, f, i) => s + f * [160, 90, 130, 60][i], 0)
            return [
              '估算 ' +
                used +
                ' / ' +
                n +
                ' Token · ' +
                (used > n ? '超出预算 ' + (used - n) : '可装入'),
              ...['核对去重键', '追溯申请号从何而来', '检验同号与异号样本', '了解历史约定'].map(
                (s, i) => (flags[i] ? '已选 · ' : '缺少依据 · ') + s,
              ),
            ]
          }}
        />
      )
    case '9.45':
      return (
        <Panel
          fields={[
            ['最多修改轮次', 1, 3, 1],
            ['反馈可用', 1, toggle],
          ]}
          compute={([limit, tests]) => {
            const result = ['初始 · 每次插入，E1、E1、E2 得 1、2、3 张']
            if (!tests) return [...result, '无法运行测试，停止并请求人工复核']
            for (let i = 1; i <= limit; i++) {
              const set = new Set<string>(),
                counts = ['E1', 'E1', 'E2'].map((key) => set.add(i === 1 ? 'S10' : key).size)
              const pass = counts.join() === '1,1,2'
              result.push(
                '轮次 ' +
                  i +
                  ' · 按' +
                  (i === 1 ? '商品' : '申请号') +
                  '去重 → ' +
                  counts.join('、') +
                  (pass ? ' · 通过' : ' · 新申请被吞掉'),
              )
              if (pass) return [...result, '停止修改，交人工核对']
            }
            return [...result, '达到轮次上限，停止']
          }}
        />
      )
    default:
      throw Error('未注册实验 ' + id)
  }
}

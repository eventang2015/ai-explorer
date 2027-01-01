import { useState } from 'react'
const scenarios: Record<string, string[]> = {
  '6.01': ['正常回执', '调用号不符', '缺少订单号'],
  '6.02': ['查单成功', '缺少订单号', '超过步数'],
  '6.03': ['已签收', '运输中', '不存在'],
  '6.04': ['正常返回', '工具不存在', '工具运行失败'],
}
export function traceFor(id: string, n: number) {
  if (id === '6.01')
    return [
      ['声明', 'order 需要字符串 orderId'],
      ['提案', 'call-1 · order · ' + (n === 2 ? '参数为空' : 'AX1234')],
      ['校验', n === 2 ? '缺少 orderId，返回追问，不执行' : '订单号格式有效，按当前门店查询'],
      ...(n === 2
        ? []
        : [
            ['结果', (n === 1 ? 'call-2' : 'call-1') + ' · 商品 音箱 S10'],
            ['答复', n === 1 ? '未配对，保留待核对状态' : '确认商品为音箱 S10，未提交换货'],
          ]),
    ]
  if (id === '6.02')
    return n === 1
      ? [
          ['观察', '缺少订单编号'],
          ['追问', '请提供一个订单号。本次未调用工具。'],
        ]
      : n === 0
        ? [
            ['观察', '识别到 AX1234'],
            ['调用', 'order 返回音箱 S10'],
            ['停止', '信息齐全，结束查询'],
          ]
        : [
            ['观察', '用户要求查单并查物流，最多调用两次'],
            ['调用', 'order 返回音箱 S10'],
            ['调用', 'shipping 返回已签收'],
            ['停止', '模型仍提议查退款，执行预算耗尽，已拦截'],
          ]
  if (id === '6.03')
    return [
      ['固定流程', '查单 → 查物流 → 查制度。此版始终尝试三步，工具独立校验。'],
      ['观察', n === 2 ? '查不到订单' : n === 1 ? '物流显示尚未送达' : '物流已签收'],
      [
        '按结果选路',
        n === 2 ? '查单 → 追问' : n === 1 ? '查单 → 查物流 → 解释当前进度' : '查单 → 查物流 → 查制度',
      ],
      ['调用数', '固定 3 次，条件选路 ' + [3, 2, 1][n] + ' 次。均未执行写操作。'],
    ]
  return [
    ['initialize', '客户端声明协议版本及能力，服务端协商后返回自身能力'],
    ['notifications/initialized', '客户端确认准备完成'],
    ['tools/list', '发现只读工具 order 和参数结构'],
    ['tools/call', '请求 7 · ' + (n === 1 ? 'unknown' : 'order') + ' · AX1234'],
    [
      '返回',
      n === 1
        ? '请求 7 · JSON-RPC error，查不到工具定义'
        : n === 2
          ? '请求 7 · result.isError = true，业务查询未成功'
          : '请求 7 · result.content 包含音箱 S10',
    ],
  ]
}
export default function Agents({ id }: { id: string }) {
  const [n, pick] = useState(0),
    [i, go] = useState(0)
  const rows = traceFor(id, n)
  const [guesses, set] = useState<Record<number, string>>({})
  return (
    <div className="stack pad">
      <div className="row">
        {scenarios[id].map((name, k) => (
          <button
            key={name}
            className="chip"
            aria-pressed={n === k}
            onClick={() => {
              pick(k)
              go(0)
              set({})
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <small>教学回放 · 观察对外消息和服务端决定</small>
      {rows.slice(0, i + 1).map(([action, text], j) => (
        <div className={j === i ? 'summary' : 'row'} key={j}>
          <strong>
            {j + 1}　{action}
          </strong>
          　{text}
        </div>
      ))}
      {guesses[i] && (
        <span>
          你的预测　{guesses[i]}　·　实际动作　{rows[i][0]}
        </span>
      )}
      {id === '6.02' && i < rows.length - 1 && (
        <div className="row">
          预测下一步
          {['调用', '追问', '停止'].map((t) => (
            <button
              className="chip"
              aria-pressed={guesses[i + 1] === t}
              onClick={() => set({ ...guesses, [i + 1]: t })}
              key={t}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="row">
        <button className="chip" disabled={i === 0} onClick={() => go(i - 1)}>
          上一步
        </button>
        <button
          className="btn primary"
          onClick={() => {
            go((i + 1) % rows.length)
            if (i === rows.length - 1) set({})
          }}
        >
          {i === rows.length - 1 ? '从头回放' : '下一步'}
        </button>
        {i + 1} / {rows.length}
      </div>
    </div>
  )
}

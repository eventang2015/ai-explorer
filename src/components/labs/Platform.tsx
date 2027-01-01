import { Panel } from './Panel'
import Builder from './Builder'
import { backpressure, dag, playback } from '../../lib/architecture'
import { Rate } from './Gateway'
import Operations from './Operations'
const yes = ['否', '是']
export default function Platform({ id }: { id: string }) {
  switch (id) {
    case '9.01':
      return (
        <Panel
          fields={[
            ['要引用制度', 0, yes],
            ['要查实时订单', 0, yes],
            ['要提交换货', 0, yes],
            ['路径未知，允许探索', 0, yes],
          ]}
          compute={([r, o, w, a]) => [
            w
              ? '受控写入工作流'
              : a && (r || o)
                ? '受限 Agent'
                : o
                  ? '只读工具流程'
                  : r
                    ? '检索增强问答'
                    : '单次分类',
            r ? '检索授权条款并保留版本' : '不引用制度',
            o || w ? '鉴权后读取当前订单' : '无需订单数据',
            w
              ? '复核材料 → 审批 → 同号提交。即使有 Agent 也只能提出建议。'
              : a && (o || r)
                ? '允许从只读清单中选路，设置步数上限'
                : '路径固定，无需自主调度',
          ]}
        />
      )
    case '9.02':
      return (
        <Panel
          fields={[
            ['模型每轮点数', 3, 10, 1],
            ['Agent 工具轮数', 2, 6, 1],
            ['额外完整失败次数', 1, 4],
            ['成功标准', 0, ['给出答复', '必须建单']],
          ]}
          compute={([m, k, f, w]) => [
            '单次检索 1 点，工具 2 点 · 每种方案处理同一张单，重试全程计费',
            ...['单次调用', 'RAG', '工作流', 'Agent'].map((s, i) => {
              const unit = [m, m + 1, m + 1 + 2 * 2, m * (k + 1) + 1 + 2 * k][i],
                cost = unit * (1 + f)
              return (
                s +
                '　累计 ' +
                cost +
                ' 点 · ' +
                (w && (i < 2 || (i === 3 && k < 2))
                  ? '无建单能力或步数不足，单位成功成本不可算'
                  : '假设最后一次成功，单均 ' + cost + ' 点')
              )
            }),
          ]}
        />
      )
    case '9.03':
    case '9.19':
      return <Builder workflow={id === '9.19'} />
    case '9.05':
      return (
        <Panel
          fields={[
            ['十万人中活跃比例 %', 6, 50, 1],
            ['人均每分钟请求', 2, 8, 1],
            ['平均耗时（秒）', 4, 30, 1],
            ['单次输入 Token', 800, 4000, 100, 100],
            ['单次输出 Token', 200, 1000, 50, 50],
          ]}
          compute={([p, r, t, x, y]) => {
            const q = (1000 * p * r) / 60
            return [
              '平均 ' + q.toFixed(1) + ' 请求/秒 · 在途约 ' + (q * t).toFixed(1) + ' 个',
              '活跃 ' + 1000 * p + ' 人 × ' + r + ' 次/分钟 ÷ 60',
              '输入 ' + Math.round(q * x) + ' Token/秒 · 输出 ' + Math.round(q * y) + ' Token/秒',
              '稳定流量估算，未包含空闲连接或突发峰值。',
            ]
          }}
        />
      )
    case '9.06':
      return (
        <Panel
          fields={[
            ['最后收到的事件 ID', 5, 9, 1],
            ['续传方式', 0, ['按编号续传', '从头重放', '多跳一条']],
          ]}
          compute={([last, m]) => {
            const r = playback(last, m)
            return [
              '重复 ' + r.duplicate + ' 条 · 遗漏 ' + (r.missing.join('、') || '无'),
              'Last-Event-ID = ' + last,
              '服务端补发 ' + (r.second.join(' → ') || '无'),
              '拼接结果 ' + r.shown.join(' → '),
            ]
          }}
        />
      )
    case '9.07':
      return (
        <Panel
          fields={[
            ['改写第一轮意图', 0, ['退款', '维修']],
            ['读取方法', 0, ['按父编号', '按时间全取']],
          ]}
          compute={([n, m]) => {
            const branch = ['1 音箱破损', '2 想换货', '3 请上传照片', '4 改为' + (n ? '维修' : '退款')]
            return [
              m ? '错误 · 混入旧意图与旧答复' : '新回答只沿父指针读取',
              '旧答复的祖先　' + branch.slice(0, 2).join(' → '),
              '4 的父节点是 1',
              '新答复读取　' + (m ? branch : [branch[0], branch[3]]).join(' → '),
            ]
          }}
        />
      )
    case '9.08':
      return (
        <Panel
          fields={[
            ['每秒消费', 4, 10, 1],
            ['控制方式', 0, ['无限积压', '暂停读取', '达到上限前取消']],
            ['经过秒数', 6, 12, 1],
          ]}
          compute={([s, m, t]) => {
            const r = backpressure(s, m, t)
            return [
              '已接纳 ' + r.sent + ' · 消费 ' + r.delivered + ' · 积压 ' + r.outstanding,
              '每秒生产 10 条，先接纳再消费。限流组最多缓存 20 条。',
              ...r.rows,
            ]
          }}
        />
      )
    case '9.11':
      return (
        <Panel
          fields={[
            ['执行到', 2, 5],
            ['校验', 0, ['合格', '丢了一块']],
          ]}
          compute={([k, bad]) => {
            const steps = [
              '已上传 v2',
              '解析完成',
              '切成 3 块',
              '生成向量',
              bad ? '校验失败，终止' : '校验通过',
              '发布 v2',
            ]
            return [
              '读者查到 ' + (k === 5 && !bad ? 'v2 · 需开箱照片' : 'v1 · 需外箱照片'),
              ...steps.slice(0, Math.min(k + 1, bad ? 5 : 6)),
            ]
          }}
        />
      )
    case '9.12':
      return (
        <Panel
          fields={[
            ['文档数（万）', 100, 300, 1],
            ['平均块数', 8, 25, 1],
            ['维度', 512, 2048, 128, 128],
            ['每元素字节', 4, 4, 1],
            ['索引额外开销 %', 50, 150],
          ]}
          compute={([n, k, d, b, p]) => {
            const raw = (n * 10000 * k * d * b) / 2 ** 30,
              idx = (raw * p) / 100
            return [
              '双版本约 ' + (2 * (raw + idx)).toFixed(2) + ' GiB',
              '向量数 ' + n * 10000 * k,
              '原始向量 ' + raw.toFixed(2) + ' GiB · 额外索引 ' + idx.toFixed(2) + ' GiB',
              '未计原文、元数据、日志和临时空间。',
            ]
          }}
        />
      )
    case '9.13':
      return (
        <Panel
          fields={[
            ['执行到', 1, ['构建中', '切换后', '回滚后']],
            ['跨越切换的请求', 0, ['固定版本', '每步读最新']],
          ]}
          compute={([k, m]) => {
            const version = ['v1', 'v2', 'v1']
            return [
              '当前公开索引 ' + version[k],
              ...version.slice(0, k + 1).map((v, i) => '新请求 ' + (i + 1) + ' · 召回与引用 ' + v),
              '跨切换请求 · 召回 ' +
                version[Math.max(0, k - 1)] +
                ' → 引用 ' +
                version[m ? k : Math.max(0, k - 1)] +
                (k && m ? ' · 混版' : ' · 一致'),
            ]
          }}
        />
      )
    case '9.18':
      return (
        <Panel
          fields={[
            ['模型', 0, ['0.5B', '1.5B']],
            ['提示', 0, ['仅查单', '允许提议换货']],
            ['工具', 0, ['只读', '含申请工具']],
            ['步数', 1, 5, 1],
          ]}
          compute={([m, p, w, s]) => [
            '草稿 · ' +
              (m ? '1.5B' : '0.5B') +
              ' / ' +
              (p ? '可提议' : '仅查单') +
              ' / ' +
              (w ? '含写入' : '只读') +
              ' / ' +
              s +
              ' 步',
            '已发布 v1 · 0.5B / 仅查单 / 只读 / 1 步',
            '变更 ' + [m, p, w, s - 1].filter(Boolean).length + ' 项',
            p && w && s >= 3
              ? '可查单、提案并等待审批，执行仍需实时鉴权'
              : '只能查单，提案、工具或步数条件不足',
          ]}
        />
      )
    case '9.20':
      return (
        <Panel
          fields={[
            ['查制度依赖审批', 0, yes],
            ['制度查询失败', 0, yes],
          ]}
          compute={([c, f]) => {
            const r = dag(!!c, !!f)
            return [r.reason, ...r.rounds]
          }}
        />
      )
    case '9.21':
      return (
        <Panel
          fields={[
            ['工单 T-21', 0, ['使用旧订单号', '命中当前订单', '缺少订单号']],
            ['展开到', 3, 4, 1],
          ]}
          compute={([s, k]) => [
            '固定回放 · 以当前消息中的订单为准',
            ...[
              '输入　' + (s === 2 ? '音箱破损' : 'AX1234 音箱破损'),
              ['提案　查 AX9909 · 首次偏离', '提案　查 AX1234', '提案　追问编号'][s],
              ['工具　门店不匹配，拒绝', '工具　音箱 S10', '工具　未调用'][s],
              ['停止　禁止引用其他门店信息', '停止　已核对商品', '停止　等待用户补充'][s],
            ].slice(0, k),
          ]}
        />
      )
    case '9.27':
      return <Rate extended />
    default:
      return <Operations id={id} />
  }
}

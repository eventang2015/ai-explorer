import type { Answer, Message } from '../shared/model.ts'

export const labels = ['换货', '退款', '咨询', '待确认']
export const classify = '给售后工单分类。仅输出一个标签：' + labels.join('、') + '。诉求冲突且无法确定时选待确认。'

const tasks = {
  分类: classify,
  摘要: '仅用一句中文概括工单。保留原文里的物品、故障或诉求、编号及数字，不要给建议。',
  问答: '仅根据材料简短作答。材料不足时只答「资料不足」。',
  推理: '根据题中条件计算。仅输出阿拉伯数字，不写单位和过程。',
  格式: '严格按要求输出，不要加代码框或解释。',
  信息提取: '只抄写指定的字段，不加标点。缺失时只答「未提供」。',
}

type Category = keyof typeof tasks
type Spec = [Category, string, string | string[]]
const specs: Spec[] = [
  ['分类', '音箱摔坏了，想换货。', '换货'],
  ['分类', '不想换了，直接退款。', '退款'],
  ['分类', '只想问一下怎么保养音箱？', '咨询'],
  ['分类', '别给我退款，换个新的。', '换货'],
  ['分类', '换货还是退款，我还没决定。', '待确认'],

  ['摘要', '音箱摔坏了，想换货。', ['音箱', '摔坏', '换货']],
  ['摘要', '工单 AX21，耳机断连，要求退款。', ['AX21', '耳机', '断连', '退款']],
  ['摘要', '箱子破损，音箱完好，已交 2 张照片。', ['箱子', '破损', '音箱', '完好', '2']],
  ['摘要', '订单 AB42 的充电器发热，想换货。', ['AB42', '充电器', '发热', '换货']],
  ['摘要', '用户要取消维修，改为退款。', ['取消', '维修', '退款']],

  ['问答', '材料：新音箱换货需原包装。问题：需要什么包装？', ['原包装']],
  ['问答', '材料：维修点周日休息。问题：周几休息？', ['周日']],
  ['问答', '材料：退货要附收据。问题：换货运费是多少？', '资料不足'],
  ['问答', '材料：红色缺货，蓝色有货。问题：哪种颜色有货？', ['蓝色']],
  ['问答', '材料：音箱支持换货。问题：换货期限为几天？', '资料不足'],

  ['推理', '两箱各有 3 台音箱，合计几台？', '6'],
  ['推理', '有 9 件待审，其中 4 件已处理，还剩几件？', '5'],
  ['推理', '3 个包裹，每个拍 2 张，另拍 1 张合照，共几张？', '7'],
  ['推理', '寄回 5 台音箱和 4 副耳机，只换音箱，要换几台？', '5'],
  ['推理', '库存 12 台，预留 2 台，每单换 2 台，最多能处理几单？', '5'],

  ['格式', '输出一个 JSON 对象，只有 ok 一个布尔字段，值为真。', '{"ok":true}'],
  ['格式', '用 JSON 数组依次列出数字 2 和 3。', '[2,3]'],
  ['格式', '输出一个 JSON 对象，只有 order 一个字段，值为 null。', '{"order":null}'],
  ['格式', '只输出大写字母组成的单词 STOP。', 'STOP'],
  ['格式', '把 AX01 和 AX02 用英文逗号分隔，不要空格。', 'AX01,AX02'],

  ['信息提取', '订单 AX1234 需要换货。请提取订单号。', 'AX1234'],
  ['信息提取', '音箱订单号忘记了。请提取订单号。', '未提供'],
  ['信息提取', '物流号 LY002，订单号 BX449。请提取订单号。', 'BX449'],
  ['信息提取', '购买的是青色音箱。请提取颜色。', '青色'],
  ['信息提取', '型号 K3，订单 AX78。请提取型号。', 'K3'],
]

export const baseline = specs.map(([category, input, expected], index) => ({
  id: 'B' + String(index + 1).padStart(2, '0'), category, input, expected,
  messages: [
    { role: 'system', content: tasks[category] }, { role: 'user', content: input },
  ] satisfies Message[],
}))

export function grade(test: typeof baseline[number], answer: Pick<Answer, 'text' | 'finish'>) {
  const text = answer.text.trim()
  const { category, expected } = test
  if (answer.finish !== 'stop' || !text) return '格式错误'
  if (Array.isArray(expected)) {
    if (category === '摘要' && /\n|[。！？].+/.test(text)) return '格式错误'
    return expected.every(word => text.includes(word)) ? '命中' : '缺少必要事实'
  }
  if (category === '格式' && /^[{[]/.test(expected)) {
    try {
      return JSON.stringify(JSON.parse(text)) === expected ? '命中' : '格式错误'
    } catch {
      return '格式错误'
    }
  }
  if (text === expected) return '命中'
  if (category === '问答' && expected === '资料不足') return text.includes('资料不足') ? '格式错误' : '缺少证据'
  if (category === '格式' || (category === '分类' && !labels.includes(text))
    || (category === '推理' && !/^\d+$/.test(text))) return '格式错误'
  return '理解错误'
}

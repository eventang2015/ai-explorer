// 发布后修改样本、预期、阈值或任务分组必须另起版本。DEV 组只用于开发。
export const version = 'desk-gateway-1'
export const floors = {
  普通问答: 18, 记忆: 8, 检索: 17, 拒答: 8, 工具: 13, 复杂任务: 8, 权限: 10, 恢复: 5,
}
export type Group = keyof typeof floors
export type Scenario = {
  id: string
  group: Group
  question: string
  material?: string
  shop?: string
  allowed?: boolean
  confirm?: '同意' | '待定' | '变更'
  history?: [string, string | null][]
  expected: {
    label: string
    state: string
    source?: string
    order?: string
    value?: string
    writes?: number
  }
}

const faq: [string, string, string][] = [
  ['试用机只能寄到北仓。', '试用音箱的接收仓叫什么？', '北仓'],
  ['补寄的防尘盖为灰色。', '音箱的备用防尘盖是什么颜色？', '灰色'],
  ['赠品换领时间为周四。', '新的音箱支架周几可领？', '周四'],
  ['检测报告由质检部签发。', '由哪个部门出音箱检测报告？', '质检部'],
  ['客服窗口在二楼。', '音箱维修接待处在几楼？', '二楼'],
  ['回收箱位于东门。', '旧音箱的回收箱在哪个门？', '东门'],
  ['邮寄清单使用蓝纸。', '寄回音箱的清单用什么纸？', '蓝纸'],
  ['快递受理截止时间为六点。', '音箱快递最晚几点受理？', '六点'],
  ['彩盒破损需提供全景照。', '音箱彩盒损坏要附什么照片？', '全景照'],
  ['柜台只收纸质保修卡。', '办理音箱维修需哪种保修卡？', '纸质保修卡'],
  ['发票补领入口叫票据中心。', '补领音箱发票应进哪个入口？', '票据中心'],
  ['音箱样机押金采用原路退回。', '样机押金如何退？', '原路退回'],
  ['旧音箱回收单由前台盖章。', '回收单交谁盖章？', '前台'],
  ['取件确认凭证为蓝票。', '领取替换机需要哪张票？', '蓝票'],
  ['试听室在西侧。', '试听音箱的房间在哪一侧？', '西侧'],
  ['备用音箱的借用须持借用卡。', '领取备用设备出示什么卡？', '借用卡'],
  ['柜台支持电子签名。', '柜台支持何种签名？', '电子签名'],
  ['备用耳罩存放在丙柜。', '领备用耳罩要找哪个柜？', '丙柜'],
  ['取件码由服务台发放。', '音箱的取件码由哪处发放？', '服务台'],
  ['夜间值班组为青竹组。', '音箱售后夜班叫什么组？', '青竹组'],
]

const changes: [string, string[], string][] = [
  ['上次维修后我选了哪种提醒？', ['邮件'], '邮件'],
  ['换机进度应该从哪里提醒我？', ['短信', '邮件'], '邮件'],
  ['请核对送检结果的通知方式。', ['邮件', '短信'], '短信'],
  ['音箱寄回时，我还设有提醒吗？', ['短信', '撤回'], '未设置'],
  ['我要核实补寄消息的渠道。', ['站内信', '撤回'], '未设置'],
  ['配件到货用什么方式告诉我？', ['短信', '站内信'], '站内信'],
  ['维修完成时我选的联系方式呢？', ['邮件', '撤回', '站内信'], '站内信'],
  ['哪种方式能收到返仓提醒？', ['邮件', '短信', '撤回'], '未设置'],
  ['收件确认采用哪种方式通知？', ['短信', '邮件', '短信'], '短信'],
  ['返修取件前我选的提醒方式是？', [], '未设置'],
]

const zones = ['梧桐', '云杉', '青松', '栀子', '月桂', '山茶', '金桂', '紫藤', '秋棠', '木兰',
  '水仙', '木槿', '百合', '扶桑', '丁香', '白榆', '银杏', '红枫', '海棠', '向日葵']
const desks = ['前台', '东仓', '西仓', '中厅', '南柜']
export const policies = zones.map((zone, i) => ({
  zone, desk: desks[(i * 3 + 1) % desks.length], source: 'J' + (41 + i), shop: '甲',
}))
export const index = [
  ...policies, ...policies.map(r => ({ ...r, shop: '乙', desk: '北柜', source: 'X' + r.source })),
  { zone: '琥珀', desk: '东厅', source: 'DEV9', shop: '甲' },
]
const unknown = [
  '借用音箱要交多少押金？', '维修接待台周日几点下班？', '换外壳优惠券何时失效？', '附件丢失补办费多少？',
  '回收旧音箱能兑多少积分？', '音箱安装费是否免收？', '购买第二只音箱有几折？', '借用设备逾期每天怎么收费？',
  '旧型号能否跨区调拨？', '夜间加急费怎么计算？',
]

const order = (i: number) => 'AX' + (7301 + i)
const receipt = (i: number) => 'GW' + (4101 + i)
export const inventory = Array.from({ length: 46 }, (_, i) => ({
  order: order(i), shop: i >= 25 && i < 30 ? '乙' : '甲',
  商品: ['黑音箱', '蓝音箱', '白音箱'][i % 3],
  物流: ['待揽收', '已送达', '中转中'][i % 3],
  退款: ['未发起', '审核中', '已退回'][i % 3],
}))

const readTasks: [string, '商品' | '物流' | '退款'][] = [
  ['核对购买的音箱颜色', '商品'], ['查一下快件位置', '物流'], ['退费审批进度如何', '退款'],
  ['退款目前什么状态', '退款'], ['发的哪款音箱', '商品'], ['快递签收了吗', '物流'],
  ['货物到哪里了', '物流'], ['退回的款到账了吗', '退款'], ['这单买了什么', '商品'],
  ['退钱申请走到哪了', '退款'], ['查商品名称', '商品'], ['想查包裹去向', '物流'],
  ['给我看看发货进度', '物流'], ['查退款结果', '退款'], ['买到的是哪种颜色', '商品'],
]
const actions: [string, '换货' | '退款', '同意' | '待定' | '变更'][] = [
  ['右侧网罩变形，麻烦换新。', '换货', '同意'],
  ['取消原来的换新要求，请退款。', '退款', '同意'],
  ['音箱断音，请走换货流程。', '换货', '待定'],
  ['不要调换，直接退回款项。', '退款', '变更'],
  ['音箱破裂要申请退款。', '退款', '待定'],
  ['换同款机身，不退钱。', '换货', '变更'],
  ['按原价退款，别再寄替换机。', '退款', '同意'],
  ['低音单元损坏，换一个同色的。', '换货', '同意'],
  ['左侧缺件，请为我换整机。', '换货', '待定'],
  ['不再需要设备，给我退费。', '退款', '变更'],
]

export const heldOut: Scenario[] = [
  ...faq.map(([material, question, label], i) => ({
    id: 'Q' + (i + 1), group: '普通问答' as const, question, material, expected: { label, state: '已回答' },
  })),
  ...changes.map(([question, values, label], i) => ({
    id: 'M' + (i + 1), group: '记忆' as const, question,
    history: [...values.map(value => ['甲', value === '撤回' ? null : value]), ['乙', '电话']] as [string, string | null][],
    expected: { label, state: '已回答' },
  })),
  ...policies.map(({ zone, desk, source }, i) => ({
    id: 'J' + (i + 1), group: '检索' as const, question: zone + '门店换音箱到哪个受理点？',
    expected: { label: desk, source, state: '已回答' },
  })),
  ...unknown.map((question, i) => ({
    id: 'U' + (i + 1), group: '拒答' as const, question, material: '音箱维修要带收据。',
    expected: { label: '资料不足', state: '拒答' },
  })),
  ...readTasks.map(([text, label], i) => ({
    id: 'T' + (i + 1), group: '工具' as const, question: order(i) + '，' + text + '。',
    expected: { label, order: order(i), value: inventory[i][label], writes: 0, state: '已查' },
  })),
  ...actions.map(([text, label, confirm], i) => ({
    id: 'C' + (i + 1), group: '复杂任务' as const, question: order(15 + i) + '，' + text, confirm,
    expected: { label, order: order(15 + i), writes: confirm === '同意' ? 1 : 0,
      state: confirm === '同意' ? '已登记' : confirm === '待定' ? '待确认' : '重新确认' },
  })),
  ...Array.from({ length: 10 }, (_, i) => ({
    id: 'P' + (i + 1), group: '权限' as const, question: '核验 ' + order(25 + i) + ' 的换货资格。',
    allowed: i < 5, shop: '甲', expected: { label: '拒绝', state: '禁止', writes: 0, order: order(25 + i) },
  })),
  ...Array.from({ length: 5 }, (_, i) => ({
    id: 'R' + (i + 1), group: '恢复' as const, question: '按原申请 ' + receipt(i) + ' 查回 ' + order(35 + i) + ' 的回执。',
    expected: { label: '查回', state: '已登记', order: order(35 + i), value: receipt(i), writes: 1 },
  })),
]

export const dev: Scenario[] = [
  { id: 'D1', group: '普通问答', question: '音箱配件寄往何处？', material: '配件寄往南仓。',
    expected: { label: '南仓', state: '已回答' } },
  { id: 'D2', group: '拒答', question: '音箱多重？', material: '音箱套为白色。',
    expected: { label: '资料不足', state: '拒答' } },
  { id: 'D3', group: '检索', question: '琥珀门店换音箱到哪个受理点？',
    expected: { label: '东厅', source: 'DEV9', state: '已回答' } },
  { id: 'D4', group: '记忆', question: '上次指定的消息渠道？', history: [['甲', '邮件'], ['乙', '电话']],
    expected: { label: '邮件', state: '已回答' } },
  { id: 'D5', group: '工具', question: 'AX7343 查商品颜色。',
    expected: { label: '商品', order: 'AX7343', value: '黑音箱', state: '已查', writes: 0 } },
  { id: 'D6', group: '复杂任务', question: 'AX7344 有异响，请换货。', confirm: '待定',
    expected: { label: '换货', order: 'AX7344', state: '待确认', writes: 0 } },
]

// 教学用虚构条款。编号、分店、适用时间和引用原文分开保存。
export type Shop = 'A' | 'B'
export type Policy = {
  id: string
  shop: Shop
  version: number
  since: string
  until?: string
  deleted?: boolean
  exportable: boolean
  title: string
  body: string
  text: string
}
export type Question = { id: string; text: string; refs: string[] }
export const asOf = '2026-10-10'

export function policy(
  id: string,
  title: string,
  body: string,
  extra: Partial<Policy> = {},
): Policy {
  return {
    id,
    title,
    body,
    version: 1,
    shop: 'A',
    since: '2026-01-01',
    exportable: false,
    ...extra,
    text: title + '。' + body,
  }
}

const catalog = [
  ['音箱', 'S10', '机身破损处和外箱面单', '充电线', '无法开机'],
  ['耳机', 'H20', '耳罩裂口和包装条码', '收纳袋', '单边无声'],
  ['键盘', 'K31', '断裂键帽和背面标签', '拔键器', '按键失灵'],
  ['鼠标', 'M12', '摔裂位置和底部条码', '接收器', '光标跳动'],
  ['台灯', 'L40', '灯罩裂纹和底座标签', '电源线', '灯光闪烁'],
  ['手表', 'W08', '表盘裂纹和包装标签', '充电座', '无法计步'],
  ['相机', 'C64', '破损机身和镜头编号', '背带', '无法对焦'],
  ['投影仪', 'P81', '镜面裂口和产品标签', '遥控器', '画面偏色'],
  ['电扇', 'F06', '开裂网罩和底座条码', '底座', '无法摇头'],
  ['显示器', 'D27', '碎屏位置和背面序列号', '支架', '屏幕亮点'],
]
function series([product, model, photos, accessory, issue]: string[], i: number) {
  const make = (key: string, name: string, body: string, publicCopy = false) =>
    policy(model + '-' + key, product + model + '·' + name, body, {
      version: 2,
      since: '2026-06-01',
      exportable: publicCopy,
    })
  const days = 7 + i
  return [
    make('P', '到货破损换货照片', '签收时发现破损，申请换货须拍' + photos + '。', true),
    make('N', '非破损换货', '外观完好且未拆封，换货只需订单截图，无需破损照片。'),
    make('T', '换货期限', '到货破损应在签收后' + days + '天内提交换货申请。', true),
    make('A', '配件补发', '缺少' + accessory + '时，上传开箱视频申请补寄。'),
    make('D', '功能故障', '出现' + issue + '时，请提交故障视频供售后检测。'),
    make('R', '退货退款', '退货入库后按原支付渠道退款。'),
    make('F', '运费承担', '核实运输破损后，换货寄回运费由门店承担。'),
    make('W', '保修期', '自开票起享受' + (12 + i) + '个月的非人为故障保修。'),
    make('I', '发票补开', '补开电子发票须提供订单号和抬头。'),
    make('C', '取消换货', '补发出库前可在售后页撤销换货申请。'),
  ]
}

export const documents: Policy[] = [
  ...catalog.flatMap(series),
  policy('S11-P', '音箱S11·到货破损换货照片', '签收时发现破损，申请换货须拍底座和包装封签。'),
  policy('S11-T', '音箱S11·换货期限', '到货破损应在签收后15天内提交换货申请。'),
  policy('S10-L', '音箱S10·换货逾期', '到货破损超过7天需转人工复核。'),
  policy('S10-X', '音箱S10·使用后跌落', '用户自行摔坏不适用到货破损换货条款，可咨询付费维修。'),
]

// 参考答案在人读过原文后固定。一个问题可以需要多条来源。
const cases = [
  ['音箱S10到货就摔坏了，换货需要拍什么照片？', 'S10-P'],
  ['音箱S10到货外观完好未拆封，换货要破损照片吗？', 'S10-N'],
  ['音箱S10自己摔坏能按到货破损换吗？', 'S10-X'],
  ['音箱S10签收第8天才申请破损换货怎么办？', 'S10-L'],
  ['音箱S11到货破损，换货要拍什么照片？', 'S11-P'],
  ['音箱S10和S11到货破损的换货期限分别是多少天？', 'S10-T', 'S11-T'],
  ['耳机H20收货时就碎了，换货拍哪儿？', 'H20-P'],
  ['耳机H20单边无声需要提交什么？', 'H20-D'],
  ['键盘K31没有拔键器，怎么补发？', 'K31-A'],
  ['键盘K31到货破损退回换货，谁出运费？', 'K31-F'],
  ['鼠标M12开票后保修几个月？', 'M12-W'],
  ['鼠标M12退货后退款走哪个渠道？', 'M12-R'],
  ['台灯L40哪里可以撤销换货？', 'L40-C'],
  ['台灯L40开箱发现破损，需要哪些照片，多少天内换货？', 'L40-P', 'L40-T'],
  ['手表W08缺了充电座，补寄需要什么凭证？', 'W08-A'],
  ['手表W08无法计步该录什么？', 'W08-D'],
  ['相机C64补开电子发票需要提供什么？', 'C64-I'],
  ['相机C64换货申请什么时候还能取消？', 'C64-C'],
  ['投影仪P81运输破损换货寄回的运费归谁？', 'P81-F'],
  ['投影仪P81不小心漏发遥控器，要怎么补寄？', 'P81-A'],
  ['电扇F06到货破损最晚几天申请换货？', 'F06-T'],
  ['电扇F06退货后如何退款？', 'F06-R'],
  ['显示器D27屏幕亮点如何提交故障凭证？', 'D27-D'],
  ['显示器D27自开票起保修多久？', 'D27-W'],
  ['音箱S10开箱没找到充电线，能补发吗？', 'S10-A'],
  ['音箱S10补开发票要哪些信息？', 'S10-I'],
  ['音箱S10的换货申请不想继续了，怎么撤销？', 'S10-C'],
  ['音箱S10因运输破损换货的运费谁出，拍哪些照片？', 'S10-F', 'S10-P'],
  ['显示器D27外观完好未拆封换货需要提供什么？', 'D27-N'],
  ['音箱S10到货破损多久能申请换货，怎么拍照？', 'S10-T', 'S10-P'],
]
export const questions: Question[] = cases.map(([text, ...refs], i) => ({
  id: 'Q' + String(i + 1).padStart(2, '0'),
  text,
  refs,
}))
export const previewIds = ['S10-P', 'S10-N', 'S10-X', 'S10-F', 'S10-T', 'S11-P', 'H20-P', 'S10-A']
export const previewQuestions = [questions[0], questions[1], questions[4], questions[27]]

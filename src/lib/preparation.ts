// Default path after installing the locked dependencies. A separate model run may
// be needed to regenerate an earlier report, even when this lesson reads it offline.
const needsModel = new Set(
  `
1.13 1.14 1.15 1.16
2.05 2.06 2.07 2.08 2.09 2.10 2.14
3.05 3.06 3.07 3.08 3.09 3.13
4.09 4.12 4.13 4.14 4.15 4.16
5.05 5.06 5.07 5.08 5.09 5.10 5.11 5.12 5.13 5.14 5.15
6.07 6.08 6.09 6.13 6.14
8.06 8.07 8.08 8.11 8.12 8.13
9.04 9.10 9.17 9.31 9.47
`
    .trim()
    .split(/\s+/),
)
const useVectors = ['4.10', '4.12', '4.13', '4.14', '4.15', '4.16', '5.12']
const useIndex = ['5.05', '5.06', '5.08', '5.09', '5.10', '5.11', '5.15', '6.13', '6.14']
const special: Record<string, [string[], string]> = {
  '2.11': [['2.10'], '复用双模型提取报告。缺失时脚本会调用本机双模型重新提取。'],
  '3.09': [
    ['3.06', '3.08'],
    '单次摘要可独立运行。做三组比较时先用同一服务生成两份报告，保留配套 SQLite 文件。',
  ],
  '7.09': [['7.08'], '先生成中断现场，保留报告和任务目录，再恢复。'],
  '8.14': [['8.12'], '模拟轨迹可独立运行。要核对实测用量，还需保留本机双模型评测报告。'],
}
export function prepare(id: string, kind: string) {
  const [before, note] =
    special[id] ??
    (useIndex.includes(id)
      ? [['4.09', '4.10'], '先编码条款再建库，保留同一目录下的索引。模型或条款变化后重新生成。']
      : useVectors.includes(id)
        ? [['4.09'], '读取本机 BGE 生成的向量文件。已有相同语料和模型的结果可以复用。']
        : [[], ''])
  const mode =
    kind === '网页'
      ? '浏览器操作'
      : id === '9.41'
        ? '需 PostgreSQL'
        : id === '9.42'
          ? '需 Redis'
          : id === '2.11'
            ? '报告或本地模型'
            : needsModel.has(id)
              ? '需本地模型'
              : id === '4.10'
                ? 'Node.js 读取向量'
                : 'Node.js 即可'
  const optional = ['2.15', '5.14', '6.15', '8.15'].includes(id)
  const extraOnly = id === '8.14' || id === '3.09'
  return { mode, before, note, optional, extraOnly }
}
export function mentioned(raw: string) {
  return [
    ...new Set(
      raw
        .split(/\r?\n/)
        .filter((line) => line.startsWith('**先修**'))
        .flatMap((line) => line.match(/\b[1-9]\.\d{2}\b/g) ?? []),
    ),
  ]
}

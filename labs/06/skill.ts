import { open, readFile } from 'node:fs/promises'

// 教学宿主只登记一个目录，只接受两行固定顺序的纯文本字段。没有实现完整 YAML 解析。
const file = new URL('./exchange-check/SKILL.md', import.meta.url)
export async function discover() {
  const handle = await open(file)
  try {
    const header: string[] = []
    for await (const line of handle.readLines({ autoClose: false })) {
      header.push(line)
      if (header.length === 4) break
    }
    const [begin, name, description, end] = header
    if (
      begin !== '---' ||
      end !== '---' ||
      name !== 'name: exchange-check' ||
      !/^description: .+/.test(description)
    )
      throw Error('检查技能名、目录和说明字段')
    return { name: name.slice(6), description: description.slice(13) }
  } finally {
    await handle.close()
  }
}

export async function loadSkill(input: string) {
  const card = await discover()
  const match = input.includes('换货') && card.description.includes('换货')
  const body = match ? (await readFile(file, 'utf8')).split(/\r?\n/).slice(4).join('\n').trim() : ''
  return { ...card, input, body }
}

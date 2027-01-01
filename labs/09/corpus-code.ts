import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

// 只允许项目内下列三个教学文件。只解析源码，不求值、不解析导入。
const permitted = ['registry.ts', 'policy.ts', 'loop.ts']
export function codeBlocks() {
  return permitted.flatMap((name) => {
    const path = fileURLToPath(new URL('../06/' + name, import.meta.url))
    if (realpathSync(path) !== path) throw new Error('不跟随外部链接')
    const source = ts.createSourceFile(
      name,
      readFileSync(path, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    )
    const blocks: {
      id: string
      text: string
      file: string
      firstLine: number
      lastLine: number
    }[] = []
    function visit(node: ts.Node) {
      if (ts.isFunctionDeclaration(node) && node.name && node.body) {
        const label = node.name.getText(source)
        // registry 内另有完整的 perform 定义，避免把同一段业务代码计两遍。
        if (label !== 'registry') {
          blocks.push({
            id: name + '#' + label,
            file: name,
            text: node.getText(source),
            firstLine: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
            lastLine: source.getLineAndCharacterOfPosition(node.getEnd()).line + 1,
          })
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
    return blocks
  })
}

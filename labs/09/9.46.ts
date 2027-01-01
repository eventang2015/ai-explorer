import ts from 'typescript'
import { strict as assert } from 'node:assert'
import { save } from '../shared/report.ts'
export const sample = [
  'function createTicket(key: string) { return "R-" + key }',
  'const note = "createTicket(key)"',
  'const first = createTicket("E1")',
  'const retry = createTicket("E1")',
  '// createTicket("E2")',
].join('\n')
export function findCalls(text = sample) {
  const file = ts.createSourceFile('desk.ts', text, ts.ScriptTarget.Latest, true)
  const rows: { file: string; kind: string; line: number; column: number; source: string }[] = []
  function walk(node: ts.Node) {
    if (
      (ts.isFunctionDeclaration(node) && node.name?.text === 'createTicket') ||
      (ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === 'createTicket')
    ) {
      const { line, character } = file.getLineAndCharacterOfPosition(node.getStart(file))
      rows.push({
        file: file.fileName,
        kind: ts.SyntaxKind[node.kind],
        line: line + 1,
        column: character + 1,
        source: node.getText(file),
      })
    }
    ts.forEachChild(node, walk)
  }
  walk(file)
  return rows
}
export default async function run() {
  const rows = findCalls()
  assert.deepEqual(
    rows.map((r) => r.line),
    [1, 3, 4],
  )
  console.table(rows)
  await save('9.46', { sample, rows })
}

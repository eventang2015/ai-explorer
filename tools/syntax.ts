import ts from 'typescript'
import { writeFileSync } from 'node:fs'
const source = [
  'const note = "createTicket(key)"',
  'createTicket("E1")',
  'createTicket("E2", "S10")',
].join('\n')
const file = ts.createSourceFile('desk.ts', source, ts.ScriptTarget.Latest, true)
const nodes: object[] = []
function visit(n: ts.Node) {
  if (ts.isCallExpression(n) || (ts.isStringLiteral(n) && ts.isVariableDeclaration(n.parent))) {
    nodes.push({
      kind: ts.SyntaxKind[n.kind],
      start: n.getStart(file),
      end: n.getEnd(),
      args: ts.isCallExpression(n) ? n.arguments.map((arg) => arg.getText(file)) : [],
    })
  }
  ts.forEachChild(n, visit)
}
visit(file)
writeFileSync('src/data/syntax.json', JSON.stringify({ source, nodes }, null, 2) + '\n')

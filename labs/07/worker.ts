import { checkpoint, accept, type Point } from './crash.ts'
const [dir, point] = process.argv.slice(2) as [string, Point]
checkpoint(dir, point)
if (point === 'after') accept(dir, 'E-' + point)
// 提交接收方记录后立即结束本练习的子进程，不写回流程。
process.exit(73)

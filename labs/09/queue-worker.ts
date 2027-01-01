import { Worker } from 'bullmq'
import { accept } from '../07/crash.ts'
const [name, dir] = process.argv.slice(2)
const worker = new Worker(
  name,
  async (job) => {
    accept(dir, job.data.key)
    process.exit(73)
  },
  { connection: { host: '127.0.0.1', port: 16389 }, lockDuration: 2000, stalledInterval: 1000 },
)
worker.on('error', () => process.exit(74))

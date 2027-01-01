// The commands run in separate terminals. Course entry points never install GGUF files.
export const services = {
  small: [
    'Qwen 0.5B',
    'llama-server -m "./models/qwen2.5-0.5b-instruct-q4_k_m.gguf" --alias desk-0.5b -c 2048 -t 4 --host 127.0.0.1 --port 18080',
  ],
  large: [
    'Qwen 1.5B',
    'llama-server -m "./models/qwen2.5-1.5b-instruct-q4_k_m.gguf" --alias desk-1.5b -c 2048 -t 4 --host 127.0.0.1 --port 18081',
  ],
  embed: [
    'BGE 编码',
    'llama-server -m "./models/bge-small-zh-v1.5-f16.gguf" --alias bge-small-zh-v1.5 --embedding --pooling cls --host 127.0.0.1 --port 18082 -c 512 -np 1 -t 3',
  ],
  rank: [
    'BGE 重排',
    'llama-server -m "./models/bge-reranker-base-Q4_K_M.gguf" --alias bge-reranker-base --reranking --host 127.0.0.1 --port 18083 -c 512 -np 1 -t 3',
  ],
}
const lessons: Record<keyof typeof services, string> = {
  small:
    '1.13 1.14 1.15 1.16 2.05 2.06 2.07 2.08 2.09 2.10 2.11 2.14 3.05 3.06 3.07 3.08 3.09 3.13 5.06 6.07 6.09 8.06 8.07 8.08 8.11 8.12 8.13 9.10 9.31',
  large:
    '1.13 2.05 2.10 2.11 2.14 5.05 5.06 5.08 5.10 5.11 5.13 5.14 5.15 6.07 6.08 6.09 6.13 6.14 8.06 8.07 8.12 8.13 9.04 9.31',
  embed:
    '4.09 4.10 4.12 4.13 4.14 4.15 4.16 5.05 5.06 5.07 5.08 5.09 5.10 5.11 5.12 5.13 5.15 6.13 6.14 9.17 9.47',
  rank: '4.15 4.16 5.06 5.08 5.09 5.10 5.11 5.13 5.15 6.13 6.14',
}
export const forLesson = (id: string) =>
  (Object.keys(services) as (keyof typeof services)[]).filter((k) =>
    lessons[k].split(' ').includes(id),
  )

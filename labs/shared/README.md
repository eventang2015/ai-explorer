# 在本机跑第 1–3 阶段实验

先试一条虚构工单「音箱摔坏了，想换货。」你可以先猜，模型能否发现订单号缺失。整个实验只生成答复或下一步建议，没有订单系统，也不会发出通知。

## 从哪里开始

在仓库根目录准备 Node.js 24.14 或更高版本与 pnpm。TypeScript 由 Node 直接运行，SQLite 使用 Node 内置模块。首次安装项目依赖需要联网。实验结果留在运行命令时的 `runs/` 目录。重跑会替换同编号 JSON，请在修改实验前另存基线。SQLite 回放每次生成独立文件。

```sh
pnpm install --frozen-lockfile
node --test labs/shared/model.test.ts
pnpm lab 2.13
```

上述测试和 2.13 都不需要模型。2.13 用模拟网络响应依次演示超时、断流、服务不可用和恢复。最后只有「请提供订单号」可以作为完整答复。若提供的是实验源码包，请从包含 `package.json` 和 `labs/` 的目录运行。

## 准备本地推理

模型文件与推理程序需要自行准备，课程不会自动下载或上传权重。有现成服务时先核对别名和窗口，不必重复启动。建议使用支持 OpenAI 兼容聊天接口、`/props`、`/apply-template` 和 `/tokenize` 的 llama.cpp 服务。阶段 1 比较 [Qwen2.5 0.5B](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) 与 [1.5B](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) 的 Instruct Q4_K_M 文件。两款模型使用独立端口。

打开两个终端，各运行一行。把引号里的示例相对路径改为已有 GGUF 路径。这里假定 `llama-server` 已加入 PATH。在 Windows PowerShell 下，若可执行文件在当前目录，命令名改用 `.\\llama-server.exe`。macOS 和 Linux 对应 `./llama-server`。实验结束后，在自己启动的终端中按 Ctrl+C 关闭。

```sh
llama-server -m "./models/qwen2.5-0.5b-instruct-q4_k_m.gguf" --alias desk-0.5b -c 2048 -t 4 --host 127.0.0.1 --port 18080
llama-server -m "./models/qwen2.5-1.5b-instruct-q4_k_m.gguf" --alias desk-1.5b -c 2048 -t 4 --host 127.0.0.1 --port 18081
```

模型加载完成后运行 `pnpm lab 2.05`。核对返回的两个别名、正文和输入用量。连接失败时检查进程与端口，HTTP 503 常见于模型尚在加载，别名错误应核对服务启动参数。3.06 等会话实验要求模板计量能与实际用量核对，兼容接口缺少分词能力时会明确停止。

| 环境变量 | 默认值 | 用途 |
| --- | --- | --- |
| `AI_BASE_URL` | `http://127.0.0.1:18080/v1` | 小模型 |
| `AI_MODEL` | `desk-0.5b` | 小模型别名 |
| `AI_LARGE_BASE_URL` | `http://127.0.0.1:18081/v1` | 大模型 |
| `AI_LARGE_MODEL` | `desk-1.5b` | 大模型别名 |
| `AI_API_KEY` | 空 | 本地服务需要时才设置 |

PowerShell 可用 `$env:AI_MODEL = "desk-0.5b"`，macOS 或 Linux 可用 `export AI_MODEL=desk-0.5b`。变量在运行实验的终端内设置。普通课程只接受回环地址，拒绝 HTTP 重定向。不要把云密钥用作本地凭据。

## 实验顺序与检查位置

| 入口 | 模型 | 改动和核对 |
| --- | --- | --- |
| `pnpm lab 1.13` | 双模型 | [30 题与评分](../01/baseline.ts)分为六组，每组 5 题。核对 60 条 `rows` 和逐组 `summary`。摘要和部分问答检查字面必要词，同义词和矛盾表述仍要人工核对。 |
| `1.14` 至 `1.16` | 小模型 | 温度 0 和 0.9 各跑 5 次，允许所有输出相同。保持模板，比较空串、中文、英文与数字的真实输入用量。对虚构规则分别不给和给资料，核对是否拒答。 |
| `2.05` 至 `2.07` | 2.05 双模型，其余小模型 | 对比原生 Fetch、流式与中途取消。[流式读取](stream.ts)按 UTF-8、行、事件、正文解码。首字计时从发送到第一个非空白片段。仅正常结束且收到 `[DONE]` 才标为完整。取消释放本地读取器，服务端是否停止计算要另查。 |
| `2.08`、`2.09` | 小模型 | 同 6 条留出题对比 0 个与 3 个示例，再试 5 版逐步增加约束的提示。对照输入用量和有无照抄示例订单号。 |
| `2.10`、`2.11` | 双模型 | 先生成 [30 条工单](../02/orders.ts)的首答、有限修正结果和与 1.13 B06 的对照。2.11 读取 2.10 结果重新计分，无文件时先跑 2.10。换模型后先重跑 2.10。 |
| `2.12`、`2.13` | 离线 | 分别注入损坏字段和传输故障。验收依据是拦截非法数据、区分终态，以及重发不拼接上一轮残文。 |
| `2.14` | 双模型 | 原生与 OpenAI SDK 各跑两款模型。比较真实响应、发起前取消和模拟 HTTP 503。SDK 自带重试已关闭。 |
| `3.05` 至 `3.09` | 小模型 | 按下节顺序对照同一个 20 轮脚本。3.07 单独向分词接口提交超长输入，在客户端拒绝后缩减，核对真实输入用量。 |
| `3.10` 至 `3.14` | 仅 3.13 用小模型 | 真实 SQLite 读写，3.10–3.12 使用固定冲突摘要。3.13 交错发送两位用户的请求。3.14 人为控制异步返回次序，核对迟到更新和最终版本。 |

### 字段提取实验怎样判分

[字段约定](../02/orders.ts)要求恰好两个字段。意图 `intent` 取换货、退款、咨询或待确认，订单号 `orderId` 为大写 AX 紧跟 4 位数字。缺号、格式错误或多个不同编号时填 JSON 的 `null`，字符串 `"null"` 不合格。例子如下。

```json
{"intent":"换货","orderId":null}
```

[提取程序](../02/batch.ts)先检查原文能否解析，再检查结构和订单号是否出现在输入中。只剥掉完整代码围栏。程序检测到错误时，最多追加一次纠正请求，绝不把人工答案放入提示。两次仍错转人工，意图待确认先澄清，办理类诉求缺号则追问订单号。即使通过所有检查，仍须复核意图、权限与订单状态。

分母为每个模型的 30 条输入，结构不合格时两个字段都不记命中。单独统计期望订单号为空的 17 条，不能把缺字段当作显式空值。对照 `first`、`final` 的 `parse`、`schema`、`intent`、`orderId`、`both` 和 `missingOnly`。模型照抄示例编号时，即使 JSON 合法也要拦截。

### 20 轮回放

```sh
pnpm lab 3.06
pnpm lab 3.08
pnpm lab 3.09
node labs/03/compare.ts
```

[固定问答](../03/script.ts)和[工单附注](../03/evidence.ts)对三种策略相同。下一轮使用冻结的历史答复，上一轮真实生成结果单独记录。第 2 轮提供订单号，第 3 轮确认短信，第 10 轮改邮件，第 11 轮改为退款，第 16 轮撤回通知偏好。另一位用户穿插在第 4、11、18 轮。3.06 同时运行 3.05，比较同样的追问有无历史。

```text
用户 ──┬── 会话 (owner, room) ── 消息 (turn, role)
      │                     └─ 摘要 (source, preferenceVersion)
      └── 已确认偏好 (version, channel)
```

最后一条命令会只读重开三份 SQLite，核对消息、版本和窗口，再写入 `runs/3-compare.json`。请保留对应的数据库文件。每轮先用实际模板分词，输入加 96 个输出预留不能超过 2,048。完整历史超限直接停止该轮，滑窗按完整问答移除。摘要模式在第 7、12、17 轮用本地模型重新压缩较早历史，更改或删除偏好时使旧摘要失效。检查 `sent`、`omitted`、`steps`、`summary.source` 和真实 `messages`。未发请求时 `inputTokens` 为 null，预估用量在 `steps`。有编号却未复述和输入已缺编号是两类失败。逐次检查摘要是否仍包括订单号和最新诉求，字面匹配不能判断否定关系。

这里的删除只撤回可用偏好并使相关摘要和缓存失效。审计历史和已生成的本地实验报告仍会保留。隔离实验使用虚构身份及已知标记，真实系统还需要身份认证、授权和数据保留策略。

## 选修 2.15

默认运行 `pnpm lab 2.15` 只列出两条固定的虚构样本，不调用云端。手动选择前先阅读 [2.15](../02/2.15.ts) 和 [提示全文](../02/orders.ts)。端点须支持 HTTPS、流式聊天和 `stream_options.include_usage`。外部服务可能计费或保存输入。

如确实选择云端，在临时终端通过自己的密钥管理方式提供 `AI_CLOUD_KEY`，另设 `AI_CLOUD_BASE_URL`（含 API 前缀）与 `AI_CLOUD_MODEL`。手动设置 `AI_PUBLIC_SAMPLE` 为 `A` 或 `B`，并设置 `AI_SEND_SAMPLE` 为 `YES`，再次运行本课。先完成本机对照，随后只发送选定的公开工单及其固定提示。比较两个结果里的 `model`、`text`、`status`、`finish`、`done` 和 `usage`。未返回计量时保留 null。完成后关闭该临时终端，避免重复调用。

## 复用客户端

```ts
import { chat } from './labs/shared/model.ts'
import { stream } from './labs/shared/stream.ts'

const messages = [{ role: 'user', content: '音箱摔坏了，想换货。' }] as const
const answer = await chat([...messages], { size: 'large', maxTokens: 96 })
if (answer.finish === 'stop') console.log(answer.text)
const result = await stream([...messages], { onText: part => process.stdout.write(part) })
console.log(result.status)
```

默认小模型、温度 0、输出上限 96、超时 120 秒。会话回放将超时设为 300 秒。参数、模型版本、缓存和并发负载都可能改变耗时或输出。实验报告只说明这一批输入下的观察。

# AI 探索者 · AI Explorer

[在线学习](https://ai-explorer-1nw.pages.dev/) · [快速入门](https://ai-explorer-1nw.pages.dev/start/) · [概念百科](https://ai-explorer-1nw.pages.dev/concepts/) · [课程目录](https://ai-explorer-1nw.pages.dev/courses/) · [实验室](https://ai-explorer-1nw.pages.dev/labs/) · [知识图谱](https://ai-explorer-1nw.pages.dev/map/)

从第一个 Token 到能处理售后工单的 AI 助手。中文交互课程面向所有想动手了解 AI 的人，第一节无需编程。需要模型的练习使用 Node.js 和 TypeScript，核心实验无需付费 API。

**[9 个阶段、20 周](docs/roadmap.md)**　70 项网页实验、90 项本机实验和 10 项选修。每课附测验和验收要求，最后用 12 道设计题复盘。

## 先在浏览器里试一次

第一次接触 AI，可以先读[第零阶段的六节导读](https://ai-explorer-1nw.pages.dev/start/)。先在[记忆实验](https://ai-explorer-1nw.pages.dev/start/0.03/#memory)里换用户、换会话，再[组装一个售后助手](https://ai-explorer-1nw.pages.dev/start/0.06/#assembly)，对照 Agent、Harness、MCP、Skills 和 RAG 在同一张工单里的作用。浏览器用虚构数据演示，不调用模型。100 个词条和 [18 组概念辨析](https://ai-explorer-1nw.pages.dev/compare/)可以按需查阅，导读和百科独立于 170 节系统课程。

打开 [第一课](https://ai-explorer-1nw.pages.dev/learn/1.01/)，比较两张工单。「我不想换了，直接退款」和「我不想退款了，直接换一个」明明要求相反，为什么会得到同一组数字？试着加上「不想换」这个特征，看哪一位变了。这个实验无需安装依赖或下载模型。

## 在本机运行

使用 Node.js 24.14 或更高版本和 pnpm 10。在解压后含有 package.json 的目录运行下列命令。Windows、macOS 和 Linux 的项目内路径相同。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

按终端里的地址打开首页，进入第一课。也可以直接运行 `pnpm lab 2.13` 模拟断流，或用 `pnpm lab 7.05` 跟踪审批状态。两项都不需要模型。

网页进度保存在当前浏览器，换设备前可从「我的学习」导出。需要本机推理时请看 [Qwen 与本地配置](labs/shared/README.md)、[BGE 与向量检索](labs/04/README.md)、[知识库](labs/05/README.md)、[百题评测](labs/08/README.md)和[独立服务选修](labs/09/README.md)。可从 [GitHub Releases](https://github.com/eventang2015/ai-explorer/releases) 获取固定版本课包。

## 从一张换货单开始

> 我刚收到的音箱摔坏了，想换一个。需要拍什么照片？能帮我提交吗？

如果只把这句话交给模型，它可能给出一段听起来很合理的回复。要让它真正帮用户办好这件事，后端还得回答三个问题。

1. **它听懂了吗？** 把「想换一个」改成「不想换了，直接退款」，看看模型能否识别这一个「不」字带来的变化。
2. **它有依据吗？** 用户说「摔坏了」，制度里写的是「破损」。用同一批文档比较关键词检索、向量检索和重排序，查明正确条款在哪一步被找回或丢掉。
3. **它真的办好了吗？** 如果换货申请已写入，回执却丢了，助手该怎么查回结果，避免用户收到两张申请单？

这张虚构工单会贯穿整套课程。每次给项目增加一个组件，都要解释它为什么出现、解决了哪个问题、还有什么局限。

## 怎么学

- **先猜，再验证。** 用熟悉的后端场景讲清直觉，写下预期，亲手改一个条件，观察结果。
- **先手写，再用框架。** 从最小实现开始，用同一组样本比较框架接管了哪些工作，哪些责任仍归业务代码。
- **网页学原理，本机跑模型。** 浏览器实验使用可调参数、教学数据或标明来源的实测回放。真实推理通过本地 Node.js 实验完成。
- **保留失败记录。** 每次实验记录模型、输入、参数、实际输出和失败原因。模拟结果与本机实测分开呈现。

## 实验使用的本地模型

| 模型 | 实验用途 |
| --- | --- |
| Qwen2.5-0.5B-Instruct · Q4_K_M | 意图分类、指令遵循、生成基线 |
| Qwen2.5-1.5B-Instruct · Q4_K_M | 对话、结构化提取、基于证据回答 |
| BGE-small-zh-v1.5 · F16 | 将中文问题和条款编码为 512 维向量 |
| BGE-reranker-base · Q4_K_M | 对候选条款重新排序 |

模型权重放在仓库外。已有 GGUF 文件时，优先让本机 llama.cpp 只读加载原文件，或复用已运行的推理服务。无需为课程另装 Ollama，也无需为每个实验各存一份模型。云端模型仅用于自选对照，默认不自动转发本地请求。

## 阅读入口

- [20 周课程大纲与验收标准](docs/roadmap.md)
- [第一份实验记录怎么写](docs/roadmap.md#实验记录模板)
- [静态构建、检查与实验打包](docs/release.md)

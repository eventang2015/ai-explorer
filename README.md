# AI Explorer · AI 探索者

一套面向中文读者的 AI 应用交互教程。跟着一张音箱换货单，从看懂模型的一次回答，到用 Node.js 搭建能查制度、调工具、处理失败的售后助手。

**[在线学习](https://ai-explorer-1nw.pages.dev/)** · [24 讲入门](https://ai-explorer-1nw.pages.dev/start/) · [概念百科](https://ai-explorer-1nw.pages.dev/concepts/) · [系统课程](https://ai-explorer-1nw.pages.dev/courses/) · [实验源码包](https://github.com/eventang2015/ai-explorer/releases/tag/labs-v0.3.0)

## 先做一个不用写代码的实验

> 顾客问「S10 到货就坏了，换货要拍哪里？」
>
> 助手答「请拍机身破损处。」

门店手册里确实有这项要求。**顾客照着做，为什么还要补交一张照片？**

[打开实验，勾选「只查生效条款」](https://ai-explorer-1nw.pages.dev/start/0.04/#evidence)。保持问题不变，比较前后两次选中的条款、分数和照片清单。

[![RAG 实验中，已失效的第 1 版命中 3 个词，现行第 2 版只命中 2 个词。点击进入实验。](docs/rag-lab.png)](https://ai-explorer-1nw.pages.dev/start/0.04/#evidence)

这就是学习检索增强生成（RAG）的起点。先找资料，再依据资料作答。关键词命中得多，仍可能引用过期制度。浏览器会实际计算匹配分数，回答由模板模拟。这里用的是虚构工单，无需安装软件或购买 API。

## 选一条适合你的路线

- **第一次接触 AI**　[从音箱售后的一次转接开始](https://ai-explorer-1nw.pages.dev/start/)。每讲先猜结果，改变一个条件，再用新例子检验自己的解释。
- **想看懂原理**　[只走网页课](https://ai-explorer-1nw.pages.dev/paths/#principles)。从关键词分流到注意力和检索，按步骤阅读或直接看全文。遇到公式，先看操作前后的差别。
- **想亲手开发**　[比较同一张工单在九个阶段的变化](https://ai-explorer-1nw.pages.dev/paths/#project)。从分类到可靠办理，用 Node.js 做可复现的对照。先看[两款小模型的历史输出](https://ai-explorer-1nw.pages.dev/learn/1.13/#replay)，再决定是否在本机重跑。

| 你想弄清什么 | 从这里动手 | 试着解释 |
| --- | --- | --- |
| AI 为什么好像记得我？ | [在两段对话间切换](https://ai-explorer-1nw.pages.dev/start/0.03/#memory) | 偏好还在，为什么这次没用上？ |
| Agent、MCP、Skills、Harness 各管什么？ | [逐步拆解一次回答](https://ai-explorer-1nw.pages.dev/start/0.05/) → [组装助手](https://ai-explorer-1nw.pages.dev/start/0.06/#assembly) | 拔掉 MCP，什么时候仍能查单？ |
| 为什么检索题全错？ | [复盘 8.12 的真实输出](https://ai-explorer-1nw.pages.dev/experiments/diagnose/) | 候选和消息都有 J41，为什么回答「东仓\|1」得零分？ |
| 哪些工单来自同一批货？ | [沿 GraphRAG 关系找原文](https://ai-explorer-1nw.pages.dev/experiments/graph/) | 删掉一条错连的边，哪张工单消失了？ |
| 怎么从零做出这个助手？ | [从第一课开始](https://ai-explorer-1nw.pages.dev/learn/1.01/) → [20 周学习路线](docs/roadmap.md) | 只改一个「不」字，分类结果为什么没变？ |

遇到陌生术语，可以直接点正文中的词，也可以在[站内搜索](https://ai-explorer-1nw.pages.dev/courses/?search)中查课号和概念。另有 [18 组易混概念](https://ai-explorer-1nw.pages.dev/compare/)和[知识图谱](https://ai-explorer-1nw.pages.dev/map/)供对照。

## 24 讲通识怎样学

每讲先遇到小林的一件麻烦，猜一猜，再动手。比如把新版制度切成两段，只收录前半段，看看答复里少了哪张照片。点「逐步学习」可一次只看一个环节，点「案例档案」能查清小林此刻遇到了什么。遇到长实验，点「沉浸实验」可以在操作区和结果之间切换。全程只需要浏览器。

| 讲次 | 带着什么问题学 | 动手试试 |
| --- | --- | --- |
| 01–04 | 程序怎么学会分流？模型名里的 B 表示什么？ | [改一张标错的留言](https://ai-explorer-1nw.pages.dev/start/0.07/#task)，再[调一个参数](https://ai-explorer-1nw.pages.dev/start/0.08/#task)，观察误差如何变化 |
| 05–08 | 一句话怎样长出来？为什么写得像真的也会错？ | [逐片生成](https://ai-explorer-1nw.pages.dev/start/0.09/#task)，再[拿回执改掉错误承诺](https://ai-explorer-1nw.pages.dev/start/0.10/#task) |
| 09–12 | 聊天应用、模型和门店分别看到了什么？ | [跟随一次 API 请求](https://ai-explorer-1nw.pages.dev/start/0.16/#task)，对照发出的材料和收到的结果 |
| 13–17 | 说清任务后，助手还要从哪找依据？ | [拼一条提示词](https://ai-explorer-1nw.pages.dev/start/0.17/#task)，再[换个说法查制度](https://ai-explorer-1nw.pages.dev/start/0.04/#evidence) |
| 18–24 | 谁决定下一步，谁能真正办事，回执丢了怎么办？ | [模拟中断](https://ai-explorer-1nw.pages.dev/start/0.24/#task)，再[从空白搭建助手](https://ai-explorer-1nw.pages.dev/start/0.06/#graduation) |

**想知道自己能否换个场景解决问题？** 每讲有一道独立挑战，答错会给出具体线索。前 23 讲还可以换材料动手做，比如在另一批留言里构造反例。最后一讲先为查制度、查订单和办理换货搭建三种助手，再去[图书馆设计续借助手](https://ai-explorer-1nw.pages.dev/start/0.06/#industry)。如果书已被预约，能否在提交前停下来？订单和借阅都是模拟数据。

- 第 4 讲可以训练一个只看前一片、只选两个候选的微型模型。冻结权重，在同一标签页到第 6、7 讲续写、抽样，亲眼看训练样本怎样改变下一片的概率。这个小模型只演示一条规律。
- [概念对照实验室](https://ai-explorer-1nw.pages.dev/start/compare/)有 11 组双开关。比如同时打开工具和 MCP，记下结果，然后只关掉 MCP，观察工具是否还能用。
- 试一份[陌生材料](https://ai-explorer-1nw.pages.dev/start/0.07/#unknown)，先找出错的证据，再修复。最后的[开放毕业设计](https://ai-explorer-1nw.pages.dev/start/0.06/#unknown)可下载 Markdown，自行对照标准检查。草稿不随进度备份。练习中另存的手册也只在当前浏览器有效。
- [隔天再试](https://ai-explorer-1nw.pages.dev/start/review/)提供 24 道口述题。完成基础任务后，从隔一天开始，回忆成功再隔三天、七天，没想起就明天再练。自评记录和完成情况保存在当前浏览器。
- [知识图](https://ai-explorer-1nw.pages.dev/start/map/)把 24 讲连起来。在[一次请求](https://ai-explorer-1nw.pages.dev/start/map/#flow)里关掉查单授权，看看查制度是否也受影响。
- [故障诊断实验室](https://ai-explorer-1nw.pages.dev/start/clinic/)有三种症状、15 份记录。对照前后两步，找最早出错的地方，修改后重放。
- [五组复习](https://ai-explorer-1nw.pages.dev/start/#reviews)和[十个选型练习](https://ai-explorer-1nw.pages.dev/start/#select-tech)适合隔几天再做。[学习地图](https://ai-explorer-1nw.pages.dev/me/#map)分别记录动手、理解、换场景判断、独立挑战、换场景实操和复习，区分首次答对、重试与借提示。进度存在当前浏览器，可导出再导入。旧版记录会保留，阅读顺序以目录为准。

### 哪些结果来自实测？

第 11 讲可以[听三段合成留言](https://ai-explorer-1nw.pages.dev/start/0.11/#task)，对照一次本机中文听写的结果。第 16 讲可以[换四种问法查五段材料](https://ai-explorer-1nw.pages.dev/start/0.19/#task)，观察本机 BGE 模型算出的真实排名。网页回放这些样本，不采集麦克风，也无需连接模型。第 17 讲的[切分建库](https://ai-explorer-1nw.pages.dev/start/0.04/#evidence)改用两个手写特征，方便逐项验算。

想复算排名，可按[第 4 阶段说明](labs/04/README.md)启动本机 BGE 向量服务，使用默认端口 18082，在仓库根目录运行 `node tools/primer-vectors.mjs`。它会重写 `src/data/primer-vectors.json`，不同运行环境可能带来数值差异。

## 继续学原理与开发

九阶段系统课共 170 节，含 70 项网页实验、90 项本机实验和 10 项选修。先手写最小实现，再用同一批输入对照框架。最后用 [12 道设计题](https://ai-explorer-1nw.pages.dev/capstone/)复盘权限、成本与故障恢复。

每课先做一次预测，跟着实验核对，再答原理题和迁移题。[实验室](https://ai-explorer-1nw.pages.dev/labs/)另有 8 个概念实验，模拟与历史实测分开标明。通识进度、概念实验操作与系统课分开记录。网页回放不表示本机复现。复制命令不会计为运行，本机实验由读者自行确认。

笔记、错题和进度保存在当前浏览器，换设备前可从[我的学习](https://ai-explorer-1nw.pages.dev/me/)导出。

## 在本机跑第一条实验

只想试一课，先查[本机实验准备](https://ai-explorer-1nw.pages.dev/prepare/)里的服务和前置产物，再下载单课源码包。包内含实验步骤、测验、源码及课程直接引用的附件。要运行完整站点或修改课程，准备 Git、Node.js 24.14 或更高版本、pnpm 10，在终端运行以下命令。

```sh
git clone https://github.com/eventang2015/ai-explorer.git
cd ai-explorer
pnpm install --frozen-lockfile
pnpm lab 2.13
```

2.13 不需要模型。它模拟网络故障。看输出的 `text` 和 `status` 两列，断流时只有「请提供」，状态为 `disconnected`。恢复重发后是「请提供订单号」，状态为 `complete`。完整记录写入 `runs/2.13.json`，重复运行会覆盖同名记录。

要预览网站，在仓库根目录运行 `pnpm dev`，打开终端打印的网址。

### 需要真实模型时

生成实验用 Qwen2.5 0.5B / 1.5B，向量检索和重排序用 BGE。可复用已有的 GGUF 文件或兼容的本机服务。仓库不含模型权重，云端 API 仅用于自选对照。

第 5 讲的十条分词记录和第 13 讲的六条回复来自本地实测。网页读的是固定记录，其他教学计算与模拟另有标注。若要重新采集，先按[本机准备](labs/shared/README.md)启动两个 llama.cpp 服务，分别将 `desk-0.5b` 和 `desk-1.5b` 放在回环端口 18080 和 18081。在仓库根目录运行 [`node tools/primer-samples.mjs`](tools/primer-samples.mjs) 会覆盖 `src/data/primer-tokens.json` 与 `src/data/primer-replies.json`。只采集分词可加 `--tokens-only`。第 21 讲的[模型选路回放](https://ai-explorer-1nw.pages.dev/start/0.23/#workbench)使用四份记录和两版提示，每组各测一次。可单独启动 `desk-0.5b`，运行 [`node tools/primer-actions.mjs`](tools/primer-actions.mjs) 更新 `src/data/action-samples.json`。推理版本和硬件可能影响结果，更新讲解前请逐条核对。

- [配置本机推理](labs/shared/README.md) · [向量检索](labs/04/README.md) · [知识库](labs/05/README.md)
- [百题评测](labs/08/README.md) · [独立服务选修](labs/09/README.md) · [实验记录模板](docs/roadmap.md#实验记录模板)

## 修改课程或网站

| 位置 | 内容 |
| --- | --- |
| [src/content/lessons](src/content/lessons) | 系统课程正文 |
| [src/data](src/data) | 通识、词条、概念关系和课程目录 |
| [src/components](src/components) | 阅读与交互组件 |
| [labs](labs) | 按阶段组织的 Node.js 与 TypeScript 实验 |
| [tests](tests) | 课程内容、实验行为与浏览器回归测试 |

提交前运行 `pnpm check`、`pnpm test` 和 `pnpm build`。浏览器验收、静态站点发布和课包打包见[发布与复核](docs/release.md)。

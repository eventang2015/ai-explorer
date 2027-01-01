# 04 · 找出真正适用的条款

把「到货破损」换成「到货摔坏」，你猜关键词榜的第一个结果还会是换货照片吗？先做 4.08 和 4.11，再打开 [虚构条款和问题](data.ts) 核对。所有课号都在含 `package.json` 的项目根目录运行。

## 先用离线样本

准备 Node.js 24.14 或更新版本和 pnpm。首次安装依赖需要联网。请保留可选依赖，sqlite-vec 通过对应平台的原生包加载扩展。当前依赖提供 Windows x64、macOS 和 Linux 的 x64 与 arm64 包。实验不会创建独立数据库服务。

```sh
pnpm install --frozen-lockfile
pnpm lab 4.08
pnpm lab 4.11
node --test labs/04/retrieval.test.ts
```

4.08 将 [3,4] 与 [6,8] 点乘得到 50。长度各为 5、10，除以 50 后余弦为 1。把第二个向量换成 [−4,3] 得到 0。零向量没有方向，长度不等时无法逐项配对。试着把 [6,8] 放大十倍，预测点积和余弦各自怎么变。

4.11 使用 [preview.json](preview.json) 的 8 条虚构政策和 4 个问题。文件来自本地 BGE 编码，CLS 池化后做 L2 归一化，再按 Float32 存储。网页和本机都可读它。Node 会现场执行 PGlite 查询，使用 pgvector 的 `<=>` 余弦距离，距离越小越靠前，同分按编号升序。取第一问，在网页和 `runs/retrieval/4.11.json` 逐项对照前五名和各自耗时。网页耗时请在浏览器记录，Node 报告只含本机查询。把第三问的 S11 和榜首型号对一遍，即使两个实现排名相同，也可能同时选错型号。

## 接上本机模型

使用已有的两份 GGUF，课程不下载权重。两行命令各用一个终端运行，假设已把 `llama-server` 加入 PATH。若可执行文件就在当前目录，Windows PowerShell 用 `.\llama-server.exe`，macOS 或 Linux 用 `./llama-server`。把相对路径改成已有权重路径。

```sh
llama-server -m "./models/bge-small-zh-v1.5-f16.gguf" --alias bge-small-zh-v1.5 --embedding --pooling cls --host 127.0.0.1 --port 18082 -c 512 -np 1 -t 3
llama-server -m "./models/bge-reranker-base-Q4_K_M.gguf" --alias bge-reranker-base --reranking --host 127.0.0.1 --port 18083 -c 512 -np 1 -t 3
```

也可用 [Docker Compose](compose.yaml) 一次启动两个模型。默认只读挂载仓库根目录 `models/`。使用其他目录时，在同一终端设置 `BGE_GGUF_DIR` 为宿主机可访问的绝对路径。PowerShell 用 `$env:BGE_GGUF_DIR = (Resolve-Path ../models).Path`，macOS 或 Linux 用 `export BGE_GGUF_DIR="$(cd ../models && pwd)"`。首次运行可能拉取固定摘要的服务器镜像。已有该镜像可加 `--pull never`。模型文件不存在时启动会失败。

```sh
docker compose -f labs/04/compose.yaml up -d
docker compose -f labs/04/compose.yaml ps
```

这套配置将服务端口绑定在本机回环地址。若端口占用，在服务器与实验终端同时修改端口。客户端读取 `BGE_PORT` 和 `RERANK_PORT`，默认分别为 18082 和 18083。模型加载完成再运行。HTTP 503 可先检查加载日志，别名错误或响应下标有缺失会中止。自行启动的命令行服务结束时按 Ctrl+C。Compose 用户完成第 5 阶段后执行 `docker compose -f labs/04/compose.yaml down`。

## 从编码到四组对照

下面每行可分开运行。4.09 为多数实验准备向量，4.10 为下一阶段建立 SQLite 文件。重跑会覆盖同编号结果，请先另存需要保留的基线。换过模型、前缀或数据时，重新运行这两步。

```sh
pnpm lab 4.09
pnpm lab 4.10
pnpm lab 4.12
pnpm lab 4.13
pnpm lab 4.14
pnpm lab 4.15
pnpm lab 4.16
```

| 入口 | 操作和验收 |
| --- | --- |
| 4.09 | 104 条政策按原文编码。问题单独加查询前缀「为这个句子生成表示以用于检索相关文章：」。检查 104 个唯一编号、每向量 512 项有限数、范数接近 1。另跑 `node labs/04/preview.ts` 可在 `runs/retrieval/preview.json` 重建网页小样本，不覆盖仓库。 |
| 4.10 | 关闭写连接再只读重开。比较手写余弦与 SQLite 的 `1 - vec_distance_cosine`，按相似度降序，同分按编号升序。检查前五个编号，允许两种浮点实现分数微差。 |
| 4.12 | 先保存无索引计划，建 HNSW 后保留优化器的自然选择。再单独禁用顺序扫描，检查计划中是否实际有 `Index Scan using hnsw_docs`。未出现时不填近邻召回。只按距离排序，距离相同的项在此实验中可能交换。一次查询耗时不足以证明大表加速。 |
| 4.13 | 同义、否定、天数和型号各改一个条件。第 8 天应查 S10-L 的逾期处理，不应用 S10-T 承诺换货。未破损的情形还要核对是否拆封。 |
| 4.14 | 查看两路各前 10 名。中文连续字取双字，型号保留成词，BM25 的 k1 为 1.2、b 为 0.75。倒数排名融合 RRF 每榜加 1/(60+名次)，缺榜记 0 分。例如排名 2 和 1 的政策得 1/62 + 1/61。 |
| 4.15 | 只重排融合前 10 名，按响应下标回到原编号。检查每个编号恰好出现一次。gain 为旧名次减新名次，正值表示上升。重排分数不能直接与余弦相加。 |
| 4.16 | 查看 `rows` 的逐题榜单、`missedAtFive` 的掉榜位置、`failures` 的最终遗漏和 `noGain` 的无收益样本。先核对 Q01，再试着找出一个向量进前五、融合后却掉出的来源。 |

[手写算分](search.ts) 将同一原文按编号去重。30 道冻结题中有 4 道需要两条来源。每题 Recall@5 等于前五名命中来源数除以本题全部参考来源数，命中两条中的一条得 0.5。MRR@10 采用第一个正确来源排名的倒数，前十都没命中记 0。两项均对全部 30 题做算术平均。

报告在 `runs/retrieval/`。BM25 计查询，向量计问题编码和内存扫描，混合按串行路径加两路和融合开销，重排再加本地服务调用。计时不含文档编码与建索引，SQLite、PGlite 的耗时分列在 4.10、4.11 中。这些都是本机单次观测，不能推算线上吞吐量。可改 [4.13](4.13.ts) 的一对输入做新预测，保留 [30 道对照题](data.ts) 不变。

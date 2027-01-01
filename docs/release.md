# 发布与复核

站点是完全静态的。浏览器实验使用本地运算、明确标出的教学回放或随站发布的虚构数据。模型和工单服务无需部署。发布前从干净的项目根目录运行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
node tools/audit.ts --release
pnpm exec playwright install chromium
pnpm test:web
node tools/static.ts
node tests/web.mjs --zip
pnpm pack:labs
pnpm test:packages
```

已有兼容浏览器可在运行配置中将 BROWSER_CHANNEL 设为 chrome 或 msedge，跳过下载 Chromium。浏览器检查使用独立会话，覆盖桌面与手机视口、目录、知识图谱、课程、测验和进度。可以拆成三次运行，分别给 `node tests/web.mjs --zip` 追加 `--original`（全课双宽度）、`--guide`（导读、词条和学习中心）与 `--paths`（新手路线、通识、回放和实验图示）。默认命令覆盖三组。真实模型、权限及数据范围还要按课程逐项复现。依赖内的 PGlite 浏览器包较大，按需加载。验证 4.03 点击前不会请求数据库资源，点击后四组排名与全量扫描一致。

## Cloudflare Pages 与 GitHub

[正式站点](https://ai-explorer-1nw.pages.dev/) 使用 Cloudflare Pages 的 `ai-explorer` 项目。沿用现有项目和 [GitHub 集成](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)，从 `eventang2015/ai-explorer` 的 `main` 分支自动构建并发布。

推送后，在 Pages 的生产部署记录中核对分支、提交编号和构建结果。如果没有新记录，检查仓库的 GitHub Apps 列表是否包含 Cloudflare Workers and Pages，并确认 Pages 已启用生产分支自动部署。为该项目授权时只需添加 `ai-explorer`，保留其他仓库原有的权限。

| 设置 | 值 |
| --- | --- |
| 根目录 | 保持默认，使用仓库根目录 |
| 构建命令 | `pnpm build && node tools/audit.ts --release` |
| 静态输出目录 | `dist` |
| Node.js | 按仓库根目录的 `.node-version` 选用 24 系列 |
| 构建环境变量 | `PNPM_VERSION=10.30.3` |

版本选择见 [Pages 构建环境](https://developers.cloudflare.com/pages/configuration/build-image/)。构建不需要模型权重、模型服务地址或 API 密钥。生产分支推送后，核对部署对应的提交和构建日志，再执行下方公网检查。

## 本机检查发布包

可使用 `node tools/static.ts` 从已验收的 `dist/` 生成 `build/ai-explorer-static.zip`。脚本将归档逐项解压，与原始构建产物逐字节比较，首页位于压缩包根目录。GitHub 连接部署无需上传这个压缩包。

`node tests/web.mjs --zip` 在本机从压缩包提供网页，两个视口都要能从错误课号进入搜索、保留明暗主题，且缺失的 WebAssembly 请求应返回 404。第 4.03 课会实际启动浏览器数据库，核对四次查询的前五条记录和距离。这个检查只证明本机可复现。

## 部署后复核

只发布构建出的静态文件。保留根目录的 `404.html`，避免无效链接落到首页。详见 [Cloudflare Pages 路由说明](https://developers.cloudflare.com/pages/configuration/serving-pages/)。

1. 用新浏览器会话打开公网首页，修改输入，进入 1.01。直接打开 `/learn/7.01/?expand`，按 Esc 应能回到课文。
2. 在 `/map/` 找到向量检索相关概念，进入 4.03。确认点击前未加载数据库，点击后排名一致，网络面板中 WASM 的响应类型为 `application/wasm`。
3. 检查 `/courses/`、`/labs/`、`/capstone/` 和 `/learn/9.48/`。下载末课实验包，核对版本、文件名与 GitHub Release 一致。
4. 打开 `/learn/0.00/`，确认 HTTP 404。切换主题，点击「搜索课程」应保留主题并自动聚焦搜索框。再确认 `/_astro/missing.wasm` 返回 404。

## 固定版本

- 在 `src/lib/links.ts` 中指定本轮标签。主项目与 `tools/bundle/package.json` 分别锁定网站和实验依赖。更新实验依赖时同步两边版本与锁文件。
- `pnpm pack:labs` 从受限路径读取公开源码，按实验及前置步骤收集文件。`src/lib/preparation.ts` 维护运行条件与前置课号。手写路径、动态读取的卡片与测试入口都要在独立解压目录复核。输出 100 份 ZIP 到被 Git 忽略的 `build/packages/`。验收脚本在系统临时目录分包解压，使用新安装的一份共享依赖验证全部入口并执行一组离线样本。
- 复核暂存清单，确认不含模型、数据库、日志、个人笔记或密钥。给通过验收的提交打对应的 `labs-v*` 标签。先推标签，等公开附件完整且校验通过后再推送 main，防止站点提前指向空下载。不要同时改动手动补发用的 `.github/release.txt`。标签工作流在 Linux 重跑测试并把附件上传 GitHub Release。核对发布状态和附件数量，抽取一个压缩包解压实跑。不要复用已发布的标签。
- 仅将 `dist/` 交给静态托管。保持域名根路径，保留 WebAssembly 文件类型，避免将缺失的静态资源重写为首页。上线后复查首页、课程、实验室、毕业答辩、主题和版本下载链接。

模型实测、模拟故障与规模估算分开记录。学习网站通过检查并不表示任何课堂模型可以直接处理真实工单。

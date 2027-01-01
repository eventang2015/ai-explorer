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
pnpm pack:labs
pnpm test:packages
```

已有兼容浏览器可在运行配置中将 BROWSER_CHANNEL 设为 chrome 或 msedge，跳过下载 Chromium。浏览器检查使用独立会话，覆盖桌面与手机视口、目录、知识图谱、课程、测验和进度。真实模型、权限及数据范围还要按课程逐项复现。依赖内的 PGlite 浏览器包较大，按需加载。验证 4.03 点击前不会请求数据库资源，点击后四组排名与全量扫描一致。

直接上传静态站时，可使用 `node tools/static.ts` 从已验收的 `dist/` 生成 `build/ai-explorer-static.zip`。脚本将归档逐项解压，与原始构建产物逐字节比较，首页位于压缩包根目录。

## 固定版本

- 在 `src/lib/links.ts` 中指定本轮标签。主项目与 `tools/bundle/package.json` 分别锁定网站和实验依赖。更新实验依赖时同步两边版本与锁文件。
- `pnpm pack:labs` 从受限路径读取公开源码，按实验及前置步骤收集文件。输出 100 份 ZIP 到被 Git 忽略的 `build/packages/`。验收脚本在系统临时目录分包解压，使用新安装的一份共享依赖验证全部入口并执行一组离线样本。
- 复核暂存清单，确认不含模型、数据库、日志、个人笔记或密钥。给通过验收的提交打对应的 `labs-v*` 标签。标签工作流在 Linux 重跑测试并把附件上传 GitHub Release。核对发布状态和附件数量，抽取一个压缩包解压实跑。不要复用已发布的标签。
- 仅将 `dist/` 交给静态托管。保持域名根路径，保留 WebAssembly 文件类型，避免将缺失的静态资源重写为首页。上线后复查首页、课程、实验室、毕业答辩、主题和版本下载链接。

模型实测、模拟故障与规模估算分开记录。学习网站通过检查并不表示任何课堂模型可以直接处理真实工单。

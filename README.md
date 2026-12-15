# eda-cli — 嘉立创EDA 桥接命令行

通过本地 bridge-server（HTTP 49620–49629）在运行中的嘉立创EDA专业版里执行 API 代码。
零依赖，Node 18+ 内置 fetch，不需要 npm install。

> 说明：本仓库 CLI 基于旧 HTTP 桥接；本机官方 `lceda-pro` CLI（v4.1.70+）为官方主推方式，见官方 CLI 文档。

## 文件

| 文件 | 用途 |
|------|------|
| `eda-cli.mjs` | 主程序（Node） |
| `eda-cli.ps1` | PowerShell 入口 |
| `eda-cli.cmd` | cmd.exe 入口 |
| `DESIGN_LOG.md` | 从项目启动阶段开始的连续开发日志 |
| `docs/adr/` | 关键设计决策记录（反馈分压 / 频率设定 / 补偿） |
| `exports/` | 网表、DRC、截图、BOM 等校验产物归档 |

## 前置条件

1. 电脑已装 Node.js（`node -v` 能出版本号）。
2. 嘉立创EDA专业版里已安装扩展 **run-api-gateway**，并保持 EDA 打开。
3. bridge-server 在跑（`eda-cli start` 可拉起；已在跑则自动复用）。

## 用法

```powershell
.\eda-cli.ps1 health                 # 健康检查 / 连接状态
.\eda-cli.ps1 windows                # 列出已连接的 EDA 窗口
.\eda-cli.ps1 select <windowId>      # 切换活动窗口
.\eda-cli.ps1 exec "return await eda.dmt_Project.getCurrentProjectInfo();"
.\eda-cli.ps1 exec --file script.js   # 长脚本从文件读
.\eda-cli.ps1 save                   # 保存当前文档
```

cmd.exe 里把 `.\eda-cli.ps1` 换成 `eda-cli.cmd` 即可。

## 执行环境说明

- 代码在 EDA 浏览器运行时里执行，`eda` 是全局 API 对象：`eda.sch_*`（原理图）、`eda.pcb_*`（PCB）、`eda.dmt_*`（工程）、`eda.lib_*`（库）。
- 必须 `await` 返回 Promise 的方法，用 `return` 把结果带回来；`console.log` 不回传。
- 原理图坐标单位 0.01 inch（10mil），PCB 单位 1mil，不要混用。

## 开发记录与评审访问

- 连续开发记录见 `DESIGN_LOG.md`，决策依据见 `docs/adr/`，校验产物见 `exports/`。
- 评审期间保持本仓库 **Public**、不归档、不删除；README / ADR / exports 路径固定不变。

# eda-cli — 嘉立创EDA 桥接命令行

通过本地 bridge-server（HTTP 49620–49629）在运行中的嘉立创EDA专业版里执行 API 代码。
零依赖，Node 18+ 内置 fetch，不需要 npm install。

## 前置条件

1. 电脑已装 Node.js（`node -v` 能出版本号）。
2. 嘉立创EDA专业版里已安装扩展 **run-api-gateway**
   （https://jlc-ext.com/item/oshwhub/run-api-gateway），并保持 EDA 打开。
3. bridge-server 在跑（`eda-cli start` 可拉起；已在跑则自动复用）。

## 文件

| 文件 | 用途 |
|------|------|
| `eda-cli.mjs` | 主程序（Node） |
| `eda-cli.ps1` | PowerShell 入口 |
| `eda-cli.cmd` | cmd.exe 入口 |

## 用法

```powershell
# 健康检查 / 连接状态
.\eda-cli.ps1 health

# 列出已连接的 EDA 窗口
.\eda-cli.ps1 windows

# 切换活动窗口（多窗口时）
.\eda-cli.ps1 select <windowId>

# 执行一段 EDA API 代码（自动用活动窗口）
.\eda-cli.ps1 exec "return await eda.dmt_Project.getCurrentProjectInfo();"

# 指定窗口执行
.\eda-cli.ps1 exec -w <windowId> "return await eda.sch_Document.save();"

# 从文件读代码执行（适合长脚本）
.\eda-cli.ps1 exec --file script.js

# 保存当前文档
.\eda-cli.ps1 save

# 后台拉起 bridge-server（未运行时）
.\eda-cli.ps1 start
```

cmd.exe 里把 `.\eda-cli.ps1` 换成 `eda-cli.cmd` 即可。

## 执行环境说明

- 代码在 EDA 浏览器运行时里执行，`eda` 是全局 API 对象：
  `eda.sch_*`（原理图）、`eda.pcb_*`（PCB）、`eda.dmt_*`（工程）、`eda.lib_*`（库）。
- 必须 `await` 返回 Promise 的方法，用 `return` 把结果带回来；`console.log` 不回传。
- 原理图坐标单位 0.01 inch（10mil），PCB 单位 1mil，不要混用。

## 环境变量

| 变量 | 作用 |
|------|------|
| `EASYEDA_PORT` | 固定桥接端口（默认自动扫描 49620–49629） |
| `EASYEDA_BRIDGE` | `start` 时 bridge-server.mjs 的路径（默认指向 skill 目录） |

## 安装成全局命令（可选）

把本目录加入用户 PATH，或在 PowerShell 配置里加别名：

```powershell
Set-Alias eda-cli "<本目录>\eda-cli.ps1"
```

之后直接 `eda-cli health`、`eda-cli exec "..."`。

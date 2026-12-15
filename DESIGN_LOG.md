# 开发日志（DESIGN_LOG）

> 规则：按时间顺序追加，不回填、不预写；每条记录需求依据、参数、动作、校验、遗留问题。
> 早期阶段为历史回溯（当时通过旧 HTTP 桥接完成），当日条目为实时记录。

## 阶段一（历史回溯）：29V→20V/3A 同步降压初版

- **需求**：29V 直流输入，20V/3A 输出；输入/输出均为 3.96mm 2PIN 座；参数按 ISL8117AEVAL2Z 规格书第 6 页 FIG5。
- **参数依据**（规格书公式）：
  - 占空比 D = 20/29 ≈ 0.69
  - 开关频率 fsw = 300kHz（RT 设定电阻 R5 = 13k）
  - 反馈 Vout = 0.6×(1+R1/R2) ≈ 20.0V（R1=100k，R2=3.09k）
  - 电感 L1 = 22µH（ΔIL ≈ 0.94A）
  - 补偿网络 fp=254Hz / fz1=234Hz / fz2=234kHz / fp2=159kHz / fc=30kHz
- **动作**：在旧工程 P1 页放置 ISL8117AFRZ-T7A（U3）、高/低侧 N-MOSFET（Q1A/Q1B）、反馈与补偿网络、输入输出去耦，并用实物导线连接。
- **封装约定**：贴片阻容 0603，其余常规；从系统库调取。
- **遗留**：旧工程文件未落盘保留，本轮迁移时重建（见阶段三）。

## 2026-12-15 阶段二：官方 CLI 接入与仓库建立

- **依据**：赛事要求“以嘉立创EDA CLI 与 .eprj3 工程文件为起点”。
- **动作**：
  1. 本机客户端 v4.1.128 内置官方 `lceda-pro` CLI，`doctor` 连接正常（connected / versionMatch）。
  2. 验证 `session list / open / invoke --code-file / doc api` 全链路可用。
  3. 建立本公开仓库 `13416092679/eda-cli`，推送零依赖 Node CLI（eda-cli.mjs + ps1/cmd 入口 + README）。
- **校验**：仓库 `visibility: public`、未归档；`get_me` 账号 13416092679。

## 2026-12-15 阶段三：.eprj3 工程迁移与原理图重建

- **动作**（官方 CLI + Source API）：
  1. `createProject(..., EPRJ3)` 建立本地文件夹工程 `ISL8117A-20V3A`，openProject + waitForReady。
  2. 放置 25 个器件：U3（ISL8117AFRZ-T7A）、Q1A/Q1B（N-MOSFET）、J2/J3（VH3.96-2P）、8 只 0603 电阻、8 只 0603 小电容、C9(100µF/100V)、C10/C11(47µF/35V)、L1(22µH)。
  3. 写入 31 条正交导线、15 个 GND 符号；save + waitForAllDocsConsistent；DRC 通过。
- **网表复核发现的待修项**（下一版提交修正）：
  1. 补偿网络（U3.COMP / R3 / C1 / C2 / C3）被误并入 GND，应独立为 COMP 网络；
  2. Q1A 栅极（UGATE）误入 VIN29；
  3. R8 下端应接 PHASE（ISEN 采样），当前仅在 ISEN 网络。
- **归档**：迁移脚本见 `migrate/`（本仓库后续补入）；网表/DRC 输出见 `exports/`。

---
### 记录维护要求
- 每次提交附带对应日志条目；里程碑打 tag（如 `v0.1-skeleton`）。
- 评审期间保持仓库 public、不归档、不删除；材料（README、ADR、exports）路径固定。

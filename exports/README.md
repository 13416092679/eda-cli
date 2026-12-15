# exports/ 校验产物归档

每次设计迭代把以下产物存入本目录，文件名带日期或版本：

- `netlist_<版本>.txt`：`SCH_Netlist.getNetlist('Protel2')` 导出
- `drc_<版本>.txt`：`SCH_Drc.check()` 结果
- `shot_<版本>.png`：原理图渲染截图
- `bom_<版本>.csv`：BOM 导出

要求：产物与对应 commit 同批入库，时间与提交记录一致。

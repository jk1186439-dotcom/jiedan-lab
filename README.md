# 接单工坊 JiedanLab V2.0（本地版）
校园接单平台演示站：三级分类（7 一级 × 6 交付形态 × 周期/难度/协作/计价）、280 个去重服务、56 条需求、报价对比选定、订单全状态机、买家/卖家双视角、双向评价与演示信用。数据存 localStorage（旧版数据自动迁移），下单不产生真实扣款，未上线、未推送。

## 本地运行
- 直接打开 `index.html`，或 `cd ~/workspace/jiedan-lab-v2 && python3 -m http.server 8124` 后打开 http://127.0.0.1:8124/
- 手机同 Wi-Fi 用电脑局域网 IP 访问同一端口。

## 测试
`node tests/selfcheck.js`（50 项）

## 文档
TASKS.md / AUDIT.md（重复审计）/ TEST-REPORT.md

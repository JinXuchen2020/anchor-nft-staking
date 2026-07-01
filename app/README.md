# Frontend — Anchor NFT Staking

Next.js 15 前端，提供 NFT 质押管理界面。

## 环境变量

复制项目根目录的示例文件到 `.env.local`：

```bash
cp .env.example .env.local
```

配置项说明见根目录 README 环境变量章节。

## 前置条件

确保根目录已执行 `anchor build`，生成合约 IDL 和 TypeScript 类型（位于 `../target/`）。

## 启动

```bash
npm run dev
```

## 构建

```bash
npm run build
npm run start
```

## 主要组件

| 组件 | 说明 |
|------|------|
| `Connector` | 钱包连接 + Provider 注入 |
| `StakeMarket` | 质押市场，展示用户钱包和 vault 中的 NFT |
| `Header` | 导航栏 + 钱包认证 |

## 依赖

详见 `package.json`。关键依赖：

- `@solana/wallet-adapter-*` — 钱包连接
- `@coral-xyz/anchor` — Anchor 客户端
- `next-auth` — Solana 钱包签名认证
- `styled-components` — 样式

---

> 完整项目文档参见根目录 [README.md](../README.md)

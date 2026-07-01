# Round 4: 阶段2 分析报告

**分析时间**: 2026-07-01
**当前阶段**: 阶段2（进阶质量）
**分析维度**: 性能 → 安全 → 工程化
**分析范围**: 全项目

## 发现的问题

### 1. [P1] getAllNftsOwnedByUser N+1 查询
- **维度**: 性能
- **文件**: `app/src/utils/accounts.ts:37`
- **描述**: `findAllByOwner` 已返回完整元数据，但循环中又对每个 NFT 调用 `findByMint`，重复 RPC 调用
- **建议**: `findAllByOwner` 已包含元数据，直接使用无需二次查询

### 2. [P1] 交易签名和控制台日志暴露用户活动
- **维度**: 安全
- **文件**: `app/src/components/StakeMarket.tsx:97,122,143`, `app/src/utils/notifications.ts:14,16`
- **描述**: 交易签名和 Solscan URL 被 `console.log` 输出到浏览器控制台，浏览器中的任何脚本均可读取
- **建议**: 仅在非生产环境 (`process.env.NODE_ENV !== 'production'`) 下输出

### 3. [P1] Header.tsx catch 块日志暴露敏感信息
- **维度**: 安全
- **文件**: `app/src/components/Header.tsx:44`
- **描述**: `console.log(error)` 可能暴露认证流程中的敏感信息（CSRF token、钱包地址等）
- **建议**: 移除或过滤日志输出

### 4. [P1] 环境变量验证不完整
- **维度**: 安全
- **文件**: `app/src/utils/constants.ts:1`
- **描述**: 只验证了 `NEXT_PUBLIC_COLLECTION_MINT`，缺少 `NEXTAUTH_SECRET` 和 `NEXTAUTH_URL` 的验证
- **建议**: 补充缺失的环境变量验证

### 5. [P1] CI 缺少测试步骤
- **维度**: 工程化
- **文件**: `.github/workflows/ci.yml`
- **描述**: CI 只 build 和 lint，但从未运行 `anchor test`，允许回归通过
- **建议**: 添加 test 步骤

### 6. [P1] Anchor.toml 跳过 Rust lint
- **维度**: 工程化
- **文件**: `Anchor.toml:5`
- **描述**: `skip-lint = true` 禁用了所有 Rust 代码检查
- **建议**: 移除该配置或配置 clippy

### 7. [P1] 测试脚本使用 yarn 但项目使用 npm
- **维度**: 工程化
- **文件**: `Anchor.toml:19`
- **描述**: `yarn run ts-mocha` 但项目只有 `package-lock.json`（npm），无 `yarn.lock`
- **建议**: 改为 `npx ts-mocha`

### 8. [P1] 缺少 .env.example
- **维度**: 工程化
- **描述**: 无 `.env.example` 文件，新开发者必须反向工程环境变量
- **建议**: 创建 `.env.example` 列出所有必需的环境变量

### 9. [P2] 其余问题（性能、工程化）
- **维度**: 性能/工程化
- **描述**: 
  - Repeated `new Metaplex(connection)` 实例化
  - `getStakeMint` 未缓存 StakeConfig
  - `instructions.ts:12` 无用的异步调用
  - `@ts-ignore` 在 auth.ts
  - 浮动的依赖版本
  - 根 package.json 缺少 scripts
  - 缺少 `.prettierrc`
  - 默认 README 模板

## 各维度汇总

| 维度 | 问题数 | P0 | P1 | P2 |
|------|--------|----|----|----|
| ⚡ 性能 | 4 | - | 1 | 3 |
| 🔒 安全 | 4 | - | 3 | 1 |
| 📦 工程化 | 9 | - | 4 | 5 |
| **合计** | **17** | **0** | **8** | **9** |

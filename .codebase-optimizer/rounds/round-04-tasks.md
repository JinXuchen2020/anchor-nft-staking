# Round 4: 任务清单

**生成时间**: 2026-07-01
**当前阶段**: 阶段2（进阶质量）

## 待办任务

### [x] R4-T1 [P1] 修复 getAllNftsOwnedByUser N+1 查询
- **文件**: `app/src/utils/accounts.ts:37`
- **方案**: `findAllByOwner` 返回的 `Metadata` 已包含 `mintAddress` 和 `uri`，直接 map 返回即可，无需再调用 `findByMint`

### [x] R4-T2 [P1] 移除生产环境的 console.log 签名输出
- **文件**: `app/src/components/StakeMarket.tsx`, `app/src/utils/notifications.ts`
- **方案**: 使用 `if (process.env.NODE_ENV !== 'production')` 包裹所有 `console.log` 调用

### [x] R4-T3 [P1] 修复 Header.tsx 过度日志
- **文件**: `app/src/components/Header.tsx:44`
- **方案**: 移除 `console.log(error)` 或替换为静默处理

### [x] R4-T4 [P1] 完善环境变量验证
- **文件**: `app/src/utils/constants.ts`
- **方案**: 在 `requiredEnvVars` 中添加 `NEXTAUTH_SECRET` 和 `NEXTAUTH_URL`

### [x] R4-T5 [P1] CI 中添加 anchor test 步骤
- **文件**: `.github/workflows/ci.yml`
- **方案**: 在 lint 步骤后添加 `anchor test` 步骤

### [x] R4-T6 [P1] 启用 Rust lint
- **文件**: `Anchor.toml:5`
- **方案**: 删除 `skip-lint = true` 行

### [x] R4-T7 [P1] 修复测试脚本包管理器不一致
- **文件**: `Anchor.toml:19`
- **方案**: `yarn run ts-mocha` → `npx ts-mocha`

### [x] R4-T8 [P1] 创建 .env.example
- **文件**: 新建 `app/.env.example`
- **方案**: 列出所有必需的环境变量并附注释

## 本周任务统计
- **总计**: 8 个
- **已完成**: 0 个
- **待完成**: 8 个

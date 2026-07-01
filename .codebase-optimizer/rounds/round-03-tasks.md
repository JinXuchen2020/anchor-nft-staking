# Round 3: 任务清单

**生成时间**: 2026-07-01
**当前阶段**: 阶段1（基础质量）

## 待办任务

### [x] R3-T1 [P0] 修复 StakeMarket stakeMint 误用
- **文件**: `app/src/components/StakeMarket.tsx:104,117`
- **方案**: 在 handleRedeem 和 handleUnstake 中从 StakeConfig PDA 读取 reward_mint
  1. 添加 `configPda` 推导: `PublicKey.findProgramAddressSync([Buffer.from("config")], program.programId)[0]`
  2. 通过 `program.account.stakeConfig.fetch(configPda)` 获取 config
  3. 使用 `config.rewardMint` 作为 stakeMint 参数

### [x] R3-T2 [P1] 删除 instructions.ts 未使用变量
- **文件**: `app/src/utils/instructions.ts:12`
- **方案**: 删除 `{ userNftAccount }` 解构

### [x] R3-T3 [P1] 删除或私有化 getStakeAccount
- **文件**: `app/src/utils/accounts.ts:7`
- **方案**: 删除 `getStakeAccount` 函数及 `StakeAccount`/`StakeState` 接口/枚举

### [x] R3-T4 [P1] 清理 test.ts 死代码
- **文件**: `tests/test.ts:3,17,20`
- **方案**: 删除 `CreateCompressedNftOutput` 导入；从 setupNft 返回值解构中移除 `delegatedAuthPda` 和 `mintAuth`

### [x] R3-T5 [P1] 清理 setupNft.ts 和 Connector.tsx 导入
- **文件**: `tests/utils/setupNft.ts:4`, `app/src/components/Connector.tsx:9`
- **方案**: 删除未使用的 `PublicKey`（metaplex）和 `AppProps` 导入

### [x] R3-T6 [P2] lib.rs 提取 SECONDS_PER_DAY 常量
- **文件**: `programs/anchor-nft-staking/src/lib.rs:121,200`
- **方案**: 在文件顶部添加 `const SECONDS_PER_DAY: i64 = 86400;`，替换两处使用

### [x] R3-T7 [P2] 修复单元测试
- **文件**: `tests/unit/stake.test.ts`
- **方案**: 删除无意义的 `Stake State Transitions` describe 块；提取 `const ONE_DAY = 86400` 常量

### [x] R3-T8 [P2] 修复 transactions.ts 参数名 + constants.ts 抛出
- **文件**: `app/src/utils/transactions.ts:9`, `app/src/utils/constants.ts:6`
- **方案**: `priorityFeeLamports` → `priorityFeeMicroLamports`；validateEnv 缺失时 `throw new Error()`

## 本周任务统计
- **总计**: 8 个
- **已完成**: 0 个
- **待完成**: 8 个

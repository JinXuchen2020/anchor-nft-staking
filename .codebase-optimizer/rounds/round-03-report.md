# Round 3: 阶段1 收尾分析报告

**分析时间**: 2026-07-01
**当前阶段**: 阶段1（基础质量）
**分析维度**: 全维度（收尾扫描）
**分析范围**: 全项目

## 发现的问题

### 1. [P0] StakeMarket 将 NFT Mint 地址作为 stakeMint 传入
- **维度**: 正确性
- **文件**: `app/src/components/StakeMarket.tsx:104,117`
- **描述**: `handleRedeem` 和 `handleUnstake` 中 `stakeMint = mint` 使用了 NFT 的 mint 地址，但合约需要的是奖励代币的 mint 地址。这将导致 redeem/unstake 指令铸造奖励到错误的代币
- **建议**: 从链上的 `StakeConfig` PDA 中读取 `reward_mint` 字段

### 2. [P1] instructions.ts 未使用的变量
- **维度**: 代码质量
- **文件**: `app/src/utils/instructions.ts:12`
- **描述**: `userNftAccount` 从 `getProgramPdaAddresses` 解构后未被使用
- **建议**: 删除解构

### 3. [P1] accounts.ts 未使用的导出函数
- **维度**: 代码质量
- **文件**: `app/src/utils/accounts.ts:7`
- **描述**: `getStakeAccount` 被导出但未被任何文件导入使用
- **建议**: 删除或标记为私有

### 4. [P1] test.ts 未使用的导入和变量
- **维度**: 代码质量
- **文件**: `tests/test.ts:3,17,20`
- **描述**: `CreateCompressedNftOutput` 导入未使用；`delegatedAuthPda` 和 `mintAuth` 变量未使用
- **建议**: 清理未使用的导入和变量解构

### 5. [P1] setupNft.ts 和 Connector.tsx 未使用的导入
- **维度**: 代码质量
- **文件**: `tests/utils/setupNft.ts:4`, `app/src/components/Connector.tsx:9`
- **描述**: `PublicKey` 从 metaplex 导入但不使用（实际使用 anchor.web3.PublicKey）；`AppProps` 从 next/app 导入但不使用
- **建议**: 删除未使用的导入

### 6. [P2] lib.rs 魔法数字 86400
- **维度**: 代码质量
- **文件**: `programs/anchor-nft-staking/src/lib.rs:121,200`
- **描述**: `86400` 内联出现两次，应定义为常量
- **建议**: 添加 `const SECONDS_PER_DAY: i64 = 86400;` 并替换使用处

### 7. [P2] 单元测试占位和无意义断言
- **维度**: 测试
- **文件**: `tests/unit/stake.test.ts`
- **描述**: 状态转换测试仅断言 `0 == 0` 和 `1 == 1`；`86400` 魔法数字反复出现
- **建议**: 删除无意义断言，提取常量

### 8. [P2] transactions.ts 参数名误导 + constants.ts 验证不抛出
- **维度**: 代码质量
- **文件**: `app/src/utils/transactions.ts:9`, `app/src/utils/constants.ts:6`
- **描述**: `priorityFeeLamports` 实际为 microLamports；validateEnv 不抛出错误仅 console.error
- **建议**: 重命名为 `priorityFeeMicroLamports`；env 缺失时抛出错误

## 各维度汇总

| 维度 | 问题数 | P0 | P1 | P2 |
|------|--------|----|----|----|
| 🐛 正确性 | 1 | 1 | - | - |
| 🧹 代码质量 | 6 | - | 4 | 2 |
| 🧪 测试 | 1 | - | - | 1 |
| **合计** | **14** | **1** | **4** | **3** |

## 本轮亮点

- 跨文件追踪发现了 StakeMarket 中的 `stakeMint` 误用问题，这是一个 Runtime 错误
- 多轮扫描后累积发现大量死代码，清理后代码库将更加整洁

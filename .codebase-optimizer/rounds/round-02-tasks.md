# Round 2: 任务清单

**生成时间**: 2026-07-01
**当前阶段**: 阶段1（基础质量）

## 待办任务

### [x] R2-T1 [P0] 修复 StakeMarket 函数调用签名
- **文件**: `app/src/components/StakeMarket.tsx:74-78,99,109-113`
- **方案**: 
  1. `handleStake`: 获取 `masterEdition` 地址并传递给 `createStakeIx`
  2. `handleRedeem`: 使用 NFT token account 地址和 stakeMint 作为参数
  3. `handleUnstake`: 获取 `masterEdition` 地址并传递 stakeMint

### [x] R2-T2 [P2] 删除 setupNft.ts 未使用变量
- **文件**: `tests/utils/setupNft.ts:11`
- **方案**: 删除 `const testProgramId = program.programId.toString();` 行

### [x] R2-T3 [P2] 删除 test.ts 未使用导入
- **文件**: `tests/test.ts:7-9`
- **方案**: 删除 `ASSOCIATED_TOKEN_PROGRAM_ID` 和 `TOKEN_PROGRAM_ID` 的 import

## 本周任务统计
- **总计**: 3 个
- **已完成**: 0 个
- **待完成**: 3 个

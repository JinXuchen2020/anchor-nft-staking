# Round 1: 阶段1 分析报告

**分析时间**: 2026-07-01
**当前阶段**: 阶段1（基础质量）
**分析维度**: 架构 → 代码质量 → 正确性 → 测试
**分析范围**: 全项目（24 源码文件）

## 发现的问题

### 1. [P0] StakeMarket 访问已删除的 tokenAccount 字段
- **维度**: 正确性
- **文件**: `app/src/components/StakeMarket.tsx:181,188`
- **描述**: `UserStakeInfo` 结构体已移除了 `token_account` 字段（PDA 种子改为 `[user, nft_mint]`），但 `handleUnstake` 和 `handleRedeem` 仍通过 `userStakeInfo.pdaInfo.account.tokenAccount` 获取地址。运行时该字段不存在，会返回 `undefined`，导致交易失败
- **建议**: 改用 `nft_mint` 地址或从 pdaInfo 推导 mint

### 2. [P0] createRedeemIx 将 Mint 地址当作 TokenAccount 传入
- **维度**: 正确性
- **文件**: `app/src/utils/instructions.ts:38`
- **描述**: `createRedeemIx` 使用 `nftMint` 作为 `nftTokenAccount` 参数传入合约，但合约 `Redeem` 结构要求 `nftTokenAccount` 是 `TokenAccount`（代币账户），不是 `Mint` 地址，导致 CPI 调用失败
- **建议**: `createRedeemIx` 应接受 `nftTokenAccount` 作为独立参数

### 3. [P0] 测试 setupNft.ts 使用错误的 PDA 种子
- **维度**: 测试
- **文件**: `tests/utils/setupNft.ts:37`
- **描述**: `stakeStatePda` 使用 `nft.tokenAddress`（代币账户）计算，但合约已改为 `[user, nft_mint]` 种子。测试中计算出的 PDA 与合约不一致，`fetch` 找不到账户
- **建议**: PDA 种子改为 `[payer.publicKey, nft.mintAddress]`

### 4. [P0] 测试缺少 StakeConfig 初始化和合约变更后的账户
- **维度**: 测试
- **文件**: `tests/test.ts`
- **描述**: 合约新增了 `StakeConfig` 全局账户和 Collection 验证，但测试未调用 `init_stake_config`，也未传入 `config`、`nft_metadata` 等必须账户。`unstake` 使用 `close` 后，`fetch` 已关闭账户会直接报错
- **建议**: before() 中添加 init_stake_config，更新所有指令的 accounts 参数

### 5. [P1] accounts.ts 使用遗留 PDA 种子公式
- **维度**: 架构
- **文件**: `app/src/utils/accounts.ts:12-18,112-118`
- **描述**: `getStakeAccount` 和 `getProgramPdaAddresses` 使用的 PDA 种子与合约不匹配：合约使用 `[user, nft_mint]`，但 `getStakeAccount` 使用 `[user, tokenAccount]`，`getProgramPdaAddresses` 使用 `["stake_info", user, mint]`。此外 `getUserInfo` 函数已完全废弃
- **建议**: 统一使用 `[user, mint]` PDA 种子，删除 `getUserInfo`

### 6. [P1] auth.ts catch 子句类型错误和拼写错误
- **维度**: 代码质量
- **文件**: `app/src/auth.ts:44-45`
- **描述**: `catch (e: Error)` 在 TypeScript 中不允许注释 catch 变量类型；`throw new Error(\`${e.me}\`)` 中 `e.me` 应为 `e.message`
- **建议**: 移除 `: Error` 类型标注，修复拼写

### 7. [P1] Connector.tsx 引用了已删除的组件
- **维度**: 代码质量
- **文件**: `app/src/components/Connector.tsx:14`
- **描述**: 第14行 `import { SendTransaction } from "./SendTransaction"` 指向一个此前被删除的文件，会导致构建失败
- **建议**: 删除该 import 语句

### 8. [P2] 多处死代码需要清理
- **维度**: 代码质量
- **文件**: 多个文件
- **描述**:
  - `setupNft.ts:16` — 未使用的变量 `temp_1`
  - `setupNft.ts:2,4,20` — 未使用的导入 `storageModule`, `programModule`
  - `StakeMarket.tsx:43-44` — 未使用的 state `nftStakingProgram`
  - `StakeMarket.tsx:29` — 未使用的导入 `IDL`
  - `Header.tsx:48-52` — 注释掉的 useEffect
  - `layout.tsx:17-19` — 使用默认 Next.js 模板标题/描述
  - `accounts.ts:35-50` — 死函数 `getUserInfo`
- **建议**: 统一清理未使用的变量、导入、注释代码，更新默认 metadata

## 各维度汇总

| 维度 | 问题数 | P0 | P1 | P2 |
|------|--------|----|----|----|
| 🏗️ 架构 | 1 | - | 1 | - |
| 🧹 代码质量 | 3 | - | 2 | 1 |
| 🐛 正确性 | 2 | 2 | - | - |
| 🧪 测试 | 2 | 2 | - | - |
| **合计** | **8** | **4** | **3** | **1** |

## 本轮亮点

- 前期 P0 修复已在之前的分析中完成（指令传参、findByMint 等），本轮集中在新引入的合约重构遗留问题和测试适配
- 所有 P0 问题都集中在「合约重构后的前端/测试未同步更新」这一根因上，修复路径清晰

# Round 1: 任务清单

**生成时间**: 2026-07-01
**当前阶段**: 阶段1（基础质量）

## 待办任务

### [x] R1-T1 [P0] 修复 StakeMarket 中 tokenAccount 访问错误
- **文件**: `app/src/components/StakeMarket.tsx:181,188`
- **方案**: 
  1. `handleUnstake` 和 `handleRedeem` 接收 `mint: PublicKey` 而非 `tokenAccount`
  2. 更新 `createStakeIx` / `createRedeemIx` / `createUnstakeIx` 调用以匹配新的函数签名（传入 masterEdition、stakeMint 等参数）
  3. 从 Metaplex 获取 masterEdition 地址传递给 stake/unstake 指令

### [x] R1-T2 [P0] 修复 createRedeemIx 的 nftTokenAccount 参数
- **文件**: `app/src/utils/instructions.ts:38`
- **方案**: `createRedeemIx` 新增 `nftTokenAccount: PublicKey` 参数，将 `nftMint` 改为正确的 token account 地址

### [x] R1-T3 [P0] 修复 setupNft.ts PDA 种子
- **文件**: `tests/utils/setupNft.ts:37`
- **方案**: 
  1. `stakeStatePda` 种子从 `nft.tokenAddress` 改为 `nft.mintAddress`
  2. 删除未使用的 `temp_1` 变量和导入

### [x] R1-T4 [P0] 修复 test.ts 集成测试
- **文件**: `tests/test.ts`
- **方案**: 
  1. before() 中添加 `init_stake_config` 调用（初始化 Config 账户）
  2. 为 NFT 设置 Collection（或暂时跳过 collection 检查以适配测试）
  3. 更新 stake/redeem/unstake 的 accounts 参数，补充缺失的 `config`, `nft_metadata`, `masterEdition` 等
  4. unstake 后处理 account close 场景（try-catch 或检查 account 不存在）

### [x] R1-T5 [P1] 修复 accounts.ts PDA 种子和死代码
- **文件**: `app/src/utils/accounts.ts`
- **方案**: 
  1. `getStakeAccount` 改用 `[user, mint]` 种子
  2. `getProgramPdaAddresses` 移除 legacy PDA 计算，简化返回结构
  3. 删除死函数 `getUserInfo`

### [x] R1-T6 [P1] 修复 auth.ts 类型错误和拼写错误
- **文件**: `app/src/auth.ts:44-45`
- **方案**: 
  1. `catch (e: Error)` → `catch (e)`
  2. `e.me` → `e.message`

### [x] R1-T7 [P1] 修复 Connector.tsx 的失效导入
- **文件**: `app/src/components/Connector.tsx:14`
- **方案**: 删除 `import { SendTransaction } from "./SendTransaction"` 行

### [x] R1-T8 [P2] 清理全项目死代码
- **文件**: 多个文件
- **方案**: 
  1. `setupNft.ts` — 删除 `temp_1`，清理未使用的 `storageModule`/`programModule` 导入
  2. `StakeMarket.tsx` — 删除 `nftStakingProgram` state、`IDL` import
  3. `Header.tsx` — 删除注释掉的 useEffect 块
  4. `layout.tsx` — 更新 metadata title/description 为项目实际名称
  5. `accounts.ts` — 删除 `getUserInfo`

## 本周任务统计
- **总计**: 8 个
- **已完成**: 0 个
- **待完成**: 8 个

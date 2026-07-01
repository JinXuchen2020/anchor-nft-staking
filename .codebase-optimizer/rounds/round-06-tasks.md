# Round 6: 任务清单

**生成时间**: 2026-07-01
**当前阶段**: 阶段1（收尾扫描）

## 待办任务

### [x] R6-T1 [P0] 修复 getStakeMint 作用域问题
- **文件**: `app/src/components/StakeMarket.tsx:40-48`
- **方案**: 将 `getStakeMint` 移入组件内部，或改为接收 `program: Program<AnchorNftStaking>` 参数。推荐改为内部函数直接访问 `workspace`

### [x] R6-T2 [P1] 为三个 handlers 添加 try-catch
- **文件**: `app/src/components/StakeMarket.tsx:84,111,125`
- **方案**: 为 `handleStake`/`handleRedeem`/`handleUnstake` 添加 try-catch，失败时调用 `notify` 和 `console.error`

### [x] R6-T3 [P1] 修复 test.ts nft 类型
- **文件**: `tests/test.ts:13`
- **方案**: `let nft: any` → 使用 `NftWithToken` 或 `CreateCompressedNftOutput` 类型

### [x] R6-T4 [P1] 清理 accounts.ts 导入
- **文件**: `app/src/utils/accounts.ts:3`
- **方案**: 删除未使用的 `Metadata` 导入；将 `PublicKey` 导入改为 `@solana/web3.js`

### [x] R6-T5 [P1] 修复 Header.tsx handleSignIn
- **文件**: `app/src/components/Header.tsx:18-46`
- **方案**: 给 `signIn()` 加 `await`；`walletModal.setVisible` 后 `return`

### [x] R6-T6 [P1] 修复 protected/route.ts 类型
- **文件**: `app/src/app/api/examples/protected/route.ts:2`
- **方案**: 改用 `NextRequest`/`NextResponse` 和 App Router 模式

### [x] R6-T7 [P2] 工程化：useMemo Metaplex + explorer URL
- **文件**: `app/src/components/StakeMarket.tsx`
- **方案**: `Metaplex` 用 `useMemo` 包裹；Solscan URL 改为 `NEXT_PUBLIC_EXPLORER_URL` 环境变量

### [x] R6-T8 [P2] 清理 setupNft.ts 死计算
- **文件**: `tests/utils/setupNft.ts`
- **方案**: 删除 `delegatedAuthPda` 和 `mintAuth` 计算

## 本周任务统计
- **总计**: 8 个
- **已完成**: 0 个
- **待完成**: 8 个

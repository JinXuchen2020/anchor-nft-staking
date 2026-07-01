# Codebase Optimizer - 变更日志

## Round 1

### 2026-07-01
- [R1-T1] 修复 | `app/src/components/StakeMarket.tsx` | 删除未使用的 IDL/Program import、nftStakingProgram state；tokenAccount 改用 mint.address；rename stakeIx → redeemIx
- [R1-T2] 修复 | `app/src/utils/instructions.ts:38` | createRedeemIx 新增 nftTokenAccount 参数，取消错误使用 nftMint
- [R1-T3] 修复 | `tests/utils/setupNft.ts:37` | PDA 种子从 tokenAddress 改为 mintAddress；清理未使用的导入和变量
- [R1-T4] 修复 | `tests/test.ts` | before() 添加 init_stake_config；补充各指令缺失的 config/nftMetadata 账户；unstake 断言适配 close 行为
- [R1-T5] 重构 | `app/src/utils/accounts.ts` | getStakeAccount 改为 [user, mint] PDA；getProgramPdaAddresses 简化；删除 getUserInfo；memcmp offset 更新为 24
- [R1-T6] 修复 | `app/src/auth.ts:44-45` | 移除 catch 类型标注；修复 e.me → e.message 拼写错误
- [R1-T7] 修复 | `app/src/components/Connector.tsx:14` | 删除已移除 SendTransaction 组件的导入
- [R1-T8] 清理 | 多个文件 | Header.tsx 注释代码清理；layout.tsx metadata 更新

## Round 2

### 2026-07-01
- [R2-T1] 修复 | `app/src/components/StakeMarket.tsx` | 适配 createStakeIx/createRedeemIx/createUnstakeIx 新签名；补传 masterEdition/stakeMint/nftTokenAccount
- [R2-T2] 清理 | `tests/utils/setupNft.ts:11` | 删除未使用的 testProgramId 变量
- [R2-T3] 清理 | `tests/test.ts:7-9` | 删除未使用的 ASSOCIATED_TOKEN_PROGRAM_ID/TOKEN_PROGRAM_ID 导入

## Round 3

### 2026-07-01
- [R3-T1] 修复 | `app/src/components/StakeMarket.tsx` | handleRedeem/handleUnstake 从 StakeConfig PDA 读取 rewardMint
- [R3-T2] 清理 | `app/src/utils/instructions.ts:12` | 删除未使用的 userNftAccount 解构
- [R3-T3] 清理 | `app/src/utils/accounts.ts` | 删除未使用的 getStakeAccount/StakeAccount/StakeState
- [R3-T4] 清理 | `tests/test.ts` | 删除未使用的 CreateCompressedNftOutput/delegatedAuthPda/mintAuth
- [R3-T5] 清理 | 多个文件 | setupNft.ts PublicKey 导入清理；Connector.tsx AppProps 导入清理
- [R3-T6] 重构 | `programs/anchor-nft-staking/src/lib.rs` | 提取 SECONDS_PER_DAY 常量
- [R3-T7] 重构 | `tests/unit/stake.test.ts` | 提取 ONE_DAY 常量；删除无意义断言
- [R3-T8] 修复 | `app/src/utils/transactions.ts, constants.ts` | 重命名 priorityFeeMicroLamports；validateEnv 改为抛出错误

## Round 4

### 2026-07-01
- [R4-T1] 重构 | `app/src/utils/accounts.ts` | 消除 getAllNftsOwnedByUser N+1 查询，直接返回 findAllByOwner 结果
- [R4-T2] 修复 | `app/src/components/StakeMarket.tsx, notifications.ts` | console.log 日志包裹 NODE_ENV 检查
- [R4-T3] 修复 | `app/src/components/Header.tsx:44` | 移除 catch 块中原始错误日志
- [R4-T4] 修复 | `app/src/utils/constants.ts` | 补充 NEXTAUTH_SECRET/NEXTAUTH_URL 环境变量验证
- [R4-T5] 新增 | `.github/workflows/ci.yml` | CI 添加 anchor test 步骤
- [R4-T6] 修复 | `Anchor.toml:5` | 删除 skip-lint = true
- [R4-T7] 修复 | `Anchor.toml:19` | yarn → npx 修复包管理器不一致
- [R4-T8] 新增 | `app/.env.example` | 创建环境变量模板文件

## Round 5

### 2026-07-01
- [R5-T1] 重构 | `app/src/utils/accounts.ts, StakeMarket.tsx` | 缓存 Metaplex 实例消除重复创建
- [R5-T2] 清理 | `app/src/utils/instructions.ts` | 删除 createStakeIx 中无用的 getProgramPdaAddresses 调用
- [R5-T3] 修复 | `app/src/auth.ts` | 移除 @ts-ignore，改用 module augmentation 类型声明
- [R5-T4] 新增 | `package.json` | 添加 test/build/lint 脚本
- [R5-T5] 新增 | `.prettierrc` | 创建 Prettier 格式化配置
- [R5-T6] 文档 | `app/README.md` | 替换默认 README 为项目专属内容
- [R5-T7] 清理 | `app/src/app/api/examples/protected/route.ts` | 删除注释掉的代码
- [R5-T8] 修复 | `package.json` | 锁定依赖版本（移除 ^ 前缀）

## Round 6

### 2026-07-01
- [R6-T1] 修复 | `app/src/components/StakeMarket.tsx` | 将 getStakeMint 移入组件内部修复作用域错误
- [R6-T2] 修复 | `app/src/components/StakeMarket.tsx` | 为三个 handlers 添加 try-catch + notify 错误提示
- [R6-T3] 修复 | `tests/test.ts` | nft 类型从 any 改为 NftWithToken
- [R6-T4] 清理 | `app/src/utils/accounts.ts` | 删除未使用的 Metadata 导入，统一 PublicKey 来源
- [R6-T5] 修复 | `app/src/components/Header.tsx` | handleSignIn 添加 await + return 修复逻辑缺陷
- [R6-T6] 重构 | `app/src/app/api/examples/protected/route.ts` | 迁移到 App Router NextResponse 模式
- [R6-T7] 重构 | `app/src/components/StakeMarket.tsx` | useMemo 缓存 Metaplex；Solscan URL 改为环境变量
- [R6-T8] 清理 | `tests/utils/setupNft.ts` | 删除 delegatedAuthPda 死计算，保留 mintAuth

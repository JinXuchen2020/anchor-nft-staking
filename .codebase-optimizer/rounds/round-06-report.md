# Round 6: 收尾扫描分析报告

**分析时间**: 2026-07-01
**当前阶段**: 阶段1（收尾扫描）
**分析维度**: 全维度

## 发现的问题

### 1. [P0] getStakeMint 引用未定义的 workspace
- **维度**: 正确性
- **文件**: `app/src/components/StakeMarket.tsx:40-48`
- **描述**: `getStakeMint` 是模块级函数，内部引用 `workspace` 变量，但 `workspace` 定义在组件内部（第60行 `useWorkspace()`）。运行时抛出 `ReferenceError`
- **建议**: 将 `getStakeMint` 移入组件内部，或改为接收 `program` 参数

### 2. [P1] 三个 handlers 缺少 try-catch 错误处理
- **维度**: 正确性
- **文件**: `app/src/components/StakeMarket.tsx:84,111,125`
- **描述**: `handleStake`/`handleRedeem`/`handleUnstake` 无任何错误捕获，失败时产生未处理的 Promise 拒绝
- **建议**: 每个 handler 用 try-catch 包裹，失败时调用 `notify({ type: 'error', message })`

### 3. [P1] test.ts 中 nft 变量类型为 any
- **维度**: 测试
- **文件**: `tests/test.ts:13`
- **描述**: `let nft: any` 绕过类型检查，应使用 Metaplex 的正确类型
- **建议**: 导入并使用正确的 `NftWithToken` 或 `CreateCompressedNftOutput` 类型

### 4. [P1] accounts.ts 未使用的导入和不一致的类型导入
- **维度**: 代码质量
- **文件**: `app/src/utils/accounts.ts:3`
- **描述**: `Metadata` 导入未使用；`PublicKey` 从 metaplex 导入而非标准的 `@solana/web3.js`
- **建议**: 删除未使用的导入，统一 PublicKey 来源

### 5. [P1] Header.tsx handleSignIn 多个逻辑缺陷
- **维度**: 安全
- **文件**: `app/src/components/Header.tsx:18-46`
- **描述**: `signIn()` 缺少 `await` 导致 try-catch 无效；钱包 modal 弹出后未 return 继续执行
- **建议**: 添加 `await`，弹出 modal 后 `return`

### 6. [P1] protected/route.ts 使用了错误的 Next.js 路由类型
- **维度**: 架构
- **文件**: `app/src/app/api/examples/protected/route.ts:2`
- **描述**: 使用 Pages Router 的 `NextApiRequest`/`NextApiResponse`，但项目使用 App Router，应使用 `NextRequest`/`NextResponse`
- **建议**: 迁移到 App Router 类型

### 7. [P2] StakeMarket 多个工程化问题
- **维度**: 工程化
- **文件**: `app/src/components/StakeMarket.tsx`
- **描述**: `new Metaplex(connection)` 每次渲染创建；Solscan URL 硬编码
- **建议**: 使用 `useMemo` 缓存 Metaplex；从环境变量读取 explorer URL

### 8. [P2] setupNft.ts 死计算和硬编码参数
- **维度**: 代码质量/测试
- **文件**: `tests/utils/setupNft.ts:23-37`
- **描述**: `delegatedAuthPda` 和 `mintAuth` 已弃用但仍被计算；`uri: ""` 和 `sellerFeeBasisPoints: 0` 硬编码
- **建议**: 删除死计算，将参数设为可配置

## 各维度汇总

| 维度 | 问题数 | P0 | P1 | P2 |
|------|--------|----|----|----|
| 🐛 正确性 | 2 | 1 | 1 | - |
| 🧹 代码质量 | 2 | - | 1 | 1 |
| 🧪 测试 | 2 | - | 1 | 1 |
| 🔒 安全 | 1 | - | 1 | - |
| 🏗️ 架构 | 1 | - | 1 | - |
| 📦 工程化 | 2 | - | - | 2 |
| **合计** | **10** | **1** | **5** | **4** |

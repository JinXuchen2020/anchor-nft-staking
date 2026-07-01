# Anchor NFT Staking 项目分析报告

## 项目概览

Solana 区块链上的 NFT 质押挖矿 dApp，使用 Anchor 框架开发。用户质押 NFT 获取 SPL 代币奖励。

- **链上语言**: Rust (Anchor 0.30.1)
- **前端框架**: Next.js (App Router)
- **测试框架**: Mocha + ts-mocha
- **NFT 标准**: Metaplex (mpl-token-metadata)

---

## 优点

| 维度 | 说明 |
|------|------|
| 架构设计 | 使用 Anchor 框架，PDA 种子路径清晰（`authority`、`[user, token_account]`），结构规范 |
| NFT 安全 | 采用 Metaplex FreezeDelegatedAccount 机制，NFT 留在用户钱包但被冻结，比转账到合约更安全灵活 |
| 完整度 | 包含链上合约 + Next.js 前端 + Mocha 测试，开箱即用 |
| 奖励逻辑 | 时间线性释放，公式简洁，支持多次 `redeem` 分段领取 |
| 权责分离 | 使用独立的 `program_authority` PDA 处理授权，`stake_authority` PDA 处理铸币，职责清晰 |

---

## 缺点 & Bug

### 严重问题

| # | 问题 | 文件 | 行号 | 说明 |
|---|------|------|------|------|
| 1 | 测试断言错误 | `tests/test.ts` | 56 | `redeem` 后断言 `stakeState === "Unstaked"`，但合约的 `redeem()` 不修改 `stake_state`，测试必然失败 |
| 2 | 前端传参错误 | `app/src/utils/instructions.ts` | 20 | `nftEdition` 传入的是 `userNftAccount`（Token Account），而非 MasterEdition 地址，FreezeDelegatedAccount 会失败 |
| 3 | stakeMint 被错误设为 NFT Mint | `app/src/utils/instructions.ts` | 36, 60 | `stakeMint` = `nftMint`，奖励代币应是独立代币而非 NFT 本身 |
| 4 | findByMint 传错参数 | `app/src/utils/accounts.ts` | 70 | 传入 `tokenAccount`（Token Account）作为 mint 地址查询 NFT，必然查不到 |

### 设计问题

| # | 问题 | 说明 |
|---|------|------|
| 5 | 缺乏集合验证 | 合约没有检查 NFT 是否属于特定 Collection，任何人都可质押任意 NFT |
| 6 | 无限增发 | 奖励代币无供应上限/排放计划，可被无限 mint |
| 7 | 无最短锁仓期 | 用户可随意质押/解质押，无罚没机制 |
| 8 | 整数截断 | `10 * 10^2 * unix_time / 86400` 使用整数除法，短时间质押收益为 0 |
| 9 | Stake State 绑定 Token Account | PDA 种子为 `[user, token_account]`，NFT 转到新 ATA 后历史质押状态丢失 |
| 10 | unwrap 可能 panic | `redeem_amount.try_into().unwrap()` 若结果为负或溢出会直接崩溃 |

### 工程化问题

| # | 问题 | 说明 |
|---|------|------|
| 11 | 大量死代码 | `getUserInfo`、`SendTransaction.tsx`、StakeMarket 中有多处注释代码 |
| 12 | 无租约回收 | `unstake` 后未关闭 `UserStakeInfo` 账户，用户无法收回租金 |
| 13 | 无优先费用 | 交易未设置 priority fee，主网可能确认缓慢 |
| 14 | 环境变量未校验 | `COLLECTION_MINT` 未定义时 filter 返回空数组，静默失败 |
| 15 | 前端类型不安全 | 缺少 TypeScript 严格校验，部分接口使用 `any` 类型 |

---

## 优化方向

### 智能合约

1. **修复测试断言** — `redeem` 后检查 `last_stake_redeem` 更新而非 stake_state
2. **合约内增加集合验证** — 使用 `MetadataAccount` 的 `collection` 字段验证
3. **增加 close_stake_state 指令** — 解质押后关闭账户退还租金
4. **设置奖励排放上限** — 在全局 `StakeConfig` 账户中定义总供应量/每日排放
5. **添加最短质押时长** — 防止女巫攻击和频繁操作
6. **使用 checked_mul / checked_div** — 替代整数运算，防止溢出
7. **添加事件（Event）** — 方便前端和索引器监听状态变更

### 前端

8. **修复 instructions.ts** — 正确传入 `nftEdition`（MasterEdition）和独立的 `stakeMint`
9. **修复 findByMint 调用** — 使用 `mint` 地址而非 token account 地址
10. **清理死代码** — 删除 `SendTransaction.tsx`、注释代码等模板残留
11. **添加错误提示 UI** — 交易失败时给用户 Toast 通知
12. **添加环境变量校验** — 启动时检查必要配置项

### 工程化

13. **添加 priority fee** — 使用 `ComputeBudgetProgram.setComputeUnitPrice`
14. **CI/CD** — 添加 GitHub Actions 自动运行构建和测试
15. **启用 TypeScript strict 模式** — 提高类型安全性
16. **添加 Anchor 合约单元测试** — 除集成测试外补充 Bankrun 单元测试

### 架构演进

17. **支持 cNFT（压缩 NFT）** — 降低大用户量场景的租金成本
18. **多池化** — 支持不同 NFT Collection 对应不同奖励池
19. **治理集成** — 通过 DAO 投票调整奖励参数

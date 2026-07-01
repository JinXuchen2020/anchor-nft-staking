# 项目优化任务清单

> 基于 [ANALYSIS.md](./ANALYSIS.md) 分析结果生成

---

## 阶段一：紧急修复（P0）

| ID | 任务 | 文件 | 优先级 | 预估工时 |
|----|------|------|--------|----------|
| P0-01 | 修复 `redeem` 测试断言，验证 `last_stake_redeem` 更新而非 `stake_state` | `tests/test.ts:56` | 🔴 高 | 15min |
| P0-02 | 修复 `nftEdition` 传参，传入 MasterEdition PDA 而非 Token Account | `app/src/utils/instructions.ts:20` | 🔴 高 | 15min |
| P0-03 | 修复 `stakeMint` 使用独立奖励代币地址，而非 NFT Mint | `app/src/utils/instructions.ts:36,60` | 🔴 高 | 15min |
| P0-04 | 修复 `findByMint` 传入 Mint 地址而非 Token Account 地址 | `app/src/utils/accounts.ts:70` | 🔴 高 | 10min |

## 阶段二：安全加固（P1）

| ID | 任务 | 文件 | 优先级 | 预估工时 |
|----|------|------|--------|----------|
| P1-01 | 合约内增加 Collection 验证，限制可质押的 NFT 范围 | `programs/anchor-nft-staking/src/lib.rs` | 🟡 高 | 2h |
| P1-02 | 添加奖励铸币上限（cap）和全局排放配置 | `programs/anchor-nft-staking/src/lib.rs` | 🟡 高 | 3h |
| P1-03 | 使用 `checked_mul`/`checked_div` 替代整数除法，移除 `unwrap()` | `programs/anchor-nft-staking/src/lib.rs:89,106` | 🟡 中 | 30min |
| P1-04 | 添加 add_stake_config 初始化指令和全局配置账户 | `programs/anchor-nft-staking/src/lib.rs` | 🟡 中 | 2h |

## 阶段三：功能完善（P2）

| ID | 任务 | 文件 | 优先级 | 预估工时 |
|----|------|------|--------|----------|
| P2-01 | 添加 `close_stake_state` 指令，解质押时关闭账户退还租金 | `programs/anchor-nft-staking/src/lib.rs` | 🟡 中 | 1h |
| P2-02 | 添加最短质押时长限制和提前解质押罚没逻辑 | `programs/anchor-nft-staking/src/lib.rs` | 🟡 中 | 2h |
| P2-03 | 添加事件（Event）发射，覆盖 stake/redeem/unstake | `programs/anchor-nft-staking/src/lib.rs` | 🟢 中 | 1h |
| P2-04 | 将 Stake State PDA 种子改为 `[user, nft_mint]` 而非 `[user, token_account]` | `programs/anchor-nft-staking/src/lib.rs:186` | 🟢 低 | 1h |

## 阶段四：前端治理（P3）

| ID | 任务 | 文件 | 优先级 | 预估工时 |
|----|------|------|--------|----------|
| P3-01 | 删除 `SendTransaction.tsx` 等模板死代码 | `app/src/components/SendTransaction.tsx` | 🟢 低 | 15min |
| P3-02 | 删除或还原 `StakeMarket.tsx` 中的注释代码 | `app/src/components/StakeMarket.tsx` | 🟢 低 | 15min |
| P3-03 | 添加交易错误 Toast 通知组件 | `app/src/components/` | 🟢 中 | 1h |
| P3-04 | 添加环境变量校验，启动时检查必要配置 | `app/src/utils/constants.ts` | 🟢 低 | 15min |
| P3-05 | 启用 tsconfig strict 模式，修复类型错误 | `app/tsconfig.json` | 🟢 中 | 2h |

## 阶段五：工程化（P4）

| ID | 任务 | 文件 | 优先级 | 预估工时 |
|----|------|------|--------|----------|
| P4-01 | 交易添加 priority fee（ComputeBudgetProgram） | `app/src/utils/transactions.ts` | 🟢 中 | 30min |
| P4-02 | 添加 GitHub Actions CI，自动运行 `anchor test` | `.github/workflows/` | 🟢 低 | 1h |
| P4-03 | 添加 Bankrun 单元测试覆盖合约核心逻辑 | `tests/` | 🟢 中 | 3h |
| P4-04 | 合约增加账户大小验证测试，防止未来布局变更 | `programs/anchor-nft-staking/src/lib.rs` | 🟢 低 | 30min |

## 阶段六：架构演进（P5）

| ID | 任务 | 文件 | 优先级 | 预估工时 |
|----|------|------|--------|----------|
| P5-01 | 调研并支持 cNFT（压缩 NFT）质押 | — | 🔵 低 | 1 周 |
| P5-02 | 多池化架构，支持不同 Collection 各自奖励池 | — | 🔵 低 | 1 周 |
| P5-03 | 治理集成，通过 DAO 投票调整奖励参数 | — | 🔵 低 | 2 周 |

---

## 执行建议

1. **P0 任务应在 1 天内完成**，否则项目无法正常工作
2. **P1 任务建议 1 周内完成**，涉及资产安全
3. **P2-P3 可根据迭代节奏安排**，影响用户体验但不影响安全
4. **P4-P5 适合长期规划**，视项目规模决定投入

> 优先级说明：🔴 紧急 > 🟡 高 > 🟢 中 > 🔵 低

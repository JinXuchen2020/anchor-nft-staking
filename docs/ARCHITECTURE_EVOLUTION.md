# Architecture Evolution: P5 Research & Design

> 本文档针对项目架构演进的三个方向进行调研和设计：cNFT 质押、多池化架构、治理集成。
> 目标读者：开发团队。内容涵盖方案对比、链上地址、代码示例和明确建议。

---

## P5-01: cNFT（压缩 NFT）质押调研

### 1. 什么是 cNFT

压缩 NFT（Compressed NFT, cNFT）是 Metaplex 通过 **Bubblegum 程序**（Program ID: `BGUMAp9Gq7iTEuizy4pqaxsTyUCBK68MDfK752saRPUY`）实现的一种 NFT 存储方案。核心思想是**将 NFT 数据以哈希叶（leaf）的形式存储在链上 Merkle Tree 中**，而非存储在独立的账户中。

| 对比项 | 常规 NFT (Token Metadata) | cNFT (Bubblegum) |
|--------|--------------------------|-------------------|
| 存储方式 | 每个 NFT 独立三个账户 (Mint, Metadata, Token Account) | 哈希叶存储在 Merkle Tree 中 |
| 每百万个成本 | ~250 SOL（租金） | ~0.31 SOL（大树） |
| 单 NFT 成本 | ~0.02 SOL | ~0.000005 SOL |
| 查询方式 | 直接读链上账户 | 通过 DAS API 索引 |
| 集合标准 | Metaplex Token Metadata Collection | 传统集合 / MPL-Core Collections (V2) |

**Bubblegum V2**（2026 年发布）新增了 freeze/thaw、soulbound NFT、MPL-Core 集合集成、版税强制等功能。V2 使用 `LeafSchemaV2` 和 V2 Merkle Trees，**不向后兼容 V1**。

### 2. 所有权验证

与常规 NFT 不同，cNFT 的所有权验证**不能在链上通过简单的 `Account<'info, TokenAccount>` 约束完成**，因为不存在 `TokenAccount`。

#### 验证方式（链下 DAS API + 链上 CPI）

**Step 1 - 前端/索引器获取证明**:
```typescript
import { getAssetWithProof } from '@metaplex-foundation/mpl-bubblegum'

const assetWithProof = await getAssetWithProof(umi, assetId, {
  truncateCanopy: true,
})
// 返回：root, proof, leafIndex, leaf, metadata, owner, delegate, ...
```

**Step 2 - 链上验证（CPI to Bubblegum）**:
```rust
// 方案 A: 使用 Bubblegum 的 verify_leaf 或 verify_creator 指令
// 通过 CPI 调用 Bubblegum 验证叶子的存在性和所有权

// 方案 B: 在 Anchor 程序中自行验证 Merkle Proof
// 不过这种方式计算量较大，通常不推荐在链上自行验证完整 proof

// 推荐：使用 Bubblegum 的 VerifyCollection 指令验证集合
pub fn verify_cnft_ownership(
    ctx: Context<VerifyCnft>,
    root: [u8; 32],
    data_hash: [u8; 32],
    creator_hash: [u8; 32],
    nonce: u64,
    index: u32,
    proof: Vec<[u8; 32]>,
) -> Result<()> {
    // 通过 CPI 调用 Bubblegum 的 VerifyLeaf 指令
    // Bubblegum 程序会验证 proof 是否与 root 匹配
}
```

**关键验证账户结构**:
```rust
#[derive(Accounts)]
pub struct StakeCnft<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    /// Merkle tree 地址（cNFT 所属的树）
    /// CHECK: 由 CPI 验证
    pub merkle_tree: UncheckedAccount<'info>,

    /// Bubblegum 程序
    /// CHECK: Bubblegum program
    pub bubblegum_program: UncheckedAccount<'info>,

    /// 集合的 Mint（验证 cNFT 属于该集合）
    pub collection_mint: Account<'info, Mint>,

    // ... config, stake_state etc.
}
```

### 3. 核心挑战

#### 3.1 并发 Merkle Tree（Concurrent Merkle Tree）

- cNFT 使用 SPL Concurrent Merkle Tree 数据结构，支持在同一 tree 上的并发修改
- 每次操作后树根（root）会变化，这意味着 proof 有**时效性**
- 需要 RPC 节点实时跟踪树的状态以生成正确的 proof

#### 3.2 索引依赖

- **必须使用支持 Metaplex DAS API 的 RPC 提供者**（如 Helius、Triton、QuickNode）
- 没有 DAS API 就无法获取用户的 cNFT 列表和当前 proof
- 索引质量直接影响用户体验——索引延迟会导致 proof 过期

#### 3.3 Proof 大小与交易大小

- 深度为 24 的 Merkle Tree，proof 包含 24 个 `[u8; 32]` = 768 字节
- 加上 canopy（缓存树上层节点）可以减少链上 proof 体积
- 即便如此，cNFT 操作的交易通常比普通 NFT 大得多，可能需要 Address Lookup Table

### 4. cNFT 质押的推荐方案

#### 混合模型（推荐）

```
┌─────────────────────────────────────────────────────────┐
│                     Staking Program                       │
├─────────────────────────────────────────────────────────┤
│  常规 NFT 质押  │  cNFT 质押（可选扩展）                     │
│  (当前实现)      │  (新模块)                                 │
│                  │                                          │
│  FreezeDelegate  │  验证 Merkle Proof + 记录质押状态         │
│  CPI to Metaplex │  无 freeze 能力（cNFT V1 不支持冻结）     │
│                  │  → 基于信任模型或 V2 freeze              │
└─────────────────────────────────────────────────────────┘
```

**方案 A（推荐，V2 freeze）：使用 Bubblegum V2 的 freeze 功能**

```rust
pub fn stake_cnft_v2(ctx: Context<StakeCnftV2>, ...) -> Result<()> {
    // 1. 通过 CPI 验证 cNFT 所有权和集合
    // 2. 通过 CPI 调用 Bubblegum V2 freeze 指令
    //    (Bubblegum V2 支持 freeze/thaw)
    // 3. 在程序中记录质押状态
    // 4. 发射事件
}
```

**方案 B（简化，无冻结）：记录质押 + 质押币锁定**

```
1. 用户提供 valid Merkle Proof
2. 程序验证 ownership + collection 归属
3. 质押状态记录到 PDA（种子: [user, asset_id]）
4. 奖励累积逻辑与常规 NFT 相同
5. 风险：用户可以在质押期间转移 cNFT
```

**方案 C（解压缩）：将 cNFT 解压为常规 NFT 后质押**
- 调用 Bubblegum 的 `decompressV1` 将 cNFT 变为常规 NFT
- 之后使用现有的 stake 流程
- 缺点：失去了压缩的成本优势

### 5. 建议路线

| 阶段 | 内容 | 建议 |
|------|------|------|
| Phase 1 | 完善常规 NFT 质押（P0-P2） | 优先修复现有问题 |
| Phase 2 | 支持 Bubblegum V1 cNFT 质押 | 使用方案 B（无冻结）快速上线 |
| Phase 3 | 升级到 Bubblegum V2 freeze | 等 V2 生态成熟后（钱包支持 ready） |
| Phase 4 | 纯 cNFT 质押池 | 独立池，奖励参数区别于常规 NFT |

---

## P5-02: 多池化架构设计

### 1. 为什么需要多池

当前项目只有一个 `StakeConfig`（seed = `"config"`），仅支持一个 NFT Collection。多池化意味着：

- 不同 NFT 集合可以质押到各自的池
- 每个池有独立的奖励代币、排放率、锁仓期
- 池间的奖励完全隔离

### 2. 账户结构设计

```
Global State:
  GlobalConfig {                    // 全局配置（可选，用于权限管理）
    admin: Pubkey,
    pool_count: u64,
  }

Per Pool:
  PoolConfig[pool_id] {             // 每个集合一个池
    pool_id: u64,                   // 池编号
    authority: Pubkey,              // 管理权限（DAO / Multisig）
    collection_mint: Pubkey,        // NFT 集合 Mint
    reward_mint: Pubkey,            // 奖励代币 Mint
    reward_per_day: u64,            // 每日排放
    reward_cap: u64,                // 总排放上限
    total_reward_minted: u64,
    min_stake_duration: i64,
    pool_type: PoolType,            // { Normal, Compressed }
    is_active: bool,
    bump: u8,
  }

Per User Per Pool Per NFT:
  UserStakeInfo[user, mint] {       // 与当前结构兼容，种子不变
    user_pubkey: Pubkey,
    pool_id: u64,                   // 新增：关联池 ID
    stake_start_time: i64,
    last_stake_redeem: i64,
    stake_state: StakeState,
    is_initialized: bool,
  }
```

### 3. PDA 种子设计

```rust
// Pool Config: 每个池一个 PDA
// 种子: [b"pool", pool_id.to_le_bytes()]
#[account(
    init,
    payer = authority,
    space = std::mem::size_of::<PoolConfig>() + 8,
    seeds = [b"pool", &pool_id.to_le_bytes()],
    bump,
)]
pub pool_config: Account<'info, PoolConfig>,

// User Stake: 用户维度，每个 NFT 一个
// 种子: [user.key().as_ref(), nft_mint.key().as_ref()]
// 不变，兼容现有架构
```

### 4. 核心指令设计

```rust
#[program]
pub mod anchor_nft_staking {
    use super::*;

    // === 池管理 ===

    /// 创建新池（仅管理员/DAO）
    pub fn create_pool(
        ctx: Context<CreatePool>,
        pool_id: u64,
        reward_per_day: u64,
        reward_cap: u64,
        min_stake_duration: i64,
    ) -> Result<()> {
        let pool = &mut ctx.accounts.pool_config;
        pool.pool_id = pool_id;
        pool.authority = ctx.accounts.authority.key();
        pool.collection_mint = ctx.accounts.collection_mint.key();
        pool.reward_mint = ctx.accounts.reward_mint.key();
        pool.reward_per_day = reward_per_day;
        pool.reward_cap = reward_cap;
        pool.total_reward_minted = 0;
        pool.min_stake_duration = min_stake_duration;
        pool.is_active = true;
        pool.bump = ctx.bumps.pool_config;
        Ok(())
    }

    /// 更新池参数（仅池 authority）
    pub fn update_pool(
        ctx: Context<UpdatePool>,
        reward_per_day: Option<u64>,
        min_stake_duration: Option<i64>,
        is_active: Option<bool>,
    ) -> Result<()> { ... }

    // === 质押 ===

    /// 质押到指定池
    pub fn stake(ctx: Context<Stake>) -> Result<()> {
        // 验证 nft_metadata.collection == pool_config.collection_mint
        // 记录 pool_id 到 stake_state
        // freeze NFT (常规 NFT)
        // 发射事件
    }

    // === 领取 / 解质押 ===

    pub fn redeem(ctx: Context<Redeem>) -> Result<()> {
        // 从 stake_state.pool_id 读取对应 pool_config
        // 使用该池的 reward_per_day 计算奖励
    }

    pub fn unstake(ctx: Context<Unstake>) -> Result<()> {
        // 检查最小质押时长
        // 结算奖励
        // thaw + revoke
        // close stake_state
    }
}
```

### 5. 池创建模式：Permissioned vs Permissionless

| 模式 | 说明 | 适用场景 |
|------|------|----------|
| **Permissioned（推荐初期）** | 仅 `admin` 或 `authority` 可创建池 | 项目初期，需要控制池质量 |
| **Permissionless** | 任何人可创建池，需支付创建费用 | 生态成熟后，开放社区创建 |
| **Hybrid** | 白名单模式 + 费用模式 | 过渡方案 |

**Permissioned 实现**:
```rust
#[derive(Accounts)]
pub struct CreatePool<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,          // 必须匹配 admin
    #[account(
        seeds = [b"global"],
        bump = global.bump,
        constraint = authority.key() == global.admin @ StakeError::Unauthorized
    )]
    pub global: Account<'info, GlobalConfig>,
    // ...
}
```

**Permissionless 实现**:
```rust
pub fn create_pool(ctx: Context<CreatePool>, pool_id: u64, ...) -> Result<()> {
    let pool = &mut ctx.accounts.pool_config;
    pool.authority = ctx.accounts.creator.key(); // 创建者即为 authority

    // 收取创建费用，防止滥用
    let fee = 1_000_000_000; // 1 SOL
    // transfer fee to treasury...
}
```

### 6. 奖励隔离

每个池维护自己的 `total_reward_minted` 和 `reward_cap`，奖励计算从对应池的 `reward_per_day` 读取：

```rust
pub fn redeem(ctx: Context<Redeem>) -> Result<()> {
    let pool = &ctx.accounts.pool_config;
    // pool 根据 pool_id 通过种子验证
    let redeem_amount = pool.reward_per_day
        .checked_mul(duration as u64)
        .ok_or(StakeError::MathOverflow)?
        .checked_div(86400)
        .ok_or(StakeError::MathOverflow)?;

    let new_total = pool.total_reward_minted
        .checked_add(redeem_amount)
        .ok_or(StakeError::MathOverflow)?;
    require!(new_total <= pool.reward_cap, StakeError::RewardCapExceeded);
    pool.total_reward_minted = new_total;
    // mint 该池的 reward_mint
}
```

### 7. 参考实现

- **Cardinal Staking**: 使用 pool 概念，每个集合一个 pool account
- **Solana Staking Program** (`uwaiszaki/solana-staking-app`): 多池设计，任何人可创建池
- **Metaplex Fusion**: 每个 collection 独立 reward vault

### 8. 迁移路径

```
当前状态:
  StakeConfig (seed: "config") + UserStakeInfo[user, mint]

Step 1 - 添加 GlobalConfig:
  GlobalConfig (seed: "global") + PoolConfig[0] 迁移旧数据

Step 2 - 引入 PoolConfig:
  UserStakeInfo 增加 pool_id 字段
  旧 StakeConfig 转为 PoolConfig(pool_id=0)

Step 3 - 开放多池创建:
  允许创建 PoolConfig(pool_id=1, 2, ...)
```

---

## P5-03: 治理集成方案

### 1. 目标

让社区通过 DAO 投票来调整质押参数，而非依赖中心化的 `authority` 签名。

### 2. SPL Governance / Realms 概述

| 项目 | 程序 ID (Mainnet) | 说明 |
|------|-------------------|------|
| **SPL Governance** | `GovER5Lthms3bLBqWub97yVrMmEogzX7xNjdXpPPCVZw` | 核心治理程序，共享实例 |
| **SPL Governance (Test)** | `GTesTBiEWE32WHXXE2S4XbZvA5CrEc4xs6ZgRe895dP` | 测试实例 |
| **Realms UI** | — | `https://app.realms.today` |

SPL Governance 的核心概念：
- **Realm**: DAO 的命名空间，关联一个社区代币 Mint（和可选的 Council Mint）
- **Governance**: 治理对象（Program / Mint / Token），绑定特定的被治理资产
- **Proposal**: 提案，包含一组可执行的指令
- **Vote**: 投票，权重由社区代币持有量决定

### 3. 集成方式

#### 方案 A：DAO 钱包作为 PoolConfig.authority（推荐）

```
SPL Governance Realm
       │
       ├── Program Governance ── 控制程序升级
       │
       └── Token Governance ── DAO Treasury
       │
       └── ???
              └── PoolConfig.authority = DAO Wallet (native treasury PDA)
```

**实现方式**:

```rust
// 在创建池时，将 authority 设为 DAO 的 native treasury PDA
pub fn create_pool(ctx: Context<CreatePool>, ...) -> Result<()> {
    let pool = &mut ctx.accounts.pool_config;
    pool.authority = ctx.accounts.dao_wallet.key(); // DAO 控制的 PDA
    // ...
}

// 更新池参数时，验证签名来自 DAO
pub fn update_pool(ctx: Context<UpdatePool>, ...) -> Result<()> {
    let pool = &mut ctx.accounts.pool_config;
    // pool.authority 就是 DAO Wallet
    // 提案通过后，SPL Governance program 会使用 DAO Wallet PDA 签名
    // 我们使用 PDA seeds 验证
}
```

**什么是 DAO Wallet？**

当在 SPL Governance 中创建一个 Governance（比如 Program Governance）时，系统会派生一个 **native treasury PDA**，这就是 DAO Wallet。地址计算方式：

```
seeds = ["governance", governance_account, "native"]
```

#### 方案 B：SPL 治理参数存储（精确控制）

为每个治理参数创建独立的 Governance：

| 参数 | 治理类型 | 说明 |
|------|---------|------|
| `reward_per_day` | Mint Governance | 控制奖励代币的每日排放 |
| `collection_mint` | Program Governance | 通过程序升级更换集合 |
| `min_stake_duration` | Token Governance | 控制时间参数 |

但是这种方式过于复杂。推荐**将更新参数集中到一个 `update_pool` 指令**，由 DAO 的单一 Governance 控制。

#### 方案 C：简易多签（初始阶段，推荐）

使用 **SPL Governance 的多签模式**（本质是一个迷你 DAO）：

```
1. 创建 Realm（使用 council mint 作为多签代币）
2. council mint 仅铸造 N 份（== 多签人数）
3. 每个多签人持有 1 份 council token
4. 设置审批阈值（如 3/5）
```

优势：
- 部署简单，不需要发社区代币
- 可以直接用 Realms UI 管理
- 后续可以扩展为真正的社区代币治理

### 4. 具体参数治理方案

**哪些参数应该由治理控制**：

```rust
pub struct PoolConfig {
    // ✅ 治理控制（通过 update_pool 指令）
    pub authority: Pubkey,          // 初始设为基础 DAO，可转移
    pub reward_per_day: u64,        // 每日排放量
    pub min_stake_duration: i64,    // 最短质押时长
    pub is_active: bool,            // 紧急暂停

    // ✅ 治理控制但更高门槛（需要通过程序升级）
    pub collection_mint: Pubkey,    // 更换集合（影响整个池）

    // ❌ 不应治理控制（运行时自增）
    pub total_reward_minted: u64,   // 仅可读

    // ❌ 创建时一次性设置
    pub reward_mint: Pubkey,        // 固定奖励代币
    pub reward_cap: u64,            // 总排放上限
}
```

**add_stake_config 的参数治理**：
在 `init_stake_config` 或 `create_pool` 时，`authority` 设置为 DAO Wallet。之后对 `PoolConfig` 的所有参数修改都通过 `update_pool` 指令，该指令只能由 `PoolConfig.authority` 调用——即 DAO 提案通过后才能执行。

```rust
pub fn set_reward_per_day(ctx: Context<SetRewardRate>, new_rate: u64) -> Result<()> {
    // 验证 caller 是 DAO Wallet
    // 逻辑限定：new_rate <= max_reward_per_day（防止过度通胀）
    ctx.accounts.pool.reward_per_day = new_rate;
    emit!(RewardRateChanged {
        pool_id: ctx.accounts.pool.pool_id,
        old_rate: old,
        new_rate,
    });
}
```

### 5. 与 Realms 集成的前端步骤

```typescript
import { Connection, PublicKey, TransactionInstruction } from '@solana/web3.js'
import { withCreateProposal } from '@realms-today/spl-governance'

// 1. 构建 update_pool 指令
const updateIx = await program.methods
  .updatePool(newRewardPerDay, newMinDuration)
  .accounts({
    authority: DAO_WALLET_ADDRESS,
    poolConfig: poolPDA,
  })
  .instruction()

// 2. 在 Realms 中创建提案
const instructions: TransactionInstruction[] = []
await withCreateProposal(
  instructions,
  governanceProgramId,
  programVersion,
  realmAddress,
  governanceAddress,
  proposalName,
  proposalDescription,
  governingTokenMint,
  governingTokenOwnerRecord,
  governingTokenOwner,
  payer,
  [updateIx],  // 提案执行的指令
  // ...
)
```

### 6. 建议路线

| 阶段 | 内容 | 实现 |
|------|------|------|
| **Phase 1 (Launch)** | 单 authority（部署者签名） | 当前方案，快速上线 |
| **Phase 2 (Multisig)** | 3/5 多签控制 PoolConfig | 使用 Realms multisig 模式 |
| **Phase 3 (Community)** | 发行治理代币，社区投票 | 完整 SPL Governance 集成 |
| **Phase 4 (Plugin)** | Voter Weight Addin | 与 veToken 等结合 |

**Phase 1 → 2 迁移**:
```rust
pub fn transfer_pool_authority(
    ctx: Context<TransferPoolAuthority>,
    new_authority: Pubkey,
) -> Result<()> {
    // 仅当前 authority 可调用
    let pool = &mut ctx.accounts.pool_config;
    pool.authority = new_authority;
    // current_authority → multisig PDA
    // 之后所有参数变更需多签
}
```

---

## 总结：三条路线优先级

| 方向 | 复杂度 | 用户影响 | 建议优先级 |
|------|--------|----------|-----------|
| **多池化 P5-02** | 中 | 高（直接扩展业务） | **P0（先做）** |
| **治理集成 P5-03** | 高 | 中（信任去中心化） | P1（Phase 2 做） |
| **cNFT 支持 P5-01** | 高 | 低（取决于用户群） | P2（按需做） |

**推荐执行顺序**:
1. 先修复现有问题（P0-P2 tasks）
2. 重构为多池架构（P5-02），这是后续扩展的基础
3. 根据业务需求决定是否支持 cNFT（P5-01）
4. 上线后用多签过渡，逐步过渡到社区治理（P5-03）

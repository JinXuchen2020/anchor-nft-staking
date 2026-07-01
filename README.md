# Anchor NFT Staking

[![Anchor](https://img.shields.io/badge/Anchor-0.30.1-9cf)](https://www.anchor-lang.com/)
[![Solana](https://img.shields.io/badge/Solana-1.18-9945FF)](https://solana.com/)
[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![License](https://img.shields.io/badge/License-MIT-green)](https://opensource.org/licenses/MIT)

<p align="center">
  <img src="public/thumbnail.svg" width="80%" alt="Anchor NFT Staking">
</p>

> **English** · A Solana NFT staking dApp where users stake NFTs to earn SPL token rewards.
> NFTs are locked in-place via Metaplex **FreezeDelegatedAccount** — no asset transfer required.
>
> **中文** · Solana NFT 质押挖矿 dApp，用户质押 NFT 获取 SPL 代币奖励。
> NFT 通过 Metaplex 冻结委托机制锁定在用户钱包中，无需转移资产。

## 目录 | Table of Contents

- [技术栈 | Tech Stack](#tech-stack)
- [架构 | Architecture](#architecture)
- [质押流程 | Staking Lifecycle](#lifecycle)
- [智能合约 | Smart Contract](#contract)
- [快速开始 | Quick Start](#quickstart)
- [部署后初始化 | Post-Deploy Setup](#postdeploy)
- [测试 | Testing](#testing)
- [事件 | Events](#events)
- [API Routes](#api-routes)
- [常见问题 | Troubleshooting](#faq)
- [架构演进 | Architecture Evolution](#evolution)
- [许可证 | License](#license)

<a name="tech-stack"></a>
## 技术栈 | Tech Stack

| 层 Layer | 技术 Tech |
|----|------|
| 区块链 Blockchain | Solana |
| 智能合约 Smart Contract | Anchor 0.30.1, Rust |
| 前端 Frontend | Next.js 15 (App Router), React 18 |
| NFT 标准 NFT Standard | Metaplex mpl-token-metadata |
| 钱包 Wallet | Solana Wallet Adapter |
| 认证 Auth | NextAuth v5 + Solana 钱包签名 |
| 测试 Testing | Mocha, ts-mocha |

<a name="architecture"></a>
## 架构 | Architecture

```
anchor-nft-staking/
├── programs/anchor-nft-staking/   # Anchor 智能合约
│   └── src/lib.rs                 # 质押/赎回/解质押逻辑
├── app/                           # Next.js 前端
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx         # 根布局（WalletProvider）
│   │   │   ├── page.tsx           # 主页（StakeMarket）
│   │   │   └── api/               # NextAuth + 受保护 API
│   │   ├── components/
│   │   │   └── StakeMarket.tsx    # 核心质押 UI 组件
│   │   ├── context/
│   │   │   └── AnchorProvider.tsx # Anchor 连接 & workspace
│   │   ├── styles/globals.css     # 全局样式
│   │   └── utils/
│   │       ├── notify.ts          # 通知工具
│   │       └── remaining.ts       # 时间计算工具
│   └── .env.example               # 环境变量模板
├── tests/                         # 测试
│   ├── test.ts                    # 集成测试（质押→赎回→解质押）
│   ├── utils/setupNft.ts          # 测试 NFT 辅助
│   └── unit/stake.test.ts        # 单元测试（奖励计算）
├── Anchor.toml                    # Anchor 配置
├── tsconfig.json                  # TypeScript 配置（测试）
└── docs/                          # 文档
    ├── ANALYSIS.md                # 项目分析
    ├── TASKS.md                   # 任务清单
    └── ARCHITECTURE_EVOLUTION.md  # 架构演进方案
```

<a name="lifecycle"></a>
## 质押流程 | Staking Lifecycle

以下是用户从连接钱包到解质押的完整流程：

```
用户连接钱包
  │
  ▼
加载用户的 NFT（仅限指定 Collection）
  │
  ├── 选择 NFT → 点击 Stake
  │     │
  │     ├── 1. approve (授权委托冻结权限)
  │     ├── 2. FreezeDelegatedAccount (冻结 NFT)
  │     └── 3. 创建 UserStakeInfo 账户
  │
  ├── 领取奖励 (Redeem)
  │     │
  │     └── MintTo (按质押时长铸造奖励代币)
  │
  └── 解质押 (Unstake)
        │
        ├── 1. 结算未领取奖励 (MintTo)
        ├── 2. ThawDelegatedAccount (解冻 NFT)
        ├── 3. Revoke (撤销委托)
        └── 4. 关闭 UserStakeInfo 账户
```

<a name="contract"></a>
## 智能合约 | Smart Contract

### 指令 | Instructions

| 指令 | 描述 | 权限 |
|------|------|------|
| `init_stake_config` | 初始化全局质押配置（集合、奖励参数） | 管理员 |
| `stake` | 质押 NFT：授权委托 → 冻结代币账户 | NFT 持有者 |
| `redeem` | 领取奖励：按质押时长铸造 SPL 代币 | NFT 持有者 |
| `unstake` | 解质押：解冻 → 撤销委托 → 关闭状态账户 | NFT 持有者 |

### 核心设计 | Design

- **非托管质押 Non-custodial**: 使用 `FreezeDelegatedAccount` 冻结 NFT 代币账户，NFT 始终留在用户钱包
- **集合限定 Collection-gated**: 仅允许来自指定 Collection 的 NFT 参与质押
- **线性奖励 Time-based**: `reward_per_day * 质押时长(秒) / 86400`，使用 checked math 防止溢出
- **供应上限 Supply cap**: 全局 `reward_cap` 控制总供应量，超过后停止铸币
- **最短质押 Min. duration**: 可配置 `min_stake_duration`，提前解质押 forfeit 未领取奖励
- **多次领取 Multi-redeem**: 无需解质押即可多次领取累计奖励
- **事件 Events**: `StakeEvent` / `RedeemEvent` / `UnstakeEvent` 供前端和索引器监听
- **PDA 种子 Seeds**:
  - `config` — 全局配置账户 Global config
  - `authority` — 冻结/解冻授权 Freeze/thaw authority
  - `mint` — 奖励代币铸造 Reward mint authority
  - `[user, nft_mint]` — 用户质押状态 User stake state

### 账户结构 | Account Structure

```rust
pub struct StakeConfig {
    pub authority: Pubkey,          // 管理员
    pub collection_mint: Pubkey,    // 允许的 NFT Collection
    pub reward_mint: Pubkey,        // 奖励代币 Mint
    pub reward_per_day: u64,        // 每日奖励数量
    pub reward_cap: u64,            // 总奖励上限
    pub total_reward_minted: u64,   // 已铸造量
    pub min_stake_duration: i64,    // 最短质押秒数
    pub bump: u8,
}

pub struct UserStakeInfo {
    pub stake_start_time: i64,
    pub last_stake_redeem: i64,
    pub user_pubkey: Pubkey,
    pub stake_state: StakeState,    // Staked | Unstaked
    pub is_initialized: bool,
}
```

**注意**: 合约使用了 `init-if-needed` 特性（Anchor 0.30.1 实验性功能），需在 `programs/*/Cargo.toml` 中显式启用：

```toml
anchor-lang = { version="0.30.1", features = ["init-if-needed"] }
```

`Anchor.toml` 中对应需要启用：

```toml
[features]
resolution = true
seeds = true
```

<a name="quickstart"></a>
## 快速开始 | Quick Start

### 前置条件 | Prerequisites

- [Rust](https://rustup.rs/) 1.75+
- [Solana CLI](https://docs.solanalabs.com/cli/install) 1.18+
- [Anchor CLI](https://www.anchor-lang.com/docs/installation) 0.30.1
- [SPL Token CLI](https://spl.solana.com/token) (用于创建奖励代币)
- Node.js 18+

### 安装与运行 | Setup

```bash
# 克隆仓库 Clone
git clone https://github.com/your-org/anchor-nft-staking
cd anchor-nft-staking

# 安装依赖（根目录：合约测试依赖；app/：前端依赖）
# Install deps (root: contract tests; app/: frontend)
npm install
cd app && npm install && cd ..

# 查看 Program ID
anchor keys list

# 构建合约（生成 IDL 类型供前端使用）
# Build contract (generates IDL types for frontend)
anchor build

# 如果 `anchor keys list` 输出的 Program ID 与 lib.rs 中 `declare_id!()` 不一致，
# 需更新 `Anchor.toml`、`declare_id!()`、以及前端的 `NEXT_PUBLIC_PROGRAM_ID`。

# 启动本地验证器（**保持此终端运行**，新开终端执行后续步骤）
# Start local validator (**keep this terminal open**, use a new one for next steps)
solana-test-validator

# 新终端：设置 CLI 连接本地网络
solana config set --url http://localhost:8899

# 新终端：给默认钱包空投 SOL
solana airdrop 10

# 新终端：部署合约到本地验证器
anchor deploy

# 新终端：运行测试
npm test
```

### 环境变量 | Environment Variables

复制 `app/.env.example` 到 `app/.env.local` 并填入配置：

```bash
cp app/.env.example app/.env.local
```

| 变量 Variable | 必填 Required | 说明 Description |
|------|------|------|
| `NEXT_PUBLIC_COLLECTION_MINT` | 是 Yes | NFT Collection 地址，用于过滤可质押的 NFT |
| `NEXT_PUBLIC_PROGRAM_ID` | 否 No | 合约 Program ID（默认 `GzRHyTv...`） |
| `NEXT_PUBLIC_EXPLORER_URL` | 否 No | 区块链浏览器 URL（默认 `https://solscan.io`） |
| `NEXTAUTH_SECRET` | 是 Yes | `openssl rand -base64 32` 生成 |
| `NEXTAUTH_URL` | 是 Yes | `http://localhost:3000`（开发）/ 生产域名 |

### 启动前端 | Start Frontend

```bash
cd app
npm run dev
```

<a name="postdeploy"></a>
## 部署后初始化 | Post-Deploy Setup

### 1. 创建奖励代币 | Create Reward Mint

在调用 `init_stake_config` 之前，需要先创建奖励代币（SPL Mint）：

```bash
# 创建奖励代币 Mint（9 位小数）
spl-token create-token --decimals 9

# 输出示例: Creating token 8mHpcEfqvCkCqDPYo1V1fqXmH8Vv8vBfKmhK6wmq8qP
# 将输出的 Mint 地址记录下来，用于下一步的配置
```

### 2. 初始化质押配置 | Init Stake Config

合约部署后，需要通过 `init_stake_config` 指令初始化全局配置。可用以下方式调用：

<details>
<summary><b>方式一：通过测试脚本（推荐）</b></summary>

参考 `tests/test.ts` 中 `before()` 的实现：

```typescript
import * as anchor from "@coral-xyz/anchor";
import { PublicKey } from "@solana/web3.js";

const program = anchor.workspace.AnchorNftStaking;
const wallet = anchor.workspace.AnchorNftStaking.provider.wallet;

// --- 替换为实际值 ---
const COLLECTION_MINT = new PublicKey("EPjFWdd5Aufq...");
const REWARD_MINT     = new PublicKey("8mHpcEfqvC...");

// reward_mint 的小数位数（9 = SOL, 2 = USDC）
const DECIMALS = 9;

const [configPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("config")], program.programId
);

await program.methods
  .initStakeConfig(
    new anchor.BN(10 * 10 ** DECIMALS),       // reward_per_day: 10 代币/天
    new anchor.BN(1_000_000 * 10 ** DECIMALS), // reward_cap: 100 万
    new anchor.BN(0)                            // min_stake_duration: 0 = 不限
  )
  .accounts({
    authority: wallet.payer.publicKey,
    collectionMint: COLLECTION_MINT,
    rewardMint: REWARD_MINT,
    config: configPda,
    systemProgram: anchor.web3.SystemProgram.programId,
  })
  .rpc();
```
</details>

参数说明：

| 参数 | 示例 | 说明 |
|------|------|------|
| `collection_mint` | `EPjFWdd5Aufq...` | 允许质押的 NFT Collection Mint |
| `reward_mint` | `8mHpcEfqvC...` | 奖励代币 Mint 地址 |
| `reward_per_day` | `10 * 10^9` | 每日奖励数量（需乘以 decimals：如 9 位小数则 10 代币 = `10*10^9`） |
| `reward_cap` | `1_000_000 * 10^9` | 总供应上限（同上需考虑 decimals） |
| `min_stake_duration` | `0` | 最短质押秒数（设 0 为无限制） |

<a name="testing"></a>
## 测试 | Testing

```bash
# 集成测试（需要本地验证器） Integration tests (requires local validator)
npm test

# 单元测试（奖励计算） Unit tests (reward calculation)
npm run test:unit
```

集成测试覆盖质押 → 赎回 → 解质押的完整路径。单元测试覆盖奖励计算逻辑。

<a name="events"></a>
## 事件 | Events

合约在执行关键操作时发射事件，便于前端和索引器监听：

| 事件 Event | 字段 Fields | 触发时机 Trigger |
|------|------|----------|
| `StakeEvent` | `user, mint, token_account, timestamp` | 质押成功 On stake |
| `RedeemEvent` | `user, amount, timestamp` | 领取奖励 On redeem |
| `UnstakeEvent` | `user, mint, timestamp` | 解质押成功 On unstake |

<a name="api-routes"></a>
## API Routes | API 路由

| 路由 | 方法 | 描述 |
|------|------|------|
| `/api/auth/[...nextauth]` | GET/POST | NextAuth 认证（Solana 钱包签名） |
| `/api/examples/protected` | GET | 受保护内容示例（需认证） |

<a name="faq"></a>
## 常见问题 | Troubleshooting

| 问题 Problem | 解决方法 Solution |
|------|----------|
| `anchor build` 失败 | 确认 Rust ≥ 1.75，Solana CLI ≥ 1.18，Anchor 0.30.1 |
| `npm test` 找不到 ts-mocha | 确认已在根目录执行 `npm install` |
| 前端显示 "Program not available" | 确认已执行 `anchor build` 生成 IDL 类型 |
| 质押交易失败 "NotInCollection" | 检查 `NEXT_PUBLIC_COLLECTION_MINT` 是否与合约 `init_stake_config` 的 `collection_mint` 一致 |
| 钱包连接后页面白屏 | 确认 `app/` 目录也执行了 `npm install` |
| `NEXTAUTH_URL` 未设置 | NextAuth 在开发环境需要显式设置此变量 |
| 找不到奖励代币账户 | 确认 `reward_mint` 已创建（`spl-token create-token`）且用户持有相关 ATA |

<a name="evolution"></a>
## 架构演进 | Architecture Evolution

参见 [docs/ARCHITECTURE_EVOLUTION.md](docs/ARCHITECTURE_EVOLUTION.md) 了解 6 轮代码优化中 52 个问题的修复记录。

<a name="license"></a>
## 许可证 | License

MIT

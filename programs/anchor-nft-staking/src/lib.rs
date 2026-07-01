use anchor_lang::prelude::*;
use anchor_spl::{
    associated_token::AssociatedToken,
    metadata::{MasterEditionAccount, Metadata, MetadataAccount},
    token::{Mint, Token, TokenAccount},
};

declare_id!("GzRHyTvHSCUtV3bG428B1xkig2X4grAddVRzK3BRpuhG");

#[program]
pub mod anchor_nft_staking {
    use anchor_lang::solana_program::program::invoke_signed;
    use anchor_spl::metadata::mpl_token_metadata::instructions::{
        FreezeDelegatedAccount, ThawDelegatedAccount,
    };
    use anchor_spl::token::Revoke;
    use anchor_spl::token::{self, Approve, MintTo};

    use super::*;

    const SECONDS_PER_DAY: i64 = 86400;

    pub fn stake(ctx: Context<Stake>) -> Result<()> {
        require!(
            ctx.accounts.stake_state.stake_state == StakeState::Unstaked,
            StakeError::AlreadyStaked
        );

        let collection = ctx
            .accounts
            .nft_metadata
            .collection
            .as_ref()
            .ok_or(StakeError::NotInCollection)?;
        require!(
            collection.key == ctx.accounts.config.collection_mint,
            StakeError::NotInCollection
        );
        require!(collection.verified, StakeError::NotInCollection);

        let clock = Clock::get()?;

        msg!("Approving delegate");

        let cpi_approve_program = ctx.accounts.token_program.to_account_info();
        let cpi_approve_accounts = Approve {
            to: ctx.accounts.nft_token_account.to_account_info(),
            delegate: ctx.accounts.program_authority.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };

        let cpi_approve_ctx = CpiContext::new(cpi_approve_program, cpi_approve_accounts);
        token::approve(cpi_approve_ctx, 1)?;

        msg!("Freezing token account");
        let authority_bump = ctx.bumps.program_authority;

        let delegated_account = FreezeDelegatedAccount {
            delegate: ctx.accounts.program_authority.key(),
            token_account: ctx.accounts.nft_token_account.key(),
            edition: ctx.accounts.nft_edition.key(),
            mint: ctx.accounts.nft_mint.key(),
            token_program: ctx.accounts.token_program.key(),
        };
        invoke_signed(
            &delegated_account.instruction(),
            &[
                ctx.accounts.program_authority.to_account_info(),
                ctx.accounts.nft_token_account.to_account_info(),
                ctx.accounts.nft_edition.to_account_info(),
                ctx.accounts.nft_mint.to_account_info(),
                ctx.accounts.metadata_program.to_account_info(),
            ],
            &[&[b"authority", &[authority_bump]]],
        )?;

        ctx.accounts.stake_state.user_pubkey = ctx.accounts.user.key();
        ctx.accounts.stake_state.stake_state = StakeState::Staked;
        ctx.accounts.stake_state.stake_start_time = clock.unix_timestamp;
        ctx.accounts.stake_state.last_stake_redeem = clock.unix_timestamp;
        ctx.accounts.stake_state.is_initialized = true;

        emit!(StakeEvent {
            user: ctx.accounts.user.key(),
            mint: ctx.accounts.nft_mint.key(),
            token_account: ctx.accounts.nft_token_account.key(),
            timestamp: clock.unix_timestamp,
        });

        msg!("Staking");
        Ok(())
    }

    pub fn redeem(ctx: Context<Redeem>) -> Result<()> {
        require!(
            ctx.accounts.stake_state.is_initialized,
            StakeError::UninitializedAccount
        );

        require!(
            ctx.accounts.stake_state.stake_state == StakeState::Staked,
            StakeError::InvalidStakeState
        );

        let clock = Clock::get()?;

        let duration = clock
            .unix_timestamp
            .checked_sub(ctx.accounts.stake_state.last_stake_redeem)
            .ok_or(StakeError::MathOverflow)?;

        if duration <= 0 {
            msg!("No eligible rewards");
            return Ok(());
        }

        let redeem_amount = ctx
            .accounts
            .config
            .reward_per_day
            .checked_mul(duration as u64)
            .ok_or(StakeError::MathOverflow)?
            .checked_div(SECONDS_PER_DAY)
            .ok_or(StakeError::MathOverflow)?;

        if redeem_amount == 0 {
            msg!("Reward amount too small");
            return Ok(());
        }

        msg!("Eligible redeem amount: {}", redeem_amount);

        let new_total = ctx
            .accounts
            .config
            .total_reward_minted
            .checked_add(redeem_amount)
            .ok_or(StakeError::MathOverflow)?;
        require!(
            new_total <= ctx.accounts.config.reward_cap,
            StakeError::RewardCapExceeded
        );

        msg!("Minting staking rewards");
        token::mint_to(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                MintTo {
                    mint: ctx.accounts.stake_mint.to_account_info(),
                    to: ctx.accounts.user_stake_ata.to_account_info(),
                    authority: ctx.accounts.stake_authority.to_account_info(),
                },
                &[&[b"mint".as_ref(), &[ctx.bumps.stake_authority]]],
            ),
            redeem_amount,
        )?;

        ctx.accounts.config.total_reward_minted = new_total;
        ctx.accounts.stake_state.last_stake_redeem = clock.unix_timestamp;

        emit!(RedeemEvent {
            user: ctx.accounts.user.key(),
            amount: redeem_amount,
            timestamp: clock.unix_timestamp,
        });

        msg!("Updated last stake redeem time: {:?}", clock.unix_timestamp);
        Ok(())
    }

    pub fn unstake(ctx: Context<Unstake>) -> Result<()> {
        require!(
            ctx.accounts.stake_state.is_initialized,
            StakeError::UninitializedAccount
        );

        require!(
            ctx.accounts.stake_state.stake_state == StakeState::Staked,
            StakeError::InvalidStakeState
        );

        let clock = Clock::get()?;

        let stake_duration = clock
            .unix_timestamp
            .checked_sub(ctx.accounts.stake_state.stake_start_time)
            .ok_or(StakeError::MathOverflow)?;

        if stake_duration >= ctx.accounts.config.min_stake_duration {
            let duration = clock
                .unix_timestamp
                .checked_sub(ctx.accounts.stake_state.last_stake_redeem)
                .ok_or(StakeError::MathOverflow)?;

            if duration > 0 {
                let redeem_amount = ctx
                    .accounts
                    .config
                    .reward_per_day
                    .checked_mul(duration as u64)
                    .ok_or(StakeError::MathOverflow)?
                    .checked_div(SECONDS_PER_DAY)
                    .ok_or(StakeError::MathOverflow)?;

                if redeem_amount > 0 {
                    let new_total = ctx
                        .accounts
                        .config
                        .total_reward_minted
                        .checked_add(redeem_amount)
                        .ok_or(StakeError::MathOverflow)?;
                    require!(
                        new_total <= ctx.accounts.config.reward_cap,
                        StakeError::RewardCapExceeded
                    );

                    token::mint_to(
                        CpiContext::new_with_signer(
                            ctx.accounts.token_program.to_account_info(),
                            MintTo {
                                mint: ctx.accounts.stake_mint.to_account_info(),
                                to: ctx.accounts.user_stake_ata.to_account_info(),
                                authority: ctx.accounts.stake_authority.to_account_info(),
                            },
                            &[&[
                                b"mint".as_ref(),
                                &[ctx.bumps.stake_authority],
                            ]],
                        ),
                        redeem_amount,
                    )?;

                    ctx.accounts.config.total_reward_minted = new_total;
                }
            }
        } else {
            msg!(
                "Early unstake: stake duration {} < min duration {}. Rewards forfeited.",
                stake_duration,
                ctx.accounts.config.min_stake_duration
            );
        }

        msg!("Thawing token account");
        let authority_bump = ctx.bumps.program_authority;

        let delegated_account = ThawDelegatedAccount {
            delegate: ctx.accounts.program_authority.key(),
            token_account: ctx.accounts.nft_token_account.key(),
            edition: ctx.accounts.nft_edition.key(),
            mint: ctx.accounts.nft_mint.key(),
            token_program: ctx.accounts.token_program.key(),
        };
        invoke_signed(
            &delegated_account.instruction(),
            &[
                ctx.accounts.program_authority.to_account_info(),
                ctx.accounts.nft_token_account.to_account_info(),
                ctx.accounts.nft_edition.to_account_info(),
                ctx.accounts.nft_mint.to_account_info(),
                ctx.accounts.metadata_program.to_account_info(),
            ],
            &[&[b"authority", &[authority_bump]]],
        )?;

        msg!("Revoking delegate");

        let cpi_revoke_program = ctx.accounts.token_program.to_account_info();
        let cpi_revoke_accounts = Revoke {
            source: ctx.accounts.nft_token_account.to_account_info(),
            authority: ctx.accounts.user.to_account_info(),
        };

        let cpi_revoke_ctx = CpiContext::new(cpi_revoke_program, cpi_revoke_accounts);
        token::revoke(cpi_revoke_ctx)?;

        emit!(UnstakeEvent {
            user: ctx.accounts.user.key(),
            mint: ctx.accounts.nft_mint.key(),
            timestamp: clock.unix_timestamp,
        });

        msg!("Unstaked");
        Ok(())
    }

    pub fn init_stake_config(
        ctx: Context<InitStakeConfig>,
        reward_per_day: u64,
        reward_cap: u64,
        min_stake_duration: i64,
    ) -> Result<()> {
        ctx.accounts.config.authority = ctx.accounts.authority.key();
        ctx.accounts.config.collection_mint = ctx.accounts.collection_mint.key();
        ctx.accounts.config.reward_mint = ctx.accounts.reward_mint.key();
        ctx.accounts.config.reward_per_day = reward_per_day;
        ctx.accounts.config.reward_cap = reward_cap;
        ctx.accounts.config.total_reward_minted = 0;
        ctx.accounts.config.min_stake_duration = min_stake_duration;
        ctx.accounts.config.bump = ctx.bumps.config;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct InitStakeConfig<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    pub collection_mint: Account<'info, Mint>,
    pub reward_mint: Account<'info, Mint>,
    #[account(
        init,
        payer = authority,
        space = std::mem::size_of::<StakeConfig>() + 8,
        seeds = [b"config"],
        bump,
    )]
    pub config: Account<'info, StakeConfig>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Stake<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    #[account(
        mut,
        associated_token::mint = nft_mint,
        associated_token::authority = user
    )]
    pub nft_token_account: Account<'info, TokenAccount>,
    pub nft_mint: Account<'info, Mint>,

    /// CHECK: Manual validation
    pub nft_edition: Account<'info, MasterEditionAccount>,

    pub nft_metadata: Account<'info, MetadataAccount>,

    #[account(
        init_if_needed,
        payer = user,
        space = std::mem::size_of::<UserStakeInfo>() + 8,
        seeds = [user.key().as_ref(), nft_mint.key().as_ref()],
        bump
    )]
    pub stake_state: Account<'info, UserStakeInfo>,

    #[account(
        seeds = [b"config"],
        bump,
    )]
    pub config: Account<'info, StakeConfig>,

    /// CHECK: Manual validation
    #[account(mut, seeds = [b"authority"], bump)]
    pub program_authority: UncheckedAccount<'info>,
    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
    pub metadata_program: Program<'info, Metadata>,
}

#[derive(Accounts)]
pub struct Redeem<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(
        mut,
        token::authority = user,
        token::mint = nft_mint,
    )]
    pub nft_token_account: Account<'info, TokenAccount>,
    pub nft_mint: Account<'info, Mint>,
    #[account(
        mut,
        seeds = [user.key().as_ref(), nft_mint.key().as_ref()],
        bump,
        constraint = *user.key == stake_state.user_pubkey,
    )]
    pub stake_state: Account<'info, UserStakeInfo>,
    #[account(
        mut,
        seeds = [b"config"],
        bump,
    )]
    pub config: Account<'info, StakeConfig>,
    #[account(mut)]
    pub stake_mint: Account<'info, Mint>,
    /// CHECK: manual check
    #[account(seeds = [b"mint"], bump)]
    pub stake_authority: UncheckedAccount<'info>,
    #[account(
        init_if_needed,
        payer = user,
        associated_token::mint = stake_mint,
        associated_token::authority = user
    )]
    pub user_stake_ata: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
}

#[derive(Accounts)]
pub struct Unstake<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(
        mut,
        token::authority = user,
        token::mint = nft_mint,
    )]
    pub nft_token_account: Account<'info, TokenAccount>,
    pub nft_mint: Account<'info, Mint>,
    /// CHECK: Manual validation
    pub nft_edition: Account<'info, MasterEditionAccount>,
    #[account(
        mut,
        seeds = [user.key().as_ref(), nft_mint.key().as_ref()],
        bump,
        constraint = *user.key == stake_state.user_pubkey,
        close = user,
    )]
    pub stake_state: Account<'info, UserStakeInfo>,
    #[account(
        mut,
        seeds = [b"config"],
        bump,
    )]
    pub config: Account<'info, StakeConfig>,
    /// CHECK: manual check
    #[account(mut, seeds = [b"authority"], bump)]
    pub program_authority: UncheckedAccount<'info>,
    #[account(mut)]
    pub stake_mint: Account<'info, Mint>,
    /// CHECK: manual check
    #[account(seeds = [b"mint"], bump)]
    pub stake_authority: UncheckedAccount<'info>,
    #[account(
        init_if_needed,
        payer = user,
        associated_token::mint = stake_mint,
        associated_token::authority = user
    )]
    pub user_stake_ata: Account<'info, TokenAccount>,
    pub token_program: Program<'info, Token>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
    pub rent: Sysvar<'info, Rent>,
    pub metadata_program: Program<'info, Metadata>,
}

#[account]
pub struct UserStakeInfo {
    pub stake_start_time: i64,
    pub last_stake_redeem: i64,
    pub user_pubkey: Pubkey,
    pub stake_state: StakeState,
    pub is_initialized: bool,
}

#[account]
pub struct StakeConfig {
    pub authority: Pubkey,
    pub collection_mint: Pubkey,
    pub reward_mint: Pubkey,
    pub reward_per_day: u64,
    pub reward_cap: u64,
    pub total_reward_minted: u64,
    pub min_stake_duration: i64,
    pub bump: u8,
}

#[derive(Debug, PartialEq, AnchorDeserialize, AnchorSerialize, Clone)]
pub enum StakeState {
    Unstaked,
    Staked,
}

#[event]
pub struct StakeEvent {
    pub user: Pubkey,
    pub mint: Pubkey,
    pub token_account: Pubkey,
    pub timestamp: i64,
}

#[event]
pub struct RedeemEvent {
    pub user: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct UnstakeEvent {
    pub user: Pubkey,
    pub mint: Pubkey,
    pub timestamp: i64,
}

#[error_code]
pub enum StakeError {
    #[msg("NFT already staked")]
    AlreadyStaked,
    #[msg("State account is uninitialized")]
    UninitializedAccount,
    #[msg("Stake state is invalid")]
    InvalidStakeState,
    #[msg("NFT is not in the allowed collection")]
    NotInCollection,
    #[msg("Math overflow")]
    MathOverflow,
    #[msg("Reward cap exceeded")]
    RewardCapExceeded,
}

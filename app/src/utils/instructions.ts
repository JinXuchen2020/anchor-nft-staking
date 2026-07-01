import { PublicKey } from "@solana/web3.js"
import { getProgramPdaAddresses } from "./accounts"
import { Program } from "@coral-xyz/anchor"
import { AnchorNftStaking } from "./anchor_nft_staking"

export const createStakeIx = async (
  program: Program<AnchorNftStaking>,
  staker: PublicKey,
  nftMint: PublicKey,
  masterEdition: PublicKey
) => {
  const { userNftAccount } = await getProgramPdaAddresses(
    program,
    staker,
    nftMint
  )

  const ix = await program.methods
    .stake()
    .accounts({
      nftEdition: masterEdition,
      nftMint: nftMint,
    })
    .instruction()

  return ix
}

export const createRedeemIx = async (
  program: Program<AnchorNftStaking>,
  nftMint: PublicKey,
  stakeMint: PublicKey
) => {
  const ix = await program.methods
    .redeem()
    .accounts({
      nftTokenAccount: nftMint,
      stakeMint: stakeMint,
    })
    .instruction()

  return ix
}

export const createUnstakeIx = async (
  program: Program<AnchorNftStaking>,
  staker: PublicKey,
  nftMint: PublicKey,
  masterEdition: PublicKey,
  stakeMint: PublicKey
) => {
  const { userNftAccount } = await getProgramPdaAddresses(
    program,
    staker,
    nftMint
  )

  const ix = await program.methods
    .unstake()
    .accounts({
      nftTokenAccount: userNftAccount,
      nftEdition: masterEdition,
      nftMint: nftMint,
      stakeMint: stakeMint,
    })
    .instruction()

  return ix
}

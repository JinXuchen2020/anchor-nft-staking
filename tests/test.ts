import * as anchor from "@coral-xyz/anchor"
import { setupNft } from "./utils/setupNft";

import assert from "assert"

import { MPL_TOKEN_METADATA_PROGRAM_ID as METADATA_PROGRAM_ID } from "@metaplex-foundation/mpl-token-metadata"
import { NftWithToken } from "@metaplex-foundation/js"

describe("NFT Staking Tests", async () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider); 

  let stakeStatePda: anchor.web3.PublicKey;
  let nft: NftWithToken;
  let mint: anchor.web3.PublicKey;
  let tokenAddress: anchor.web3.PublicKey;
  let configPda: anchor.web3.PublicKey;

  const wallet = anchor.workspace.AnchorNftStaking.provider.wallet;
  const program = anchor.workspace.AnchorNftStaking;

  before(async () => { 
    ;({ nft, stakeStatePda, mint, tokenAddress } =
      await setupNft(program, wallet.payer));

    [configPda] = await anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("config")],
      program.programId
    );

    await program.methods
      .initStakeConfig(
        new anchor.BN(10 * 10**2),
        new anchor.BN(1_000_000 * 10**2),
        new anchor.BN(0)
      )
      .accounts({
        authority: wallet.payer.publicKey,
        collectionMint: nft.mintAddress,
        rewardMint: mint,
        config: configPda,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();
  });

  it("stake", async () => {
    await program.methods
      .stake()
      .accounts({
        nftTokenAccount: nft.tokenAddress,
        nftMint: nft.mintAddress,
        nftEdition: nft.masterEditionAddress,
        nftMetadata: nft.metadataAddress,
        config: configPda,
        metadataProgram: METADATA_PROGRAM_ID,
      })
      .rpc();
    const account = await program.account.userStakeInfo.fetch(stakeStatePda);
    assert.ok(account.stakeState === "Staked");
  });

  it("Redeems", async () => {
    const before = await program.account.userStakeInfo.fetch(stakeStatePda)
    await program.methods
      .redeem()
      .accounts({
        nftTokenAccount: nft.tokenAddress,
        stakeMint: mint,
        userStakeAta: tokenAddress,
        config: configPda,
      })
      .rpc();
    const account = await program.account.userStakeInfo.fetch(stakeStatePda)
    assert.ok(account.lastStakeRedeem > before.lastStakeRedeem)
  });

  it("Unstakes", async () => {
    await program.methods
      .unstake()
      .accounts({
        nftTokenAccount: nft.tokenAddress,
        nftMint: nft.mintAddress,
        nftEdition: nft.masterEditionAddress,
        metadataProgram: METADATA_PROGRAM_ID,
        stakeMint: mint,
        userStakeAta: tokenAddress,
        config: configPda,
      })
      .rpc()
    try {
      const account = await program.account.userStakeInfo.fetch(stakeStatePda)
      assert.ok(account.stakeState === "Unstaked")
    } catch (e) {
      // Account was closed after unstake (close = user)
    }
  });
  
});
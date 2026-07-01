import { useAnchorWallet, useConnection } from "@solana/wallet-adapter-react"
import {
  HeaderContainer,
  HeaderInfo,
  HeaderInfoContainer,
  HeaderTitle,
  HomeContainer,
  ImageButton,
  ImageCard,
  Vault,
  VaultContainer,
  VaultItems,
  VaultTitle,
} from "@/styles/home"
import { useEffect, useMemo, useState } from "react"
import { PublicKey, Transaction } from "@solana/web3.js"
import { getAssociatedTokenAddress } from "@solana/spl-token"
import {
  getAllNftsOwnedByUser,
  getAllUserStakeInfo,
} from "@/utils/accounts"
import {
  createRedeemIx,
  createStakeIx,
  createUnstakeIx,
} from "@/utils/instructions"
import { signAndSendTx } from "@/utils/transactions"
import { IdlAccounts, ProgramAccount } from "@coral-xyz/anchor"
import Image from "next/image"
import { AnchorNftStaking } from "@/utils/anchor_nft_staking"
import { Metaplex, Nft, NftWithToken, Sft, SftWithToken } from "@metaplex-foundation/js"
import { useWorkspace } from "@/context/anchor"
import { notify } from "@/utils/notifications"

type UserStakeInfoStruct = IdlAccounts<AnchorNftStaking>["userStakeInfo"]
interface UserStakeInfoType {
  pdaInfo: ProgramAccount<UserStakeInfoStruct>
  tokenInfo: Sft | SftWithToken | Nft | NftWithToken
}

export const StakeMarket = () => {
  const [mintsInWallet, setMintsInWallet] = useState<
    (Sft | SftWithToken | Nft | NftWithToken)[]
  >([])
  const [allUserStakeInfo, setAllUserStakeInfo] = useState<
    UserStakeInfoType[] | null
  >(null)
  const { connection } = useConnection()
  const wallet = useAnchorWallet()

  const workspace = useWorkspace();
  const metaplex = useMemo(() => new Metaplex(connection), [connection]);
  const getStakeMint = async (): Promise<PublicKey> => {
    if (!workspace.program) throw new Error("Program not available")
    const [configPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("config")],
      workspace.program.programId
    )
    const config = await workspace.program.account.stakeConfig.fetch(configPda)
    return config.rewardMint
  }

  useEffect(() => {
    if (wallet) {
      ;(async () => {
        if (!workspace.program) return;
        const allUserStakeInfo = await getAllUserStakeInfo(
          workspace.program,
          wallet.publicKey
        )

        setAllUserStakeInfo(allUserStakeInfo)
        const eligibleMints = await getAllNftsOwnedByUser(
          workspace.program.provider.connection,
          wallet.publicKey
        )
        setMintsInWallet(eligibleMints)
      })()
    }
  }, [wallet])

  // Allow user to select a mint and stake

  const handleStake = async (mint: PublicKey) => {
    try {
      if (wallet && workspace.program && mint) {
        const nftInfo = await metaplex.nfts().findByMint({ mintAddress: mint })
        const stakeIx = await createStakeIx(
          workspace.program,
          wallet.publicKey,
          mint,
          nftInfo.masterEditionAddress
        )

        const tx = new Transaction()
        tx.add(stakeIx)
        const txSig = await signAndSendTx(connection, tx, wallet)
        if (process.env.NODE_ENV !== 'production') {
          const explorerUrl = process.env.NEXT_PUBLIC_EXPLORER_URL || "https://solscan.io"
          console.log(`${explorerUrl}/tx/${txSig}`)
        }
        const allUserStakeInfo = await getAllUserStakeInfo(
          workspace.program,
          wallet.publicKey
        )

        setAllUserStakeInfo(allUserStakeInfo)
        const eligibleMint = await getAllNftsOwnedByUser(
          workspace.program.provider.connection,
          wallet.publicKey
        )
        setMintsInWallet(eligibleMint)
      }
    } catch (error) {
      notify({ type: "error", message: "Stake failed", description: String(error) })
      console.error("Stake error:", error)
    }
  }
  const handleRedeem = async (mint: PublicKey) => {
    try {
      if (wallet && workspace.program && mint) {
        const [stakeMint, nftTokenAccount] = await Promise.all([
          getStakeMint(),
          getAssociatedTokenAddress(mint, wallet.publicKey),
        ])
        const redeemIx = await createRedeemIx(workspace.program, nftTokenAccount, stakeMint)

        const tx = new Transaction()
        tx.add(redeemIx)
        const txSig = await signAndSendTx(connection, tx, wallet)
        if (process.env.NODE_ENV !== 'production') {
          const explorerUrl = process.env.NEXT_PUBLIC_EXPLORER_URL || "https://solscan.io"
          console.log(`${explorerUrl}/tx/${txSig}`)
        }
      }
    } catch (error) {
      notify({ type: "error", message: "Redeem failed", description: String(error) })
      console.error("Redeem error:", error)
    }
  }
  const handleUnstake = async (mint: PublicKey) => {
    try {
      if (wallet && workspace.program && mint) {
        const [nftInfo, stakeMint] = await Promise.all([
          metaplex.nfts().findByMint({ mintAddress: mint }),
          getStakeMint(),
        ])
        const unstakeIx = await createUnstakeIx(
          workspace.program,
          wallet.publicKey,
          mint,
          nftInfo.masterEditionAddress,
          stakeMint
        )

        const tx = new Transaction()
        tx.add(unstakeIx)
        const txSig = await signAndSendTx(connection, tx, wallet)
        if (process.env.NODE_ENV !== 'production') {
          const explorerUrl = process.env.NEXT_PUBLIC_EXPLORER_URL || "https://solscan.io"
          console.log(`${explorerUrl}/tx/${txSig}`)
        }
        const allUserStakeInfo = await getAllUserStakeInfo(
          workspace.program,
          wallet.publicKey
        )
        setAllUserStakeInfo(allUserStakeInfo)
        const eligibleMint = await getAllNftsOwnedByUser(
          workspace.program.provider.connection,
          wallet.publicKey
        )
        setMintsInWallet(eligibleMint)
      }
    } catch (error) {
      notify({ type: "error", message: "Unstake failed", description: String(error) })
      console.error("Unstake error:", error)
    }
  }

  return (
    <HomeContainer>
      <HeaderContainer>
        <HeaderInfoContainer>
          <HeaderTitle>NFT Staking Protocol</HeaderTitle>
        </HeaderInfoContainer>
      </HeaderContainer>
      <VaultContainer>
        <Vault>
          <VaultTitle>Wallet</VaultTitle>
          <VaultItems>
            {mintsInWallet &&
              mintsInWallet.map((mintInfo, key) => (
                <ImageCard key={key}>
                  <Image
                    src={mintInfo.json?.image || ""}
                    alt={mintInfo.name}
                    width={240}
                    height={240}
                  />
                  <ImageButton
                    onClick={() => handleStake(mintInfo.mint.address)}
                  >
                    Stake
                  </ImageButton>
                </ImageCard>
              ))}
          </VaultItems>
        </Vault>
        <Vault>
          <VaultTitle>Vault</VaultTitle>
          <VaultItems>
            {allUserStakeInfo &&
              allUserStakeInfo.map(
                (userStakeInfo, key) =>
                  Object.keys(
                    userStakeInfo.pdaInfo.account.stakeState
                  ).includes("staked") && (
                    <ImageCard key={key}>
                      <Image
                        src={userStakeInfo.tokenInfo.json?.image || ""}
                        alt={userStakeInfo.tokenInfo.name}
                        width={240}
                        height={240}
                      />
                      <ImageButton
                        onClick={() =>
                          handleUnstake(userStakeInfo.tokenInfo.mint.address)
                        }
                      >
                        Unstake
                      </ImageButton>
                      <ImageButton
                        onClick={() =>
                          handleRedeem(userStakeInfo.tokenInfo.mint.address)
                        }
                      >
                        Redeem
                      </ImageButton>
                    </ImageCard>
                  )
              )}
          </VaultItems>
        </Vault>
      </VaultContainer>
    </HomeContainer>
  )
}

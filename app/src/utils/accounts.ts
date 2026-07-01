import { Program } from "@coral-xyz/anchor"
import { AnchorNftStaking } from "./anchor_nft_staking"
import { Metadata, Metaplex, PublicKey } from "@metaplex-foundation/js"
import { getAssociatedTokenAddress } from "@solana/spl-token"
import { Connection } from "@solana/web3.js"

const metaplexCache = new WeakMap<Connection, Metaplex>()

function getMetaplex(connection: Connection): Metaplex {
  if (!metaplexCache.has(connection)) {
    metaplexCache.set(connection, new Metaplex(connection))
  }
  return metaplexCache.get(connection)!
}

export const getAllUserStakeInfo = async (
  program: Program<AnchorNftStaking>,
  userPubkey: PublicKey
) => {
  const filter = [
    {
      memcmp: {
        offset: 24,
        bytes: userPubkey.toBase58(),
      },
    },
  ]
  const res = await program.account.userStakeInfo.all(filter)
  return res.map((item) => {
    return { pdaInfo: item, tokenInfo: null }
  })
}

const COLLECTION_MINT = process.env.NEXT_PUBLIC_COLLECTION_MINT

export const getAllNftsOwnedByUser = async (
  connection: Connection,
  userPubkey: PublicKey
) => {
  const metaplex = getMetaplex(connection)
  const allNfts = await metaplex.nfts().findAllByOwner({ owner: userPubkey })
  const eligibleMints = allNfts.filter(
    (nft) => COLLECTION_MINT === nft.collection?.address.toString()
  )
  return eligibleMints
}

export const getProgramPdaAddresses = async (
  program: Program<AnchorNftStaking>,
  staker: PublicKey,
  mint: PublicKey
) => {
  const metaplex = getMetaplex(program.provider.connection)
  const { metadataAddress } = await metaplex
    .nfts()
    .findByMint({ mintAddress: mint })

  const nftTokenAccount = await getAssociatedTokenAddress(mint, staker)

  const [userStakeInfo] = PublicKey.findProgramAddressSync(
    [staker.toBuffer(), mint.toBuffer()],
    program.programId
  )

  return {
    metadataAddress,
    userNftAccount: nftTokenAccount,
    userStakeInfo,
  }
}

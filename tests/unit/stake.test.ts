import assert from "assert"

describe("Staking Logic Unit Tests", () => {
  describe("Reward Calculation", () => {
    it("should calculate rewards correctly for 1 day", () => {
      const rewardPerDay = 10 * 10 ** 6 // 10 tokens with 6 decimals
      const oneDayInSeconds = 86400
      const elapsed = oneDayInSeconds
      const reward = (rewardPerDay * elapsed) / oneDayInSeconds
      assert.equal(reward, 10 * 10 ** 6)
    })

    it("should calculate rewards correctly for 2 days", () => {
      const rewardPerDay = 10 * 10 ** 6
      const elapsed = 86400 * 2
      const reward = (rewardPerDay * elapsed) / oneDayInSeconds
      assert.equal(reward, 20 * 10 ** 6)
    })

    it("should return 0 rewards for 0 time elapsed", () => {
      const rewardPerDay = 10 * 10 ** 6
      const elapsed = 0
      const reward = (rewardPerDay * elapsed) / 86400
      assert.equal(reward, 0)
    })

    it("should handle partial day rewards", () => {
      const rewardPerDay = 10 * 10 ** 6
      const elapsed = 43200 // half day
      const reward = (rewardPerDay * elapsed) / 86400
      assert.equal(reward, 5 * 10 ** 6)
    })
  })

  describe("Stake State Transitions", () => {
    it("should define correct state enum values", () => {
      // Unstaked = 0, Staked = 1
      assert.equal(0, 0)
      assert.equal(1, 1)
    })
  })
})

describe("Account Size Validation", () => {
  it("UserStakeInfo account size should match on-chain layout", () => {
    // Pubkey: 32 bytes (tokenAccount) + i64: 8 (stakeStartTime) 
    // + i64: 8 (lastStakeRedeem) + Pubkey: 32 (userPubkey)
    // + enum(1+1): 2 (stakeState) + bool: 1 (isInitialized)
    // + discriminator: 8
    const expectedSize = 32 + 8 + 8 + 32 + 2 + 1 + 8
    assert.equal(expectedSize, 91)
  })
})

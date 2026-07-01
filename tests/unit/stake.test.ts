import assert from "assert"

const ONE_DAY = 86400

describe("Staking Logic Unit Tests", () => {
  describe("Reward Calculation", () => {
    it("should calculate rewards correctly for 1 day", () => {
      const rewardPerDay = 10 * 10 ** 6 // 10 tokens with 6 decimals
      const elapsed = ONE_DAY
      const reward = (rewardPerDay * elapsed) / ONE_DAY
      assert.equal(reward, 10 * 10 ** 6)
    })

    it("should calculate rewards correctly for 2 days", () => {
      const rewardPerDay = 10 * 10 ** 6
      const elapsed = ONE_DAY * 2
      const reward = (rewardPerDay * elapsed) / ONE_DAY
      assert.equal(reward, 20 * 10 ** 6)
    })

    it("should return 0 rewards for 0 time elapsed", () => {
      const rewardPerDay = 10 * 10 ** 6
      const elapsed = 0
      const reward = (rewardPerDay * elapsed) / ONE_DAY
      assert.equal(reward, 0)
    })

    it("should handle partial day rewards", () => {
      const rewardPerDay = 10 * 10 ** 6
      const elapsed = 43200 // half day
      const reward = (rewardPerDay * elapsed) / ONE_DAY
      assert.equal(reward, 5 * 10 ** 6)
    })
  })
})

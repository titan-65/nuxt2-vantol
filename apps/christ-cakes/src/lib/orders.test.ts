import { beforeEach, describe, expect, it } from "vite-plus/test";
import { advanceOrder, resetKitchenDemo } from "./orders";

describe("kitchen order transitions", () => {
  beforeEach(() => {
    resetKitchenDemo();
  });

  it("moves an order one step and stops at picked up", async () => {
    const baking = await advanceOrder("CC-1042");
    expect(baking.status).toBe("baking");

    const ready = await advanceOrder("CC-1042");
    expect(ready.status).toBe("ready");

    const pickedUp = await advanceOrder("CC-1042");
    expect(pickedUp.status).toBe("picked-up");

    await expect(advanceOrder("CC-1042")).rejects.toThrow("already complete");
  });

  it("rejects an unknown order without changing the board", async () => {
    await expect(advanceOrder("CC-0000")).rejects.toThrow("was not found");
  });
});

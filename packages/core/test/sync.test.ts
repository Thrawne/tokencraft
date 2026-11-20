import { describe, expect, it } from "vitest";
import { planSync } from "../src";

const at = (min: number) => new Date(Date.UTC(2026, 10, 20, 12, min)).toISOString();

describe("planSync", () => {
  it("uploads systems the account doesn't have, and downloads ones this browser doesn't", () => {
    const plan = planSync([{ id: "a", updatedAt: at(1) }], [{ id: "b", updatedAt: at(1) }]);
    expect(plan).toEqual({ upload: ["a"], download: ["b"], removeLocal: [], removeRemote: [] });
  });

  it("the newer edit wins either way; equal copies are left alone", () => {
    const plan = planSync(
      [
        { id: "a", updatedAt: at(5) },
        { id: "b", updatedAt: at(1) },
        { id: "c", updatedAt: at(3) },
      ],
      [
        { id: "a", updatedAt: at(2) },
        { id: "b", updatedAt: at(4) },
        { id: "c", updatedAt: at(3) },
      ],
    );
    expect(plan.upload).toEqual(["a"]);
    expect(plan.download).toEqual(["b"]);
  });

  it("a delete in another browser removes it here, unless it was edited here afterwards", () => {
    const plan = planSync(
      [
        { id: "a", updatedAt: at(1) },
        { id: "b", updatedAt: at(9) },
      ],
      [
        { id: "a", updatedAt: at(5), deletedAt: at(5) },
        { id: "b", updatedAt: at(5), deletedAt: at(5) },
      ],
    );
    expect(plan.removeLocal).toEqual(["a"]);
    expect(plan.upload).toEqual(["b"]);
  });

  it("a delete made here offline reaches the account, unless it was edited elsewhere afterwards", () => {
    const plan = planSync(
      [],
      [
        { id: "a", updatedAt: at(1) },
        { id: "b", updatedAt: at(9) },
      ],
      [
        { id: "a", deletedAt: at(5) },
        { id: "b", deletedAt: at(5) },
      ],
    );
    expect(plan.removeRemote).toEqual(["a"]);
    expect(plan.download).toEqual(["b"]);
  });

  it("tombstones the account already has need nothing", () => {
    expect(planSync([], [{ id: "a", updatedAt: at(1), deletedAt: at(1) }])).toEqual({ upload: [], download: [], removeLocal: [], removeRemote: [] });
  });
});

import { describe, expect, it } from "vitest";
import { dependents, flatten, resolveTree, TokenReferenceError, type TokenGroup } from "../src";

const tree: TokenGroup = {
  base: {
    $type: "dimension",
    four: { $value: { value: 4, unit: "px" } },
  },
  role: {
    gap: { $value: "{base.four}" },
    chained: { $value: "{role.gap}" },
  },
  type: {
    body: {
      $type: "typography",
      $value: {
        fontFamily: "Inter",
        fontSize: "{base.four}",
        fontWeight: 400,
        lineHeight: 1.5,
        letterSpacing: { value: 0, unit: "px" },
      },
    },
  },
};

describe("resolveTree", () => {
  it("inherits group $type", () => {
    expect(flatten(tree).get("base.four")?.type).toBe("dimension");
  });

  it("resolves direct and chained aliases, inheriting the target type", () => {
    const r = resolveTree(tree);
    expect(r.get("role.gap")?.value).toEqual({ value: 4, unit: "px" });
    expect(r.get("role.chained")?.value).toEqual({ value: 4, unit: "px" });
    expect(r.get("role.chained")?.type).toBe("dimension");
  });

  it("resolves aliases inside composite values", () => {
    const body = resolveTree(tree).get("type.body")?.value as Record<string, unknown>;
    expect(body.fontSize).toEqual({ value: 4, unit: "px" });
  });

  it("throws on unknown references", () => {
    expect(() => resolveTree({ a: { $value: "{nope}" } })).toThrow(TokenReferenceError);
  });

  it("throws on circular references", () => {
    expect(() => resolveTree({ a: { $value: "{b}" }, b: { $value: "{a}" } })).toThrow(/Circular/);
  });

  it("builds a reverse dependency index", () => {
    const deps = dependents(resolveTree(tree));
    expect(deps.get("base.four")?.sort()).toEqual(["role.gap", "type.body"]);
  });
});

import {
  isAlias,
  isToken,
  type Token,
  type TokenGroup,
  type TokenType,
  type TokenValue,
} from "./types";

export interface FlatToken {
  path: string;
  type: TokenType | undefined;
  token: Token;
}

export interface ResolvedToken {
  path: string;
  type: TokenType | undefined;
  /** Fully resolved value: no aliases anywhere inside it. */
  value: Exclude<TokenValue, `{${string}}`> | Record<string, unknown>;
  /** The raw value as authored (may be an alias). */
  raw: TokenValue;
  /** Paths this token references directly. */
  references: string[];
  /** The token's `$extensions`, when it has any (e.g. fluid sizes). */
  extensions?: Record<string, unknown>;
}

export class TokenReferenceError extends Error {
  constructor(
    message: string,
    public readonly path: string,
  ) {
    super(message);
    this.name = "TokenReferenceError";
  }
}

/** Walk a DTCG tree into a flat map of path → token, inheriting group $type. */
export function flatten(tree: TokenGroup): Map<string, FlatToken> {
  const out = new Map<string, FlatToken>();
  const walk = (node: TokenGroup, prefix: string, inheritedType?: TokenType) => {
    const groupType = (node.$type as TokenType | undefined) ?? inheritedType;
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith("$") || child === undefined || typeof child !== "object") continue;
      const path = prefix ? `${prefix}.${key}` : key;
      if (isToken(child)) {
        out.set(path, { path, type: child.$type ?? groupType, token: child });
      } else {
        walk(child as TokenGroup, path, groupType);
      }
    }
  };
  walk(tree, "");
  return out;
}

function directReferences(value: TokenValue): string[] {
  if (isAlias(value)) return [value.slice(1, -1)];
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return Object.values(value).flatMap((v) => (isAlias(v) ? [v.slice(1, -1)] : []));
  }
  return [];
}

/**
 * Resolve every token in the tree. Aliases may appear as a whole value or as a
 * field inside a composite (typography). Throws on unknown or circular references.
 */
export function resolveTree(tree: TokenGroup): Map<string, ResolvedToken> {
  const flat = flatten(tree);
  const cache = new Map<string, ResolvedToken["value"]>();

  const resolvePath = (path: string, stack: string[]): ResolvedToken["value"] => {
    const cached = cache.get(path);
    if (cached !== undefined) return cached;
    if (stack.includes(path)) {
      throw new TokenReferenceError(
        `Circular reference: ${[...stack, path].join(" → ")}`,
        path,
      );
    }
    const entry = flat.get(path);
    if (!entry) {
      const from = stack[stack.length - 1] ?? path;
      throw new TokenReferenceError(`Unknown reference {${path}} in ${from}`, from);
    }
    const next = [...stack, path];
    const raw = entry.token.$value;
    let value: ResolvedToken["value"];
    if (isAlias(raw)) {
      value = resolvePath(raw.slice(1, -1), next);
    } else if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
      const obj: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(raw)) {
        obj[k] = isAlias(v) ? resolvePath(v.slice(1, -1), next) : v;
      }
      value = obj;
    } else {
      value = raw as ResolvedToken["value"];
    }
    cache.set(path, value);
    return value;
  };

  const out = new Map<string, ResolvedToken>();
  for (const [path, entry] of flat) {
    let type = entry.type;
    // An alias with no declared type inherits the target's type.
    if (!type && isAlias(entry.token.$value)) {
      let target = flat.get(entry.token.$value.slice(1, -1));
      const seen = new Set<string>();
      while (target && !target.type && isAlias(target.token.$value) && !seen.has(target.path)) {
        seen.add(target.path);
        target = flat.get(target.token.$value.slice(1, -1));
      }
      type = target?.type;
    }
    out.set(path, {
      path,
      type,
      value: resolvePath(path, []),
      raw: entry.token.$value,
      references: directReferences(entry.token.$value),
      ...(entry.token.$extensions ? { extensions: entry.token.$extensions } : {}),
    });
  }
  return out;
}

/** Reverse index: token path → paths that reference it directly. Powers the usage map. */
export function dependents(resolved: Map<string, ResolvedToken>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const token of resolved.values()) {
    for (const ref of token.references) {
      const list = out.get(ref) ?? [];
      list.push(token.path);
      out.set(ref, list);
    }
  }
  return out;
}

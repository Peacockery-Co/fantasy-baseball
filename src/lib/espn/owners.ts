export function normalizeOwnerId(value: string): string {
  return value.replace(/[{}]/g, "").trim().toLowerCase();
}

export function readOwnerIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((id) => {
    if (typeof id !== "string") return [];
    const trimmed = id.trim();
    return trimmed ? [trimmed] : [];
  });
}

export function swidMatchesOwners(swid: string, ownerIds: string[]): boolean {
  const target = normalizeOwnerId(swid);
  if (!target) return false;
  return ownerIds.some((id) => normalizeOwnerId(id) === target);
}

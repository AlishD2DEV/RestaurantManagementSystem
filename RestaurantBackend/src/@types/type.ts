export type T_Context = {
  userId: string;
  role: "USER" | "WAITER" | "ADMIN";
  /// The shop this request works against: `ownerId ?? userId`. Only set for
  /// WAITER accounts (owners scope to themselves); controllers fall back to
  /// `userId` when it is missing.
  scopeId?: string;
};

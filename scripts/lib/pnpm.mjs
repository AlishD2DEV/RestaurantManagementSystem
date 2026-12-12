import process from "node:process";

export const isWindows = process.platform === "win32";

/**
 * Build the command/args needed to run pnpm without `shell: true`.
 * On Windows pnpm is a `.cmd` shim, so it is launched through cmd.exe.
 */
export function pnpmCommand(args) {
  if (!isWindows) return { command: "pnpm", args };
  return {
    command: process.env.ComSpec || "C:\\Windows\\System32\\cmd.exe",
    args: ["/d", "/s", "/c", "pnpm", ...args],
  };
}

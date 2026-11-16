export const available = true

export async function resolveBinary() {
  return process.env.XALL_PTY_BIN || "opencode-pty"
}

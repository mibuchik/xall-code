import type { ElectronNative } from "../preload/types"

declare global {
  interface ImportMetaEnv {
    readonly XALL_TEST_ONBOARDING: boolean
  }

  interface Window {
    electron: ElectronNative
    __XALL__?: {
      deepLinks?: string[]
    }
  }
}

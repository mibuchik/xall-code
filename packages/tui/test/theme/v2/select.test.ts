import { expect, test } from "bun:test"
import { selectTheme, selectThemeMode, supportsThemeMode, themeModes } from "@xall-ai/theme/tui"
import { getXallTheme } from "../../../src/theme"

test("selects complete light and dark themes independently", () => {
  const light = selectTheme(getXallTheme(), "light")
  const dark = selectTheme(getXallTheme(), "dark")
  expect(selectTheme(getXallTheme())).toEqual(light)
  expect(light.hue).toEqual(getXallTheme().light.hue)
  expect(dark.text).toEqual(getXallTheme().base.text)
  expect(dark.hue).toEqual(getXallTheme().dark.hue)
  expect(selectThemeMode(getXallTheme(), "dark")).toEqual({ theme: dark, mode: "dark" })
})

test("selects the available mode when the requested mode is missing", () => {
  const lightOnly = { base: getXallTheme().base, light: getXallTheme().light } as const
  const darkOnly = { base: getXallTheme().base, dark: getXallTheme().dark } as const

  expect(themeModes(lightOnly)).toEqual(["light"])
  expect(themeModes(darkOnly)).toEqual(["dark"])
  expect(supportsThemeMode(lightOnly, "light")).toBeTrue()
  expect(supportsThemeMode(lightOnly, "dark")).toBeFalse()
  expect(selectThemeMode(lightOnly, "dark")).toEqual({ theme: selectTheme(getXallTheme(), "light"), mode: "light" })
  expect(selectThemeMode(darkOnly, "light")).toEqual({ theme: selectTheme(getXallTheme(), "dark"), mode: "dark" })
})

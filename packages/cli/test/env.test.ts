import { expect, test } from "bun:test"
import { Env } from "../src/env"

test("session environment omits server credentials", () => {
  const previousPassword = process.env.XALL_PASSWORD
  const previousLegacyPassword = process.env.XALL_SERVER_PASSWORD
  const previousValue = process.env.XALL_SESSION_ENV_TEST
  process.env.XALL_PASSWORD = "password"
  process.env.XALL_SERVER_PASSWORD = "legacy"
  process.env.XALL_SESSION_ENV_TEST = "included"

  const environment = Env.session()

  if (previousPassword === undefined) delete process.env.XALL_PASSWORD
  else process.env.XALL_PASSWORD = previousPassword
  if (previousLegacyPassword === undefined) delete process.env.XALL_SERVER_PASSWORD
  else process.env.XALL_SERVER_PASSWORD = previousLegacyPassword
  if (previousValue === undefined) delete process.env.XALL_SESSION_ENV_TEST
  else process.env.XALL_SESSION_ENV_TEST = previousValue

  expect(environment.XALL_PASSWORD).toBeUndefined()
  expect(environment.XALL_SERVER_PASSWORD).toBeUndefined()
  expect(environment.XALL_SESSION_ENV_TEST).toBe("included")
})

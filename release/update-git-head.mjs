import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

export async function prepare(_pluginConfig, context) {
  // Core captures gitHead before prepare hooks. The Git plugin has just created
  // the release commit, so point the tag and GitHub release at that commit.
  const { stdout } = await execFileAsync('git', ['rev-parse', 'HEAD'], {
    cwd: context.cwd,
  })
  context.nextRelease.gitHead = stdout.trim()
}

// 打包前自检：cordis.patch.yml 里每个 insert.name 必须是能解析的模块名。
// 只查本包自己的条目（insert.name 等于或应等于 package.json 的 name）。
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8')

const names = [...patch.matchAll(/^\s*-?\s*name:\s*['"]?([^'"\n]+?)['"]?\s*$/gm)]
  .map((m) => m[1].trim())
  .filter((name) => name !== '' && !name.startsWith('@deepseek-ai/'))

const problems = []
for (const name of names) {
  // 本包自己的条目必须写包名；写成别的名字（插件内部 name、目录名）就解析不到。
  if (name !== pkg.name) {
    problems.push(`insert.name "${name}" 与包名 "${pkg.name}" 不一致，安装后 loader 会报 ERR_MODULE_NOT_FOUND`)
    try {
      createRequire(join(root, 'package.json')).resolve(name)
    } catch {
      problems.push(`insert.name "${name}" 解析不到（ERR_MODULE_NOT_FOUND）`)
    }
  }
}
const main = join(root, pkg.main ?? 'lib/index.js')
if (!existsSync(main)) problems.push(`main 文件不存在：${pkg.main ?? 'lib/index.js'}`)

if (problems.length > 0) {
  console.error('打包自检失败：')
  for (const line of problems) console.error('  - ' + line)
  process.exit(1)
}
console.log(`打包自检通过：insert.name 均为 ${pkg.name}`)

// `bun test` cho bốn gói vendor Pascal. Test của vendor là `bun:test`, không phải vitest,
// nên `pnpm verify` KHÔNG gọi script này (vendor nằm ngoài cổng — xem `vendor/pascal/NGUON.md`);
// chạy riêng: `pnpm test:pascal`. Mã thoát là mã thoát xấu nhất của bốn lượt.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const packages = ['core', 'viewer', 'nodes', 'editor']
const root = fileURLToPath(new URL('../vendor/pascal/packages/', import.meta.url))
let failed = 0

// `exports` của core/viewer/nodes trỏ vào `dist/*.js`, nhưng `dist/` trong repo chỉ có `.d.ts` (xem
// `.gitignore`): không có lối vào JS thì bun không phân giải được `@pascal-app/core`. Upstream dựng
// `dist` (turbo) trước khi test; ở đây mỗi lối vào thành một tệp tái xuất `src/` (bỏ qua git). Phải là
// tệp RIÊNG chứ không trỏ thẳng vào `src/`: vài bài `mock.module('@pascal-app/core', () =>
// require('.../core/src/index.ts'))`, nên hai đường phải là hai module khác nhau như với `dist` thật.
for (const name of ['core', 'viewer', 'nodes']) {
  const dir = path.join(root, name)
  const { exports } = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'))
  for (const target of Object.values(exports)) {
    const entry = typeof target === 'string' ? target : target.import
    const base = path.join(dir, entry.replace(/^\.\/dist\//, './src/').replace(/\.js$/, ''))
    const source = ['.ts', '.tsx'].map((ext) => base + ext).find((file) => existsSync(file))
    if (!source) throw new Error(`Không tìm thấy nguồn cho ${name}/${entry}`)
    const stub = path.join(dir, entry)
    const from = `./${path.relative(path.dirname(stub), source).split(path.sep).join('/')}`
    const hasDefault = /^export default|as default\b/m.test(readFileSync(source, 'utf8'))
    mkdirSync(path.dirname(stub), { recursive: true })
    writeFileSync(
      stub,
      `export * from '${from}'\n${hasDefault ? `export { default } from '${from}'\n` : ''}`,
    )
  }
}

for (const name of packages) {
  console.log(`\n=== bun test ${name} ===`)
  const run = spawnSync('bun', ['test'], {
    cwd: root + name,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (run.status !== 0) {
    failed += 1
    console.log(`=== ${name}: FAILED (exit ${run.status}) ===`)
  }
}

if (failed > 0) {
  console.error(`\n${failed}/${packages.length} gói vendor có bài hỏng.`)
  process.exit(1)
}
console.log('\nBốn gói vendor xanh.')

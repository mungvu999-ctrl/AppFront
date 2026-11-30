// `bun test` cho bốn gói vendor Pascal. Test của vendor là `bun:test`, không phải vitest,
// nên `pnpm verify` KHÔNG gọi script này (vendor nằm ngoài cổng — xem `vendor/pascal/NGUON.md`);
// chạy riêng: `pnpm test:pascal`. Mã thoát là mã thoát xấu nhất của bốn lượt.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const packages = ['core', 'viewer', 'nodes', 'editor']
const root = fileURLToPath(new URL('../vendor/pascal/packages/', import.meta.url))
let failed = 0
// `exports` của core/viewer/nodes trỏ vào `dist/*.js`, mà `dist/` trong repo chỉ có `.d.ts` (xem `.gitignore`):
// không có điều kiện `source` thì bun không phân giải được `@pascal-app/core`. Đặt qua `BUN_OPTIONS` (không phải cờ
// `--conditions`) để các tiến trình `bun test` con mà vài bài tự sinh cũng nhận được. Vite/vitest đi qua alias.
const env = { ...process.env, BUN_OPTIONS: `${process.env.BUN_OPTIONS ?? ''} --conditions=source`.trim() }

for (const name of packages) {
  console.log(`\n=== bun test ${name} ===`)
  const run = spawnSync('bun', ['test'], {
    cwd: root + name,
    stdio: 'inherit',
    env,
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

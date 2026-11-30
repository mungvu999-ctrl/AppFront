import { resolveSync } from 'bun'

// Preload React too: when R3F loads its CJS entry first, Bun can give our ESM
// hooks a second React instance and fail with an invalid hook call.
// three r186's CommonJS entry is `require('./three.module.js')`. Bun cannot
// require() an ES module that is still loading, and the R3F ecosystem (fiber,
// drei, maath, meshline, troika) ships CJS mains that require("three") while
// our sources import it as ESM — so a test file that imports both races and
// dies with "require() async module is unsupported". Evaluating three first
// turns the later require() into a cache hit. Resolve from the package under
// test, not from this file: with the isolated linker each package has its own
// link and this directory would walk up to a different copy. Packages that do
// not depend on a package have nothing to pre-evaluate.
process.noDeprecation = true
// Same for one library deprecation: three-bvh-csg 0.0.18 builds its own MeshBVH with `maxLeafSize`,
// which three-mesh-bvh >= 0.9.11 (lockfile: 0.9.15; upstream locks 0.9.10) warns about on every
// brush. Not ours to fix, and it fills the stderr that editor history probes assert to be empty.
const warn = console.warn
console.warn = (...args: unknown[]) => {
  if (String(args[0]).startsWith('BVH: "maxLeafSize" option has been deprecated')) return
  warn(...args)
}
for (const packageName of ['react', 'three']) {
  let packagePath: string | null = null
  try {
    packagePath = resolveSync(packageName, process.cwd())
  } catch {}
  if (packagePath) await import(packagePath)
}

// Vendor hoá (F-15): `next/image` và `next/link` không phân giải được dưới bun — vitest
// trỏ chúng sang `vendor/pascal/shims/*` (xem `vitest.config.ts`), nên bun dùng cùng hai
// tệp ấy thay vì sửa mã test.
const shims: Record<string, string> = {
  'next/image': new URL('../shims/next-image.tsx', import.meta.url).pathname,
  'next/link': new URL('../shims/next-link.tsx', import.meta.url).pathname,
}
Bun.plugin({
  name: 'pascal-next-shims',
  setup(build) {
    build.onResolve({ filter: /^next\/(image|link)$/ }, (args) => ({
      path: shims[args.path],
    }))
  },
})

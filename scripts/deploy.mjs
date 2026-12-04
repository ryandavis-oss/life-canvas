// Publishes dist/ to the gh-pages branch of origin (GitHub Pages serves that branch).
import { execSync } from 'node:child_process'
import { mkdtempSync, cpSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' })
const remote = execSync('git remote get-url origin').toString().trim()
const dir = mkdtempSync(join(tmpdir(), 'life-canvas-pages-'))
cpSync('dist', dir, { recursive: true })
writeFileSync(join(dir, '.nojekyll'), '')
run('git init -q -b gh-pages', dir)
run('git add -A', dir)
run(`git -c user.name="$(git -C ${process.cwd()} config user.name)" -c user.email="$(git -C ${process.cwd()} config user.email)" commit -q -m "Deploy ${new Date().toISOString()}"`, dir)
run(`git push -q -f ${remote} gh-pages`, dir)
rmSync(dir, { recursive: true, force: true })
console.log('Deployed to gh-pages')

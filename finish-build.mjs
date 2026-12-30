import { copyFile } from 'node:fs/promises'
await copyFile('dist/view.html','dist/index.html')

// Bundle the same routes and generated catalogs as the Cloudflare deployment.
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
await build({entryPoints:['server/app.mjs'],platform:'node',format:'esm',target:'node22',
 // The release contains a single server file. Embed the same SQL used by local D1.
 define:{JJ_POSTS_SQL:JSON.stringify(readFileSync('backend/migrations/0004_posts.sql','utf8'))},
 bundle:true,outfile:'build/server/app.mjs',logLevel:'info'})

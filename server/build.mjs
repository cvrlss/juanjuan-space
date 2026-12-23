// Bundle the same routes and generated catalogs as the Cloudflare deployment.
import {build} from 'esbuild'
await build({entryPoints:['server/app.mjs'],platform:'node',format:'esm',target:'node22',
 bundle:true,outfile:'build/server/app.mjs',logLevel:'info'})

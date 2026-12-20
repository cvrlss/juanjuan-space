import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({mode})=>{
 const portable=mode==='portable'
 return {
  plugins:[vue()],
  publicDir:false,
  define:{'process.env.NODE_ENV':JSON.stringify('production')},
  build:{
   outDir:portable?'build/portable':'build/web',emptyOutDir:true,
   target:'es2020',manifest:!portable,cssCodeSplit:!portable,
   license:{fileName:"licenses.md"},reportCompressedSize:false,assetsInlineLimit:0,
   modulePreload:{polyfill:false},
   rollupOptions:{
    input:'frontend/src/main.ts',
    output:portable?
     {format:'iife',inlineDynamicImports:true,entryFileNames:'app.js',assetFileNames:'[name][extname]'}:
     {format:'es',entryFileNames:'assets/[name]-[hash].js',chunkFileNames:'assets/[name]-[hash].js',
      assetFileNames:'assets/[name]-[hash][extname]',manualChunks(id){if(id.includes('/node_modules/@vue/')||id.includes('/node_modules/vue/'))return 'vue'}}
   }
  }
 }
})

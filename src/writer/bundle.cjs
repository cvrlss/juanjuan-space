const esbuild=require("esbuild"),fs=require("fs"),zlib=require("zlib");
for (const name of ["rich","java"]) {
 const build=esbuild.buildSync({
  entryPoints:[name+'.js'],bundle:true,format:'iife',target:'es2021',minify:true,
  loader:{'.css':'text'},charset:'utf8',legalComments:'inline',write:false,metafile:true
 });
 const licenses=new Set();
 for(const path in build.metafile.inputs){
  if(!path.startsWith('node_modules/'))continue;
  const dir=path.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)[0];
  const license=fs.readdirSync(dir).find(x=>/^license(?:\.txt|\.md)?$/i.test(x));
  if(license)licenses.add(dir.slice(13)+'\n'+fs.readFileSync(dir+'/'+license,'utf8'))
 }
 const code=build.outputFiles[0].text+'\n/*\n'+[...licenses].join('\n').replaceAll('*/','* /')+'\n*/\n';
 if(/<\/script/i.test(code))throw Error("Unsafe inline script");
 fs.writeFileSync(name+'.min.js',code.replace(/\r\n/g,'\n'));
 console.log(name,code.length,zlib.gzipSync(code).length)
}
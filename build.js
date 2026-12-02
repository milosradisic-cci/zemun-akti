/* Прави dist/ са: (1) копијом апликације за хостинг и (2) једним самосталним HTML фајлом за USB/дељени диск. */
const fs=require("fs"),path=require("path");
const root=__dirname, dist=path.join(root,"dist");
fs.rmSync(dist,{recursive:true,force:true}); fs.mkdirSync(dist,{recursive:true});
for(const f of ["index.html","manifest.webmanifest","sw.js","css","js","icons","primeri","izjava"]) fs.cpSync(path.join(root,f),path.join(dist,f),{recursive:true});

let html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const css=fs.readFileSync(path.join(root,"css/app.css"),"utf8");
const cssKoraci=fs.readFileSync(path.join(root,"css/koraci.css"),"utf8");
const app=fs.readFileSync(path.join(root,"js/app.js"),"utf8");
const koraci=fs.readFileSync(path.join(root,"js/koraci.js"),"utf8");
const xlsx=fs.readFileSync(path.join(root,"js/vendor/xlsx.full.min.js"),"utf8");
const icon=fs.readFileSync(path.join(root,"icons/icon.svg"),"utf8");

// Замене иду преко функција: у минификованом коду има "$&" и сличних низова које би
// String.replace иначе протумачио као шаблон замене и покварио библиотеку.
const noScriptEnd=s=>s.split("</script>").join("<\\/script>");
const sub=(src,needle,repl)=>{ if(src.indexOf(needle)<0) throw new Error("није нађено: "+needle); return src.replace(needle,()=>repl); };
html=sub(html,'<link rel="manifest" href="manifest.webmanifest">\n','');
html=sub(html,'<link rel="icon" href="icons/icon.svg" type="image/svg+xml">','<link rel="icon" href="data:image/svg+xml;utf8,'+encodeURIComponent(icon)+'">');
html=sub(html,'<link rel="stylesheet" href="css/app.css">','<style>\n'+css+'\n</style>');
html=sub(html,'<script src="js/vendor/xlsx.full.min.js"></script>','<script>\n'+noScriptEnd(xlsx)+'\n</script>');
html=sub(html,'<script src="js/app.js"></script>','<script>\n'+noScriptEnd(app)+'\n</script>');

const single=path.join(dist,"zemun-akti-offline.html");
fs.writeFileSync(single,html,"utf8");
console.log("dist/ спреман · самостални фајл:",single,Math.round(fs.statSync(single).size/1024)+" KB");

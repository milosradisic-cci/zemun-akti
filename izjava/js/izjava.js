/* Изјаве бирача (ИПР-3/26): читање „штампе података“ са читача ЛК (слика/PDF/HEIC),
   OCR у прегледачу, провера, штампа попуњеног обрасца. Ништа се не шаље са рачунара. */
(function(){
  "use strict";
  var $=function(id){ return document.getElementById(id); };
  var LS="zemun.izjava.cfg.v1";
  var records=[], seq=0;

  /* ---------- писмо ---------- */
  var DI={"lj":"љ","Lj":"Љ","LJ":"Љ","nj":"њ","Nj":"Њ","NJ":"Њ","dž":"џ","Dž":"Џ","DŽ":"Џ"};
  var SI={"a":"а","b":"б","v":"в","g":"г","d":"д","đ":"ђ","e":"е","ž":"ж","z":"з","i":"и","j":"ј","k":"к","l":"л","m":"м",
    "n":"н","o":"о","p":"п","r":"р","s":"с","t":"т","ć":"ћ","u":"у","f":"ф","h":"х","c":"ц","č":"ч","š":"ш",
    "A":"А","B":"Б","V":"В","G":"Г","D":"Д","Đ":"Ђ","E":"Е","Ž":"Ж","Z":"З","I":"И","J":"Ј","K":"К","L":"Л","M":"М",
    "N":"Н","O":"О","P":"П","R":"Р","S":"С","T":"Т","Ć":"Ћ","U":"У","F":"Ф","H":"Х","C":"Ц","Č":"Ч","Š":"Ш"};
  var LAT={}; (function(){ for(var k in SI) LAT[SI[k]]=k;
    LAT["љ"]="lj";LAT["Љ"]="Lj";LAT["њ"]="nj";LAT["Њ"]="Nj";LAT["џ"]="dž";LAT["Џ"]="Dž"; })();
  function toCyr(s){
    if(!s) return s; var out="",i=0;
    while(i<s.length){
      var two=s.substr(i,2);
      if(DI[two]!==undefined){ out+=DI[two]; i+=2; continue; }
      if(two==="dj"||two==="Dj"||two==="DJ"){ out+=(two==="dj"?"ђ":"Ђ"); i+=2; continue; }
      var one=s[i]; out+=(SI[one]!==undefined?SI[one]:one); i++;
    }
    return out;
  }
  function toLat(s){ if(!s) return s; var out=""; for(var i=0;i<s.length;i++){ var c=s[i]; out+=(LAT[c]!==undefined?LAT[c]:c); } return out; }

  function titleCase(s){
    s=String(s||"").trim();
    if(!s||s!==s.toUpperCase()||s===s.toLowerCase()) return s;
    return s.toLowerCase().replace(/(^|[\s\-\/„"(.])(\S)/g,function(m,p,c){ return p+c.toUpperCase(); });
  }
  /* за лична имена: увек „Прво Велико“, без обзира како је OCR прочитао */
  function imeCase(s){
    return String(s||"").trim().split(/\s+/).map(function(w){
      return w.split("-").map(function(d){ return d?d.charAt(0).toUpperCase()+d.slice(1).toLowerCase():d; }).join("-");
    }).join(" ");
  }
  function esc(s){ return String(s==null?"":s).replace(/[&<>]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c];}); }
  function pad2(n){ return (n<10?"0":"")+n; }

  /* ---------- ЈМБГ ---------- */
  function jmbgOk(j){
    if(!/^\d{13}$/.test(j)) return false;
    /* датум у ЈМБГ мора бити могућ (одбацује погрешна OCR читања која случајно прођу контролну цифру) */
    var dd=+j.slice(0,2), mm=+j.slice(2,4), yyy=+j.slice(4,7);
    if(dd<1||dd>31||mm<1||mm>12) return false;
    if(!(yyy>=880||yyy<=30)) return false;      /* рођени 1880–2030 */
    var d=j.split("").map(Number);
    var s=7*(d[0]+d[6])+6*(d[1]+d[7])+5*(d[2]+d[8])+4*(d[3]+d[9])+3*(d[4]+d[10])+2*(d[5]+d[11]);
    var k=11-(s%11); if(k>9) k=0;
    return k===d[12];
  }
  function jmbgDatum(j){
    if(!/^\d{13}$/.test(j)) return "";
    var dd=j.slice(0,2), mm=j.slice(2,4), yyy=j.slice(4,7);
    var god=(+yyy>=900?"1":"2")+yyy;
    return dd+"."+mm+"."+god;
  }

  /* ---------- провера квалитета прочитаних података ---------- */
  function imaJunk(s){ return /[^А-ШЂЈЉЊЋЏ0-9 \/.,\-]/.test(toCyr(String(s||"")).toUpperCase()); }
  function proveri(r){
    var w=[];
    if(!String(r.ime||"").trim()) w.push("име није прочитано — упиши ручно");
    else if(r.ime.trim().split(/\s+/).length>2) w.push("име има више од две речи — провери, OCR уме да убаци вишак");
    else if(r.ime.trim().split(/\s+/).length<2) w.push("недостаје име или презиме — допуни са скена");
    if(!r.jmbg) w.push("ЈМБГ није прочитан — упиши ручно");
    else if(!jmbgOk(r.jmbg)) w.push("ЈМБГ не пролази контролну цифру — прекуцај са штампе");
    else if(r.datRodj&&jmbgDatum(r.jmbg)!==r.datRodj) w.push("датум рођења се не слаже са ЈМБГ — провери оба");
    if(!String(r.datRodj||"").trim()) w.push("датум рођења није прочитан");
    if(!String(r.mesto||"").trim()) w.push("место није прочитано — упиши ручно");
    else if(r.mesto.trim().split(/\s+/).length>3||imaJunk(r.mesto)) w.push("провери место — изгледа да има вишак");
    if(!String(r.adresa||"").trim()) w.push("адреса није прочитана — препиши са личне карте");
    else if(imaJunk(r.adresa)) w.push("у адреси има сумњивих знакова — обриши вишак");
    if(!/\d{5}/.test(r.dok||"")) w.push("број личне карте није прочитан");
    else if(imaJunk(r.dok)) w.push("у пољу документа има сумњивих знакова — обриши вишак");
    return w;
  }

  /* ---------- подешавања ---------- */
  var POLJA=["mestoOvere"];
  function cfg(){ var o={}; POLJA.forEach(function(k){ o[k]=$(k).value; }); return o; }
  function saveCfg(){ try{ localStorage.setItem(LS,JSON.stringify(cfg())); }catch(e){} }
  try{ var saved=JSON.parse(localStorage.getItem(LS)||"null");
    if(saved) POLJA.forEach(function(k){ if(saved[k]!=null) $(k).value=saved[k]; }); }catch(e){}
  POLJA.forEach(function(k){ $(k).addEventListener("input",saveCfg); $(k).addEventListener("change",saveCfg); });


  function setStatus(msg,kind){
    var el=$("statusG"); el.style.display=msg?"block":"none"; el.textContent=msg||"";
    el.className="status"+(kind==="err"?" err":kind==="ok"?" ok":"");
  }

  /* ---------- OCR ---------- */
  var _worker=null,_workerP=null,_cirP=null;
  function getWorker(){
    if(_workerP) return _workerP;
    var base=new URL(".",location.href).href;
    setStatus("Учитавам читач текста (први пут ~10 MB)…");
    _workerP=Tesseract.createWorker(["srp","srp_latn"],1,{
      workerPath:base+"vendor/worker.min.js",
      corePath:base+"vendor/",
      langPath:base+"vendor/lang/"
    }).then(function(w){
      return w.setParameters({user_defined_dpi:"300",preserve_interword_spaces:"1"})
        .then(function(){ _worker=w; return w; });
    });
    return _workerP;
  }
  /* други, чисто ћирилични OCR — за поновно читање имена/презимена кад први пут изађу латиницом */
  function getCirWorker(){
    if(_cirP) return _cirP;
    var base=new URL(".",location.href).href;
    _cirP=Tesseract.createWorker(["srp"],1,{
      workerPath:base+"vendor/worker.min.js",
      corePath:base+"vendor/",
      langPath:base+"vendor/lang/"
    }).then(function(w){
      return w.setParameters({tessedit_pageseg_mode:"7",user_defined_dpi:"300"})
        .then(function(){ return w; });
    });
    return _cirP;
  }
  /* Имена су на штампи ћирилицом; ако је OCR вредност дао латиницом („UJOJAT“ за ШОЈАТ,
     „JOBAH“ за ЈОВАН), исеци тај део реда и прочитај поново само ћириличним моделом. */
  function latVrednost(t){ var v=String(t||"").split(/[:;]/).slice(1).join(" "); return /[A-Za-z]{2,}/.test(v); }
  function popraviImena(text,lines,c){
    var cilj=[];
    for(var i=0;i<lines.length;i++){
      var t=(lines[i].text||"").trim();
      if(/roditelj|родитељ/i.test(t)) continue;
      if(/Prezime/i.test(t)){ if(latVrednost(t)) cilj.push({i:i,tip:"Prezime"}); }
      else if(/^[^:;]{0,6}[mмт][eе]\s*[:;]/i.test(t)&&latVrednost(t)) cilj.push({i:i,tip:"Ime"});
    }
    if(!cilj.length||!c) return Promise.resolve(text);
    return getCirWorker().then(function(w2){
      var lanac=Promise.resolve(), dodaci=[];
      cilj.forEach(function(cj){
        lanac=lanac.then(function(){
          var ln=lines[cj.i], ws=ln.words||[];
          var vw=ws.slice(1).filter(function(w){ return !/[:;]$/.test(w.text||""); });
          if(!vw.length||!ln.bbox) return;
          var x0=Math.max(0,Math.min.apply(null,vw.map(function(w){return w.bbox.x0;}))-6);
          var y0=Math.max(0,ln.bbox.y0-6), x1=Math.min(c.width,ln.bbox.x1+6), y1=Math.min(c.height,ln.bbox.y1+6);
          if(x1-x0<12||y1-y0<8) return;
          var cc=document.createElement("canvas"); cc.width=x1-x0; cc.height=y1-y0;
          cc.getContext("2d").drawImage(c,x0,y0,x1-x0,y1-y0,0,0,cc.width,cc.height);
          return w2.recognize(cc).then(function(o2){
            var v=(o2.data.text||"").replace(/\s+/g," ").trim();
            if(v&&(v.match(/[А-Шђјљњћџа-шЂЈЉЊЋЏ]/g)||[]).length>=2) dodaci.push(cj.tip+": "+v);
          });
        });
      });
      return lanac.then(function(){ return dodaci.length?(dodaci.join("\n")+"\n"+text):text; });
    }).catch(function(){ return text; });
  }

  /* локална (адаптивна) бинаризација — чисти сенке/шум са фотографија пре OCR-а */
  function binarizuj(c){
    var w=c.width,h=c.height;
    var img=c.getContext("2d").getImageData(0,0,w,h),d=img.data;
    var g=new Uint8Array(w*h);
    for(var i=0,j=0;i<d.length;i+=4,j++) g[j]=(d[i]*3+d[i+1]*6+d[i+2])/10|0;
    var W=w+1, integ=new Float64Array(W*(h+1));
    for(var y=0;y<h;y++){ var rs=0;
      for(var x=0;x<w;x++){ rs+=g[y*w+x]; integ[(y+1)*W+x+1]=integ[y*W+x+1]+rs; } }
    var win=Math.max(16,(w/40)|0), t=0.80;
    var out=document.createElement("canvas"); out.width=w; out.height=h;
    var octx=out.getContext("2d"), oimg=octx.createImageData(w,h), od=oimg.data;
    for(var y2=0;y2<h;y2++){
      var y0=Math.max(0,y2-win),y1=Math.min(h-1,y2+win);
      for(var x2=0;x2<w;x2++){
        var x0=Math.max(0,x2-win),x1=Math.min(w-1,x2+win);
        var area=(x1-x0+1)*(y1-y0+1);
        var sum=integ[(y1+1)*W+x1+1]-integ[y0*W+x1+1]-integ[(y1+1)*W+x0]+integ[y0*W+x0];
        var v=g[y2*w+x2]<(sum/area)*t?0:255;
        var k=(y2*w+x2)*4; od[k]=od[k+1]=od[k+2]=v; od[k+3]=255;
      }
    }
    octx.putImageData(oimg,0,0); return out;
  }

  function fileToCanvas(f){
    // HEIC → JPEG → bitmap; PDF посебно; остало директно. EXIF ротација се поштује.
    var p;
    var ime=(f.name||"").toLowerCase();
    if(ime.endsWith(".heic")||ime.endsWith(".heif")||f.type==="image/heic"||f.type==="image/heif"){
      p=heic2any({blob:f,toType:"image/jpeg",quality:0.92}).then(function(b){ return Array.isArray(b)?b[0]:b; });
    } else p=Promise.resolve(f);
    return p.then(function(blob){
      return createImageBitmap(blob,{imageOrientation:"from-image"}).catch(function(){
        return new Promise(function(res,rej){
          var u=URL.createObjectURL(blob), im=new Image();
          im.onload=function(){ URL.revokeObjectURL(u); res(im); };
          im.onerror=function(){ URL.revokeObjectURL(u); rej(new Error("слика се не може отворити")); };
          im.src=u;
        });
      });
    }).then(function(bmp){
      var w=bmp.width,h=bmp.height,max=2600,sc=Math.min(1,max/Math.max(w,h));
      var c=document.createElement("canvas"); c.width=Math.round(w*sc); c.height=Math.round(h*sc);
      var ctx=c.getContext("2d");
      ctx.filter="grayscale(1) contrast(1.25)";
      ctx.drawImage(bmp,0,0,c.width,c.height);
      return c;
    });
  }

  function saRokom(p,ms){
    return Promise.race([p,new Promise(function(x,rej){ setTimeout(function(){ rej(new Error("истекло време — убаци фајл поново")); },ms); })]);
  }
  function pdfStrana(doc,i){
    return doc.getPage(i).then(function(page){
      return page.getTextContent().then(function(tc){
        var redovi={}, out=[];
        tc.items.forEach(function(it){
          var y=Math.round(it.transform[5]/4)*4;
          (redovi[y]=redovi[y]||[]).push({x:it.transform[4],s:it.str});
        });
        Object.keys(redovi).map(Number).sort(function(a,b){return b-a;}).forEach(function(y){
          out.push(redovi[y].sort(function(a,b){return a.x-b.x;}).map(function(i){return i.s;}).join(" "));
        });
        var txt=out.join("\n");
        if(txt.replace(/\s/g,"").length>80 && /JMBG|ЈМБГ/i.test(txt)) return {text:txt,canvas:null,page:page};
        var vp1=page.getViewport({scale:1});
        var sk=Math.max(2.4,Math.min(3.4,2600/Math.max(vp1.width,vp1.height)));
        var vp=page.getViewport({scale:sk});
        var c=document.createElement("canvas"); c.width=vp.width; c.height=vp.height;
        return page.render({canvasContext:c.getContext("2d"),viewport:vp}).promise.then(function(){ return {text:null,canvas:c}; });
      });
    });
  }
  function dovrsi(r,res){
    var pripremi;
    if(!res.canvas&&res.page){
      /* PDF са текстом: ипак нацртај страну за велики преглед */
      var vp=res.page.getViewport({scale:1.4});
      var pc=document.createElement("canvas"); pc.width=vp.width; pc.height=vp.height;
      pripremi=res.page.render({canvasContext:pc.getContext("2d"),viewport:vp}).promise
        .then(function(){ return pc; }).catch(function(){ return null; });
    } else pripremi=Promise.resolve(res.canvas||null);
    return pripremi.then(function(cv){
      if(cv){
        try{
          var mini=document.createElement("canvas"); var sc=120/cv.width;
          mini.width=120; mini.height=Math.round(cv.height*sc);
          mini.getContext("2d").drawImage(cv,0,0,mini.width,mini.height);
          r.thumb=mini.toDataURL("image/jpeg",0.6);
          var sv=Math.min(1,1100/cv.width);
          var vel=document.createElement("canvas");
          vel.width=Math.round(cv.width*sv); vel.height=Math.round(cv.height*sv);
          vel.getContext("2d").drawImage(cv,0,0,vel.width,vel.height);
          r.slika=vel.toDataURL("image/jpeg",0.82);
        }catch(e){}
      }
      var pt=res.text?Promise.resolve(res.text)
        :(r.status="OCR…",render(),getWorker().then(function(w){
            var ocrC; try{ ocrC=binarizuj(res.canvas); }catch(e){ ocrC=res.canvas; }
            return w.recognize(ocrC,{},{text:true,blocks:true}).then(function(o){
              var lines=[];
              (o.data.blocks||[]).forEach(function(b){ (b.paragraphs||[]).forEach(function(p){ (p.lines||[]).forEach(function(l){ lines.push(l); }); }); });
              return popraviImena(o.data.text,lines,ocrC);
            });
          }));
      return pt.then(function(text){
        r._txt=text;
        var p=parsePrintout(text);
        ["ime","datRodj","jmbg","mesto","adresa","dok"].forEach(function(k){ r[k]=p.rec[k]; });
        r.warn=p.warn; r.status="✓"; render();
      });
    }).catch(function(err){ r.status="грешка"; r.warn=["није прочитано: "+err.message]; render(); });
  }

  /* ---------- парсирање штампе података ---------- */
  function cifre(s){ return String(s||"").replace(/[OoОо]/g,"0").replace(/[IilІ]/g,"1").replace(/\D/g,""); }
  function nadjiLiniju(lines,re,ne){
    for(var i=0;i<lines.length;i++){
      if(ne&&ne.test(lines[i])) continue;
      var m=lines[i].match(re); if(m) return {m:m,i:i};
    }
    return null;
  }
  function parsePrintout(text){
    var t=String(text||"").replace(/ /g," ");
    var lines=t.split(/\r?\n/).map(function(s){return s.replace(/\s+/g," ").trim();}).filter(Boolean);
    var d={prezime:"",imeL:"",datRodj:"",preb:"",jmbg:"",brDok:"",datIzd:"",izdaje:"",pol:""};

    var iPrez=-1;
    var r=nadjiLiniju(lines,/Prezime\s*[:;]?\s*(.{2,})$/i); if(r){ d.prezime=r.m[1]; iPrez=r.i; }
    /* „Ime“ етикету OCR зна да изобличи („те:“, „1me:“) — шири шаблон + резерва: ред одмах испод презимена */
    r=nadjiLiniju(lines,/^[^:;]{0,4}[mмт][eе]\s*[:;]\s*(.{2,})$/i,/roditelj|родитељ/i);
    if(r) d.imeL=r.m[1];
    else if(iPrez>=0&&lines[iPrez+1]&&!/roditelj|родитељ/i.test(lines[iPrez+1])){
      var mIme=lines[iPrez+1].match(/[:;]\s*(.{2,})$/);
      if(mIme) d.imeL=mIme[1];
    }
    r=nadjiLiniju(lines,/ro[đd]enja\s*[:;]?\s*([\d .,]{6,})/i,/promene|izdav/i);
    if(r){ var dr=r.m[1].match(/(\d{1,2})\s*[.,]\s*(\d{1,2})\s*[.,]\s*(\d{4})/); if(dr) d.datRodj=pad2(+dr[1])+"."+pad2(+dr[2])+"."+dr[3]; }
    r=nadjiLiniju(lines,/Prebivali[šs]te?(?:\s+i\s+adresa(?:\s+stana)?)?\s*[:;]?\s*(.{4,})$/i);
    if(r) d.preb=r.m[1].replace(/^i\s+adresa\s+(stana\s+)?/i,"");
    r=nadjiLiniju(lines,/(?:JMBG|ЈМБГ)\s*[:;]?\s*([\dOoОоIilІ ]{10,20})/i);
    if(r) d.jmbg=cifre(r.m[1]).slice(0,13);
    if(!jmbgOk(d.jmbg)){
      var sve=cifre(t.replace(/\n/g," ")), nadjen="";
      for(var i=0;i+13<=sve.length;i++){ var k=sve.substr(i,13); if(jmbgOk(k)){ nadjen=k; break; } }
      if(nadjen) d.jmbg=nadjen;
    }
    r=nadjiLiniju(lines,/Broj dokumenta\s*[:;]?\s*([\dOoОоIilІ ]{5,15})/i); if(r) d.brDok=cifre(r.m[1]);
    r=nadjiLiniju(lines,/Datum izdavanja\s*[:;]?\s*([\d .,]{6,})/i);
    if(r){ var di=r.m[1].match(/(\d{1,2})\s*[.,]\s*(\d{1,2})\s*[.,]\s*(\d{4})/); if(di) d.datIzd=pad2(+di[1])+"."+pad2(+di[2])+"."+di[3]; }
    r=nadjiLiniju(lines,/Dokument izdaje\s*[:;]?\s*(.{3,})$/i); if(r) d.izdaje=r.m[1];
    r=nadjiLiniju(lines,/^Pol\s*[:;]?\s*([MŽZМЖ])/i); if(r) d.pol=r.m[1];

    /* састави поља по моделу (ТЕСТ.pdf): све ВЕЛИКИМ СЛОВИМА, ћирилицом, као на ЛК */
    var rec={};
    rec.ime=toCyr(d.imeL+" "+d.prezime).toUpperCase().replace(/[^А-ШЂЈЉЊЋЏ\- ]/g," ").split(/\s+/)
      .filter(function(w){ return w.length>=3; }).join(" ")
      ||toCyr(d.imeL+" "+d.prezime).toUpperCase().replace(/\s+/g," ").trim();
    rec.jmbg=d.jmbg;
    rec.datRodj=d.datRodj||jmbgDatum(d.jmbg);
    var delovi=d.preb.split(/\s*,\s*/).map(function(x){return toCyr(x).toUpperCase();});
    /* OCR зна зарез да прочита као тачку: „BEOGRAD. ZEMUN, …“ → раздвоj и то */
    if(delovi.length===2&&/\.\s/.test(delovi[0])){
      var gg=delovi[0].split(/\.\s+/); delovi=[gg[0].replace(/\.$/,""),gg.slice(1).join(" "),delovi[1]];
    }
    var grad=delovi[0]||"", opstina=delovi.length>2?delovi[1]:"", ulica=delovi[delovi.length-1]||"";
    rec.mesto=opstina&&opstina!==grad?(opstina+", "+grad):grad;   // „ЗЕМУН, БЕОГРАД“
    /* адреса као на ЛК („КЕЈ ОСЛОБОЂЕЊА 013 Ц/202“); иза броја задржи највише
       један једнословни улаз — све даље је OCR реп („027 НИН“ → „027“) */
    var at=ulica.split(/\s+/), ad=[], posleBroja=false;
    for(var ai=0;ai<at.length;ai++){
      if(posleBroja){ if(at[ai].length===1&&/[А-ШЂЈЉЊЋЏA-Z0-9]/i.test(at[ai])) ad.push(at[ai]); break; }
      ad.push(at[ai]);
      if(/\d/.test(at[ai])) posleBroja=true;
    }
    rec.adresa=ad.join(" ");
    /* издавалац: сеци на првом знаку који није слово/размак („ПС ВОЖДОВАЦ ? СЈ…“ → „ПС ВОЖДОВАЦ“) */
    var izd=toCyr(d.izdaje).toUpperCase().split(/[^А-ШЂЈЉЊЋЏA-Z ]/)[0].replace(/\s+/g," ").trim();
    rec.dok=[d.brDok,d.datIzd,izd].filter(Boolean).join(", ");

    return {rec:rec,warn:proveri(rec),sirovo:d};
  }

  /* ---------- редови (картице) ---------- */
  function novaKartica(naziv,thumb){
    var r={id:++seq,sel:true,naziv:naziv||("ручни унос "+seq),thumb:thumb||"",slika:"",show:false,status:"чека…",
      ime:"",datRodj:"",jmbg:"",mesto:"",adresa:"",dok:"лична карта бр. ",warn:[]};
    records.push(r); render(); return r;
  }
  function render(){
    var el=$("lista");
    if(!records.length){ el.innerHTML='<p class="hint" style="margin:0">Још нема убачених фајлова.</p>'; pills(); return; }
    el.innerHTML="";
    records.forEach(function(r){
      var div=document.createElement("div");
      div.className="rec"+(r.sel?"":" off");
      div.dataset.rid=r.id;
      var losJ=r.jmbg&&!jmbgOk(r.jmbg);
      div.innerHTML=
        '<div class="vrh"><div class="levo"><input type="checkbox" data-id="'+r.id+'" data-k="sel"'+(r.sel?" checked":"")+'> '+esc(r.naziv)+'</div>'+
        '<div style="display:flex;gap:8px;align-items:center"><span class="pill'+(r.warn.length?" warn":(r.status==="✓"?" ok":""))+'">'+esc(r.warn.length?("провери ("+r.warn.length+")"):r.status)+'</span>'+
        '<button class="mali" data-id="'+r.id+'" data-a="print1">Штампај ову</button>'+
        '<button class="mali" data-id="'+r.id+'" data-a="del">Обриши</button></div></div>'+
        (r.thumb?'<img class="thumb" src="'+r.thumb+'" alt="" title="Клик → велики преглед скена">':'<div class="thumb"></div>')+
        '<div class="polja">'+
          polje(r,"ime","Име и презиме","f2")+
          '<div><label>ЈМБГ</label><input type="text" maxlength="13" data-id="'+r.id+'" data-k="jmbg" value="'+esc(r.jmbg)+'" class="'+(losJ?"los":"")+'"></div>'+
          polje(r,"datRodj","Датум рођења")+
          polje(r,"mesto","Место")+
          polje(r,"adresa","Адреса","f3")+
          polje(r,"dok","Документ (ЛК бр., изд., ПС)","f4")+
          '<div class="upoz"'+(r.warn.length?'':' style="display:none"')+'>⚠ '+esc(r.warn.join(" · "))+'</div>'+
        '</div>';
      el.appendChild(div);
    });
    pills();
  }
  function polje(r,k,lab,cls){
    var los=false;
    if(r.status==="✓"){
      if(k==="adresa") los=!String(r.adresa||"").trim()||imaJunk(r.adresa);
      else if(k==="ime"||k==="mesto"||k==="datRodj") los=!String(r[k]||"").trim();
    }
    return '<div'+(cls?' class="'+cls+'"':'')+'><label>'+lab+'</label><input type="text" data-id="'+r.id+'" data-k="'+k+'" value="'+esc(r[k])+'" title="'+esc(r[k])+'"'+(los?' class="los"':'')+'></div>';
  }
  function osveziKarticu(div,r){
    if(!div) return;
    var pill=div.querySelector(".pill");
    if(pill){
      pill.textContent=r.warn.length?("провери ("+r.warn.length+")"):r.status;
      pill.className="pill"+(r.warn.length?" warn":(r.status==="✓"?" ok":""));
    }
    var up=div.querySelector(".upoz");
    if(up){ up.textContent=r.warn.length?("⚠ "+r.warn.join(" · ")):""; up.style.display=r.warn.length?"":"none"; }
    pills();
  }
  function pills(){
    var sel=records.filter(function(r){return r.sel;}).length;
    var warn=records.filter(function(r){return r.warn.length;}).length;
    $("pillBar").innerHTML=records.length?('<span class="pill">'+records.length+' бирача</span> <span class="pill">'+sel+' за штампу</span>'+(warn?' <span class="pill warn">'+warn+' за проверу</span>':'')):'';
  }
  $("lista").addEventListener("input",function(e){
    var t=e.target, id=+t.dataset.id, k=t.dataset.k; if(!id||!k) return;
    var r=records.find(function(x){return x.id===id;}); if(!r) return;
    if(k==="sel") return;
    r[k]=t.value;
    var div=t.closest(".rec");
    if(k==="jmbg"){
      t.classList.toggle("los",!!r.jmbg&&!jmbgOk(r.jmbg));
      if(jmbgOk(r.jmbg)&&!r.datRodj){
        r.datRodj=jmbgDatum(r.jmbg);
        var dInp=div&&div.querySelector('input[data-k="datRodj"]');
        if(dInp){ dInp.value=r.datRodj; dInp.classList.remove("los"); }
      }
    } else if(k==="adresa"){
      t.classList.toggle("los",!String(r.adresa||"").trim()||imaJunk(r.adresa));
    } else if(k==="ime"||k==="mesto"||k==="datRodj"){
      t.classList.toggle("los",!String(r[k]||"").trim());
    }
    r.warn=proveri(r);
    osveziKarticu(div,r);
  });
  $("lista").addEventListener("change",function(e){
    var t=e.target; if(t.dataset.k!=="sel") return;
    var r=records.find(function(x){return x.id===+t.dataset.id;}); if(r){ r.sel=t.checked; render(); }
  });
  /* плутајући панел са скеном — стоји фиксно десно док се куца у поља */
  var lupaId=0;
  function zatvoriLupu(){
    lupaId=0; var el=$("lupa"); if(el) el.remove();
    document.body.classList.remove("lupa-otvorena");
  }
  function otvoriLupu(r){
    if(!r.slika) return;
    if(lupaId===r.id){ zatvoriLupu(); return; }
    zatvoriLupu(); lupaId=r.id;
    var el=document.createElement("div"); el.id="lupa"; el.className="noprint";
    el.innerHTML='<div class="glava"><span>'+esc(r.naziv)+'</span><button type="button" id="lupaX" title="Затвори">✕ затвори</button></div>'+
      '<div class="telo"><img src="'+r.slika+'" alt="Скен"></div>';
    document.body.appendChild(el);
    document.body.classList.add("lupa-otvorena");
    el.querySelector("#lupaX").addEventListener("click",zatvoriLupu);
  }
  $("lista").addEventListener("click",function(e){
    var img=e.target.closest("img.thumb");
    if(img){
      var kart=img.closest(".rec"); if(!kart) return;
      var rr=records.find(function(x){return x.id===+kart.dataset.rid;});
      if(rr) otvoriLupu(rr);
      return;
    }
    var b=e.target.closest("button"); if(!b) return;
    var r=records.find(function(x){return x.id===+b.dataset.id;}); if(!r) return;
    if(b.dataset.a==="del"){ if(lupaId===r.id) zatvoriLupu(); records=records.filter(function(x){return x!==r;}); render(); }
    if(b.dataset.a==="print1"){ stampaj([r],true); }
  });

  /* ---------- пријем фајлова ---------- */
  function primi(files){
    var niz=[].slice.call(files||[]).filter(function(f){return f.size;});
    if(!niz.length) return;
    setStatus("У реду за читање: "+niz.length+" фајл(ова)…");
    var lanac=Promise.resolve();
    niz.forEach(function(f){ lanac=lanac.then(function(){ return obradi(f); }); });
    lanac.then(function(){
      var warn=records.filter(function(r){return r.warn.length;}).length;
      setStatus("Прочитано. "+(warn?("Провери означена поља ("+warn+")."):"Сви подаци прочитани — провери па штампај."),warn?"":"ok");
    });
  }
  function obradi(f){
    var jePdf=/\.pdf$/i.test(f.name)||f.type==="application/pdf";
    if(!jePdf){
      var r=novaKartica(f.name,""); r.status="читам…"; render();
      return fileToCanvas(f).then(function(c){ return dovrsi(r,{text:null,canvas:c}); })
        .catch(function(err){ r.status="грешка"; r.warn=["није прочитано: "+err.message]; render(); });
    }
    /* PDF: свака страна = један бирач (CamScanner пакет и сл.) */
    pdfjsLib.GlobalWorkerOptions.workerSrc=new URL("vendor/pdf.worker.min.js",location.href).href;
    return f.arrayBuffer().then(function(buf){ return pdfjsLib.getDocument({data:buf}).promise; })
      .then(function(doc){
        var lanac=Promise.resolve(), vise=doc.numPages>1;
        for(var i=1;i<=doc.numPages;i++)(function(i){
          lanac=lanac.then(function(){
            var r=novaKartica(f.name+(vise?" · стр. "+i:""),""); r.status="читам…"; render();
            return saRokom(pdfStrana(doc,i),45000).then(function(res){ return dovrsi(r,res); })
              .catch(function(err){ r.status="грешка"; r.warn=["страна "+i+": "+err.message]; render(); });
          });
        })(i);
        return lanac;
      })
      .catch(function(err){ var r=novaKartica(f.name,""); r.status="грешка"; r.warn=["PDF није прочитан: "+err.message]; render(); });
  }
  $("drop").addEventListener("click",function(){ $("file").click(); });
  $("file").addEventListener("change",function(e){ primi(e.target.files); e.target.value=""; });
  ["dragover","dragenter"].forEach(function(ev){ $("drop").addEventListener(ev,function(e){ e.preventDefault(); $("drop").classList.add("aktivno"); }); });
  ["dragleave","drop"].forEach(function(ev){ $("drop").addEventListener(ev,function(e){ e.preventDefault(); $("drop").classList.remove("aktivno"); }); });
  $("drop").addEventListener("drop",function(e){ primi(e.dataTransfer.files); });
  $("btnRucno").addEventListener("click",function(){ novaKartica("",""); });
  $("btnObrisiSve").addEventListener("click",function(){
    if(records.length&&!confirm("Обрисати све унете бираче ("+records.length+")?")) return;
    records=[]; zatvoriLupu(); render(); $("out").innerHTML=""; $("out").classList.remove("on"); setStatus("");
  });

  /* ---------- штампа ---------- */
  function stampaj(lista,odmah){
    if(!lista.length){ setStatus("Нема означених бирача за штампу.","err"); return; }
    if(odmah!==false){
      var losi=lista.filter(function(r){ r.warn=proveri(r); return r.warn.length; });
      if(losi.length){
        var por="⚠ ПРОВЕРИ ПРЕ ШТАМПЕ — нека поља нису поуздано прочитана:\n\n"+
          losi.map(function(r){ return "• "+r.naziv+"\n   – "+r.warn.join("\n   – "); }).join("\n")+
          "\n\nОткажи = врати се и исправи поља (означена су црвено)\nУ реду = штампај свеједно";
        if(!confirm(por)){
          render();
          var prvi=document.querySelector('.rec[data-rid="'+losi[0].id+'"]');
          if(prvi) prvi.scrollIntoView({behavior:"smooth",block:"center"});
          setStatus("Штампа заустављена — исправи означена поља па покушај поново ("+losi.length+" за проверу).");
          return;
        }
      }
    }
    var s=cfg();
    var html=lista.map(function(r){
      var d={ime:r.ime,jmbg:r.jmbg,datRodj:r.datRodj,mesto:r.mesto,adresa:r.adresa,dok:r.dok};
      return buildIzjava(d,s);
    }).join("");
    $("out").innerHTML=html; $("out").classList.add("on");
    if(odmah===false) return;
    var slike=[].slice.call(document.querySelectorAll("#out img.pozadina"));
    Promise.all(slike.map(function(im){
      return (im.complete&&im.naturalWidth)?null:new Promise(function(res){ im.onload=im.onerror=res; });
    })).then(function(){ setTimeout(function(){ window.print(); },60); });
  }
  $("btnPrint").addEventListener("click",function(){ stampaj(records.filter(function(r){return r.sel;}),true); });
  $("btnPregled").addEventListener("click",function(){ stampaj(records.filter(function(r){return r.sel;}),false); });

  (new Image()).src="obrazac-ipr-3-26.jpg";
  window.__izj={primi:primi,records:function(){return records;},parse:parsePrintout,stampaj:stampaj,cfg:cfg};
})();

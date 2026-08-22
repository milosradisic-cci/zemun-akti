/* Генератор аката — комунална инспекција ГО Земун
   Све се извршава у прегледачу; нема сервера, нема слања података. */
(function(){
  "use strict";
  var VERSION="1.0.0 · 22.08.2026";
  var LS_CFG="zemun.cfg.v1", LS_ROWS="zemun.rows.v1";
  var $=function(id){ return document.getElementById(id); };

  /* ---------- стање ---------- */
  var rows=[];          // јединствени списак зграда
  var recZ=[], recR=[], recK=[];
  var mode="";          // Z | R | K — шта је тренутно у #out

  /* ---------- пресловљавање ---------- */
  var DI={"lj":"љ","Lj":"Љ","LJ":"Љ","nj":"њ","Nj":"Њ","NJ":"Њ","dž":"џ","Dž":"Џ","DŽ":"Џ"};
  var SI={"a":"а","b":"б","v":"в","g":"г","d":"д","đ":"ђ","e":"е","ž":"ж","z":"з","i":"и","j":"ј","k":"к","l":"л","m":"м",
    "n":"н","o":"о","p":"п","r":"р","s":"с","t":"т","ć":"ћ","u":"у","f":"ф","h":"х","c":"ц","č":"ч","š":"ш",
    "A":"А","B":"Б","V":"В","G":"Г","D":"Д","Đ":"Ђ","E":"Е","Ž":"Ж","Z":"З","I":"И","J":"Ј","K":"К","L":"Л","M":"М",
    "N":"Н","O":"О","P":"П","R":"Р","S":"С","T":"Т","Ć":"Ћ","U":"У","F":"Ф","H":"Х","C":"Ц","Č":"Ч","Š":"Ш"};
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
  /* ЂОКА КОВАЧЕВИЋА → Ђока Ковачевића (само ако је цео текст великим словима) */
  function titleCase(s){
    s=String(s||"");
    if(s!==s.toUpperCase()||s===s.toLowerCase()) return s;
    return s.toLowerCase().replace(/(^|[\s\-\/„"(])(\S)/g,function(m,p,c){ return p+c.toUpperCase(); });
  }

  /* ---------- помоћне ---------- */
  function esc(s){ return String(s==null?"":s).replace(/[&<>]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c];}); }
  function pad2(n){ return (n<10?"0":"")+n; }
  function today(){ var d=new Date(); return pad2(d.getDate())+"."+pad2(d.getMonth()+1)+"."+d.getFullYear(); }
  /* "1. 2. 2023." | "2023-02-01" | "01.02.2023" → "01.02.2023" */
  function normDate(s){
    s=String(s||"").trim(); if(!s) return "";
    var m=s.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/);
    if(m) return pad2(+m[1])+"."+pad2(+m[2])+"."+m[3];
    m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if(m) return m[3]+"."+m[2]+"."+m[1];
    m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if(m) return pad2(+m[2])+"."+pad2(+m[1])+"."+m[3];
    return s.replace(/\.$/,"");
  }
  function toMin(t){ var m=String(t||"").match(/(\d{1,2})\s*[,:.]\s*(\d{2})/); return m?(+m[1])*60+(+m[2]):null; }
  function fromMin(x){ return pad2(Math.floor(x/60)%24)+","+pad2(x%60); }

  function splitAddress(raw){
    var s=String(raw||"").replace(/\s+/g," ").trim();
    s=s.replace(/^(ул\.?|улица|ul\.?|ulica)\s+/i,"");
    s=s.replace(/\s+(бр\.?|број|br\.?|broj)\s+/i," ");
    var m=s.match(/^(.*?)[\s,]+([0-9][0-9a-zA-Zа-шА-Ш\/\-\.]*)$/);
    if(m&&m[1].trim()) return {ulica:m[1].replace(/[,\s]+$/,"").trim(), broj:m[2].trim()};
    return {ulica:s, broj:""};
  }
  function makeNumberer(base,auto,step){
    base=String(base||"").trim();
    var m=base.match(/^(\D*\d+\D)(\d+)(\D.*|)$/);
    if(!auto||!m) return function(){ return base; };
    var pre=m[1], num=parseInt(m[2],10), padN=m[2].length, suf=m[3], k=0;
    if(isNaN(step)) step=1;
    return function(){ var v=num+k*step; k++; var sv=String(v); while(sv.length<padN) sv="0"+sv; return pre+sv+suf; };
  }
  function setStatus(id,msg,kind){
    var el=$(id); el.style.display=msg?"block":"none"; el.textContent=msg||"";
    el.className="status"+(kind==="err"?" err":kind==="ok"?" ok":"");
  }
  function jmbgOk(j){
    if(!/^\d{13}$/.test(j)) return false;
    var d=j.split("").map(Number);
    var s=7*(d[0]+d[6])+6*(d[1]+d[7])+5*(d[2]+d[8])+4*(d[3]+d[9])+3*(d[4]+d[10])+2*(d[5]+d[11]);
    var k=11-(s%11); if(k>9) k=0;
    return k===d[12];
  }
  function download(name,content,type){
    var blob=new Blob([content],{type:type||"text/plain;charset=utf-8"});
    var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function(){URL.revokeObjectURL(a.href);},500);
  }

  /* ---------- подешавања: чување у прегледачу ---------- */
  var FIELDS=[].slice.call(document.querySelectorAll(".wrap input[id],.wrap select[id],.wrap textarea[id]"))
    .filter(function(el){ return el.type!=="file" && !/^filt/.test(el.id) && el.id!=="selAllVisible"; });
  var DEFAULTS={};
  FIELDS.forEach(function(el){ DEFAULTS[el.id]=(el.type==="checkbox")?el.checked:el.value; });
  function getCfg(){ var o={}; FIELDS.forEach(function(el){ o[el.id]=(el.type==="checkbox")?el.checked:el.value; }); return o; }
  function setCfg(o){ if(!o) return; FIELDS.forEach(function(el){ if(!(el.id in o)) return; if(el.type==="checkbox") el.checked=!!o[el.id]; else el.value=o[el.id]; }); }
  function saveCfg(){ try{ localStorage.setItem(LS_CFG,JSON.stringify(getCfg())); }catch(e){} }
  function saveRows(){ try{ localStorage.setItem(LS_ROWS,JSON.stringify(rows)); }catch(e){ setStatus("statusL","Списак је превелик за памћење у прегледачу — сачувај пројекат у фајл.","err"); } }
  FIELDS.forEach(function(el){ el.addEventListener("change",saveCfg); if(el.tagName==="TEXTAREA"||el.type==="text") el.addEventListener("input",saveCfg); });

  /* ---------- завршна напомена по основу ---------- */
  var ZAVRSNA={
    nereg:"Имајући у виду да је надзирани субјект нерегистрован, налог за инспекцијски надзор и обавештење нису издати, сходно одредбама Закона о инспекцијском надзору.",
    mandat:"Инспекцијски надзор извршен је као ванредни теренски надзор, без претходног обавештења, сходно одредбама Закона о инспекцијском надзору."
  };
  $("osnovZ").addEventListener("change",function(){ $("zavrsnaZ").value=ZAVRSNA[this.value]; saveCfg(); });
  if(!$("zavrsnaZ").value) $("zavrsnaZ").value=ZAVRSNA[$("osnovZ").value];

  /* ---------- унос: CSV / XLSX ---------- */
  function parseCSV(text){
    var out=[],row=[],cur="",q=false;
    var d=(text.split(";").length>text.split(",").length)?";":",";
    if(text.split("\t").length>text.split(d).length) d="\t";
    for(var i=0;i<text.length;i++){
      var ch=text[i];
      if(q){ if(ch==='"'){ if(text[i+1]==='"'){cur+='"';i++;} else q=false; } else cur+=ch; }
      else if(ch==='"') q=true;
      else if(ch===d){ row.push(cur); cur=""; }
      else if(ch==="\n"){ row.push(cur); out.push(row); row=[]; cur=""; }
      else if(ch!=="\r") cur+=ch;
    }
    if(cur.length||row.length){ row.push(cur); out.push(row); }
    return out.filter(function(r){ return r.some(function(c){return String(c).trim();}); });
  }
  var HEAD={
    adresa:["adresa","адреса","address","ulica i broj","улица и број"],
    ulica:["ulica","улица","street"],
    broj:["broj","број","br","бр","kucni broj","kućni broj","кућни број"],
    naziv:["naziv zajednice","назив заједнице","naziv","назив","stambena zajednica","стамбена заједница"],
    koverat:["adresa za koverat","адреса за коверат","koverat","коверат"],
    stariUpravnik:["upravnik","управник","upisani upravnik","уписани управник","stari upravnik","стари управник"],
    mandatDo:["mandat do","мандат до","mandat","мандат"],
    poslRes:["poslednje rešenje","poslednje resenje","последње решење"],
    datumReg:["datum registracije","датум регистрације","registrovana","регистрована"],
    mb:["matični broj","maticni broj","матични број","mb","мб"],
    pib:["pib","пиб"],
    link:["link u evidenciji","линк у евиденцији","link","линк"],
    profUpravnik:["profesionalni upravnik","професионални управник","prof. upravnik","проф. управник","prof upravnik","проф управник","prinudni upravnik","принудни управник"],
    predmet:["broj predmeta","број предмета","predmet","предмет","zavodni broj","заводни број"],
    datum:["datum","датум","date","datum nadzora","датум надзора"],
    od:["vreme od","време од","od","од","pocetak","почетак","vreme","време"],
    "do":["vreme do","време до","do","до","kraj","крај"],
    insp:["inspektor","инспектор","inspektori","инспектори"],
    brRes:["broj resenja","broj rešenja","број решења","resenje","решење"],
    brPrijave:["broj prijave","број пријаве","prijava","пријава"],
    datPrijave:["datum prijave","датум пријаве"],
    brRanijeg:["broj ranijeg resenja","broj ranijeg rešenja","број ранијег решења","ranije resenje","раније решење","broj ranijeg akta","број ранијег акта"],
    datRanijeg:["datum ranijeg resenja","datum ranijeg rešenja","датум ранијег решења","datum ranijeg akta","датум ранијег акта"],
    datNadzora:["datum nadzora r","датум надзора р"]
  };
  var DATE_KEYS=["mandatDo","poslRes","datumReg","datum","datPrijave","datRanijeg","datNadzora"];
  function mapHead(h){
    var k=String(h||"").toLowerCase().replace(/\s+/g," ").trim();
    for(var key in HEAD){ if(HEAD[key].indexOf(k)>-1) return key; }
    return null;
  }
  function normRow(o,opts){
    var r={sel:true};
    for(var k in o){ r[k]=String(o[k]==null?"":o[k]).trim(); }
    if(!r.ulica){ var a=splitAddress(r.adresa||""); r.ulica=a.ulica; r.broj=a.broj; }
    delete r.adresa;
    if(opts.cyr){ ["ulica","naziv","stariUpravnik","profUpravnik","insp"].forEach(function(k){ if(r[k]) r[k]=toCyr(r[k]); }); }
    if(opts.title){ r.ulica=titleCase(r.ulica); if(r.stariUpravnik) r.stariUpravnik=titleCase(r.stariUpravnik); }
    r.broj=String(r.broj||"").toUpperCase();
    DATE_KEYS.forEach(function(k){ if(r[k]) r[k]=normDate(r[k]); });
    return r.ulica?r:null;
  }
  function fromMatrix(mat,opts){
    if(!mat||!mat.length) return [];
    var cols=mat[0].map(mapHead), start=0;
    if(cols.filter(Boolean).length>=1) start=1; else cols=null;
    var out=[];
    for(var i=start;i<mat.length;i++){
      var row=mat[i]; if(!row) continue;
      var o={};
      if(cols){ for(var c=0;c<row.length;c++){ if(cols[c]) o[cols[c]]=row[c]; } }
      else { o.adresa=row[0]; o.stariUpravnik=row[1]; o.mandatDo=row[2]; o.profUpravnik=row[3]; }
      if(String(o.adresa||o.ulica||"").charAt(0)==="#") continue;
      var r=normRow(o,opts); if(r) out.push(r);
    }
    return out;
  }
  function fromText(txt,opts){
    var mat=[];
    String(txt).split(/\r?\n/).forEach(function(line){
      if(!line.trim()||line.trim().charAt(0)==="#") return;
      var cells=line.split(/\s*;\s*/); if(cells.length===1) cells=line.split(/\t/);
      mat.push(cells);
    });
    return fromMatrix([["адреса","стари управник","мандат до","проф. управник"]].concat(mat),opts);
  }
  function importOpts(){ return {cyr:$("translit").checked, title:$("titleCase").checked}; }
  function addRows(list,src){
    if(!list.length){ setStatus("statusL","Није пронађен ниједан ред са адресом ("+src+").","err"); return; }
    if($("appendRows").checked) rows=rows.concat(list); else rows=list;
    saveRows(); renderList();
    setStatus("statusL","Учитано зграда: "+list.length+" ("+src+"). Укупно у списку: "+rows.length+".","ok");
  }

  $("btnFile").addEventListener("click",function(){ $("file").click(); });
  $("file").addEventListener("change",function(e){
    var f=e.target.files&&e.target.files[0]; if(!f) return;
    var ext=(f.name.split(".").pop()||"").toLowerCase(), rd=new FileReader(), opts=importOpts();
    rd.onload=function(ev){
      try{
        var list;
        if(ext==="csv"||ext==="txt") list=fromMatrix(parseCSV(String(ev.target.result)),opts);
        else{
          if(typeof XLSX==="undefined"){ setStatus("statusL","Читач .xlsx фајлова није учитан. Сачувај табелу као .csv.","err"); return; }
          var wb=XLSX.read(new Uint8Array(ev.target.result),{type:"array"});
          list=fromMatrix(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:""}),opts);
        }
        addRows(list,f.name);
      }catch(err){ setStatus("statusL","Грешка при читању фајла: "+err.message,"err"); }
    };
    if(ext==="csv"||ext==="txt") rd.readAsText(f,"utf-8"); else rd.readAsArrayBuffer(f);
    e.target.value="";
  });
  $("btnText").addEventListener("click",function(){ addRows(fromText($("lista").value,importOpts()),"текст"); });
  $("btnDemo").addEventListener("click",function(){
    $("lista").value=["Борхесова 27; Петар Петровић; 01.02.2023","Прегревица 168; Јована Јовановић; 15.01.2023","Тошин бунар 43/а","Цара Душана 112","Главна 30"].join("\n");
    addRows(fromText($("lista").value,importOpts()),"пример");
  });
  $("btnClear").addEventListener("click",function(){
    if(rows.length&&!confirm("Обрисати цео списак ("+rows.length+" зграда)?")) return;
    rows=[]; recZ=[]; recR=[]; recK=[]; saveRows(); renderList(); clearOut(); setStatus("statusL","","");
  });
  $("btnTpl").addEventListener("click",function(){
    download("sablon-spisak.csv","﻿"+
      "Улица;Број;Управник;Мандат до;Матични број;ПИБ;Адреса за коверат;Проф. управник;Број предмета;Датум;Време од;Време до;Инспектори\n"+
      "Борхесова;27;Петар Петровић;01.02.2023;18218763;110894543;Управнику стамбене заједнице, Борхесова 27, 11080 Земун;;;;;;\n"+
      "Прегревица;168;;;;;;Николица Недељковић;355-610/2026;08.06.2026;11,00;11,30;Драгана Тарбук 4246 / Давор Ђукић 4272\n","text/csv;charset=utf-8");
  });

  /* ---------- приказ списка ---------- */
  function rowWarnings(r,i,seen){
    var w=[];
    if(!r.broj) w.push("без кућног броја");
    var key=(r.ulica+" "+r.broj).toLowerCase();
    if(seen[key]!==undefined) w.push("дупликат реда "+(seen[key]+1)); else seen[key]=i;
    if(r.mandatDo&&!/^\d{2}\.\d{2}\.\d{4}$/.test(r.mandatDo)) w.push("датум мандата?");
    return w;
  }
  function visibleIdx(){
    var q=$("filtUl").value.trim().toLowerCase(), od=parseInt($("filtOd").value,10), doN=parseInt($("filtDo").value,10), out=[];
    rows.forEach(function(r,i){
      if(q&&(r.ulica+" "+r.broj).toLowerCase().indexOf(q)<0) return;
      if(!isNaN(od)&&i+1<od) return; if(!isNaN(doN)&&i+1>doN) return;
      out.push(i);
    });
    return out;
  }
  function renderList(){
    var tb=$("prevBodyL"); tb.innerHTML="";
    var vis=visibleIdx(), seen={}, warnAll=0;
    rows.forEach(function(r,i){ r._w=rowWarnings(r,i,seen); if(r._w.length) warnAll++; });
    var frag=document.createDocumentFragment();
    vis.forEach(function(i){
      var r=rows[i], tr=document.createElement("tr"); if(!r.sel) tr.className="off";
      tr.innerHTML='<td><input type="checkbox" data-i="'+i+'"'+(r.sel?" checked":"")+'></td><td>'+(i+1)+'</td><td>'+esc(r.ulica)+'</td><td>'+(esc(r.broj)||'<span style="color:#b91c1c">—</span>')+
        '</td><td>'+esc(r.stariUpravnik||"")+'</td><td>'+esc(r.mandatDo||"")+
        '</td><td class="akt">'+(r._predmet?esc(r._predmet)+'<br><small>'+esc(r._datumZ||"")+'</small>':'')+
        '</td><td class="akt">'+(r._brRes?esc(r._brRes)+'<br><small>'+esc(r._datumRes||"")+'</small>':'')+
        '</td><td class="warn">'+esc(r._w.join(", "))+'</td>';
      frag.appendChild(tr);
    });
    tb.appendChild(frag);
    var sel=rows.filter(function(r){return r.sel;}).length;
    $("prevInfoL").textContent=rows.length?("приказано "+vis.length+" од "+rows.length):"";
    $("cntL").textContent=rows.length?"("+sel+"/"+rows.length+")":"";
    $("pillL").innerHTML=rows.length?('<span class="pill">'+rows.length+' зграда</span><span class="pill">'+sel+' означено</span>'+
      (warnAll?'<span class="pill warn">'+warnAll+' са напоменом</span>':'')):'<span class="hint" style="margin:0">Списак је празан — учитај табелу или налепи адресе.</span>';
  }
  $("prevBodyL").addEventListener("change",function(e){
    var cb=e.target; if(cb.type!=="checkbox") return;
    rows[+cb.dataset.i].sel=cb.checked; cb.closest("tr").classList.toggle("off",!cb.checked); saveRows();
    var sel=rows.filter(function(r){return r.sel;}).length; $("cntL").textContent="("+sel+"/"+rows.length+")";
    $("pillL").querySelectorAll(".pill")[1].textContent=sel+" означено";
  });
  ["filtUl","filtOd","filtDo"].forEach(function(id){ $(id).addEventListener("input",renderList); });
  $("selAllVisible").addEventListener("change",function(){ var v=this.checked; visibleIdx().forEach(function(i){rows[i].sel=v;}); saveRows(); renderList(); });
  document.querySelectorAll("button[data-sel]").forEach(function(b){
    b.addEventListener("click",function(){
      var v=b.dataset.v==="1", idx=b.dataset.sel==="all"?rows.map(function(_,i){return i;}):visibleIdx();
      idx.forEach(function(i){rows[i].sel=v;}); saveRows(); renderList();
    });
  });
  function selected(){ return rows.filter(function(r){return r.sel;}); }

  /* ---------- пројекат: сачувај / учитај / ресет ---------- */
  $("btnSaveProj").addEventListener("click",function(){
    var d=new Date(), name="zemun-akti-"+d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate())+".json";
    download(name,JSON.stringify({app:"zemun-generator",version:VERSION,saved:d.toISOString(),cfg:getCfg(),rows:rows},null,1),"application/json");
  });
  $("btnLoadProj").addEventListener("click",function(){ $("fileProj").click(); });
  $("fileProj").addEventListener("change",function(e){
    var f=e.target.files&&e.target.files[0]; if(!f) return;
    var rd=new FileReader();
    rd.onload=function(ev){
      try{ var p=JSON.parse(ev.target.result); if(p.app!=="zemun-generator") throw new Error("није пројекат ове апликације");
        setCfg(p.cfg); rows=Array.isArray(p.rows)?p.rows:[]; saveCfg(); saveRows(); renderList(); clearOut();
        setStatus("statusL","Пројекат учитан: "+rows.length+" зграда, подешавања враћена.","ok"); tab("L");
      }catch(err){ setStatus("statusL","Грешка при учитавању пројекта: "+err.message,"err"); }
    };
    rd.readAsText(f,"utf-8"); e.target.value="";
  });
  $("btnReset").addEventListener("click",function(){
    if(!confirm("Вратити сва подешавања на почетне вредности и обрисати списак са овог рачунара?")) return;
    localStorage.removeItem(LS_CFG); localStorage.removeItem(LS_ROWS); location.reload();
  });

  /* ================= ЗАПИСНИК ================= */
  function inspectorsDefault(){
    var a=[];
    if($("insp1").value.trim()) a.push({ime:$("insp1").value.trim(),leg:$("leg1").value.trim()});
    if($("insp2").value.trim()) a.push({ime:$("insp2").value.trim(),leg:$("leg2").value.trim()});
    return a;
  }
  function parseInspectors(t){
    if(!t) return null;
    var out=String(t).split(/\s*[\/|]\s*/).filter(function(p){return p.trim();}).map(function(p){
      var m=p.match(/^(.*?)[\s,]+(\d{3,6})\s*\.?$/);
      return m?{ime:m[1].trim(),leg:m[2]}:{ime:p.trim(),leg:""};
    });
    return out.length?out:null;
  }
  function buildZapisnik(rec,cfg){
    var adr=esc(rec.ulica)+" број "+esc(rec.broj||"—"), mesto=esc(cfg.naselje);
    var insp=rec.inspektori.map(function(p,i){
      return '<div>'+(i+1)+'. Име и презиме <span class="b">'+esc(p.ime)+'</span>, број службене легитимације <span class="b">'+esc(p.leg)+'</span>.</div>';
    }).join("");
    var sig=cfg.showSig?('<table class="sig"><tr>'+
      '<td><div class="line"></div>'+esc(cfg.sigL)+'</td>'+
      '<td><div class="line" style="border:0"></div><span class="mp">М.П.</span></td>'+
      '<td><div class="line"></div>'+esc(cfg.sigR)+'</td></tr></table>'):"";
    var M=cfg.osnov==="mandat";
    var ident=M&&(rec.mb||rec.pib)?(', матични број '+esc(rec.mb||"—")+(rec.pib?', ПИБ '+esc(rec.pib):'')):'';
    var predmetTxt=M
      ?'провера да ли је стамбена заједница по истеку мандата управника изабрала новог управника, односно професионалног управника, и поднела пријаву за упис промене у Регистар стамбених заједница.'
      :'провера да ли се стамбена заједница регистровала – поднела пријаву за упис у Регистар стамбених заједница, односно изабрала управника или професионалног управника.';
    var subjekt=M
      ?'Инспекцијски надзор извршен код надзираног субјекта који је правно лице:<br><span class="b">СТАМБЕНА ЗАЈЕДНИЦА у улици '+adr+', у '+mesto+ident+'.</span>'
      :'Инспекцијски надзор извршен код надзираног субјекта који је нерегистровани субјект и правно лице:<br><span class="b">СТАМБЕНА ЗАЈЕДНИЦА у улици '+adr+', у '+mesto+'.</span>';
    var nalaz=M
      ?'У поступку инспекцијске контроле извршен је увид у електронску јавну базу Јединствене евиденције Регистра стамбених заједница и утврђено да је стамбена заједница на контролисаној адреси уписана у Регистар стамбених заједница'+(rec.datumReg?' дана '+esc(rec.datumReg)+'. године':'')+', да је као управник уписан/а <span class="b">'+esc(rec.stariUpravnik||"—")+'</span>, чији је мандат истекао дана <span class="b">'+esc(rec.mandatDo||"—")+'</span>. године, те да по истеку мандата није изабран нови управник, нити професионални управник, односно није поднета пријава за упис промене у Регистар, супротно одредби члана 49. Закона.'
      :'У поступку инспекцијске контроле извршен је увид у електронску јавну базу Јединствене евиденције Регистра стамбених заједница и утврђено да стамбена заједница на контролисаној адреси није уписана у Регистар стамбених заједница иако је рок за регистрацију, сходно одредби члана 138. Закона, истекао '+esc(cfg.rokReg)+'. године. Даљом провером утврђено је да контролисана Стамбена заједница није поднела пријаву за упис у Регистар код органа јединице локалне самоуправе надлежног за стамбене послове.';
    var mera=M
      ?'изабере управника или професионалног управника и поднесе пријаву за упис промене управника у Регистар стамбених заједница који се води код органа јединице локалне самоуправе надлежног за стамбене послове'
      :'региструје, односно да изабере управника или професионалног управника и поднесе пријаву за упис у Регистар стамбених заједница који се води код органа јединице локалне самоуправе надлежног за стамбене послове';
    return '<section class="zap">'+
      '<div class="hdr">'+
        '<div class="l1">Р е п у б л и к а &nbsp;С р б и ј а</div>'+
        '<div class="l2">ГРАД БЕОГРАД-ГРАДСКА ОПШТИНА ЗЕМУН</div>'+
        '<div>Одељење за инвестиције и комунално-инспекцијске послове</div>'+
        '<div>-Одсек за комуналну инспекцију-</div>'+
        '<div class="meta">Број: '+esc(rec.predmet)+'</div>'+
        '<div class="meta">Дана: '+esc(rec.datum)+'. године</div>'+
        '<div class="meta">'+esc(cfg.sediste)+'</div>'+
      '</div>'+
      '<h3 class="title">ЗАПИСНИК О ИНСПЕКЦИЈСКОМ НАДЗОРУ</h3>'+
      '<p><span class="b">Састављен дана '+esc(rec.datum)+'. године у '+esc(rec.od)+' часова у улици '+adr+', у '+mesto+'</span>, у поступку по службеној дужности, у предмету вршења ванредног, теренског и инспекцијског надзора у погледу контроле примене Закона о становању и одржавању зграда („Сл. гласник РС“, бр. 104/16 и 9/2020 – др. закон), '+predmetTxt+'</p>'+
      '<p style="margin-bottom:2pt">Инспекцијски надзор извршио/ли инспектор/и:</p>'+
      '<div class="insp">'+insp+'<div>Инспекцијски надзор извршен као '+esc(cfg.vrsta)+'.</div></div>'+
      '<p>'+subjekt+'</p>'+
      '<p>'+nalaz+'</p>'+
      '<p>Мере за отклањање незаконитости: <span class="b">Налаже се Стамбеној заједници на адреси '+adr+', у '+mesto+'</span>, да, у складу са одредбама Закона о становању и одржавању зграда, <span class="b">у року од '+esc(cfg.rokDana)+' дана од дана уручења овог записника</span>, '+mera+', <span class="b">на адреси '+esc(cfg.prijemna)+'</span>.</p>'+
      '<p>Инспекцијски надзор је завршен <span class="u">'+esc(rec.datum)+'</span>. године у <span class="u">'+esc(rec.doV)+'</span> часова.</p>'+
      '<p>Записник је сачињен у '+esc(cfg.primeraka)+' истоветна примерка, од којих се један доставља надзираном субјекту – лепљењем на улазна врата објекта, дана <span class="u">'+esc(rec.datumLep)+'</span>. године.</p>'+
      (cfg.zavrsna?'<p>'+esc(cfg.zavrsna)+'</p>':'')+
      sig+'</section>';
  }
  function cfgZ(){
    return { naselje:$("naselje").value.trim()||"Земуну", sediste:$("sedisteKratko").value.trim(),
      prijemna:$("prijemna").value.trim(), rokDana:$("rokDana").value.trim()||"10", rokReg:$("rokReg").value.trim(),
      primeraka:$("primeraka").value.trim()||"3", showSig:$("showSig").checked,
      sigL:$("sigL").value, sigR:$("sigR").value, vrsta:$("vrsta").value, osnov:$("osnovZ").value, zavrsna:$("zavrsnaZ").value.trim() };
  }
  function generateZ(){
    var sel=selected();
    if(!sel.length){ setStatus("statusZ","Нема означених зграда — у кораку 1 учитај списак и означи зграде.","err"); return false; }
    var def=inspectorsDefault();
    if(!def.length){ setStatus("statusZ","Унеси бар једног инспектора.","err"); return false; }
    var cfg=cfgZ();
    document.documentElement.style.setProperty("--fs",$("fsize").value+"pt");
    var next=makeNumberer($("predmet").value,$("autoNum").checked,parseInt($("korak").value,10));
    var traj=parseInt($("trajanje").value,10)||0, t0=toMin($("vremeOd").value), t1=toMin($("vremeDo").value);
    var datum=$("datum").value.trim(), datumLep=$("datumLep").value.trim()||datum;
    var bezMandata=0;
    recZ=sel.map(function(r,i){
      var auto=next(), od=r.od||$("vremeOd").value.trim(), doV=r["do"]||$("vremeDo").value.trim();
      if(traj>0&&t0!==null&&!r.od){ od=fromMin(t0+i*traj); doV=fromMin(t0+(i+1)*traj); }
      else if(traj>0&&t0!==null&&t1!==null&&!r.od){ od=fromMin(t0+i*traj); doV=fromMin(t0+i*traj+(t1-t0)); }
      if(cfg.osnov==="mandat"&&!r.mandatDo) bezMandata++;
      return { src:r, ulica:r.ulica, broj:r.broj, mb:r.mb, pib:r.pib, datumReg:r.datumReg, stariUpravnik:r.stariUpravnik, mandatDo:r.mandatDo,
        predmet:r.predmet||auto, datum:r.datum||datum, od:od, doV:doV, datumLep:datumLep,
        inspektori:parseInspectors(r.insp)||def };
    });
    recZ.forEach(function(z){ z.src._predmet=z.predmet; z.src._datumZ=z.datum; });
    saveRows(); renderList();
    setOut(recZ.map(function(r){ return buildZapisnik(r,cfg); }).join(""),"Z","");

    var tb=$("prevBodyZ"); tb.innerHTML="";
    var n=Math.min(recZ.length,100);
    for(var i=0;i<n;i++){ var r=recZ[i], tr=document.createElement("tr");
      tr.innerHTML="<td>"+(i+1)+"</td><td>"+esc(r.ulica)+"</td><td>"+(esc(r.broj)||'<span style="color:#b91c1c">—</span>')+
        "</td><td>"+esc(r.predmet)+"</td><td>"+esc(r.datum)+"</td><td>"+esc(r.od)+"–"+esc(r.doV)+"</td><td>"+esc(r.inspektori.map(function(p){return p.ime;}).join(", "))+"</td>";
      tb.appendChild(tr); }
    $("prevWrapZ").style.display="block";
    $("prevMoreZ").textContent=recZ.length>n?("Приказано првих "+n+" од "+recZ.length+"."):"";

    var bez=recZ.filter(function(r){return !r.broj;}).length;
    var fit=fitCheck(buildZapisnik(longest(recZ),cfg));
    setStatus("statusZ","Генерисано записника: "+recZ.length+" · страна: "+(fit.ok?recZ.length:recZ.length+"+")+
      (bez?" · "+bez+" адреса без кућног броја":"")+
      (bezMandata?" · "+bezMandata+" без датума истека мандата (у тексту ће стајати „—“)":"")+
      (fit.ok?"":" · ПАЖЊА: најдужи записник прелази на другу страну ("+fit.pct+"%) — смањи величину слова"), (fit.ok&&!bezMandata)?"ok":"err");
    $("pillZ").innerHTML='<span class="pill">'+recZ.length+' записника</span>'+
      '<span class="pill'+(fit.ok?'':' warn')+'">'+(fit.ok?recZ.length+' страна · 1 по згради':'прелази страну')+'</span>'+
      (bez?'<span class="pill warn">'+bez+' без броја</span>':'');
    return true;
  }
  function longest(recs){
    var best=recs[0],max=-1;
    recs.forEach(function(r){
      var L=(r.ulica+r.broj+r.predmet+(r.stariUpravnik||"")).length+(r.inspektori?r.inspektori.reduce(function(a,p){return a+p.ime.length;},0):0);
      if(L>max){max=L;best=r;}
    });
    return best;
  }
  function fitCheck(html){
    var probe=document.createElement("div");
    probe.style.cssText="position:absolute;left:-9999px;top:0;width:176mm;visibility:hidden";
    probe.innerHTML=html; document.body.appendChild(probe);
    var el=probe.firstChild;
    el.style.cssText+=";max-width:none;padding:0;margin:0;box-shadow:none;width:176mm";
    var h=el.getBoundingClientRect().height;
    document.body.removeChild(probe);
    var limit=264/25.4*96;
    return { ok:h<=limit, pct:Math.round(h/limit*100) };
  }
  function exportXlsx(name,head,data){
    if(typeof XLSX==="undefined"){ alert("Извоз у .xlsx није доступан."); return; }
    var ws=XLSX.utils.aoa_to_sheet([head].concat(data)), wb=XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb,ws,"Evidencija"); XLSX.writeFile(wb,name);
  }
  /* Брисање пробних аката (22.08.2026): власник је правио пробне записнике и
     решења и питао како да их обрише. Скида се САМО евиденција са означених
     зграда; списак и подешавања остају. */
  $("btnClearAkti").addEventListener("click",function(){
    var oz=rows.filter(function(r){return r.sel;});
    if(!oz.length){ setStatus("statusL","Означи зграде којима треба скинути акте.","err"); return; }
    var sa=oz.filter(function(r){return r._predmet||r._brRes;}).length;
    if(!sa){ setStatus("statusL","Означене зграде немају уписане акте.",""); return; }
    if(!confirm("Обрисати записник и решење са "+sa+" означених зграда? Одштампани папир ово не поништава — само евиденцију у апликацији.")) return;
    oz.forEach(function(r){ delete r._predmet; delete r._datumZ; delete r._brRes; delete r._datumRes; delete r._upravnik; });
    saveRows(); renderList(); clearOut();
    setStatus("statusL","Обрисани акти за "+sa+" зграда.","ok");
  });

  /* Цела евиденција: све зграде са списка и шта им је издато — и оне без
     иједног акта, да се види за коју НИЈЕ. */
  $("btnXlsE").addEventListener("click",function(){
    if(!rows.length){ setStatus("statusL","Списак је празан.","err"); return; }
    exportXlsx("evidencija-akata-"+today().replace(/\./g,"-")+".xlsx",
      ["улица","број","управник (уписан)","мандат до","мат. број","записник бр.","записник датум","решење бр.","решење датум","именовани управник"],
      rows.map(function(r){ return [r.ulica,r.broj,r.stariUpravnik||"",r.mandatDo||"",r.mb||"",r._predmet||"",r._datumZ||"",r._brRes||"",r._datumRes||"",r._upravnik||""]; }));
  });
  $("btnXlsZ").addEventListener("click",function(){
    if(!recZ.length&&!generateZ()) return;
    exportXlsx("evidencija-zapisnici-"+$("datum").value.replace(/\./g,"-")+".xlsx",
      ["Улица","Број","Број предмета","Датум","Време од","Време до","Инспектори","Управник (уписан)","Мандат до","Матични број","ПИБ"],
      recZ.map(function(r){ return [r.ulica,r.broj,r.predmet,r.datum,r.od,r.doV,r.inspektori.map(function(p){return p.ime+" "+p.leg;}).join(" / "),r.stariUpravnik||"",r.mandatDo||"",r.mb||"",r.pib||""]; }));
  });

  /* ================= РЕШЕЊЕ ================= */
  var ZAKON='Закона о становању и одржавању зграда (,,Сл.гласник РС“, број 104/16 и 9/2020 – др. закон)';
  var ZUP='Закона о општем управном поступку (,,Сл. гласник РС“, број 18/16 и 95/2018 – аутентично тумачење)';

  function parseUpravnici(txt){
    var list=[];
    String(txt).split(/\r?\n/).forEach(function(l){
      if(!l.trim()) return;
      var c=l.split(/\s*;\s*/);
      var o={ ime:(c[0]||"").trim(), adresa:(c[1]||"").trim(), jmbg:(c[2]||"").trim(), licenca:(c[3]||"").trim() };
      if(o.ime) list.push(o);
    });
    return list;
  }
  function findUpravnik(name,list){
    if(!list.length) return null;
    if(!name) return list[0];
    var n=name.toLowerCase().replace(/\s+/g," ").trim();
    if(/^\d+$/.test(n) && list[parseInt(n,10)-1]) return list[parseInt(n,10)-1];
    for(var i=0;i<list.length;i++){ if(list[i].ime.toLowerCase()===n) return list[i]; }
    for(var j=0;j<list.length;j++){ if(list[j].ime.toLowerCase().indexOf(n)>-1||n.indexOf(list[j].ime.toLowerCase())>-1) return list[j]; }
    return null;
  }
  function buildResenje(r,cfg){
    var SZ=esc(r.ulica)+" "+esc(r.broj);
    var SZC=cfg.szCaps ? esc(r.ulica).toUpperCase()+" "+esc(r.broj).toUpperCase() : SZ;
    var ulBr='у улици '+esc(r.ulica)+' кућни бр. '+esc(r.broj);
    var u=r.up, uid=esc(u.ime)+' из '+esc(u.adresa)+', ЈМБГ ('+esc(u.jmbg)+')';
    var M=cfg.osnov==="mandat";
    var osnovCl=M?'члана 57. став 1. тачка 2)':'члана 57. став 1. тачка 1)';
    var akt=M?'записник/решење':'решење';
    var utvrdjeno=M
      ?'утврђено да је предметној стамбеној заједници истекао мандат уписаног управника <span class="b">'+esc(r.stariUpravnik||"—")+'</span> дана '+esc(r.mandatDo||"—")+'. године, те да по истеку мандата није изабран нови управник у складу са чланом 49. овог закона, нити је поднета пријава за упис промене у Регистар стамбених заједница'
      :'утврђено да се предметна стамбена заједница није регистровала у складу са овим законом, односно изабрала и регистровала управника у складу са овим законом';
    var nalog=M?'да изабере управника, односно професионалног управника, без одлагања':'да се региструје без одлагања';
    var registar=M
      ?'и утврдио да је стамбена заједница уписана у Регистар стамбених заједница'+(r.mb?' под матичним бројем '+esc(r.mb):'')+', да је мандат уписаног управника истекао дана '+esc(r.mandatDo||"—")+'. године и да није поднета пријава за упис промене управника, нити је у Јединственој евиденцији Регистра стамбених заједница Републичког геодетског завода уписан нови управник.'
      :'и утврдио да није поднета пријава за упис стамбене заједнице, нити је иста регистрована у Јединственој евиденцији Регистра стамбених заједница Републичког геодетског завода.';
    return '<section class="res">'+
      '<div class="hdr">'+
        '<div class="l2">РЕПУБЛИКА СРБИЈА – ГРАД БЕОГРАД</div>'+
        '<div class="l2">ГРАДСКА ОПШТИНА ЗЕМУН</div>'+
        '<div>Одељење за имовинско-правне,</div>'+
        '<div>стамбене и послове комуналне</div>'+
        '<div>инспекције и извршења</div>'+
        '<div>Број: '+esc(r.brRes)+'</div>'+
        '<div>Датум: '+esc(r.datumRes)+'. године</div>'+
        '<div>'+esc(cfg.sediste)+'</div>'+
      '</div>'+
      '<p>Одељење за имовинско-правне, стамбене и послове комуналне инспекције и извршења Управе Градске општине Земун, решавајући по пријави Комуналног инспектора '+esc(r.inspektorGen)+', Одсек комуналне инспекције градске општине Земун под бројем '+esc(r.brPrijave)+' од '+esc(r.datPrijave)+' године за увођење принудне управе стамбеној заједници '+esc(r.ulica)+' број '+esc(r.broj)+', именовањем професионалног управника, на основу члана 57. '+ZAKON+', и на основу члана 136. '+ZUP+', доноси:</p>'+
      '<h3 class="title">Р Е Ш Е Њ Е</h3>'+
      '<p><span class="b">I УВОДИ СЕ</span> принудна управа у СТАМБЕНУ ЗАЈЕДНИЦУ <span class="b">'+SZC+'</span>, насељено место '+esc(cfg.mesto)+', општина '+esc(cfg.opstina)+'.</p>'+
      '<p><span class="b">II ИМЕНУЈЕ СЕ</span> <span class="i">'+uid+'</span>, који је уписан у регистар професионалних управника, број лиценце ('+esc(u.licenca)+') издате од стране Привредне коморе Србије, за <span class="b">ПРОФЕСИОНАЛНОГ УПРАВНИКА СТАМБЕНЕ ЗАЈЕДНИЦЕ у улици '+esc(r.ulica)+' кућни бр. '+esc(r.broj)+'</span>.</p>'+
      '<p><span class="b">III ОБАВЕЗУЈЕ се</span> Професионални управник '+uid+' број лиценце ('+esc(u.licenca)+'), да донесе одлуку о трошковима одржавања и управљања зградом, у складу са одлуком јединице локалне самоуправе, уз предходну сагласност надлежног органа јединице локалне самоуправе.</p>'+
      '<p><span class="b">IV</span> Власници посебних делова СТАМБЕНЕ ЗАЈЕДНИЦЕ <span class="b">'+SZC+'</span>, дужни су да измирују новчане обавезе на име свог учешћа у трошковима текућег одржавања и трошковима управљања зградом односно трошковима накнаде за послове професионалног управљања.</p>'+
      '<p><span class="b">V</span> Професионални управник ће вршити послове управљања све док стамбена заједница не донесе одлуку о избору управника или док не закључи уговор о професионалном управљању.</p>'+
      '<h4 class="obraz">О б р а з л о ж е њ е</h4>'+
      '<p>Комунални инспектор Одсека комуналне инспекције Управе градске општине Земун поднео је Одсеку за имовинско-правне и стамбене послове Управе градске општине Земун пријаву под бројем '+esc(r.brPrijave)+' за увођење принудне управе у Стамбеној заједници '+SZC+' '+ulBr+', именовањем професионалног управника на основу '+osnovCl+' а у вези члана 125. став 4. '+ZAKON+'. Уз пријаву Комунални инспектор доставио је '+akt+' Одељења за инспекцијске послове и извршење Управе градске општине Земун бр. '+esc(r.brRanijeg)+' од '+esc(r.datRanijeg)+' године.</p>'+
      '<p>Увидом у пријаву утврђује се да је Комунални инспектор дана '+esc(r.datNadzora)+' године извршио инспекцијски надзор над стамбеном заједницом '+SZC+' '+ulBr+', у ком поступку је '+utvrdjeno+'. Такође у пријави, Комунални инспектор констатује да је у вршењу инспекцијског надзора у смислу члана 125. став 2. '+ZAKON+', предметној стамбеној заједници наложио актом Одељења за инспекцијске послове и извршење Управе градске општине Земун бр. '+esc(r.brRanijeg)+' '+nalog+', те да предметна стамбена заједница није поступила по налогу.</p>'+
      '<p>Увидом у '+akt+' Одсека комуналне инспекције Управе градске општине Земун бр. '+esc(r.brRanijeg)+' од '+esc(r.datRanijeg)+' године утврђује се да је Комунални инспектор '+esc(r.inspektor)+', Одсека комуналне инспекције градске општине Земун, у вршењу инспекцијског надзора над надзираним субјектом СТАМБЕНА ЗАЈЕДНИЦА '+SZC+' '+ulBr+', у складу са чланом 125. став 2. '+ZAKON+', предметној стамбеној заједници '+ulBr+', наложио '+nalog+'.</p>'+
      '<p>Такође овај орган управе у смислу члана 9. став 3. и члана 103. '+ZUP+' по службеној дужности извршио је увид у податке Регистра стамбених заједница Одсека за имовинско-правне и стамбене послове Управе Градске општине Земун '+registar+'</p>'+
      '<p>Чланом 57. '+ZAKON+' прописано је:</p>'+
      '<p class="q">,,Принудна управа уводи се поверавањем послова управљања професионалном управнику у случају да: 1) пријава за упис стамбене заједнице не буде поднета у складу са чланом 40. став 4. овог закона, 2) по истеку и престанку мандата из било ког разлога није изабран нови управник у складу са чланом 49. овог закона.“</p>'+
      '<p class="q">Поступак увођења принудне управе именовањем професионалног управника покреће се подношењем пријаве надлежног инспектора или власника посебног дела у складу са овим законом.</p>'+
      '<p class="q">Поступак из става 2. овог члана води надлежна општинска, односно градска управа, која у складу са законом којим се уређује општи управни поступак, решењем именује професионалног управника са листе која се води у регистру професионалних управника.</p>'+
      '<p class="q">Против решења из става 3. овог члана може се изјавити жалба општинском, односно градском већу надлежне јединице локалне самоуправе у року од (осам дана) од дана достављања, уколико жалба не одлаже извршење решења.</p>'+
      '<p class="q">Професионални управник врши послове управљања све док стамбена заједница не донесе одлуку о избору управника или док не закључи уговор о професионалном управљању.“</p>'+
      (M?'<p>Чланом 49. став 1. истог закона прописано је да се мандат управника бира на време од четири године, ако одлуком о избору није одређено краће време, а ставом 2. да по истеку мандата исто лице може бити поново изабрано за управника.</p>':'')+
      '<p>Чланом 64. став 1. '+ZAKON+' прописано је: ,,Власник посебног дела зграде дужан је да учествује у трошковима одржавања заједничких делова зграде и земљишта за редовну употребу зграде и управљања зградом.“</p>'+
      '<p>Чланом 64. став 4. истог закона прописано је: ,,У случају принудно постављеног професионалног управника, висина накнаде коју ће плаћати власници посебних делова одређује се одлуком јединице локалне самоуправе. Професионални управник именован у поступку принудне управе доноси одлуку о трошковима одржавања и управљања зградом, у складу са одлуком јединице локалне самоуправе из става 1. и 3. овог члана, уз претходну сагласност надлежног органа јединице локалне самоуправе.“</p>'+
      '<p>На основу свега напред наведеног, Одељење за имовинско правне и стамбене послове градске општине Земун је утврдило да су испуњени законски услови за увођење принудне управе у стамбеној заједници '+esc(r.ulica)+' бр. '+esc(r.broj)+', именовањем професионалног управника са Листе професионалних управника који задовољавају услов да буду именовани за професионалног управника за принудну управу која се води у Регистру професионалних управника Привредне коморе Србије у складу са Упуством за регистрацију стамбених заједница и вођење регистра Министарства грађевинарства, саобраћаја и инфраструктуре РС, на основу '+osnovCl+', а у вези '+(M?'члана 49., ':'')+'члана 2. и члана 64. '+ZAKON+' па је применом прописа из увода решења одлучено као у диспозитиву овог решења.</p>'+
      '<p class="noind" style="margin-top:10pt"><span class="b u">Упуство о правном средству</span>: Против овог решења може се изјавити жалба општинском, односно градском већу, у року од 8 (осам) дана од дана пријема овог решења, а преко овог Одељења са доказом о плаћеној административној такси у износу од '+esc(cfg.taksa)+' динара на жиро рачун '+esc(cfg.racun)+' са позивом на број '+esc(cfg.poziv)+' прималац ГО Земун.</p>'+
      '<p class="noind">Решено у Одељењу за имовинско правне и стамбене послове Управе градске општине Земун.</p>'+
      '<p>Дана '+esc(r.datumRes)+'. године, под бројем '+esc(r.brRes)+'.</p>'+
      '<div class="dostava">'+
        '<div class="potpis">'+esc(cfg.funkcija)+'<br>'+esc(cfg.potpisnik)+'<div class="line"></div></div>'+
        'Решење доставити:'+
        '<ul><li>Комуналном инспектору</li><li>Професионалном управнику</li><li>Стамбеној заједници преко професионалног управника</li><li>Архиви</li><li>у Евиденцију</li></ul>'+
        '<div class="clear"></div>'+
      '</div>'+
    '</section>';
  }
  function generateR(){
    var sel=selected();
    if(!sel.length){ setStatus("statusR","Нема означених зграда — у кораку 1 означи зграде за које се праве решења.","err"); return false; }
    var lista=parseUpravnici($("upravnici").value);
    if(!lista.length){
      /* Решење ИМЕНУЈЕ професионалног управника — без њега нема шта да се
         одштампа. Порука каже где се уписује и одмах води тамо (22.08.2026:
         власник је кликнуо „Решења“ и „није се десило ништа“). */
      setStatus("statusR","Решење именује професионалног управника, а није уписан ниједан. У кораку 2, картица „Решење — регистратор“, упиши: име; адреса у генитиву; ЈМБГ; број лиценце.","err");
      var polje=$("upravnici"); if(polje){ polje.scrollIntoView({behavior:"smooth",block:"center"}); setTimeout(function(){ polje.focus(); },400); }
      return false;
    }
    var losJmbg=lista.filter(function(u){ return !jmbgOk(u.jmbg); }).map(function(u){ return u.ime; });

    var cfg={ sediste:$("sedisteR").value.trim(), mesto:$("mestoR").value.trim(), opstina:$("opstinaR").value.trim(),
      taksa:$("taksa").value.trim(), racun:$("racun").value.trim(), poziv:$("pozivBr").value.trim(),
      funkcija:$("funkcija").value.trim(), potpisnik:$("potpisnik").value.trim(),
      szCaps:$("szVelika").value==="1", osnov:$("osnovR").value };
    var auto=$("autoNumR").checked, step=parseInt($("korakR").value,10);
    var nRes=makeNumberer($("brRes").value,auto,step), nPr=makeNumberer($("brPrijave").value,auto,step);
    var rr=$("roundRobin").checked, izZ=$("izZapisnika").checked;

    var nedostaje=[], bezMandata=0;
    recR=sel.map(function(o,i){
      var u=rr&&!o.profUpravnik?lista[i%lista.length]:findUpravnik(o.profUpravnik,lista);
      if(!u){ nedostaje.push((i+1)+". "+o.profUpravnik); u={ime:o.profUpravnik||"—",adresa:"—",jmbg:"—",licenca:"—"}; }
      var ar=nRes(), ap=nPr();
      if(cfg.osnov==="mandat"&&!o.mandatDo) bezMandata++;
      var ran=o.brRanijeg||(izZ&&o._predmet)||$("brRanijeg").value.trim();
      var datRan=o.datRanijeg||(izZ&&o._predmet&&o._datumZ)||$("datRanijeg").value.trim();
      var datN=o.datNadzora||(izZ&&o._datumZ)||$("datNadzora").value.trim();
      /* Пријава инспектора (22.08.2026): кад број пријаве није уписан, пријава
         ЈЕ записник из ове сесије — исти број и датум. Раније је ту стајао
         измишљени пример (355-153/2019) који би се одштампао као прави; без
         примера остајала је рупа „под бројем  од  године“. */
      var pocetniBrPr=$("brPrijave").value.trim();
      var brPr=o.brPrijave||(pocetniBrPr?ap:((izZ&&o._predmet)||ap));
      var datPr=o.datPrijave||$("datumPrijave").value.trim()||(izZ&&o._datumZ)||$("datumRes").value.trim();
      return { src:o, ulica:o.ulica, broj:o.broj, up:u, mb:o.mb, stariUpravnik:o.stariUpravnik, mandatDo:o.mandatDo,
        brRes:o.brRes||ar, brPrijave:brPr,
        datPrijave:datPr,
        brRanijeg:ran, datRanijeg:datRan, datNadzora:datN,
        datumRes:$("datumRes").value.trim(), inspektor:$("inspektorR").value.trim(),
        inspektorGen:$("inspektorGen").value.trim()||uGenitiv($("inspektorR").value.trim()) };
    });
    /* ЕВИДЕНЦИЈА (22.08.2026): решење се памти НА ЗГРАДИ као и записник, да
       се зна за коју је издато — власник: „да се зна за коју смо зграду
       издали а за коју не“. Види се у колонама списка и у извозу евиденције. */
    recR.forEach(function(r){ r.src._brRes=r.brRes; r.src._datumRes=r.datumRes; r.src._upravnik=r.up.ime; });
    saveRows(); renderList();
    setOut(recR.map(function(r){ return buildResenje(r,cfg); }).join(""),"R","");

    var tb=$("prevBodyR"); tb.innerHTML="";
    var n=Math.min(recR.length,100);
    for(var i=0;i<n;i++){ var r=recR[i], tr=document.createElement("tr");
      tr.innerHTML="<td>"+(i+1)+"</td><td>"+esc(r.ulica)+"</td><td>"+(esc(r.broj)||'<span style="color:#b91c1c">—</span>')+
        "</td><td>"+esc(r.brRes)+"</td><td>"+esc(r.up.ime)+"</td><td>"+esc(r.up.licenca)+"</td><td>"+esc(r.brRanijeg)+"</td>";
      tb.appendChild(tr); }
    $("prevWrapR").style.display="block";
    $("prevMoreR").textContent=recR.length>n?("Приказано првих "+n+" од "+recR.length+"."):"";

    var bez=recR.filter(function(r){return !r.broj;}).length;
    var msg="Генерисано решења: "+recR.length+
      (bez?" · "+bez+" адреса без кућног броја":"")+
      (bezMandata?" · "+bezMandata+" без датума истека мандата":"")+
      (nedostaje.length?" · управник није нађен у регистру: "+nedostaje.slice(0,5).join(", "):"")+
      (losJmbg.length?"\nПАЖЊА: ЈМБГ не пролази контролну цифру: "+losJmbg.join(", "):"");
    setStatus("statusR",msg,(nedostaje.length||losJmbg.length||bezMandata)?"err":"ok");
    $("pillR").innerHTML='<span class="pill">'+recR.length+' решења</span>'+
      (nedostaje.length?'<span class="pill warn">'+nedostaje.length+' без управника</span>':'<span class="pill">управници повезани</span>');
    return true;
  }
  $("btnXlsR").addEventListener("click",function(){
    if(!recR.length&&!generateR()) return;
    exportXlsx("evidencija-resenja-"+$("datumRes").value.replace(/\./g,"-")+".xlsx",
      ["Улица","Број","Број решења","Датум решења","Број пријаве","Ранији акт","Датум ранијег акта","Проф. управник","Лиценца","Матични број СЗ"],
      recR.map(function(r){ return [r.ulica,r.broj,r.brRes,r.datumRes,r.brPrijave,r.brRanijeg,r.datRanijeg,r.up.ime,r.up.licenca,r.mb||""]; }));
  });

  /* ================= КОВЕРТЕ / НАЛЕПНИЦЕ ================= */
  function fill(tpl,r){
    return String(tpl||"").replace(/\{(улица|број|назив|коверат|управник|предмет)\}/g,function(m,k){
      return {"улица":r.ulica,"број":r.broj,"назив":r.naziv||("СТАМБЕНА ЗАЈЕДНИЦА "+r.ulica+" "+r.broj),"коверат":r.koverat||"","управник":r.stariUpravnik||"","предмет":r._predmet||""}[k]||"";
    }).trim();
  }
  function generateK(){
    var sel=selected();
    if(!sel.length){ setStatus("statusK","Нема означених зграда.","err"); return false; }
    var fmt=$("fmtK").value, tpl=$("tplK").value, pos=$("posK").value.trim(), skip=parseInt($("skipK").value,10)||0;
    document.documentElement.style.setProperty("--fsk",$("fsK").value+"pt");
    recK=sel.map(function(r){ return fill(tpl,r); });
    var html="", page="";
    if(fmt==="l2x7"||fmt==="l3x8"){
      var per=fmt==="l2x7"?14:24, cells=[];
      for(var s=0;s<skip;s++) cells.push(null);
      recK.forEach(function(t){ cells.push(t); });
      for(var i=0;i<cells.length;i+=per){
        var chunk=cells.slice(i,i+per); while(chunk.length<per) chunk.push(null);
        html+='<div class="sheet '+fmt+'">'+chunk.map(function(t){ return t===null?'<div class="lbl empty"></div>':'<div class="lbl">'+(pos?'<div style="font-size:.75em;color:#333;margin-bottom:3mm">'+esc(pos).replace(/\n/g,"<br>")+'</div>':'')+esc(t)+'</div>'; }).join("")+'</div>';
      }
      page="@page{size:A4;margin:0}";
    } else {
      html=recK.map(function(t){ return '<div class="sheet '+fmt+'"><div class="env">'+(pos?'<div class="from">'+esc(pos)+'</div>':'')+'<div class="to">'+esc(t)+'</div></div></div>'; }).join("");
      page=fmt==="c6"?"@page{size:162mm 114mm;margin:0}":"@page{size:220mm 110mm;margin:0}";
    }
    setOut(html,"K",page);
    var listova=document.querySelectorAll("#out .sheet").length;
    setStatus("statusK","Генерисано: "+recK.length+" адреса · "+listova+(fmt.charAt(0)==="l"?" листова налепница":" коверата")+".","ok");
    $("pillK").innerHTML='<span class="pill">'+recK.length+' адреса</span><span class="pill">'+listova+' за штампу</span>';
    return true;
  }

  /* ---------- излаз / штампа ---------- */
  function setOut(html,m,page){
    mode=m; $("out").innerHTML=html; $("out").classList.add("on");
    $("pageStyle").textContent=page||"@page{size:A4;margin:18mm 17mm 15mm}";
  }
  function clearOut(){ mode=""; recZ=[]; recR=[]; recK=[]; $("out").innerHTML=""; $("out").classList.remove("on");
    ["prevWrapZ","prevWrapR"].forEach(function(id){ $(id).style.display="none"; }); ["pillZ","pillR","pillK"].forEach(function(id){ $(id).innerHTML=""; }); }
  /* Штампа УВЕК прави документе изнова (22.08.2026). Раније је прескакала
     израду кад је иста врста већ била направљена — па је, кад се у
     међувремену промени избор зграда, штампала СТАРИ избор: означене три,
     одштампан један. Израда за 665 зграда траје пола секунде; нема шта да
     се штеди. */
  function doPrint(m,gen){ if(!gen()) return; setTimeout(function(){ window.print(); },80); }
  $("btnGenZ").addEventListener("click",generateZ);
  $("btnGenR").addEventListener("click",generateR);
  $("btnGenK").addEventListener("click",generateK);
  $("btnPrintZ").addEventListener("click",function(){ doPrint("Z",generateZ); });
  $("btnPrintR").addEventListener("click",function(){ doPrint("R",generateR); });
  $("btnPrintK").addEventListener("click",function(){ doPrint("K",generateK); });

  /* ---------- табови, датуми, генитив ---------- */
  var TABS={L:"panelL",Z:"panelZ",R:"panelR",K:"panelK",H:"panelH"};
  function tab(which){ for(var k in TABS){ $(TABS[k]).classList.toggle("on",k===which); $("tab"+k).classList.toggle("on",k===which); } }
  for(var k in TABS){ (function(k){ $("tab"+k).addEventListener("click",function(){ tab(k); }); })(k); }
  document.querySelectorAll("a.today").forEach(function(a){ a.addEventListener("click",function(e){ e.preventDefault(); $(a.dataset["for"]).value=today(); saveCfg(); }); });

  var genDirty=false;
  $("inspektorGen").addEventListener("input",function(){ genDirty=true; });
  /* Генитив имена и презимена (22.08.2026, допуњено за женска имена).
     Раније: „Драгана Тарбук“ → „Драгана Тарбука“ — мушко правило на женском
     имену. Сада се род чита из ИМЕНА (прве речи): ако се завршава на -а,
     то је женско име → -е, а презиме се НЕ мења (Тарбук, Ковачевић остају).
     Мушко: Милан Антић → Милана Антића. Није савршено (Никола, Саша), али
     погађа огромну већину; за остало постоји поље „у генитиву“. */
  function uGenitiv(full){
    var w=String(full||"").trim().split(/\s+/);
    if(!w.length||!w[0]) return "";
    var zensko=/[аА]$/.test(w[0]);
    return w.map(function(x,i){
      if(zensko) return i===0 ? x.slice(0,-1)+"е" : x;
      if(/ић$/.test(x)) return x+"а";
      if(/[аА]$/.test(x)) return x.slice(0,-1)+"е";
      if(/[оеиуО]$/.test(x)) return x.slice(0,-1)+"а";
      return x+"а";
    }).join(" ");
  }
  $("inspektorR").addEventListener("input",function(){ if(!genDirty) $("inspektorGen").value=uGenitiv($("inspektorR").value); });

  /* ---------- покретање ---------- */
  try{ setCfg(JSON.parse(localStorage.getItem(LS_CFG)||"null")); }catch(e){}
  try{ rows=JSON.parse(localStorage.getItem(LS_ROWS)||"[]")||[]; }catch(e){ rows=[]; }
  if(!$("zavrsnaZ").value) $("zavrsnaZ").value=ZAVRSNA[$("osnovZ").value];
  $("ver").textContent=VERSION;
  renderList();
  if(rows.length) setStatus("statusL","Списак од "+rows.length+" зграда је враћен из меморије прегледача.","");

  if("serviceWorker" in navigator && /^https?:/.test(location.protocol)){
    navigator.serviceWorker.register("sw.js").then(function(){ $("offline").style.display="inline-block"; }).catch(function(){});
  }

  window.__app={generateZ:generateZ,generateR:generateR,generateK:generateK,rows:function(){return rows;},fromMatrix:fromMatrix,fromText:fromText};
})();

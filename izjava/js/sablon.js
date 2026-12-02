/* Образац ИПР-3/26 — чиста шаблон-функција (ради и у прегледачу и у Node-у).
   d = подаци бирача, s = подешавања (предлагач, кандидат, оверитељ…) */
(function(root){
  "use strict";
  function esc(x){ return String(x==null?"":x).replace(/[&<>]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c];}); }
  function jmbgBoxes(j){
    j=String(j||"").replace(/\D/g,"");
    var out="";
    for(var i=0;i<13;i++) out+='<span class="bx">'+(j[i]||"")+'</span>';
    return '<span class="jmbg">'+out+'</span>';
  }
  function buildIzjava(d,s){
    return '<section class="izj">'+
      '<div class="obr">Образац ИПР-3/26</div>'+
      '<h1>И З Ј А В А</h1>'+
      '<h2>БИРАЧА ДА ПОДРЖАВА ПРЕДЛОГ КАНДИДАТА<br>ЗА ПРЕДСЕДНИКА РЕПУБЛИКЕ</h2>'+
      '<p class="c pod">ПОДРЖАВАМ ПРЕДЛОГ КОЈИ ПОДНОСИ</p>'+
      '<div class="fld c">'+
        '<div class="v">'+esc(s.predlagac1)+'</div>'+
        (s.predlagac2?'<div class="v">'+esc(s.predlagac2)+'</div>':'')+
        '<div class="line"></div>'+
        '<div class="cap">(назив предлагача кандидата – назив политичке странке/страначке коалиције/групе грађана)</div>'+
      '</div>'+
      '<p class="c" style="margin:3mm 0 1.5mm">да КАНДИДАТ ЗА ПРЕДСЕДНИКА РЕПУБЛИКЕ<br>на изборима расписаним за '+esc(s.datumIzbora)+' године буде</p>'+
      '<div class="fld c"><div class="v kand">'+esc(s.kandidat)+'</div><div class="line"></div><div class="cap">(име и презиме кандидата)</div></div>'+
      '<p class="birac">Б И Р А Ч</p>'+
      '<div class="blok">'+
        '<div class="fld"><div class="v">&nbsp;</div><div class="line"></div><div class="cap c">(потпис)</div></div>'+
        '<div class="fld"><div class="v">'+esc(d.ime)+'</div><div class="line"></div><div class="cap c">(име и презиме)</div></div>'+
        '<div class="fld">'+jmbgBoxes(d.jmbg)+'<div class="cap c">(ЈМБГ)</div></div>'+
        '<div class="fld"><div class="v">'+esc(d.mesto)+'</div><div class="line"></div></div>'+
        '<div class="fld"><div class="v">'+esc(d.adresa)+'</div><div class="line"></div><div class="cap c">(место и адреса пребивалишта)</div></div>'+
      '</div>'+
      '<p class="ov">Потврђује се да је <span class="ib"><span class="v">'+esc(d.ime)+'</span><span class="cap">(име и презиме)</span></span>, рођен/а <span class="ib uzi"><span class="v">'+esc(d.datRodj)+'</span><span class="cap">(датум рођења)</span></span>,</p>'+
      '<p class="ov">из <span class="ib siri"><span class="v">'+esc(d.mesto)+(d.mesto&&d.adresa?", ":"")+esc(d.adresa)+'</span><span class="cap">(место и адреса становања)</span></span>,</p>'+
      '<p class="ov">у присуству овлашћеног оверитеља својеручно потписао ову исправу.--------------------</p>'+
      '<p class="ov">Идентитет подносиоца исправе утврђен је увидом у <span class="ib kraj"><span class="v">'+esc(d.dok)+'</span></span></p>'+
      '<div class="fld" style="margin-top:0"><div class="line"></div><div class="cap c">(назив службеног документа, број, датум издавања и издавалац)</div></div>'+
      '<p class="nakn">Накнада за оверу наплаћена је у износу од '+esc(s.naknada)+' динара, у складу са чланом 2. Правилника о накнади за оверу потписа бирача који подржи изборну листу кандидата за народне посланике или посланике, предлог кандидата за председника Републике, односно изборну листу кандидата за одборнике јединице локалне самоуправе.----------------------------------------------------------------------------------</p>'+
      '<p class="c b" style="margin:3.5mm 0 1mm;letter-spacing:.5px">ОВЛАШЋЕНИ ОВЕРИТЕЉ</p>'+
      '<div class="blok desno">'+
        '<div class="fld"><div class="v">'+esc(s.overiteljIme)+'</div><div class="line"></div><div class="cap c">(име и презиме)</div></div>'+
        '<div class="fld"><div class="v">'+esc(s.overiteljAdresa)+'</div><div class="line"></div><div class="cap c">(место и адреса)</div></div>'+
      '</div>'+
      '<div class="podn">'+
        '<div class="l">'+
          '<div>Број <span class="ib uzi"><span class="v">'+esc(s.broj||"")+'</span></span></div>'+
          '<div style="margin-top:2.5mm">У <span class="ib"><span class="v">'+esc(s.mestoOvere||"")+'</span><span class="cap">(место)</span></span>, <span class="ib uzi"><span class="v">'+esc(s.datumOvere||"")+'</span><span class="cap">(датум)</span></span> '+esc(s.godina||"2026.")+' године</div>'+
        '</div>'+
        '<div class="r"><span>(потпис)</span><span>(печат)</span></div>'+
      '</div>'+
      '<div class="nap">'+
        'НАПОМЕНА 1: Изјава мора да буде оверена у складу са Законом о оверавању потписа, рукописа и преписа.<br>'+
        'Клаузула о овери може се отиснути и на полеђини обрасца, електромеханичким средством писања или штамбиљем.<br>'+
        'НАПОМЕНА 2: Предлагач кандидата сам умножава овај образац у потребан број примерака.'+
      '</div>'+
    '</section>';
  }
  if(typeof module!=="undefined"&&module.exports) module.exports=buildIzjava;
  else root.buildIzjava=buildIzjava;
})(typeof self!=="undefined"?self:this);

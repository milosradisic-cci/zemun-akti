/* Образац ИПР-3/26 — скениран оригинални образац као позадина + подаци преко њега,
   на позицијама измереним из модела (ТЕСТ.pdf, Microsoft Print to PDF).
   Чиста шаблон-функција: ради и у прегледачу и у Node-у. */
(function(root){
  "use strict";
  function esc(x){ return String(x==null?"":x).replace(/[&<>]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;"}[c];}); }
  /* left%, baseline% у односу на слику обрасца; fs у pt (слика се штампа широка 171,4 mm = 485,88 pt, па је 1:1) */
  var POS={
    ime:     {l:3.46,  b:42.83, fs:9},
    jmbg:    {l:2.67,  b:46.79, fs:10},
    mesto:   {l:3.61,  b:50.30, fs:10},
    adresa:  {l:3.46,  b:53.56, fs:10},
    ime2:    {l:25.07, b:58.14, fs:10},
    datRodj: {l:78.19, b:58.23, fs:10},
    iz:      {l:6.22,  b:61.49, fs:9},
    lk:      {l:62.90, b:66.51, fs:9},
    dok:     {l:31.66, b:68.82, fs:8},
    mestoOv: {l:6.54,  b:92.85, fs:9}
  };
  function span(key,txt,extra){
    var p=POS[key];
    return '<span class="pv'+(extra?" "+extra:"")+'" style="left:'+p.l+'%;top:'+p.b+'%;font-size:'+p.fs+'pt">'+esc(txt)+'</span>';
  }
  /* кућице ЈМБГ на скену: прва линија 2,04%, корак 3,245% → центар i-те кућице */
  function jmbgSpans(j){
    j=String(j||"").replace(/\D/g,"").slice(0,13);
    var out="",p=POS.jmbg;
    for(var i=0;i<j.length;i++){
      var c=2.04+3.245*(i+0.5);
      out+='<span class="pv pvd" style="left:'+c.toFixed(2)+'%;top:'+p.b+'%;font-size:'+p.fs+'pt">'+j[i]+'</span>';
    }
    return out;
  }
  function buildIzjava(d,s){
    var iz=(d.mesto||"")+(d.mesto&&d.adresa?", ":"")+(d.adresa||"");
    return '<section class="izj">'+
      '<img class="pozadina" src="'+(s.pozadina||"obrazac-ipr-3-26.jpg")+'" alt="Образац ИПР-3/26">'+
      span("ime",d.ime)+
      jmbgSpans(d.jmbg)+
      span("mesto",d.mesto)+
      span("adresa",d.adresa)+
      span("ime2",d.ime)+
      span("datRodj",d.datRodj)+
      span("iz",iz)+
      span("lk","ЛИЧНУ КАРТУ")+
      span("dok",d.dok)+
      span("mestoOv",s.mestoOvere||"")+
    '</section>';
  }
  buildIzjava.POS=POS;
  if(typeof module!=="undefined"&&module.exports) module.exports=buildIzjava;
  else root.buildIzjava=buildIzjava;
})(typeof self!=="undefined"?self:this);

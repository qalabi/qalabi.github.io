(function(){
var KEY='site-updates-v1';
var st={};try{st=JSON.parse(localStorage.getItem(KEY)||'{}')}catch(e){}
var cur=(location.hash||'').slice(1)||SITES[0].id;
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e}
function render(){
  var tabs=document.getElementById('tabs');tabs.innerHTML='';
  SITES.forEach(function(s){var b=el('button','',s.name);b.setAttribute('aria-pressed',s.id===cur);b.onclick=function(){cur=s.id;history.replaceState(null,'','#'+cur);render();window.scrollTo(0,0)};tabs.appendChild(b)});
  var app=document.getElementById('app');app.innerHTML='';
  var s=SITES.filter(function(x){return x.id===cur})[0]||SITES[0];
  var w=el('section','site');
  w.appendChild(el('h2','',s.name+' · '+s.what));
  var u=el('div','url muted');var a=el('a','',s.url);a.href=s.url;a.target='_blank';a.rel='noopener';u.appendChild(a);w.appendChild(u);
  if(s.done&&s.done.length){var dn=el('div','card yes');dn.appendChild(el('h3','','اتنفذ فعلًا'));var ul=el('ul');s.done.forEach(function(t){ul.appendChild(el('li','',t))});dn.appendChild(ul);w.appendChild(dn)}
  s.items.forEach(function(it){
    var d=st[it.id];
    var c=el('div','card'+(d==='yes'?' yes':d==='no'?' no':''));
    c.appendChild(el('h3','',it.title));
    [['ناقص إيه',it.missing],['ليه مهم',it.why]].forEach(function(p){var r=el('div','row');r.appendChild(el('b','',p[0]+': '));r.appendChild(document.createTextNode(p[1]));c.appendChild(r)});
    var r=el('div','row');r.appendChild(el('b','',' ياخد قد إيه: '));r.appendChild(el('span','time',it.time));c.appendChild(r);
    if(it.need){var n=el('div','row');n.appendChild(el('b','',' محتاج منك: '));n.appendChild(document.createTextNode(it.need));c.appendChild(n)}
    var acts=el('div','acts');
    var y=el('button','go','ننفذ');y.setAttribute('aria-pressed',d==='yes');
    var n2=el('button','skip','مش دلوقتي');n2.setAttribute('aria-pressed',d==='no');
    y.onclick=function(){st[it.id]=(st[it.id]==='yes'?undefined:'yes');save();render()};
    n2.onclick=function(){st[it.id]=(st[it.id]==='no'?undefined:'no');save();render()};
    acts.appendChild(y);acts.appendChild(n2);c.appendChild(acts);
    if(d)c.appendChild(el('div','state',d==='yes'?'اخترت: ننفذ. لسه ما اتبعتش لحد ما تدوس إرسال تحت.':'اخترت: مش دلوقتي.'));
    w.appendChild(c)});
  app.appendChild(w);
  var cnt=Object.keys(st).filter(function(k){return st[k]}).length;
  document.getElementById('n').textContent=cnt;
  document.getElementById('bar').hidden=cnt===0;
}
function msg(){
  var yes=[],no=[];
  SITES.forEach(function(s){s.items.forEach(function(it){if(st[it.id]==='yes')yes.push('- '+s.name+': '+it.title);if(st[it.id]==='no')no.push('- '+s.name+': '+it.title)})});
  var t='قراراتي على صفحة التحديثات:\n';
  if(yes.length)t+='\nننفذ:\n'+yes.join('\n');
  if(no.length)t+='\n\nمش دلوقتي:\n'+no.join('\n');
  return t;
}
document.getElementById('send').onclick=function(){location.href='https://wa.me/?text='+encodeURIComponent(msg())};
document.getElementById('copy').onclick=function(){var t=msg(),b=this;
  function ok(){b.textContent='اتنسخ'}
  if(navigator.clipboard)navigator.clipboard.writeText(t).then(ok,function(){prompt('انسخ الرسالة',t)});else prompt('انسخ الرسالة',t)};
render();
})();

const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');const source=fs.readFileSync('public/theme.js','utf8');
function boot(saved={},unavailable=false){
 let ready,click;const extraListeners={},store={...saved};
 const root={dataset:{},style:{setProperty(k,v){this[k]=v}}};
 const themes=['light','dark'].map(themeChoice=>({dataset:{themeChoice},setAttribute(k,v){this[k]=v}}));
 const colors=['red','blue','green','yellow','purple','orange','pink','cream','brown','gray'].map(accentChoice=>({dataset:{accentChoice},setAttribute(k,v){this[k]=v}}));
 const elements={'identity-restore':{hidden:true,setAttribute(k,v){this[k]=v}},'identity-panel':{hidden:true},'identity-toggle':{setAttribute(k,v){this[k]=v},focus(){}},'identity-status':{textContent:''}};
 const document={querySelector(){return null},documentElement:root,body:{append(){}},getElementById(id){return elements[id]},querySelectorAll(selector){return selector==='[data-theme-choice]'?themes:colors},addEventListener(e,fn){if(e==='DOMContentLoaded')ready=fn;else extraListeners[e]=fn},createElement(){return {setAttribute(){},addEventListener(e,fn){click=fn},contains(){return true}}}};
 const localStorage={getItem(key){if(unavailable)throw Error();return store[key]},setItem(key,value){if(unavailable)throw Error();store[key]=value}};
 const window={addEventListener(){}};vm.runInNewContext(source,{document,localStorage,window});ready();
 const select=(type,i)=>{const button=type==='theme'?themes[i]:colors[i];click({target:{closest(selector){return selector===(type==='theme'?'[data-theme-choice]':'[data-accent-choice]')?button:null}}})};
 const restore=()=>click({target:{closest(selector){return selector==='#identity-restore'?elements['identity-restore']:null}}});
 return {root,store,themes,colors,elements,select,restore,context:window.WorkOSAppearance.setContext};
}
let page=boot({'workos-theme':'dark'});assert.equal(page.root.dataset.theme,'dark');assert.equal(page.root.dataset.accent,'blue');
page.select('color',2);assert.equal(page.root.dataset.accent,'green');assert.equal(page.root.dataset.theme,'dark');assert.equal(page.colors[2]['aria-pressed'],'true');assert.equal(page.colors[1]['aria-pressed'],'false');
page.select('theme',0);assert.equal(page.root.dataset.theme,'light');assert.equal(page.root.dataset.accent,'green');assert.equal(page.themes[0]['aria-pressed'],'true');
page=boot(page.store);assert.equal(page.root.dataset.accent,'green');assert.equal(page.root.dataset.theme,'light');assert.equal(boot({'workos-interface-accent':'unknown'}).root.dataset.accent,'blue');assert.equal(boot({},true).root.dataset.theme,'light');
function rgb(h,s,l){h/=360;s/=100;l/=100;const a=s*Math.min(l,1-l),f=n=>{const k=(n+h*12)%12;return l-a*Math.max(-1,Math.min(k-3,9-k,1))};return [f(0),f(8),f(4)]}
const luminance=rgb=>rgb.reduce((v,c,i)=>v+[.2126,.7152,.0722][i]*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0);
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
for(let i=0;i<7;i++){
 page.select('color',i);const style=page.root.style,h=Number(style['--identity-hue']),l=parseFloat(style['--identity-level']);
 const fg=style['--identity-on']==='#ffffff'?[1,1,1]:[17/255,27/255,50/255];
 assert.ok(contrast(rgb(h,72,l),fg)>=4.5,page.root.dataset.accent+' primary contrast');assert.ok(contrast(rgb(h,72,l-5),fg)>=4.5,page.root.dataset.accent+' hover contrast');
 assert.ok(contrast(rgb(h,70,25),[1,1,1])>=4.5,page.root.dataset.accent+' light text contrast');assert.ok(contrast(rgb(h,75,79),[23/255,36/255,59/255])>=4.5,page.root.dataset.accent+' dark text contrast');
}
assert.ok(source.includes('> Claro</button>'));assert.ok(source.includes('> Escuro</button>'));
console.log('Verificados: cores, Claro/Escuro independentes, restauração das preferências, seleção acessível e contraste dos botões/textos.');

assert.equal(boot({'workos-theme':'navy'}).root.dataset.theme,'dark');
assert.ok(!source.includes('profile-notifications'));

page.select('color',7);assert.equal(page.root.dataset.accent,'cream');assert.equal(page.root.style['--identity-on'],'#111b32');page.select('theme',1);assert.equal(page.root.dataset.accent,'cream');assert.equal(page.root.dataset.theme,'dark');page=boot(page.store);assert.equal(page.root.dataset.accent,'cream');
const creamCss=fs.readFileSync('public/appearance.css','utf8');assert.ok(creamCss.includes('--identity-solid:#f2e8cf'));
const hex=h=>h.match(/../g).map(v=>parseInt(v,16)/255);assert.ok(contrast(hex('f2e8cf'),hex('111b32'))>=4.5);assert.ok(contrast(hex('e6d8b6'),hex('111b32'))>=4.5);assert.ok(contrast(hex('66552f'),hex('faf6eb'))>=4.5);assert.ok(contrast(hex('f2e8cf'),hex('454238'))>=4.5);

// Navigation preserves module overrides, while restoring removes only this scope.
page=boot({'workos-interface-accent':'cream','workos-theme':'dark'});
const people={id:'people',color:'purple',label:'Pessoas'},operations={id:'operations',color:'red',label:'Operações'};
page.context(people);assert.equal(page.root.dataset.accent,'purple');assert.equal(page.elements['identity-restore'].hidden,true);
page.select('color',2);assert.equal(page.root.dataset.accent,'green');assert.equal(page.elements['identity-restore'].hidden,false);assert.equal(page.store['workos-interface-accent'],'cream');
page.context(operations);assert.equal(page.root.dataset.accent,'red');assert.equal(page.elements['identity-restore'].hidden,true);
page.select('color',1);page.context(people);assert.equal(page.root.dataset.accent,'green');
page=boot(page.store);page.context(people);assert.equal(page.root.dataset.accent,'green');assert.equal(page.elements['identity-restore'].hidden,false);
page.restore();assert.equal(page.root.dataset.accent,'purple');assert.equal(page.elements['identity-restore'].hidden,true);assert.equal(page.root.dataset.theme,'dark');
page.context(operations);assert.equal(page.root.dataset.accent,'blue');page.context(null);assert.equal(page.root.dataset.accent,'cream');assert.equal(page.elements['identity-restore'].hidden,true);
page.context(people);page.select('color',2);page.select('color',4);assert.equal(page.elements['identity-restore'].hidden,true);assert.equal(JSON.parse(page.store['workos-module-accents']).people,undefined);
page=boot({'workos-module-accents':'invalid'},true);page.context(people);page.select('color',2);page.context(operations);page.context(people);assert.equal(page.root.dataset.accent,'green');page.restore();assert.equal(page.root.dataset.accent,'purple');
page=boot({'workos-module-accents':'{"people":"unknown"}'});page.context(people);assert.equal(page.root.dataset.accent,'purple');
// A new synced default is used immediately when no manual override remains.
page.context({...people,color:'brown'});assert.equal(page.root.dataset.accent,'brown');
assert.ok(contrast(rgb(28,72,32),[1,1,1])>=4.5);assert.ok(contrast(hex('535b68'),[1,1,1])>=4.5);

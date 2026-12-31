(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var eo=2048,to=[512,1024,2048,4096],no=[`BaseColor`,`Alpha`,`Normal`,`Depth`,`AO`,`Root`,`ID`,`Flow`,`Packed`],rf=[`Black`,`White`,`Alpha`,`Depth`,`AO`,`Root`,`ID`,`FlowX`,`FlowY`,`NormalX`,`NormalY`],i={width:{min:2,max:60,step:.5,def:12.5},count:{min:5,max:400,step:1,def:160},thickness:{min:.5,max:8,step:.1,def:2.2},thicknessVar:{min:0,max:100,step:1,def:40},length:{min:20,max:100,step:1,def:97},lengthVar:{min:0,max:100,step:1,def:25},taper:{min:0,max:100,step:1,def:45},rootVar:{min:0,max:100,step:1,def:0},clumps:{min:1,max:12,step:1,def:4},clumpRoot:{min:0,max:100,step:1,def:10},clumpTip:{min:0,max:100,step:1,def:65},waveAmp:{min:0,max:100,step:1,def:10},waveFreq:{min:0,max:12,step:.1,def:1.2},curl:{min:0,max:100,step:1,def:0},frizz:{min:0,max:100,step:1,def:12},flyaways:{min:0,max:100,step:1,def:5},seed:{min:0,max:999999,step:1,def:1},meshLength:{min:1,max:100,step:.5,def:25},meshWidth:{min:0,max:30,step:.1,def:0},tipWidth:{min:10,max:150,step:1,def:100},tipShape:{min:0,max:1,step:1,def:0},tipStart:{min:0,max:90,step:1,def:50},bend:{min:-180,max:180,step:1,def:25},bendPos:{min:0,max:100,step:1,def:50},twist:{min:-360,max:360,step:1,def:0},cup:{min:0,max:180,step:1,def:30},meshWave:{min:0,max:100,step:1,def:0},meshWaveCycles:{min:0,max:8,step:.1,def:2},segLength:{min:1,max:32,step:1,def:8},segWidth:{min:1,max:6,step:1,def:2},planes:{min:1,max:3,step:1,def:1},auto:{min:0,max:1,step:1,def:1}},a=[`meshLength`,`meshWidth`,`tipWidth`,`tipShape`,`tipStart`,`bend`,`bendPos`,`twist`,`cup`,`meshWave`,`meshWaveCycles`,`segLength`,`segWidth`,`planes`,`auto`],o={gradientPos:{min:0,max:100,step:1,def:45},gradientSoft:{min:1,max:100,step:1,def:70},hueVar:{min:0,max:100,step:1,def:12},valueVar:{min:0,max:100,step:1,def:35},accentAmount:{min:0,max:100,step:1,def:0},depthShade:{min:0,max:100,step:1,def:45}},s=no.filter(e=>e!==`BaseColor`&&e!==`Normal`),c={min:0,max:64,step:1,def:16},l={trimUv:!0,roundNormals:!1,vertexColors:!1,alpha:`mask`,embedTextures:!0,inZip:!1},u={length:{min:60,max:130,step:1,def:100},width:{min:50,max:150,step:1,def:100},volume:{min:0,max:100,step:1,def:0}},d=[`custom`,`female`,`male`],f=[`cards`,...d,`imported`],p=e=>e!==`cards`&&e!==`imported`,m=[`front`,`top`,`sides`,`back`],h=[`auto`,`dense`,`medium`,`sparse`,`random`],g=`card:`,_=()=>({style:`custom`,showHead:!0,length:100,width:100,volume:0,front:`auto`,top:`auto`,sides:`auto`,back:`auto`,shuffle:1}),v=e=>typeof e==`string`&&e.startsWith(`card:`)?e.slice(0,45):P(e,h,`auto`),y={count:{min:1,max:60,step:1,def:8},width:{min:.5,max:10,step:.1,def:4},layers:{min:1,max:3,step:1,def:2},gap:{min:0,max:2,step:.05,def:.35},height:{min:0,max:4,step:.1,def:.3},spacing:{min:0,max:100,step:1,def:30},lengthVar:{min:0,max:100,step:1,def:15},seed:{min:0,max:999999,step:1,def:1}},b={card:`auto`,flip:!1,mirror:!1,width:100,shift:50},x={width:{min:10,max:100,step:1,def:100},shift:{min:0,max:100,step:1,def:50}},S={min:0,max:100,step:1,def:0},C={size:{min:50,max:200,step:1,def:100},up:{min:-15,max:15,step:.1,def:0},forward:{min:-15,max:15,step:.1,def:0},turn:{min:-180,max:180,step:1,def:0}},w=e=>Object.fromEntries(Object.keys(C).map(t=>[t,N(e?.[t],C[t])])),T=(e,t)=>({key:e,name:t.slice(0,80),shuffle:1,pieces:[],rootShade:S.def,head:w()}),E=({hair:e,edits:t,surfaces:n})=>e.style===`custom`&&!t.custom.length&&!n.custom.length?`cards`:e.style,D=1e3,O={min:.1,max:4,step:.1,def:.3},ee={min:.5,max:10,step:.1},k={min:25,max:300,step:1,def:100},A={min:-180,max:180,step:1,def:0};function j(e,t={}){let n={name:e};for(let e of Object.keys(i))n[e]=i[e].def;return{...n,...t,name:e}}function M(){let e={root:`#2a1a12`,tip:`#8a5a36`,accent:`#c9c4bd`};for(let t of Object.keys(o))e[t]=o[t].def;return{version:1,prefix:`T_Hair`,size:2048,aspect:1,padding:c.def,normalFormat:`directx`,color:e,cards:[j(`Dense A`,{width:16,count:360,thickness:3.4,clumps:5,clumpTip:45,seed:11}),j(`Dense B`,{width:16,count:340,thickness:3.2,clumps:6,clumpTip:55,waveAmp:14,seed:22}),j(`Dense C`,{width:14,count:300,thickness:3,clumps:4,clumpTip:70,lengthVar:35,seed:33}),j(`Medium A`,{tipShape:1,width:13,count:150,thickness:2.6,clumps:4,clumpTip:75,lengthVar:35,seed:44}),j(`Medium B`,{tipShape:1,width:13,count:130,thickness:2.6,clumps:5,clumpTip:80,waveAmp:18,seed:55}),j(`Sparse A`,{tipShape:1,width:10,count:45,clumps:3,clumpTip:70,lengthVar:45,seed:66}),j(`Sparse B`,{tipShape:1,width:10,count:32,clumps:2,clumpTip:60,waveAmp:22,lengthVar:50,seed:77}),j(`Flyaways`,{width:8,count:12,thickness:1.8,clumps:3,clumpTip:15,frizz:40,flyaways:60,lengthVar:60,seed:88})],packed:[`AO`,`Root`,`ID`,`Alpha`],exportMaps:[...no],extraMaps:{blender:[],glb:[]},mesh:{...l},hair:_(),edits:{custom:[],female:[],male:[]},surfaces:{custom:[],female:[],male:[]},imported:null}}var te=[j(`Soft Dense`,{auto:0,width:16,count:300,thickness:3.2,rootVar:70,clumps:6,clumpTip:60,lengthVar:40,seed:101}),j(`Light`,{auto:0,tipShape:1,width:12,count:80,thickness:2.4,rootVar:50,clumps:5,clumpTip:65,lengthVar:45,seed:102}),j(`Bangs`,{auto:0,width:14,count:170,thickness:2.6,rootVar:25,clumps:6,clumpRoot:0,clumpTip:96,lengthVar:35,taper:60,waveAmp:4,frizz:6,flyaways:4,meshLength:12,seed:103}),j(`Loose`,{auto:0,width:8,count:8,thickness:2,rootVar:60,clumps:4,clumpTip:25,waveAmp:24,waveFreq:.8,frizz:8,flyaways:40,lengthVar:60,seed:104}),j(`Crossed`,{auto:0,width:10,count:26,thickness:2,rootVar:80,clumps:5,clumpTip:10,waveAmp:22,waveFreq:.7,frizz:10,flyaways:100,lengthVar:60,seed:105}),j(`Neck Hair`,{auto:0,tipShape:1,tipStart:40,width:9,count:60,thickness:2.2,rootVar:100,clumps:7,clumpTip:55,waveAmp:30,waveFreq:.6,frizz:25,flyaways:35,lengthVar:80,taper:80,meshLength:6,segLength:5,seed:106})],N=(e,t)=>typeof e!=`number`||!Number.isFinite(e)?t.def:Math.min(t.max,Math.max(t.min,e)),ne=(e,t)=>typeof e==`string`&&/^#[0-9a-f]{6}$/i.test(e)?e.toLowerCase():t,P=(e,t,n)=>t.includes(e)?e:n;function re(e){return(typeof e==`string`?e.trim().replace(/[^\w-]+/g,`_`).slice(0,60):``)||`T_Hair`}function F(e,t,n){return Array.isArray(e)&&e.length===t&&e.every(e=>Array.isArray(e)&&e.length===3&&e.every(e=>typeof e==`number`&&Number.isFinite(e)))?e.map(e=>e.map(e=>Math.min(n,Math.max(-n,e)))):null}var I=e=>typeof e==`string`&&e.startsWith(`card:`)?e.slice(0,45):`zone`;function L(e){let t=new Set;return(Array.isArray(e)?e.slice(0,40):[]).flatMap(e=>{let n=F(e?.points,30,100),r=e?.id;if(!e||!n||typeof r!=`number`||!Number.isInteger(r)||r<1||r>1e6||t.has(r))return[];t.add(r);let i=Object.fromEntries(Object.keys(y).map(t=>[t,N(e[t],y[t])]));for(let e of[`count`,`layers`,`seed`])i[e]=Math.round(i[e]);let a=N(e.drawn,u.length);return[{id:r,points:n,card:I(e.card),mirror:e.mirror===!0,...i,...a===u.length.def?{}:{drawn:a}}]})}function ie(e){let t=new Set;return(Array.isArray(e)?e.slice(0,D):[]).flatMap(e=>{let[n,r]=[F(e?.points,6,100),F(e?.normals,6,1)],i=e?.id;if(!e||!n||!r||typeof i!=`number`||!Number.isInteger(i)||i<0||t.has(i))return[];t.add(i);let a=(e,t)=>{let n=Array.isArray(e)&&e.length===6?e.map(e=>N(e,t)):[];return n.some(e=>e!==t.def)?n:null},o=N(e.drawn,u.length),[s,c]=[a(e.widths,k),a(e.rolls,A)];return[{id:i,...e.gone===!0?{gone:!0}:{},layer:Math.round(N(e.layer,{min:0,max:2,step:1,def:0})),width:N(e.width,{...ee,def:4}),points:n,normals:r,card:I(e.card),...s?{widths:s}:{},...c?{rolls:c}:{},...o===u.length.def?{}:{drawn:o}}]})}function ae(e){let t=e;if(!t||typeof t!=`object`||!Array.isArray(t.cards)||t.cards.length===0)throw Error(`Not a HairCards project`);if(typeof t.version==`number`&&t.version>1)throw Error(`Project was made with a newer version`);let n=M(),r=t.color??{},a={root:ne(r.root,n.color.root),tip:ne(r.tip,n.color.tip),accent:ne(r.accent,n.color.accent)};for(let e of Object.keys(o))a[e]=N(r[e],o[e]);let d=t.cards.slice(0,24).map((e,t)=>{let n=e??{},r=j(typeof n.name==`string`&&n.name.trim()?n.name.slice(0,40):`Card ${t+1}`);for(let e of Object.keys(i))r[e]=N(n[e],i[e]);for(let e of[`count`,`clumps`,`seed`,`segLength`,`segWidth`,`planes`,`tipShape`,`auto`])r[e]=Math.round(r[e]);return r}),p=t.mesh??{},h=e=>typeof p[e]==`boolean`?p[e]:l[e],g=t.hair??{},y=_();for(let e of Object.keys(u))y[e]=N(g[e],u[e]);y.style=P(g.style,f,y.style);let b=function(e){if(!e||typeof e!=`object`||typeof e.key!=`string`)return null;let t=new Set,n=(Array.isArray(e.pieces)?e.pieces.slice(0,2e4):[]).flatMap(e=>{let n=e?.id;return!e||typeof n!=`number`||!Number.isInteger(n)||n<0||t.has(n)?[]:(t.add(n),[{id:n,card:v(e.card),flip:e.flip===!0,mirror:e.mirror===!0,width:N(e.width,x.width),shift:N(e.shift,x.shift)}])});return{...T(e.key.slice(0,60),typeof e.name==`string`?e.name:``),shuffle:Math.round(N(e.shuffle,i.seed)),pieces:n,rootShade:N(e.rootShade,S),head:w(e.head)}}(t.imported);y.style===`imported`&&!b&&(y.style=`custom`),y.showHead=g.showHead!==!1;for(let e of m)y[e]=v(g[e]);y.shuffle=Math.round(N(g.shuffle,i.seed));let C=e=>s.filter(t=>Array.isArray(e)&&e.includes(t)),E=Array.isArray(t.packed)?t.packed:[];return{version:1,prefix:re(t.prefix),size:P(t.size,to,n.size),aspect:P(t.aspect,[1,2],1),padding:N(t.padding,c),normalFormat:P(t.normalFormat,[`directx`,`opengl`],`directx`),color:a,cards:d,packed:n.packed.map((e,t)=>P(E[t],rf,e)),exportMaps:Array.isArray(t.exportMaps)?no.filter(e=>t.exportMaps.includes(e)):n.exportMaps,extraMaps:{blender:C(t.extraMaps?.blender),glb:C(t.extraMaps?.glb)},mesh:{trimUv:h(`trimUv`),roundNormals:h(`roundNormals`),vertexColors:h(`vertexColors`),alpha:P(p.alpha,[`mask`,`blend`],`mask`),embedTextures:h(`embedTextures`),inZip:h(`inZip`)},hair:y,edits:{custom:ie(t.edits?.custom),female:ie(t.edits?.female),male:ie(t.edits?.male)},surfaces:{custom:L(t.surfaces?.custom),female:L(t.surfaces?.female),male:L(t.surfaces?.male)},imported:b}}var R=e=>1/e.aspect;function oe(e){let t=e.cards.reduce((e,t)=>e+t.width,0),n=0;return e.cards.map(r=>{let i=n/t;return n+=r.width,{x0:i,x1:n/t,y0:0,y1:R(e)}})}function z(e,t){let n=Math.min(t/2/eo,(e.x1-e.x0)*.25);return{x0:e.x0+n,x1:e.x1-n,y0:e.y0+n,y1:e.y1-n}}function B(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),(((e^=e+Math.imul(e^e>>>7,e|61))^e>>>14)>>>0)/4294967296}}function se(e,t,n){let r=(e^Math.imul(t+1,0x9e3779b1))>>>0;return r=Math.imul(r^r>>>16,0x85ebca6b)>>>0,r=(r^Math.imul(n+1,0xc2b2ae35))>>>0,((r=Math.imul(r^r>>>13,668265263)>>>0)^r>>>16)>>>0}function ce(e,t=64){let n=Array.from({length:t},()=>e()*2-1);return e=>{let r=Math.floor(e),i=e-r,a=i*i*(3-2*i),o=n[(r%t+t)%t];return o+(n[((r+1)%t+t)%t]-o)*a}}var le=Math.PI/180,V=(e,t,n)=>[e[0]+t[0]*n,e[1]+t[1]*n,e[2]+t[2]*n],ue=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],H=e=>{let t=Math.hypot(...e)||1;return[e[0]/t,e[1]/t,e[2]/t]},de=e=>e.planes*e.segLength*e.segWidth*2;function et(e,t){let n=1+(e.tipWidth/100-1)*t,r=e.tipStart/100;return e.tipShape&&t>r?n*Math.max(.04,(1-(t-r)/(1-r))**.8):n}function tt(e,t,n,r,i,a){let{segLength:o,segWidth:s,planes:c}=e,l=(o+1)*(s+1),u=new Float32Array(l*c*3),d=new Float32Array(l*c*3),f=new Float32Array(l*c*4),p=new Float32Array(l*c*2),m=new Float32Array(l*c*4),h=new Uint16Array(de(e)*3),g=e.cup*le,_=R(n),v=0,y=0;for(let l=0;l<c;l++){let b=v;for(let x=0;x<=o;x++){let S=x/o,C=i(S),[w,T]=[Math.cos(l*Math.PI/c),Math.sin(l*Math.PI/c)],{centre:E}=C,D=V([C.side[0]*w,C.side[1]*w,C.side[2]*w],C.face,T),O=V([C.face[0]*w,C.face[1]*w,C.face[2]*w],C.side,-T),ee=r*et(e,S)*(C.scale??1);for(let e=0;e<=s;e++){let r=e/s*2-1,i=r*g/2,c=g>.001?ee/g*Math.sin(i):r*ee/2,l=g>.001?ee/g*(Math.cos(i)-1):0,C=n.mesh.roundNormals?r*Math.max(g/2,Math.PI/3):i;u.set(V(V(E,D,c),O,l),v*3),d.set(H(V([D[0]*Math.sin(C),D[1]*Math.sin(C),D[2]*Math.sin(C)],O,Math.cos(C))),v*3);let w=H(V([D[0]*Math.cos(C),D[1]*Math.cos(C),D[2]*Math.cos(C)],O,-Math.sin(C)));if(f.set([...w,1],v*4),p[v*2]=t.x0+(r+1)/2*(t.x1-t.x0),p[v*2+1]=(t.y0+S*(t.y1-t.y0))/_,m.set([S,a,0,1],v*4),v++,x<o&&e<s){let t=b+x*(s+1)+e,n=t+s+1;h.set([t,n,t+1,t+1,n,n+1],y),y+=6}}}}return{positions:u,normals:d,tangents:f,uvs:p,colors:m,indices:h,width:r}}var nt=e=>Math.round(e*1e3)/1e3+0;function rt(e,t,n,r){let i=e.edits[n].find(e=>e.id===r);if(i)return i.gone?null:i;let a=lr(t,n)[r];return a?{...structuredClone(a),id:r,card:`zone`}:null}function it(e,t,n){let r=e.edits[t],i=r.findIndex(e=>e.id===n.id);i<0?r.push(n):r[i]=n}var at=(e,t)=>Math.max(999,...e.edits[t].map(e=>e.id))+1;function ot(e,t){let n=t.normal(e),r=H([e[0],0,e[2]+1.5]),i=Math.min(1,Math.max(0,(t.distance(e)-1)/2));return H(V([n[0]*(1-i),n[1]*(1-i),n[2]*(1-i)],r,i))}function st(e,t,n){for(let r=0;r<12;r++)e=V(e,n.normal(e),t-n.distance(e));return e}function ct(e,t,n){let r=e.map(e=>t.distance(e)<.08?st(e,.08,t):e),i=r.length-1;for(let e=0;e<40;e++){let a=r.map(()=>({d:0,n:[0,0,0]})),o=0;for(let e=0;e<=i*10;e++){let n=e/10,s=ur(r,n),c=.08-t.distance(s);if(o=Math.max(o,c),c>.01)for(let e=0;e<=i;e++)Math.abs(n-e)<=.6&&c>a[e].d&&(a[e]={d:c,n:t.normal(s)})}if(o<=.01)return r;a.forEach(({d:t,n:i},a)=>{t&&(r[a]=V(r[a],i,t*(a===n&&e<25?.2:1.2)))})}return null}function lt(e,t,n,r,i=-1){let a=ct(t,r,i);if(!a){a=e;for(let n=0,o=0,s=1;n<7;n++){let n=(o+s)/2,c=ct(e.map((e,r)=>V(e,V(t[r],e,-1),n)),r,i);c?(a=c,o=n):s=n}}let o=a.map((t,i)=>H(V(V(n[i],ot(t,r),1),ot(e[i],r),-1)).map(nt));return{points:a.map(e=>e.map(nt)),normals:o}}function ut(e,t,n){if(n.distance(e)>=.08)return e;let r=H(V(t,e,-1)),i=0;for(let t=0;t<40;t+=.25)n.distance(V(e,r,t))<.08&&(i=t+.25);return V(e,r,i)}var dt=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],en=(e,t)=>Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]);function tn({eye:e,way:t},n,r){for(let i=0;i<400;){let a=r.distance(V(e,t,i))-n;if(a<.01)return V(e,t,i);i+=Math.max(.05,a*.7)}return null}function nn(e,t,n){let r=tn(e,t,n);return r&&{path:[r],hanging:!1}}function rn(e,t,n,r){let i=e.path[e.path.length-1],{eye:a,way:o,look:s}=t,c=V(a,o,dt(V(i,a,-1),s)/dt(o,s)),l=tn(t,n,r),u=!!l&&dt(V(l,c,-1),o)<0,d=!!l&&!e.hanging&&en(l,i)<=.8+3*en(c,i);e.hanging=!(d||u);let f=d||u?l:c;en(f,i)>.15&&e.path.push(f)}function an(e,t,n=3){let r=e;for(let e=0;e<n;e++)r=r.map((e,t)=>t&&t<r.length-1?V(V([e[0]/2,e[1]/2,e[2]/2],r[t-1],.25),r[t+1],.25):e);let i=[0];for(let e=1;e<r.length;e++)i.push(i[e-1]+en(r[e],r[e-1]));let a=i[i.length-1];return a<1.5?null:Array.from({length:t},(e,n)=>{let o=a*n/(t-1)-1e-6,s=Math.max(1,i.findIndex(e=>e>=o));return V(r[s-1],V(r[s],r[s-1],-1),(o-i[s-1])/(i[s]-i[s-1]||1))})}function on(e,{path:t},n,r){let i=an(t,6);if(!i)return null;i[0]=st(i[0],Math.min(n.height,.2),r);let a=null;for(let e=0;e<4&&!a;e++)a=ct(i.map(t=>r.distance(t)<e*.6?st(t,e*.6,r):t),r,-1);if(!a)return null;let o=null,s=a.map((e,t,n)=>{let i=H(V(n[Math.min(n.length-1,t+1)],n[Math.max(0,t-1)],-1)),a=e=>V(e,i,-dt(e,i)),s=a(ot(e,r));return o&&(s=V(s,a(o),.35)),Math.hypot(...s)<.05&&(s=a(Math.abs(i[1])<.9?[0,1,0]:[0,0,1])),o=H(s)});return{id:e,layer:n.height<.6?0:n.height<1.3?1:2,width:n.width,points:a.map(e=>e.map(nt)),normals:s.map(e=>e.map(nt)),card:n.card}}var sn=(e,t)=>{let n=t/100*2.5;return e===0?1:n<.05?0:Math.exp(-(e*e)/(2*n*n))},cn=(e,t)=>e.widths?.[t]??k.def,ln=(e,t)=>e.rolls?.[t]??A.def;function un(e,t,n,r){let i={...e},a=Array.from({length:6},(e,t)=>t),o=(e,{min:t,max:n})=>Math.round(Math.min(n,Math.max(t,e))*10)/10;if(n.width!==void 0){let s=o(n.width,k)/cn(e,t);i.widths=a.map(n=>o(cn(e,n)*s**sn(Math.abs(n-t),r),k)),i.widths.every(e=>Math.abs(e-k.def)<.3)&&delete i.widths}if(n.roll!==void 0){let s=o(n.roll,A)-ln(e,t);i.rolls=a.map(n=>o(ln(e,n)+s*sn(Math.abs(n-t),r),A)),i.rolls.every(e=>Math.abs(e)<.3)&&delete i.rolls}return i}function dn(e,t,n,r,i){let a=H(V(n.points[1],n.points[0],-1)),o=n.normals[1],s=[o[1]*a[2]-o[2]*a[1],o[2]*a[0]-o[0]*a[2],o[0]*a[1]-o[1]*a[0]],c=e=>r?[-e[0],e[1],e[2]]:e,l=n.points.map(c),u=r?l:l.map(e=>V(e,s,n.width*.5)),d=at(e,t),f=r&&n.rolls?{rolls:n.rolls.map(e=>0-e)}:{};return it(e,t,{...structuredClone(n),...f,id:d,...lt(l,u,n.normals.map(c),i)}),d}var er=6,tr=1e6,nr=e=>e>=tr?Math.floor(e/tr):null,rr=(e,t)=>Math.max(0,...e.surfaces[t].map(e=>e.id))+1;function ir({eye:e,way:t,look:n},r){return{path:[V(e,t,dt(V(r,e,-1),n)/dt(t,n))],hanging:!0}}var ar=(e,t)=>Array.from({length:5},(n,r)=>e.points[r*er+t]);function or(e,t,n,r){let i=[...e],a=i.length-1;for(let e=0;e<8;e++){let e=i.map(()=>0);for(let o=0;o<=a*4;o++){let s=o/4,c=ur(i,s),l=H(ur(t,s)),u=H(ue(l,V(ur(i,Math.min(a,s+.1)),ur(i,Math.max(0,s-.1)),-1))),d=Math.min(...[-1,1].map(e=>r.distance(V(V(c,u,e*n/2),l,-.065*n))));for(let t=0;t<=a;t++)Math.abs(s-t)<=.6&&(e[t]=Math.max(e[t],.05-d))}if(Math.max(...e)<.02)break;e.forEach((e,n)=>{e>0&&(i[n]=V(i[n],t[n],e))})}return i}var sr=new Map;function cr(e,t){let n=`${+!!t}${JSON.stringify(e)}`,r=sr.get(n);return r||(r=function(e,t){let n=[],r=Array.from({length:er},(t,n)=>ar(e,n)),i=e=>r.map(t=>ur(t,e*4)),a=0,o=e=>{let[t,n,r]=[i(Math.max(0,e-.04)),i(Math.min(1,e+.04)),i(e)];return r.map((e,i)=>H(ue(V(n[i],t[i],-1),V(r[Math.min(er-1,i+1)],r[Math.max(0,i-1)],-1))))};for(let e of[.1,.5,.9]){let n=i(e);o(e).forEach((e,r)=>{a+=dt(e,t?ot(n[r],t):H([n[r][0],n[r][1]-4,n[r][2]]))})}let s=a<0?-1:1;for(let r=0;r<e.layers;r++)for(let a=0;a<e.count;a++){let c=r*e.count+a,l=B(se(e.seed,6,r*100+a)),u=(a+.5+r%2*.5*(e.count>1)+(l()-.5)*(e.spacing/100)*1.2)/e.count,d=Math.min(1-.25/e.count,Math.max(.25/e.count,u)),f=1-l()*(e.lengthVar/100)*.6,[p,m]=[i(d),o(d).map(e=>[e[0]*s,e[1]*s,e[2]*s])],h=e.height+r*e.gap,g=Math.min(h,.12+r*.08),_=[],v=p.map((e,t)=>{let n=t*f,r=H(ur(m,n));return _.push(r),V(ur(p,n),r,g+(h-g)*Math.min(1,t/2)-.1)});t&&(v=or(ct(v,t,-1)??v,_,e.width,t));let y={id:e.id*tr+c,layer:r,width:e.width,card:e.card,points:v.map(e=>e.map(nt)),normals:_.map(e=>e.map(nt)),...e.drawn?{drawn:e.drawn}:{}};if(n.push(y),e.mirror){let e=e=>[nt(-e[0]),e[1],e[2]];n.push({...y,id:y.id+tr/2,points:y.points.map(e),normals:y.normals.map(e)})}}return n}(e,t),sr.size>100&&sr.clear(),sr.set(n,r)),r}var lr=(e,t)=>t===`custom`?[]:e[t].strips;function ur(e,t){let n=e.length,r=Math.min(n-2,Math.max(0,Math.floor(t))),i=t-r,a=(t,r)=>t<0?2*e[0][r]-e[1][r]:t>=n?2*e[n-1][r]-e[n-2][r]:e[t][r];return[0,1,2].map(e=>{let[t,n,o,s]=[a(r-1,e),a(r,e),a(r+1,e),a(r+2,e)];return .5*(2*n+(o-t)*i+(2*t-5*n+4*o-s)*i*i+(3*n-t-3*o+s)*i*i*i)})}function dr(e){let t=e.map((e,t)=>t),n=t.filter(t=>e[t].auto);return n.length?n:t}function ei(e){let t=e=>e.count*e.thickness/e.width,n=dr(e).sort((n,r)=>t(e[r])-t(e[n])||n-r),r=Math.ceil(n.length*.375),i=Math.ceil(n.length*.625),[a,o,s]=[n.slice(0,r),n.slice(r,i),n.slice(i)];return[a,o.length?o:a,s.length?s:o.length?o:a]}var ti=(e,t)=>e.hair.volume/100*2*Math.min(1,.15+t*2.5);function ni(e,t){let n=Math.min(e.length-2,Math.max(0,Math.floor(t))),r=Math.min(1,Math.max(0,t-n));return e[n]+(e[n+1]-e[n])*r*r*(3-2*r)}function ri(e,t,n,r=null){let i=e.points.length-1,a=n.hair.length/(e.drawn??100),{place:o,partOf:s}=function(e){let t=e.length-1,n=t*12,r=[0];for(let i=1,a=ur(e,0);i<=n;i++){let o=ur(e,i/n*t);r.push(r[i-1]+Math.hypot(o[0]-a[0],o[1]-a[1],o[2]-a[2])),a=o}let i=r[n]||1,a=Math.hypot(...[0,1,2].map(n=>e[t][n]-e[t-1][n]))||1;return{place:e=>{let o=e*i;if(o>=i)return t+(o-i)/a;let s=1;for(;r[s]<o;)s++;return(s-1+(o-r[s-1])/(r[s]-r[s-1]||1))/n*t},partOf:e=>{let a=Math.min(n,Math.max(0,e/t*n)),o=Math.min(n-1,Math.floor(a));return(r[o]+(r[o+1]-r[o])*(a-o))/i}}}(e.points),c=e.width/100*(n.hair.width/100),l=t=>{let r=o(t*a),s=ur(e.points,Math.min(r,i));r>i&&(s=V(s,V(e.points[i],e.points[i-1],-1),r-i));let c=V(s,H(ur(e.normals,Math.min(r,i))),ti(n,t));return[c[0]/100,c[1]/100,c[2]/100]},u=0;for(let e=0,t=l(0);e<24;e++){let n=l((e+1)/24);u+=Math.hypot(n[0]-t[0],n[1]-t[1],n[2]-t[2]),t=n}let d=t=>H(ur(e.normals,Math.min(i,o(t*a)))),f=e=>t.twist*Math.PI/180*e,{widths:p,rolls:m}=e,h=e=>m?ni(m,o(e*a))*Math.PI/180:0,g=e=>p?ni(p,o(e*a))/100:1,_=t.meshWaveCycles*(u*100/t.meshLength),v=e=>{let n=(1+Math.sin(e*_*Math.PI*2))*(t.meshWave/100)*.15*u*Math.min(1,e*4),r=Math.abs(Math.sin(f(e)))*(c/2)*et(t,e);return n+r?V(l(e),d(e),n+r):l(e)},y=t.meshWave?Math.min(.02,.02/Math.max(_,1)):.02,b=(e,t,n)=>{let r=H(V(t(Math.min(Math.max(1,e),e+y)),t(Math.max(0,e-y)),-1)),i=H(ue(d(e),r)),a=ue(r,i),[o,s]=[Math.cos(n),Math.sin(n)];return{side:V([i[0]*o,i[1]*o,i[2]*o],a,s),face:V([a[0]*o,a[1]*o,a[2]*o],i,-s)}},x=t.cup*Math.PI/180,S=!!r&&!!(p||m),C=(e,{side:t,face:n},i)=>{let[a,o]=x>.001?[2*i/x*Math.sin(x/2),2*i/x*(Math.cos(x/2)-1)]:[i,0];return Math.min(...[-1,1].map(i=>{let s=V(V(e,t,i*a),n,o);return r.distance([s[0]*100,s[1]*100,s[2]*100])}))},w=(e,n,r)=>{if(!S||Math.abs(h(n))<.001&&g(n)<=1)return e;let i=c/2*et(t,n),a=Math.min(.05,C(v(n),b(n,v,f(n)),i)),o=d(n);for(let t=0;t<20;t++){let t=a-C(e,r,i*g(n));if(t<.005)break;e=V(e,o,t*1.2/100)}return e},T=e=>S?w(v(e),e,b(e,v,f(e)+h(e))):v(e);return{width:c,length:u,frameAt:e=>{let t=b(e,T,f(e)+h(e));return{centre:w(T(e),e,t),...t,scale:g(e)}},timeOf:e=>s(e)/a}}function ii(e,t,n,r,i,a=null){let{width:o,length:s,frameAt:c}=ri(e,t,r,a),l=t.rootVar?1:Math.min(1,Math.max(.55,s/o*((n.x1-n.x0)/(n.y1-n.y0))));return tt(t,{...n,y0:n.y1-l*(n.y1-n.y0)},r,o,c,i)}function ai({points:e}){let[t,n,r]=[0,1,2].map(t=>e.reduce((e,n)=>e+n[t],0)/e.length);return r>4.5||e[0][2]>4.5&&e[0][1]>7?`front`:n>8?`top`:Math.atan2(Math.abs(t),r+1.2)>120*Math.PI/180?`back`:`sides`}function U({cards:e,hair:t},n){let r=dr(e);return r[Math.floor(B(se(t.shuffle,5,n))()*r.length)]}function oi(e,t,n,r,i=null){let{style:a}=e.hair;if(!p(a)||!n){let n=e.cards.map((e,t)=>t).filter(e=>!r||r.has(e)),i=n.map(n=>function(e,t,n){let r=e.meshLength/100,i=e.meshWidth>0?e.meshWidth/100:e.meshLength/100*((t.x1-t.x0)/(t.y1-t.y0)),a=[],o=2**((e.bendPos/100-.5)*4),s=[0,0,0];for(let t=0;t<=256;t++){let n=t/256,i=e.bend*le*n**+o,c=Math.sin(n*e.meshWaveCycles*Math.PI*2)*(e.meshWave/100)*.15*r*Math.min(1,n*4);a.push(V(s,[0,-Math.sin(i),Math.cos(i)],c));let l=e.bend*le*((t+.5)/256)**o;s=V(s,[0,-Math.cos(l),-Math.sin(l)],r/256)}let c=e=>{let t=Math.min(255.999999,e*256),n=Math.floor(t),[r,i]=[a[n],a[n+1]];return[r[0]+(i[0]-r[0])*(t-n),r[1]+(i[1]-r[1])*(t-n),r[2]+(i[2]-r[2])*(t-n)]};return tt(e,t,n,i,t=>{let n=ue(H(V(c(Math.min(1,t+.00390625)),c(Math.max(0,t-.00390625)),-1)),[1,0,0]),r=e.twist*le*t;return{centre:c(t),side:V([Math.cos(r),0,0],n,Math.sin(r)),face:V([-Math.sin(r),0,0],n,Math.cos(r))}},B(se(e.seed,3,0))())}(e.cards[n],t[n],e)),a=function(e){let t=Math.max(.01,...e)*.35,n=0;return e.map(e=>{let r=n+e/2;return n+=e+t,r}).map(e=>e-(n-t)/2)}(i.map(e=>e.width));return i.map((e,t)=>({index:n[t],mesh:e,x:a[t]}))}let o=lr(n,a),s=function(e,t){let{cards:n,hair:r}=e,i=ei(n),a=[0,0,0],o={front:0,top:0,sides:0,back:0};return t.map((t,s)=>{let c=i[t.layer],l=c[a[t.layer]++%c.length],u=ai(t),d=o[u]++,f=r[u];if(f===`random`)return U(e,s);if(f.startsWith(`card:`)){let e=n.findIndex(e=>e.name===f.slice(g.length));return e<0?l:e}let p=[`dense`,`medium`,`sparse`].indexOf(f);return p<0?l:i[p][d%i[p].length]})}(e,o),c=new Map(e.edits[a].map(e=>[e.id,e])),l=[...e.edits[a].filter(e=>e.id>=o.length),...e.surfaces[a].flatMap(e=>cr(e,i))];return[...o.map((e,t)=>[t,c.get(t)??e,c.get(t)]),...l.map(e=>[e.id,e,e])].flatMap(([n,a,o])=>{if(o?.gone)return[];let c=o?e.cards.findIndex(e=>g+e.name===o.card):-1,l=c>=0?c:s[n]??function(e,t,n){let r=ei(e.cards),i=e.hair[ai(t)];if(i===`random`)return U(e,n);let a=e.cards.findIndex(e=>g+e.name===i),o=[`dense`,`medium`,`sparse`].indexOf(i),s=r[o<0?t.layer:o];return a>=0?a:s[n%s.length]}(e,a,n);return r&&!r.has(l)?[]:[{index:l,strip:n,mesh:ii(a,e.cards[l],t[l],e,B(se(1,4,n))(),i),x:0}]})}function si({positions:e,corners:t}){let n=0x811c9dc5,r=e=>{n=Math.imul(n^e,16777619)};for(let t of e)r(Math.round(t*1e4));for(let e of t)r(e);return`${t.length}-${(n>>>0).toString(36)}`}var W=e=>e.reduce(([e,t],n)=>[Math.min(e,n),Math.max(t,n)],[1/0,-1/0]);function ci(e){let{positions:t,sizes:n,corners:r,uvs:i}=e;if(!n.length)throw Error(`The mesh has no faces.`);if(n.length>4e5)throw Error(`The mesh has more than 400000 faces.`);let a=new Uint32Array(n.length);for(let e=1;e<n.length;e++)a[e]=a[e-1]+n[e-1];let o=e=>{let n=r[e]*3;return[t[n],t[n+1],t[n+2]]},s=[0,1,2].map(e=>{let[n,i]=[1/0,-1/0];for(let a of r){let r=t[a*3+e];n=Math.min(n,r),i=Math.max(i,r)}return[n,i]}),c=s.map(([e,t])=>(e+t)/2),l=Math.max(...s.map(([e,t])=>t-e))||1,u=e=>{let t=new Map;return Uint32Array.from(r,(n,r)=>{let a=o(r).map(e=>Math.round(e/l*1e5)),s=e?`${a}|${Math.round(i[r*2]*1e4)},${Math.round(i[r*2+1]*1e4)}`:`${a}`,c=t.get(s);return c===void 0&&t.set(s,c=t.size),c})},d=e=>{let{find:t,join:i}=function(e){let t=Uint32Array.from({length:e},(e,t)=>t),n=e=>{for(;t[e]!==e;)t[e]=t[t[e]],e=t[e];return e};return{find:n,join:(e,r)=>{t[n(e)]=n(r)}}}(n.length),o=new Map;for(let t=0;t<n.length;t++)for(let s=0;s<n[t];s++){let[c,l]=[e[a[t]+s],e[a[t]+(s+1)%n[t]]],u=Math.min(c,l)*r.length+Math.max(c,l),d=o.get(u);d===void 0?o.set(u,t):i(t,d)}let s=new Map;for(let e=0;e<n.length;e++){let n=s.get(t(e));n?n.push(e):s.set(t(e),[e])}return[...s.values()]},f=(e,t)=>{for(let r of e)for(let e=2;e<n[r];e++)t(a[r],a[r]+e-1,a[r]+e)},p=e=>e.flatMap(e=>Array.from({length:n[e]},(t,n)=>a[e]+n)),m=e=>{let t=0;return f(e,(e,n,r)=>{let i=o(e);t+=Math.hypot(...ue(V(o(n),i,-1),V(o(r),i,-1)))/2}),t},h=new Float32Array(r.length*2),g=[];i&&i.some(e=>e!==i[0])&&(g=d(u(!0))).length>3&&g.length>n.length/3&&(g=[]);let _=g.length>0,v=[],y=[];if(_){let e=g.map(e=>{let t=p(e),[n,r]=[0,1].map(e=>W(t.map(t=>i[t*2+e]))),a=[n[1]-n[0],r[1]-r[0]],s=[0,0],c=0;return f(e,(e,t,n)=>{let[r,a]=[V(o(t),o(e),-1),V(o(n),o(e),-1)],[l,u,d,f]=[i[t*2]-i[e*2],i[t*2+1]-i[e*2+1],i[n*2]-i[e*2],i[n*2+1]-i[e*2+1]],p=l*f-d*u,m=Math.hypot(...ue(r,a))/2;Math.abs(p)<1e-12||(c+=m,s[0]+=m*Math.hypot(...[0,1,2].map(e=>(r[e]*f-a[e]*u)/p)),s[1]+=m*Math.hypot(...[0,1,2].map(e=>(a[e]*l-r[e]*d)/p)))}),{cs:t,u:n,v:r,long:[a[0]*s[0],a[1]*s[1]],area:c}}),t=e.reduce((e,t)=>e+(t.long[1]>=t.long[0]?t.area:-t.area),0)>=0;for(let{cs:n,u:r,v:a,long:o}of e){let e=o[1]/(o[0]||1e-9),s=e>3||t&&e>1/3,[c,l]=s?[r,a]:[a,r];for(let e of n)h[e*2]=(i[e*2+ +!s]-c[0])/(c[1]-c[0]||1),h[e*2+1]=(i[e*2+ +!!s]-l[0])/(l[1]-l[0]||1);y.push([(c[0]+c[1])/2,c[1]-c[0]])}}else{let e=u(!1);g=d(e);for(let t of g)li(p(t),t,e,{at:o,sizes:n,starts:a,area:m(t)},h),y.push([0,0])}g.forEach(e=>v.push(m(e)));let b=g.map(e=>{let t=p(e),n=Array.from({length:10},()=>({p:[0,0,0],t:0,n:0}));for(let e of t){let t=n[Math.min(9,Math.floor(h[e*2+1]*10))];t.p=V(t.p,o(e),1),t.t+=h[e*2+1],t.n++}let r=n.filter(e=>e.n),i=r.map(({p:e,n:t})=>[e[0]/t,e[1]/t,e[2]/t]),a=r[r.length-1],s=a.t/a.n-r[0].t/r[0].n,c=i.slice(1).reduce((e,t,n)=>e+Math.hypot(...V(t,i[n],-1)),0),u=Math.max(c/(s||1),l*1e-4);return{cs:t,length:u,drop:(i[0][1]-i[i.length-1][1])/u}}),x=_?b.reduce((e,t,n)=>e+(Math.abs(t.drop)>.25?Math.sign(t.drop)*v[n]:0),0):0;for(let{cs:e,drop:t}of b)if((Math.abs(t)>.25||!x?t:x)<0)for(let t of e)h[t*2+1]=1-h[t*2+1];let S=new Float32Array(128),C=e=>{let t=V(o(e),c,-1),n=Math.hypot(...t);return{r:n,bin:Math.min(15,Math.floor((Math.atan2(t[2],t[0])/Math.PI+1)*8))+16*Math.min(7,Math.floor((t[1]/(n||1)+1)*4))}};for(let e=0;e<r.length;e++){let{r:t,bin:n}=C(e);S[n]=Math.max(S[n],t)}let w=b.map((e,t)=>v[t]/e.length),T=g.map(()=>0),E=g.map((e,t)=>t).filter(e=>{let{cs:t}=b[e];return t.reduce((e,t)=>{let{r:n,bin:r}=C(t);return e+S[r]-n},0)/t.length<l*.12}).sort((e,t)=>w[t]-w[e]),D=E.reduce((e,t)=>e+v[t],0),O=0;for(let e of E)T[e]=O<D*.65?0:O<D*.92?1:2,O+=v[e];let[ee,k]=s[1],A=b.map(({cs:e})=>[0,1].map(t=>{let[n,r]=[0,0];for(let i of e)Math.abs(h[i*2+1]-t)<.12&&(n+=o(i)[1],r++);return r?(k-n/r)/(k-ee||1):0}));return{mesh:e,key:si(e),along:h,starts:a,centre:c,size:l,pieces:g.map((e,t)=>({faces:e,length:b[t].length,width:w[t],level:T[t],from:y[t],low:A[t]}))}}function li(e,t,n,{at:r,sizes:i,starts:a,area:o},s){let c=new Map,l=new Map,u=new Map;for(let t of e)c.set(n[t],r(t)),l.has(n[t])||l.set(n[t],new Map);let d=(e,t)=>Math.hypot(...V(c.get(e),c.get(t),-1));for(let e of t){let t=Array.from({length:i[e]},(t,r)=>n[a[e]+r]),r=ue(V(c.get(t[1]),c.get(t[0]),-1),V(c.get(t[t.length-1]),c.get(t[0]),-1));for(let e of t){u.set(e,V(u.get(e)??[0,0,0],r,1));for(let n of t)e!==n&&l.get(e).set(n,d(e,n))}}let f=e=>{let t=new Map(e.map(e=>[e,0])),n=new Set(e);for(;n.size;){let e=-1;for(let r of n)(e<0||t.get(r)<t.get(e))&&(e=r);n.delete(e);for(let[r,i]of l.get(e))t.get(e)+i<(t.get(r)??1/0)-1e-12&&(t.set(r,t.get(e)+i),n.add(r))}return t},p=e=>[...e].reduce((e,t)=>t[1]>e[1]?t:e),m=[...c.keys()],[h]=p(f([m[0]])),g=f([h]),[,_]=p(g),v=o/(_||1),y=c.get(h),b=m.filter(e=>g.get(e)>v*1.5&&g.get(e)<v*4),x=H((b.length?b:m).reduce((e,t)=>V(e,V(c.get(t),y,-1),1),[0,0,0])),S=f(m.filter(e=>{let t=V(c.get(e),y,-1);return e===h||g.get(e)<v*1.4&&t[0]*x[0]+t[1]*x[1]+t[2]*x[2]<v*.3})),[,C]=p(S),w=Math.max(2,Math.min(24,Math.round(_/(v||1))*2)),T=Array.from({length:w+1},()=>({p:[0,0,0],n:[0,0,0],w:0}));for(let e of m){let t=S.get(e)/(C||1)*w,n=Math.min(w-1,Math.floor(t));for(let[r,i]of[[n,1-(t-n)],[n+1,t-n]]){let t=T[r];t.p=V(t.p,c.get(e),i),t.n=V(t.n,u.get(e),i),t.w+=i}}let E=T.filter(e=>e.w>1e-6).map(e=>({p:[e.p[0]/e.w,e.p[1]/e.w,e.p[2]/e.w],n:H(e.n)})),D=new Map;for(let e of m){let t=Math.min(E.length-1,Math.round(S.get(e)/(C||1)*(E.length-1))),n=H(V(E[Math.min(E.length-1,t+1)].p,E[Math.max(0,t-1)].p,-1)),r=H(ue(E[t].n,n)),i=V(c.get(e),E[t].p,-1);D.set(e,i[0]*r[0]+i[1]*r[1]+i[2]*r[2])}let O=Math.max(...[...D.values()].map(Math.abs))||1;for(let t of e)s[t*2]=Math.min(1,Math.max(0,(D.get(n[t])/O+1)/2)),s[t*2+1]=S.get(n[t])/(C||1)}var ui=(e,t)=>Math.min(.45,Math.max(0,(e-.12)/.88))*(1-t/100);function di(e,t,n){let r=new Map(t.imported?.pieces.map(e=>[e.id,e])),i=function(e,t){let{cards:n}=t,r=new Map(t.imported?.pieces.map(e=>[e.id,e])),i=ei(n),a=[...new Set(i.flat())];return e.pieces.map((e,o)=>{let s=r.get(o)?.card??`auto`,c=n.findIndex(e=>g+e.name===s);if(c>=0)return c;let l=[`dense`,`medium`,`sparse`].indexOf(s),u=s===`random`?a:i[l<0?e.level:l];return u[Math.floor(B(se(t.imported?.shuffle??1,7,o))()*u.length)]})}(e,t);return e.pieces.map((e,a)=>({index:i[a],flip:!!r.get(a)?.flip,map:function(e,t,n,r,i,a){let{flip:o,mirror:s,width:c,shift:l}={...b,...t},u=n.rootVar?1:Math.min(1,Math.max(.55,e.length/e.width*((r.x1-r.x0)/(r.y1-r.y0)))),d=r.y1-u*(1-(n.rootVar?0:ui(e.low[+!!o],a)))*(r.y1-r.y0),f=c/100,p=(1-f)*(l/100);return(e,t)=>[r.x0+(p+f*(s?1-e:e))*(r.x1-r.x0),(d+(o?1-t:t)*(r.y1-d))/i]}(e,r.get(a),t.cards[i[a]],n[i[a]],R(t),t.imported?.rootShade??0)}))}function ea(e,t,n,r){return di(e,t,n).flatMap(({index:t,map:n,flip:i},a)=>r&&!r.has(t)?[]:[{index:t,strip:a,x:0,mesh:ta(e,a,n,i)}])}function ta({mesh:e,pieces:t,along:n,starts:r},i,a,o){let{positions:s,normals:c,corners:l,sizes:u}=e,d=new Map,f=[],p=[],m=e=>{let t=`${l[e]},${n[e*2]},${n[e*2+1]},${c[e*3].toFixed(3)},${c[e*3+1].toFixed(3)},${c[e*3+2].toFixed(3)}`,r=d.get(t);return r===void 0&&(d.set(t,r=f.length),f.push(e)),r};for(let e of t[i].faces){let t=Array.from({length:u[e]},(t,n)=>m(r[e]+n));for(let e=2;e<t.length;e++)p.push(t[0],t[e-1],t[e])}let h=f.length,g={positions:new Float32Array(h*3),normals:new Float32Array(h*3),tangents:new Float32Array(h*4),uvs:new Float32Array(h*2),colors:new Float32Array(h*4),indices:h>65535?new Uint32Array(p):new Uint16Array(p),width:t[i].width},_=B(se(1,8,i))();f.forEach((e,t)=>{g.positions.set(s.subarray(l[e]*3,l[e]*3+3),t*3),g.normals.set(c.subarray(e*3,e*3+3),t*3),g.uvs.set(a(n[e*2],n[e*2+1]),t*2),g.colors.set([o?1-n[e*2+1]:n[e*2+1],_,0,1],t*4)});let[v,y]=[new Float32Array(h*3),new Float32Array(h*3)],b=e=>[...g.positions.subarray(e*3,e*3+3)];for(let e=0;e<p.length;e+=3){let[t,n,r]=p.slice(e,e+3),[i,a]=[V(b(n),b(t),-1),V(b(r),b(t),-1)],[o,s,c,l]=[g.uvs[n*2]-g.uvs[t*2],g.uvs[n*2+1]-g.uvs[t*2+1],g.uvs[r*2]-g.uvs[t*2],g.uvs[r*2+1]-g.uvs[t*2+1]],u=Math.sign(o*l-c*s);for(let e of[t,n,r])for(let t=0;t<3;t++)v[e*3+t]+=(i[t]*l-a[t]*s)*u,y[e*3+t]+=(a[t]*o-i[t]*c)*u}for(let e=0;e<h;e++){let t=H([...g.normals.subarray(e*3,e*3+3)]),n=[...v.subarray(e*3,e*3+3)],r=V(n,t,-(n[0]*t[0]+n[1]*t[1]+n[2]*t[2]));Math.hypot(...r)<1e-12&&(r=ue(t,Math.abs(t[1])<.9?[0,1,0]:[1,0,0])),r=H(r);let i=ue(t,r);g.normals.set(t,e*3),g.tangents.set([...r,i[0]*y[e*3]+i[1]*y[e*3+1]+i[2]*y[e*3+2]>0?-1:1],e*4)}return g}function na(e,t){let n=e.pieces[t];return e.pieces.flatMap((e,r)=>(n.from[1]?Math.abs(n.from[0]-e.from[0])<.05&&Math.max(n.from[1],e.from[1])<1.6*Math.min(n.from[1],e.from[1]):n.level===e.level)||r===t?[r]:[])}function ra({mesh:{positions:e,corners:t},along:n},r){let[i,a]=[[],[]],o=(r,i,a)=>{let o=[];for(let e=0;e<t.length;e++)i(n[e*2+1])&&o.push(t[e]*3);let s=Math.max(1,o.length/a);for(let t=0;t<o.length;t+=s){let n=o[Math.floor(t)];r.push([e[n],e[n+1],e[n+2]])}};o(i,e=>e<.05,400),o(a,e=>e>=.05,500);let[s,c,l]=[0,1,2].map(e=>{let t=i.map(t=>t[e]).sort((e,t)=>e-t);return[t[Math.floor(t.length*.03)],t[Math.floor(t.length*.97)]]}),u=Math.max(...a.map(e=>e[1]),c[1]),d=([e,t,n,o])=>{let s=i=>r.distance([(i[0]-t)/e*100,(i[1]-n)/e*100,(i[2]-o)/e*100]),c=0;for(let e of i){let t=s(e);c+=Math.min(4,t<0?-1.5*t:t)/i.length}for(let e of a){let t=s(e);t<0&&(c+=Math.min(4,-t)*3/a.length)}return c},f=null,p=function(e){let t=30;for(;t>0&&e.distance([0,t,0])>0;)t-=.25;return t}(r);for(let e of[.7,.9,1.1,1.4]){let t=Math.max((s[1]-s[0])/.15,(l[1]-l[0])/.19,1e-6)*e,n=[t,(s[0]+s[1])/2,u-(p+.8)/100*t,(l[0]+l[1])/2],r=d(n);for(let e=.02;e>5e-4;e/=2)for(let t=!0,i=0;t&&i<40;i++){t=!1;for(let i=0;i<4;i++)for(let a of[-1,1]){let o=[...n];i?o[i]+=a*e*n[0]:(o[0]*=1+a*e*2,o[2]+=p/100*(n[0]-o[0]));let s=d(o);s<r-1e-6&&(n=o,r=s,t=!0)}}(!f||r<f.cost)&&(f={at:n,cost:r})}let[m,...h]=f.at;return{scale:m,offset:h}}var ia=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],aa=(e,t)=>Array.from({length:16},(n,r)=>[0,1,2,3].reduce((n,i)=>n+e[i*4+r%4]*t[(r>>2)*4+i],0));function oa(e,t){let n=new DataView(e);if(e.byteLength<20||n.getUint32(0,!0)!==0x46546c67)throw Error(`Not a GLB file.`);let r=n.getUint32(12,!0),i=JSON.parse(new TextDecoder().decode(new Uint8Array(e,20,r))),a=28+r,o=(e,t)=>{let r=i.accessors?.[e],o=r?.bufferView===void 0?void 0:i.bufferViews?.[r.bufferView];if(!r||!o||o.extensions||r.sparse||o.buffer!==0)throw Error(`This GLB is compressed. Export it without compression.`);let[s,c,l]={5120:[1,e=>n.getInt8(e),127],5121:[1,e=>n.getUint8(e),255],5122:[2,e=>n.getInt16(e,!0),32767],5123:[2,e=>n.getUint16(e,!0),65535],5125:[4,e=>n.getUint32(e,!0),1],5126:[4,e=>n.getFloat32(e,!0),1]}[r.componentType],u=o.byteStride??s*t,d=a+(o.byteOffset??0)+(r.byteOffset??0),f=new Float64Array(r.count*t);for(let e=0;e<r.count;e++)for(let n=0;n<t;n++)f[e*t+n]=c(d+e*u+n*s)/(r.normalized?l:1);return f},s=[],c=(e,t,n)=>{let r=i.nodes?.[e];if(!r||n>100)return;let a=aa(t,function(e){if(e.matrix)return e.matrix;let[t,n,r,i]=e.rotation??[0,0,0,1],[a,o,s]=e.scale??[1,1,1],c=e.translation??[0,0,0];return[(1-2*(n*n+r*r))*a,2*(t*n+r*i)*a,2*(t*r-n*i)*a,0,2*(t*n-r*i)*o,(1-2*(t*t+r*r))*o,2*(n*r+t*i)*o,0,2*(t*r+n*i)*s,2*(n*r-t*i)*s,(1-2*(t*t+n*n))*s,0,...c,1]}(r)),o=r.mesh===void 0?void 0:i.meshes?.[r.mesh];for(let e of o?.primitives??[]){if((e.mode??4)!==4)continue;if(e.extensions?.KHR_draco_mesh_compression)throw Error(`This GLB is compressed. Export it without compression.`);let t=e.material===void 0?void 0:i.materials?.[e.material],n=/hair|pelo|card/i.test(`${r.name} ${o.name} ${t?.name}`)||!!t?.alphaMode&&t.alphaMode!==`OPAQUE`;s.push({hair:n,matrix:r.skin===void 0?a:ia,part:e})}for(let e of r.children??[])c(e,a,n+1)};for(let e of i.scenes?.[i.scene??0]?.nodes??i.nodes?.keys()??[])c(e,ia,0);let l=s.some(e=>e.hair)?s.filter(e=>e.hair):s;if(!l.length)throw Error(`The file has no mesh.`);let u=[],d=[],f=[],p=[];for(let{matrix:e,part:t}of l){let n=o(t.attributes.POSITION,3),r=t.attributes.TEXCOORD_0===void 0?null:o(t.attributes.TEXCOORD_0,2),i=t.attributes.NORMAL===void 0?null:o(t.attributes.NORMAL,3),a=t.indices===void 0?Float64Array.from({length:n.length/3},(e,t)=>t):o(t.indices,1),s=u.length/3;for(let t=0;t<n.length;t+=3)for(let r=0;r<3;r++)u.push(e[r]*n[t]+e[4+r]*n[t+1]+e[8+r]*n[t+2]+e[12+r]);let c=[0,1,2].map(t=>[0,1,2].map(n=>{let[r,i,a,o]=[(t+1)%3,(t+2)%3,(n+1)%3,(n+2)%3];return e[r*4+a]*e[i*4+o]-e[r*4+o]*e[i*4+a]})),l=[0,1,2].reduce((t,n)=>t+e[n]*c[0][n],0)<0;for(let e=0;e+2<a.length;e+=3){let t=[a[e],a[e+1],a[e+2]];l&&t.reverse();let[n,o,m]=t.map(e=>u.slice((s+e)*3,(s+e)*3+3)),[h,g]=[o.map((e,t)=>e-n[t]),m.map((e,t)=>e-n[t])],_=[h[1]*g[2]-h[2]*g[1],h[2]*g[0]-h[0]*g[2],h[0]*g[1]-h[1]*g[0]];for(let e of t){d.push(s+e),f.push(r?r[e*2]:0,r?r[e*2+1]:0);let t=i?[0,1,2].map(t=>[0,1,2].reduce((n,r)=>n+c[r][t]*i[e*3+r],0)*(l?-1:1)):_,n=Math.hypot(...t)||1;p.push(t[0]/n,t[1]/n,t[2]/n)}}}return{name:t,positions:new Float32Array(u),corners:new Uint32Array(d),sizes:new Uint32Array(d.length/3).fill(3),uvs:f.some(e=>e)?new Float32Array(f):null,normals:new Float32Array(p)}}var G=Uint8Array,sa=Uint16Array,ca=Int32Array,la=new G([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),ua=new G([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),da=new G([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),e=function(e,t){for(var n=new sa(31),r=0;r<31;++r)n[r]=t+=1<<e[r-1];for(var i=new ca(n[30]),r=1;r<30;++r)for(var a=n[r];a<n[r+1];++a)i[a]=a-n[r]<<5|r;return{b:n,r:i}},t=e(la,2),n=t.b,ro=t.r;n[28]=258,ro[258]=28;var io=e(ua,0);io.b;for(var ao=io.r,oo=new sa(32768),K=0;K<32768;++K){var so=(K&43690)>>1|(K&21845)<<1;so=(so&52428)>>2|(so&13107)<<2,so=(so&61680)>>4|(so&3855)<<4,oo[K]=((so&65280)>>8|(so&255)<<8)>>1}for(var co=(function(e,t,n){for(var r=e.length,i=0,a=new sa(t);i<r;++i)e[i]&&++a[e[i]-1];var o=new sa(t);for(i=1;i<t;++i)o[i]=o[i-1]+a[i-1]<<1;var s;if(n){s=new sa(1<<t);var c=15-t;for(i=0;i<r;++i)if(e[i])for(var l=i<<4|e[i],u=t-e[i],d=o[e[i]-1]++<<u,f=d|(1<<u)-1;d<=f;++d)s[oo[d]>>c]=l}else for(s=new sa(r),i=0;i<r;++i)e[i]&&(s[i]=oo[o[e[i]-1]++]>>15-e[i]);return s}),lo=new G(288),K=0;K<144;++K)lo[K]=8;for(var K=144;K<256;++K)lo[K]=9;for(var K=256;K<280;++K)lo[K]=7;for(var K=280;K<288;++K)lo[K]=8;for(var uo=new G(32),K=0;K<32;++K)uo[K]=5;var es=co(lo,9,0),ts=co(uo,5,0),ns=function(e){return(e+7)/8|0},rs=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new G(e.subarray(t,n))},is=[`unexpected EOF`,`invalid block type`,`invalid length/literal`,`invalid distance`,`stream finished`,`no stream handler`,,`no callback`,`invalid UTF-8 data`,`invalid extra field`,`date not in range 1980-2099`,`filename too long`,`stream finishing`,`invalid zip data`,`comment too long`],as=function(e,t,n){var r=Error(t||is[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,as),!n)throw r;return r},os=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8},ss=function(e,t,n){n<<=t&7;var r=t/8|0;e[r]|=n,e[r+1]|=n>>8,e[r+2]|=n>>16},cs=function(e,t){for(var n=[],r=0;r<e.length;++r)e[r]&&n.push({s:r,f:e[r]});var i=n.length,a=n.slice();if(i<=1){var o=i&&n[0].s,s=new G(o+1);return s[o]=1,{t:s,l:1}}n.sort(function(e,t){return e.f-t.f}),n.push({s:-1,f:25001});var c=n[0],l=n[1],u=0,d=1,f=2;for(n[0]={s:-1,f:c.f+l.f,l:c,r:l};d!=i-1;)c=n[n[u].f<n[f].f?u++:f++],l=n[u!=d&&n[u].f<n[f].f?u++:f++],n[d++]={s:-1,f:c.f+l.f,l:c,r:l};for(var p=a[0].s,r=1;r<i;++r)a[r].s>p&&(p=a[r].s);var m=new sa(p+1),h=ls(n[d-1],m,0);if(h>t){var r=0,g=0,_=h-t,v=1<<_;for(a.sort(function(e,t){return m[t.s]-m[e.s]||e.f-t.f});r<i;++r){var y=a[r].s;if(m[y]>t)g+=v-(1<<h-m[y]),m[y]=t;else break}for(g>>=_;g>0;){var b=a[r].s;m[b]<t?g-=1<<t-m[b]++-1:++r}for(;r>=0&&g;--r){var x=a[r].s;m[x]==t&&(--m[x],++g)}h=t}return{t:new G(m),l:h}},ls=function(e,t,n){return e.s==-1?Math.max(ls(e.l,t,n+1),ls(e.r,t,n+1)):t[e.s]=n},us=function(e){for(var t=e.length;t&&!e[--t];);for(var n=new sa(++t),r=0,i=e[0],a=1,o=function(e){n[r++]=e},s=1;s<=t;++s)if(e[s]==i&&s!=t)++a;else{if(!i&&a>2){for(;a>138;a-=138)o(32754);a>2&&(o(a>10?a-11<<5|28690:a-3<<5|12305),a=0)}else if(a>3){for(o(i),--a;a>6;a-=6)o(8304);a>2&&(o(a-3<<5|8208),a=0)}for(;a--;)o(i);a=1,i=e[s]}return{c:n.subarray(0,r),n:t}},ds=function(e,t){for(var n=0,r=0;r<t.length;++r)n+=e[r]*t[r];return n},ec=function(e,t,n){var r=n.length,i=ns(t+2);e[i]=r,e[i+1]=r>>8,e[i+2]=e[i]^255,e[i+3]=e[i+1]^255;for(var a=0;a<r;++a)e[i+a+4]=n[a];return(i+4+r)*8},tc=function(e,t,n,r,i,a,o,s,c,l,u){os(t,u++,n),++i[256];for(var d=cs(i,15),f=d.t,p=d.l,m=cs(a,15),h=m.t,g=m.l,_=us(f),v=_.c,y=_.n,b=us(h),x=b.c,S=b.n,C=new sa(19),w=0;w<v.length;++w)++C[v[w]&31];for(var w=0;w<x.length;++w)++C[x[w]&31];for(var T=cs(C,7),E=T.t,D=T.l,O=19;O>4&&!E[da[O-1]];--O);var ee=l+5<<3,k=ds(i,lo)+ds(a,uo)+o,A=ds(i,f)+ds(a,h)+o+14+3*O+ds(C,E)+2*C[16]+3*C[17]+7*C[18];if(c>=0&&ee<=k&&ee<=A)return ec(t,u,e.subarray(c,c+l));var j,M,te,N;if(os(t,u,1+(A<k)),u+=2,A<k){j=co(f,p,0),M=f,te=co(h,g,0),N=h;var ne=co(E,D,0);os(t,u,y-257),os(t,u+5,S-1),os(t,u+10,O-4),u+=14;for(var w=0;w<O;++w)os(t,u+3*w,E[da[w]]);u+=3*O;for(var P=[v,x],re=0;re<2;++re)for(var F=P[re],w=0;w<F.length;++w){var I=F[w]&31;os(t,u,ne[I]),u+=E[I],I>15&&(os(t,u,F[w]>>5&127),u+=F[w]>>12)}}else j=es,M=lo,te=ts,N=uo;for(var w=0;w<s;++w){var L=r[w];if(L>255){var I=L>>18&31;ss(t,u,j[I+257]),u+=M[I+257],I>7&&(os(t,u,L>>23&31),u+=la[I]);var ie=L&31;ss(t,u,te[ie]),u+=N[ie],ie>3&&(ss(t,u,L>>5&8191),u+=ua[ie])}else ss(t,u,j[L]),u+=M[L]}return ss(t,u,j[256]),u+M[256]},nc=new ca([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),rc=new G(0),ic=function(e,t,n,r,i,a){var o=a.z==null?e.length:a.z,s=new G(r+o+5*(1+Math.ceil(o/7e3))+i),c=s.subarray(r,s.length-i),l=a.l,u=(a.r||0)&7,d=a.w||0;if(t){u&&(c[0]=a.r>>3);for(var f=nc[t-1],p=f>>13,m=f&8191,h=(1<<n)-1,g=a.p||new sa(32768),_=a.h||new sa(h+1),v=Math.ceil(n/3),y=2*v,b=function(t){return(e[t]^e[t+1]<<v^e[t+2]<<y)&h},x=new ca(25e3),S=new sa(288),C=new sa(32),w=0,T=0,E=a.i||0,D=0,O=d;E+2<o;++E){var ee=b(E),k=E&32767,A=_[ee];if(g[k]=A,_[ee]=k,d<=E){var j=o-E;if((w>7e3||D>24576)&&(j>423||!l)){u=tc(e,c,0,x,S,C,T,D,O,E-O,u),D=w=T=0,O=E;for(var M=0;M<286;++M)S[M]=0;for(var M=0;M<30;++M)C[M]=0}var te=2,N=0,ne=m,P=k-A&32767;if(j>2&&ee==b(E-P))for(var re=Math.min(p,j)-1,F=Math.min(32767,E),I=Math.min(258,j);P<=F&&--ne&&k!=A;){if(e[E+te]==e[E+te-P]){for(var L=0;L<I&&e[E+L]==e[E+L-P];++L);if(L>te){if(te=L,N=P,L>re)break;for(var ie=Math.min(P,L-2),ae=0,M=0;M<ie;++M){var R=E-P+M&32767,oe=R-g[R]&32767;oe>ae&&(ae=oe,A=R)}}}k=A,A=g[k],P+=k-A&32767}if(N){x[D++]=268435456|ro[te]<<18|ao[N];var z=ro[te]&31,B=ao[N]&31;T+=la[z]+ua[B],++S[257+z],++C[B],d=E+te,++w}else x[D++]=e[E],++S[e[E]]}}for(E=Math.max(E,d);E<o;++E)x[D++]=e[E],++S[e[E]];u=tc(e,c,l,x,S,C,T,D,O,E-O,u),l||(a.r=u&7|c[u/8|0]<<3,u-=7,a.h=_,a.p=g,a.i=E)}else{for(var se=Math.max(o,d+l),E=d;E<se;E+=65535){var ce=E+65535;ce>=o&&(c[u/8|0]=l,ce=o),u=ec(c,u+1,e.subarray(E,ce))}a.i=o}return rs(s,0,r+ns(u)+i)},q=(function(){for(var e=new Int32Array(256),t=0;t<256;++t){for(var n=t,r=9;--r;)n=(n&1&&-306674912)^n>>>1;e[t]=n}return e})(),ac=function(){var e=-1;return{p:function(t){for(var n=e,r=0;r<t.length;++r)n=q[n&255^t[r]]^n>>>8;e=n},d:function(){return~e}}},oc=function(e,t,n,r,i){if(!i&&(i={l:1},t.dictionary)){var a=t.dictionary.subarray(-32768),o=new G(a.length+e.length);o.set(a),o.set(e,a.length),e=o,i.w=a.length}return ic(e,t.level==null?6:t.level,t.mem==null?i.l?Math.ceil(Math.max(8,Math.min(13,Math.log(e.length)))*1.5):20:12+t.mem,n,r,i)},sc=function(e,t){var n={};for(var r in e)n[r]=e[r];for(var r in t)n[r]=t[r];return n},J=function(e,t,n){for(;n;++t)e[t]=n,n>>>=8},Y=function(e,t,n){for(;n;++t)n-=e[t]=n%256,n/=256};function cc(e,t){return oc(e,t||{},0,0)}var lc=function(e,t,n,r){for(var i in e){var a=e[i],o=t+i,s=r;Array.isArray(a)&&(s=sc(r,a[1]),a=a[0]),ArrayBuffer.isView(a)?n[o]=[a,s]:(n[o+=`/`]=[new G(0),s],lc(a,o,n,r))}},uc=typeof TextEncoder<`u`&&new TextEncoder,dc=typeof TextDecoder<`u`&&new TextDecoder;try{dc.decode(rc,{stream:!0})}catch{}function X(e,t){if(t){for(var n=new G(e.length),r=0;r<e.length;++r)n[r]=e.charCodeAt(r);return n}if(uc)return uc.encode(e);for(var i=e.length,a=new G(e.length+(e.length>>1)),o=0,s=function(e){a[o++]=e},r=0;r<i;++r){if(o+5>a.length){var c=new G(o+8+(i-r<<1));c.set(a),a=c}var l=e.charCodeAt(r);l<128||t?s(l):(l<2048?s(192|l>>6):(l>55295&&l<57344?(l=65536+((l&1023)<<10)|e.charCodeAt(++r)&1023,s(240|l>>18),s(128|l>>12&63)):s(224|l>>12),s(128|l>>6&63)),s(128|l&63))}return rs(a,0,o)}var el=function(e){var t=0;if(e)for(var n in e){var r=e[n].length;t+=r+4}return t>65535&&as(9),t},tl=function(e,t,n){return Math.max(e,t,n)>0xffffffff?n<0?20:28:0},Z=function(e,t,n,r,i,a,o,s){var c=r.length,l=s&&s.length,u=n.extra,d=n.size;u&&u[1]&&as(9),J(e,t,o>=0?33639248:67324752),t+=4,o>=0&&(e[t++]=20,e[t++]=n.os),e[t]=20,t+=2,e[t++]=n.flag<<1|(a<0&&8),e[t++]=i&&8,e[t++]=n.compression,e[t++]=n.compression>>8;var f=new Date(n.mtime==null?Date.now():n.mtime),p=f.getFullYear()-1980;if((p<0||p>119)&&as(10),J(e,t,p<<25|f.getMonth()+1<<21|f.getDate()<<16|f.getHours()<<11|f.getMinutes()<<5|f.getSeconds()>>1),t+=4,a>=0){var m=tl(d,a,o);if(m){var h=new G(m-4);u=sc(u||{},{1:h}),Y(h,0,d),Y(h,8,a),o>=0&&(Y(h,16,o),o=0xffffffff),d=a=0xffffffff}J(e,t,n.crc),J(e,t+4,a),J(e,t+8,d)}for(var g in J(e,t+12,c),J(e,t+14,el(u)),t+=16,o>=0&&(J(e,t,l),J(e,t+6,n.attrs),J(e,t+10,o),t+=14),e.set(r,t),t+=c,u){var _=u[g],v=_.length;J(e,t,+g),J(e,t+2,v),e.set(_,t+4),t+=4+v}return l&&(e.set(s,t),t+=l),t},nl=function(e,t){return e>65535||t>0xffffffff?98:22},rl=function(e,t,n,r,i,a){(r>65535||a>0xffffffff)&&(J(e,t,0x6064b50),e[t+4]=44,e[t+12]=e[t+14]=45,Y(e,t+24,r),Y(e,t+32,r),Y(e,t+40,i),Y(e,t+48,a),J(e,t+56,0x7064b50),Y(e,t+64,t+n),e[t+72]=1,r=65535,i=a=0xffffffff,t+=76),J(e,t,0x6054b50),J(e,t+8,r),J(e,t+10,r),J(e,t+12,i),J(e,t+16,a)};function il(e,t){t||={};var n=Object.create(null),r=[];lc(e,``,n,t);var i=0,a=0;for(var o in n){var s=n[o],c=s[0],l=s[1],u=l.level==0?0:8,d=X(o),f=d.length,p=l.comment,m=p&&X(p),h=m?m.length:0,g=el(l.extra);f>65535&&as(11),h>65535&&as(15);var _=u?cc(c,l):c,v=_.length,y=ac();y.p(c),r.push(sc(l,{size:c.length,crc:y.d(),c:_,f:d,m,u:f!=o.length||m&&p.length!=h,o:i,compression:u}));var b=30+f+g+tl(c.length,v,-1)+v;a+=b+46+f+g+tl(c.length,v,i)+h,i+=b}for(var x=new G(a+nl(r.length,i)),S=i,C=a-i,w=0;w<r.length;++w){var d=r[w];x.set(d.c,Z(x,d.o,d,d.f,d.u,d.c.length,-1)),i=Z(x,i,d,d.f,d.u,d.c.length,d.o,d.m)}return rl(x,i,0,r.length,C,S),x}var al=.35,ol=e=>e+3&-4,sl=e=>e===`BaseColor`||e===`Packed`?4:e===`Normal`||e===`Flow`?3:1;function cl(e,t){return new Promise((n,r)=>{e.onmessage=e=>`png`in e.data?n(e.data.png):r(Error(e.data.error)),e.onerror=e=>r(Error(e.message||`PNG encoder failed`)),e.postMessage(t,[t.rgba.buffer])})}async function ll(e,t,n,r){let i=t.size,a=t.size/t.aspect;if(i>e.maxSize)throw Error(`This graphics card is limited to ${e.maxSize} px textures.`);e.setProject(t);let o=e.createAtlas(i,a),s=new Worker(new URL(new URL(`png.worker-BXrKUTD8.js`,import.meta.url).href,``+import.meta.url),{type:`module`}),c={};try{e.render(o);for(let[l,{file:u,map:d,directx:f}]of n.entries()){r(l,n.length,u),e.compose(o,d,t.packed,f);let p=e.readOut(o);if(e.gl.isContextLost())throw Error(`The graphics context was lost. Try a smaller size.`);c[u]=await cl(s,{rgba:p,w:i,h:a,channels:sl(d),srgb:d===`BaseColor`})}}finally{s.terminate(),e.disposeAtlas(o)}return c}function ul(e){let t=e.normalFormat===`directx`;return[{file:`${e.prefix}_BaseColor.png`,map:`BaseColor`,directx:!1},{file:`${e.prefix}_Normal${t?`_GL`:``}.png`,map:`Normal`,directx:!1}]}var dl=e=>[1,3,5].map(t=>{let n=parseInt(e.slice(t,t+2),16)/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});function eu(e,{head:t}){return{name:`Head`,positions:t.positions,normals:t.normals,parts:[{indices:t.skin,material:`M_Head`,color:dl(`#a8a09a`)},{indices:t.scalp,material:`M_Scalp`,color:dl(e.color.root)}]}}function tu(e,t,n,r,i,a,o=!0){t.hair.style=E(t),e.setProject(t);let s=t.hair.style===`imported`;if(s&&!i)throw Error(`Import the hair again to export it.`);let c=s?ea(i,t,e.meshRects(),a):oi(t,e.meshRects(),r?.styles??null,a,r?.skull);if(!c.length)throw Error(a?`The selected cards are not used in this hairstyle.`:`This hairstyle has no hair.`);let{style:l,showHead:u}=t.hair,d=l!==`cards`,[f,m]=ul(t).map(e=>e.file),h=t.mesh.embedTextures,g=e=>o?h?n[e]:e:null;return function(e,t){let n=[],r=[],i=0,a=(e,t)=>(n.push({buffer:0,byteOffset:i,byteLength:e.byteLength,...t?{target:t}:{}}),r.push(e),i+=ol(e.byteLength),n.length-1),o=[],s=(e,t,n,r,i=!1)=>{let s={};return i&&(s.min=Array(n).fill(1/0),s.max=Array(n).fill(-1/0),e.forEach((e,t)=>{s.min[t%n]=Math.min(s.min[t%n],e),s.max[t%n]=Math.max(s.max[t%n],e)})),o.push({bufferView:a(new Uint8Array(e.buffer,e.byteOffset,e.byteLength),r),componentType:e instanceof Float32Array?5126:e instanceof Uint32Array?5125:5123,count:e.length/n,type:t,...s}),o.length-1},c=(e,t)=>typeof e==`string`?{uri:encodeURI(e)}:{name:t,mimeType:`image/png`,bufferView:a(e)},l=function(e){let t=new Set;return e.map(e=>{let n=e;for(let r=2;t.has(n);r++)n=`${e} ${r}`;return t.add(n),n})}([...e.map(e=>e.name),...t.solid?[t.solid.name]:[]]),u=e.map(({mesh:e},n)=>({name:l[n],primitives:[{attributes:{POSITION:s(e.positions,`VEC3`,3,34962,!0),NORMAL:s(e.normals,`VEC3`,3,34962),TANGENT:s(e.tangents,`VEC4`,4,34962),TEXCOORD_0:s(e.uvs,`VEC2`,2,34962),...t.vertexColors?{COLOR_0:s(e.colors,`VEC4`,4,34962)}:{}},indices:s(e.indices,`SCALAR`,1,34963),material:0}]})),d=e.map((e,t)=>({name:l[t],mesh:t,translation:[e.x,0,0]}));if(t.solid){let n=t.solid,r={POSITION:s(n.positions,`VEC3`,3,34962,!0),NORMAL:s(n.normals,`VEC3`,3,34962)},i=l[e.length];u.push({name:i,primitives:n.parts.map((e,t)=>({attributes:r,indices:s(e.indices,`SCALAR`,1,34963),material:t+1}))}),d.push({name:i,mesh:e.length,translation:[0,0,0]})}let f=t.baseColor!==null&&t.normal!==null,p=f?[c(t.baseColor,`${t.materialName}_BaseColor`),c(t.normal,`${t.materialName}_Normal`)]:[],m={asset:{version:`2.0`,generator:`HairCards`},scene:0,scenes:[{nodes:d.map((e,t)=>t)}],nodes:d,meshes:u,materials:[{name:t.materialName,doubleSided:!0,...t.alpha===`mask`?{alphaMode:`MASK`,alphaCutoff:al}:{alphaMode:`BLEND`},pbrMetallicRoughness:{...f?{baseColorTexture:{index:0}}:{},metallicFactor:0,roughnessFactor:.5},...f?{normalTexture:{index:1}}:{}},...(t.solid?.parts??[]).map(e=>({name:e.material,pbrMetallicRoughness:{baseColorFactor:[...e.color,1],metallicFactor:0,roughnessFactor:.8}}))],...f?{textures:[{source:0,sampler:0},{source:1,sampler:0}],samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],images:p}:{},accessors:o,bufferViews:n,buffers:[{byteLength:i}]},h=new TextEncoder().encode(JSON.stringify(m)),g=ol(h.length),_=new Uint8Array(20+g+8+i),v=new DataView(_.buffer),y=(e,...t)=>t.forEach((t,n)=>v.setUint32(e+n*4,t,!0));return y(0,0x46546c67,2,_.length,g,0x4e4f534a),_.fill(32,20,20+g),_.set(h,20),y(20+g,i,5130562),r.forEach((e,t)=>_.set(e,28+g+n[t].byteOffset)),_}(d?[{name:{custom:`Hair`,female:`Hair_Female`,male:`Hair_Male`,imported:i?.mesh.name||`Hair`}[l],mesh:function(e){let t=t=>{let n=new Float32Array(e.reduce((e,n)=>e+n[t].length,0)),r=0;for(let i of e)n.set(i[t],r),r+=i[t].length;return n},n=new(e.reduce((e,t)=>e+t.positions.length/3,0)>65535?Uint32Array:Uint16Array)(e.reduce((e,t)=>e+t.indices.length,0)),r=0,i=0;for(let t of e)t.indices.forEach(e=>{n[r++]=e+i}),i+=t.positions.length/3;return{positions:t(`positions`),normals:t(`normals`),tangents:t(`tangents`),uvs:t(`uvs`),colors:t(`colors`),indices:n,width:0}}(c.map(e=>e.mesh)),x:0}]:c.map(({index:e,mesh:n,x:r})=>({name:t.cards[e].name,mesh:n,x:r})),{solid:p(l)&&u&&r?eu(t,r):void 0,materialName:t.prefix.replace(/^T_/,`M_`),alpha:t.mesh.alpha,vertexColors:t.mesh.vertexColors,baseColor:g(f),normal:g(m)})}async function nu(e,t,n,r,i){let a=structuredClone(t),o=a.exportMaps.map(e=>({file:`${a.prefix}_${e}.png`,map:e,directx:a.normalFormat===`directx`})),s=new Set(o.map(e=>e.file));a.mesh.inZip&&o.push(...ul(a).filter(e=>!s.has(e.file)));let c=await ll(e,a,o,i);if(a.mesh.inZip){let t=tu(e,a,c,n,r);if(a.mesh.embedTextures)for(let e of Object.keys(c))s.has(e)||delete c[e];c[`${a.prefix}_Cards.glb`]=t}return c[`${a.prefix}_project.json`]=new TextEncoder().encode(JSON.stringify(a,null,2)),il(c,{level:0})}async function ru(e,t,n,r,i,a,o){let s=structuredClone(t),c=s.extraMaps.blender,l=[...ul(s),...c.map(e=>({file:`extra_${e}`,map:e,directx:!1}))],u=await ll(e,s,l,o);e.setProject(s);let d=i?new Uint8Array(function(e,t,n){let r=new Float32Array(e.along.length);return di(e,t,n).forEach(({map:t},n)=>{for(let i of e.pieces[n].faces)for(let n=e.starts[i];n<e.starts[i]+e.mesh.sizes[i];n++)r.set(t(e.along[n*2],e.along[n*2+1]),n*2)}),r}(r,s,e.meshRects()).buffer):tu(e,s,u,n,r,a,!1);return{kind:i?`uvs`:`glb`,material:s.prefix.replace(/^T_/,`M_`),maps:c,parts:[d,...l.map(e=>u[e.file])]}}async function iu(e,t,n,r,i,a){let o=structuredClone(t),s=ul(o),c=o.extraMaps.glb.map(e=>({file:`${o.prefix}_${e}.png`,map:e,directx:o.normalFormat===`directx`})),l=await ll(e,o,[...s,...c],a),u=tu(e,o,l,n,r,i),d=`${o.prefix}_Cards`;if(o.mesh.embedTextures){if(!c.length)return{data:u,name:`${d}.glb`};for(let e of s)delete l[e.file]}return{data:il({...l,[`${d}.glb`]:u},{level:0}),name:`${d}.zip`}}var au=`"""Sends hair to the HairCards page and puts the new UVs and textures back on it.\r
\r
The page reads the mesh from a small server that only this computer can reach. Every time hair is\r
sent the server gets a new secret, and it answers only to that page.\r
"""\r
import hmac\r
import json\r
import os\r
import queue\r
import re\r
import secrets\r
import struct\r
import tempfile\r
import threading\r
import traceback\r
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer\r
from urllib.parse import urlsplit\r
\r
import bpy\r
import numpy as np\r
\r
PAGE = "https://fr4ncisco.github.io/HairCards/"\r
MAGIC = b"HCRD"\r
UV_NAME = "HairCards"\r
LIMIT = 300 * 1024 * 1024\r
# Custom properties that remember what a mesh looked like before\r
OLD_UV = "haircards_uv"\r
OLD_COUNT = "haircards_slots"\r
OLD_SLOT = "haircards_slot_"\r
TAG = "haircards"\r
OBJECT_TAG = "haircards_object"\r
SHINE = "HairCards Shine"\r
# Goes up when the nodes the add-on makes change, to bring older materials up to date once\r
LOOK = 2\r
\r
\r
# --- Messages: header, JSON and binary parts, each one starting at a multiple of 4\r
\r
def pack(info, parts):\r
    text = json.dumps({**info, "parts": [len(p) for p in parts]}).encode()\r
    pad = lambda b: b + b"\\0" * (-len(b) % 4)\r
    return b"".join([MAGIC, struct.pack("<I", len(text)), pad(text), *(pad(p) for p in parts)])\r
\r
\r
def unpack(data):\r
    if data[:4] != MAGIC:\r
        raise ValueError("Unexpected data")\r
    size = struct.unpack_from("<I", data, 4)[0]\r
    info = json.loads(data[8:8 + size])\r
    at = 8 + size + (-size % 4)\r
    parts = []\r
    for n in info["parts"]:\r
        if n < 0 or at + n > len(data):\r
            raise ValueError("Incomplete data")\r
        parts.append(data[at:at + n])\r
        at += n + (-n % 4)\r
    return info, parts\r
\r
\r
# --- Reading the hair\r
\r
def read_mesh(obj):\r
    """Arrays of one object in metres, Y up, as glTF uses."""\r
    mesh = obj.data\r
    n, loops = len(mesh.vertices), len(mesh.loops)\r
    pos = np.empty(n * 3, np.float32)\r
    mesh.vertices.foreach_get("co", pos)\r
    nor = np.empty(loops * 3, np.float32)\r
    mesh.corner_normals.foreach_get("vector", nor)\r
    corners = np.empty(loops, np.int32)\r
    mesh.loops.foreach_get("vertex_index", corners)\r
    sizes = np.empty(len(mesh.polygons), np.int32)\r
    mesh.polygons.foreach_get("loop_total", sizes)\r
    # after a first visit the original UVs still say where the cards are\r
    layer = mesh.uv_layers.get(mesh.get(OLD_UV, "")) or mesh.uv_layers.active\r
    uv = None\r
    if layer and layer.name != UV_NAME:\r
        uv = np.empty(loops * 2, np.float32)\r
        layer.uv.foreach_get("vector", uv)\r
        uv[1::2] = 1 - uv[1::2]\r
    m = np.array(obj.matrix_world)\r
    pos = pos.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]\r
    turn = np.linalg.inv(m[:3, :3]) if abs(np.linalg.det(m[:3, :3])) > 1e-12 else np.eye(3)\r
    nor = nor.reshape(-1, 3) @ turn\r
    nor /= np.maximum(np.linalg.norm(nor, axis=1, keepdims=True), 1e-12)\r
    y_up = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype(np.float32)\r
    return y_up(pos), sizes, corners, uv, y_up(nor)\r
\r
\r
def hair_objects(context):\r
    """Selected meshes, each mesh once."""\r
    seen = {}\r
    for obj in context.selected_objects:\r
        if obj.type == "MESH" and len(obj.data.polygons):\r
            seen.setdefault(obj.data.name, obj)\r
    return list(seen.values())\r
\r
\r
def build_message(objects):\r
    parts = [read_mesh(o) for o in objects]\r
    base, corners = 0, []\r
    for pos, _, c, _, _ in parts:\r
        corners.append(c + base)\r
        base += len(pos)\r
    has_uv = any(p[3] is not None for p in parts)\r
    uvs = [p[3] if p[3] is not None else np.zeros(len(p[2]) * 2, np.float32) for p in parts]\r
    arrays = [\r
        np.concatenate([p[0] for p in parts]).astype("<f4"), np.concatenate([p[1] for p in parts]).astype("<u4"),\r
        np.concatenate(corners).astype("<u4"), np.concatenate(uvs).astype("<f4") if has_uv else np.empty(0, "<f4"),\r
        np.concatenate([p[4] for p in parts]).astype("<f4"),\r
    ]\r
    return pack({"name": objects[0].name}, [a.tobytes() for a in arrays])\r
\r
\r
# --- Putting the design on the mesh. Runs in the main thread\r
\r
def load_image(name, data, is_color):\r
    path = os.path.join(tempfile.gettempdir(), f"haircards_{secrets.token_hex(8)}.png")\r
    try:\r
        with open(path, "wb") as f:\r
            f.write(data)\r
        image = bpy.data.images.load(path)\r
        image.pack()\r
    finally:\r
        if os.path.exists(path):\r
            os.remove(path)\r
    image.colorspace_settings.name = "sRGB" if is_color else "Non-Color"\r
    image.alpha_mode = "CHANNEL_PACKED"\r
    image.filepath_raw = f"//{name}.png"\r
    old = next((i for i in bpy.data.images if i != image and i.get(TAG) == name), None)\r
    if old:\r
        old.user_remap(image)\r
        bpy.data.images.remove(old)\r
    image.name = name\r
    image[TAG] = name\r
    return image\r
\r
\r
def shine_group():\r
    """A band of light across the strands that moves with the viewer, as real hair has. Only for looking at it in\r
    Blender: it adds no textures, and Shine at 0 turns it off."""\r
    group = bpy.data.node_groups.get(SHINE)\r
    if group:\r
        return group\r
    group = bpy.data.node_groups.new(SHINE, "ShaderNodeTree")\r
    for name, kind, value in (("Color", "Color", (0.2, 0.12, 0.08, 1)), ("Shine", "Float", 0.35), ("Width", "Float", 14.0), ("Height", "Float", 0.45)):\r
        group.interface.new_socket(name, in_out="INPUT", socket_type="NodeSocket" + kind).default_value = value\r
    group.interface.new_socket("Color", in_out="OUTPUT", socket_type="NodeSocketColor")\r
    nodes, links = group.nodes, group.links\r
    enter, leave = nodes.new("NodeGroupInput"), nodes.new("NodeGroupOutput")\r
    enter.location, leave.location = (-1300, 0), (900, 0)\r
    at = [-1100]\r
\r
    def node(kind, operation, *values, out=0):\r
        n = nodes.new(kind)\r
        n.operation = operation\r
        n.location = (at[0], -250)\r
        at[0] += 160\r
        for i, v in enumerate(values):\r
            if isinstance(v, bpy.types.NodeSocket):\r
                links.new(v, n.inputs[i])\r
            elif v is not None:\r
                n.inputs[i].default_value = v\r
        return n.outputs[out]\r
\r
    def vector(operation, *values, out=0):\r
        return node("ShaderNodeVectorMath", operation, *values, out=out)\r
\r
    def number(operation, *values):\r
        return node("ShaderNodeMath", operation, *values)\r
\r
    side = nodes.new("ShaderNodeTangent")\r
    side.direction_type, side.uv_map, side.location = "UV_MAP", UV_NAME, (-1300, -250)\r
    view = nodes.new("ShaderNodeNewGeometry")\r
    view.location = (-1300, -450)\r
    tone = nodes.new("ShaderNodeRGBToBW")\r
    tone.location = (-1300, -700)\r
    links.new(enter.outputs["Color"], tone.inputs[0])\r
\r
    strand = vector("NORMALIZE", vector("CROSS_PRODUCT", view.outputs["Normal"], side.outputs[0]))\r
    up = nodes.new("ShaderNodeCombineXYZ")\r
    up.location = (-1100, 150)\r
    links.new(enter.outputs["Height"], up.inputs[2])\r
    light = vector("NORMALIZE", vector("ADD", view.outputs["Incoming"], up.outputs[0]))\r
    # lighter strands catch the light a little higher, which breaks the band into strands\r
    shift = number("MULTIPLY", number("SUBTRACT", number("DIVIDE", tone.outputs[0], number("ADD", tone.outputs[0], 0.12)), 0.4), 0.35)\r
    off = number("ADD", number("ABSOLUTE", vector("DOT_PRODUCT", strand, light, out=1)), shift)\r
    band = number("POWER", number("SUBTRACT", 1.0, number("MINIMUM", number("MULTIPLY", off, off), 1.0)), enter.outputs["Width"])\r
    gain = nodes.new("ShaderNodeVectorMath")\r
    gain.operation, gain.location = "SCALE", (500, 100)\r
    links.new(vector("ADD", vector("MULTIPLY", enter.outputs["Color"], (2.0, 2.0, 2.0)), (0.02, 0.02, 0.02)), gain.inputs[0])\r
    # the inside of the hair gets no light, and a band there would show where each card starts\r
    outside = number("SUBTRACT", 1.0, view.outputs["Backfacing"])\r
    links.new(number("MULTIPLY", number("MULTIPLY", band, outside), enter.outputs["Shine"]), gain.inputs["Scale"])\r
    links.new(vector("ADD", enter.outputs["Color"], gain.outputs[0]), leave.inputs["Color"])\r
    return group\r
\r
\r
def hair_material(name, alpha, cutoff, color, normal, extras):\r
    """The material of the design. Nodes added by hand stay when it is sent again."""\r
    mat = next((m for m in bpy.data.materials if m.get(TAG) == name), None)\r
    if mat is None:\r
        mat = bpy.data.materials.new(name)\r
        mat[TAG] = name\r
        if mat.node_tree is None:\r
            mat.use_nodes = True\r
    nodes, links = mat.node_tree.nodes, mat.node_tree.links\r
\r
    def node(kind, key, x, y):\r
        found = next((n for n in nodes if n.get(TAG) == key), None)\r
        if found is None:\r
            found = nodes.new(kind)\r
            found[TAG] = key\r
            found.location = (x, y)\r
        return found\r
\r
    shader = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)\r
    fresh = shader is None or shader.get(TAG) is None\r
    shader = shader or nodes.new("ShaderNodeBsdfPrincipled")\r
    shader[TAG] = "shader"\r
    out = next((n for n in nodes if n.type == "OUTPUT_MATERIAL"), None) or nodes.new("ShaderNodeOutputMaterial")\r
    uv = node("ShaderNodeUVMap", "uv", -900, 0)\r
    base = node("ShaderNodeTexImage", "color", -650, 200)\r
    bump = node("ShaderNodeTexImage", "normal", -650, -200)\r
    turn = node("ShaderNodeNormalMap", "turn", -300, -250)\r
    cut = node("ShaderNodeMath", "cut", -300, 0)\r
    uv.uv_map = turn.uv_map = UV_NAME\r
    base.image, bump.image = color, normal\r
    cut.operation = "GREATER_THAN"\r
    cut.inputs[1].default_value = cutoff\r
    if fresh:\r
        links.new(shader.outputs["BSDF"], out.inputs["Surface"])\r
        links.new(uv.outputs["UV"], base.inputs["Vector"])\r
        links.new(uv.outputs["UV"], bump.inputs["Vector"])\r
        links.new(base.outputs["Alpha"], cut.inputs[0])\r
        links.new(bump.outputs["Color"], turn.inputs["Color"])\r
        links.new(turn.outputs["Normal"], shader.inputs["Normal"])\r
    if mat.get("haircards_look", 1 if not fresh else 0) < LOOK:\r
        shader.inputs["Roughness"].default_value = 0.5\r
        shader.inputs["Specular IOR Level"].default_value = 0.15\r
        color_in = shader.inputs["Base Color"]\r
        if not color_in.is_linked or color_in.links[0].from_node == base:\r
            shine = node("ShaderNodeGroup", "shine", -300, 250)\r
            shine.node_tree, shine.label = shine_group(), "Hair shine"\r
            links.new(base.outputs["Color"], shine.inputs["Color"])\r
            links.new(shine.outputs[0], color_in)\r
        mat["haircards_look"] = LOOK\r
    for i, (key, image) in enumerate(extras):\r
        extra = node("ShaderNodeTexImage", "map_" + key, -1300, 300 - i * 300)\r
        extra.image, extra.label, extra.hide = image, key, True\r
    links.new(cut.outputs[0] if alpha != "blend" else base.outputs["Alpha"], shader.inputs["Alpha"])\r
    # Blended does not sort the layers of the hair, so far strands show over near ones. Dithered also keeps soft edges.\r
    if hasattr(mat, "surface_render_method"):\r
        mat.surface_render_method = "DITHERED"\r
    mat.use_backface_culling = False\r
    return mat\r
\r
\r
def topology(mesh):\r
    corners = np.empty(len(mesh.loops), np.int32)\r
    mesh.loops.foreach_get("vertex_index", corners)\r
    return corners.tobytes()\r
\r
\r
def new_look(info, parts):\r
    """Material of the design with its images, from the parts after the first one."""\r
    name = str(info.get("material") or "M_Hair")[:50]\r
    maps = [re.sub(r"\\W", "", str(m))[:20] for m in info.get("maps", [])]\r
    if len(maps) != len(parts) - 3:\r
        raise ValueError("Incomplete data")\r
    color, normal = load_image(f"{name}_BaseColor", parts[1], True), load_image(f"{name}_Normal", parts[2], False)\r
    extras = [(m, load_image(f"{name}_{m}", data, False)) for m, data in zip(maps, parts[3:])]\r
    return hair_material(name, info.get("alpha"), float(info.get("cutoff", 0.35)), color, normal, extras)\r
\r
\r
def add_hair(info, parts):\r
    """Hair made in the page. Sent again, it takes the place of the same hair in the scene."""\r
    if bpy.context.mode != "OBJECT":\r
        raise ValueError("Leave Edit Mode in Blender and send it again.")\r
    path = os.path.join(tempfile.gettempdir(), f"haircards_{secrets.token_hex(8)}.glb")\r
    before = set(bpy.data.objects)\r
    old_materials = set(bpy.data.materials)\r
    try:\r
        with open(path, "wb") as f:\r
            f.write(parts[0])\r
        bpy.ops.import_scene.gltf(filepath=path)\r
    except AttributeError:\r
        raise ValueError("Turn on the glTF 2.0 add-on that comes with Blender.") from None\r
    finally:\r
        if os.path.exists(path):\r
            os.remove(path)\r
    added = [o for o in bpy.data.objects if o not in before]\r
    mat = new_look(info, parts)\r
    plain = str(info.get("material") or "M_Hair")\r
    scene = set(bpy.context.scene.objects)\r
    result = []\r
    for obj in added:\r
        if obj.type != "MESH":\r
            continue\r
        name = re.sub(r"\\.\\d{3}$", "", obj.name)\r
        for i, slot in enumerate(obj.data.materials):\r
            if slot and re.sub(r"\\.\\d{3}$", "", slot.name) == plain:\r
                obj.data.materials[i] = mat\r
                if obj.data.uv_layers:\r
                    obj.data.uv_layers[0].name = UV_NAME\r
        same = next((o for o in before if o in scene and o.type == "MESH" and o.get(OBJECT_TAG) == name), None)\r
        if same:\r
            # place, modifiers and collections of the object stay\r
            previous, same.data = same.data, obj.data\r
            bpy.data.objects.remove(obj)\r
            if not previous.users:\r
                bpy.data.meshes.remove(previous)\r
            obj = same\r
        obj[OBJECT_TAG] = name\r
        result.append(obj.name)\r
    known = {m[OBJECT_TAG]: m for m in old_materials if OBJECT_TAG in m}\r
    for m in set(bpy.data.materials) - old_materials - {mat}:\r
        name = re.sub(r"\\.\\d{3}$", "", m.name)\r
        if name == plain:\r
            bpy.data.materials.remove(m)\r
            continue\r
        old = known.get(name)\r
        if old:  # the head again, maybe with other colours\r
            old.user_remap(m)\r
            bpy.data.materials.remove(old)\r
            m.name = name\r
        m[OBJECT_TAG] = name\r
    if mat not in old_materials:\r
        mat.name = plain  # the imported one had the name until now\r
    return ", ".join(result)\r
\r
\r
def apply_design(targets, info, parts):\r
    if info.get("kind") == "glb":\r
        return add_hair(info, parts)\r
    uvs = np.frombuffer(parts[0], "<f4").copy()\r
    if not np.isfinite(uvs).all():\r
        raise ValueError("The new UVs are not valid.")\r
    uvs[1::2] = 1 - uvs[1::2]\r
    objects = []\r
    for t in targets:\r
        obj = bpy.data.objects.get(t["name"])\r
        if obj is None or obj.type != "MESH":\r
            raise ValueError(f"\\"{t['name']}\\" is no longer in Blender. Send it again.")\r
        if obj.mode != "OBJECT":\r
            raise ValueError("Leave Edit Mode in Blender and send it again.")\r
        if topology(obj.data) != t["corners"]:\r
            raise ValueError(f"The mesh of \\"{t['name']}\\" has changed. Send it to HairCards again.")\r
        if UV_NAME not in obj.data.uv_layers and len(obj.data.uv_layers) >= 8:\r
            raise ValueError("The mesh already has 8 UV maps. Delete one.")\r
        objects.append(obj)\r
    if sum(len(o.data.loops) for o in objects) * 2 != len(uvs):\r
        raise ValueError("The hair in the page is not the one that was sent. Send it again.")\r
\r
    mat = new_look(info, parts)\r
    at = 0\r
    for obj in objects:\r
        mesh = obj.data\r
        if OLD_UV not in mesh:\r
            active = mesh.uv_layers.active\r
            mesh[OLD_UV] = active.name if active and active.name != UV_NAME else ""\r
        layer = mesh.uv_layers.get(UV_NAME) or mesh.uv_layers.new(name=UV_NAME, do_init=False)\r
        n = len(mesh.loops) * 2\r
        layer.uv.foreach_set("vector", uvs[at:at + n])\r
        at += n\r
        layer.active = layer.active_render = True\r
        if OLD_COUNT not in obj:\r
            for i, slot in enumerate(obj.material_slots):\r
                if slot.material:\r
                    obj[f"{OLD_SLOT}{i}"] = slot.material\r
            obj[OLD_COUNT] = len(obj.material_slots)\r
        if not obj.material_slots:\r
            mesh.materials.append(mat)\r
        for slot in obj.material_slots:\r
            slot.material = mat\r
        mesh.update()\r
    return ", ".join(o.name for o in objects)\r
\r
\r
def restore(obj):\r
    """Puts back the material and the active UVs from before. The new UVs stay in the mesh."""\r
    count = obj[OLD_COUNT]\r
    if not count:\r
        obj.data.materials.clear()\r
    for i, slot in enumerate(obj.material_slots):\r
        slot.material = obj.get(f"{OLD_SLOT}{i}")\r
        obj.pop(f"{OLD_SLOT}{i}", None)\r
    del obj[OLD_COUNT]\r
    layer = obj.data.uv_layers.get(obj.data.get(OLD_UV, ""))\r
    if layer:\r
        layer.active = layer.active_render = True\r
\r
\r
# --- Server\r
\r
class Bridge:\r
    def __init__(self, origin):\r
        self.origin = origin\r
        self.token = ""\r
        self.message = b""\r
        self.targets = []\r
        self.jobs = queue.Queue()\r
        self.last = ""\r
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(self))\r
        self.server.daemon_threads = True\r
        self.port = self.server.server_address[1]\r
        threading.Thread(target=self.server.serve_forever, daemon=True).start()\r
\r
    def stop(self):\r
        self.server.shutdown()\r
        self.server.server_close()\r
\r
\r
def make_handler(bridge):\r
    class Handler(BaseHTTPRequestHandler):\r
        def log_message(self, *_):\r
            pass\r
\r
        def answer(self, code, body, kind="text/plain; charset=utf-8"):\r
            body = body if isinstance(body, bytes) else body.encode()\r
            self.send_response(code)\r
            self.send_header("Access-Control-Allow-Origin", bridge.origin)\r
            self.send_header("Access-Control-Allow-Headers", "X-HairCards, Content-Type")\r
            self.send_header("Access-Control-Allow-Methods", "GET, POST")\r
            self.send_header("Access-Control-Allow-Private-Network", "true")\r
            self.send_header("Vary", "Origin")\r
            self.send_header("Cache-Control", "no-store")\r
            self.send_header("Content-Type", kind)\r
            self.send_header("Content-Length", str(len(body)))\r
            self.end_headers()\r
            self.wfile.write(body)\r
\r
        def allowed(self, secret=True):\r
            # the host check stops other sites that point a name to this computer\r
            ok = self.headers.get("Host") == f"127.0.0.1:{bridge.port}" and self.headers.get("Origin") == bridge.origin\r
            if ok and secret:\r
                ok = bool(bridge.token) and hmac.compare_digest(self.headers.get("X-HairCards", "").encode(), bridge.token.encode())\r
            if not ok:\r
                self.close_connection = True\r
                self.answer(403, "This hair is no longer waiting. Send it from Blender again.")\r
            return ok\r
\r
        def do_OPTIONS(self):\r
            if self.allowed(False):\r
                self.answer(204, b"")\r
\r
        def do_GET(self):\r
            if self.allowed():\r
                if self.path == "/mesh":\r
                    self.answer(200, bridge.message, "application/octet-stream")\r
                else:\r
                    self.answer(404, "Not found")\r
\r
        def do_POST(self):\r
            if not self.allowed():\r
                return\r
            size = self.headers.get("Content-Length", "")\r
            if self.path != "/apply" or not size.isdigit() or int(size) > LIMIT:\r
                self.close_connection = True\r
                self.answer(400, "Unexpected data")\r
                return\r
            try:\r
                info, parts = unpack(self.rfile.read(int(size)))\r
                if not 3 <= len(parts) <= 16:\r
                    raise ValueError("Unexpected data")\r
            except (ValueError, KeyError, TypeError, struct.error):\r
                self.answer(400, "Unexpected data")\r
                return\r
            job = {"info": info, "parts": parts, "targets": bridge.targets, "done": threading.Event(), "error": "", "text": ""}\r
            bridge.jobs.put(job)\r
            if not job["done"].wait(60):\r
                job["cancelled"] = True\r
                self.answer(503, "Blender is busy. Try again.")\r
            elif job["error"]:\r
                self.answer(409, job["error"])\r
            else:\r
                self.answer(200, job["text"])\r
\r
    return Handler\r
\r
\r
_bridge = None\r
\r
\r
def run_jobs():\r
    """Blender data may only change in the main thread, so the server leaves the work here."""\r
    if _bridge is None:\r
        return None\r
    while not _bridge.jobs.empty():\r
        job = _bridge.jobs.get()\r
        if job.get("cancelled"):\r
            continue\r
        try:\r
            windows = bpy.context.window_manager.windows\r
            with bpy.context.temp_override(**({"window": windows[0]} if windows else {})):\r
                job["text"] = apply_design(job["targets"], job["info"], job["parts"])\r
                if windows:\r
                    bpy.ops.ed.undo_push(message="HairCards")\r
            _bridge.last = "Updated: " + job["text"]\r
            if windows:\r
                for area in (a for w in windows for a in w.screen.areas):\r
                    area.tag_redraw()\r
        except Exception as e:  # one bad request must not stop the timer\r
            if not isinstance(e, ValueError):\r
                traceback.print_exc()\r
            job["error"] = _bridge.last = str(e) or "Blender could not use the design."\r
        job["done"].set()\r
    return 0.2\r
\r
\r
def get_bridge(page):\r
    global _bridge\r
    parts = urlsplit(page)\r
    if parts.scheme not in {"http", "https"} or not parts.netloc:\r
        raise ValueError("The address of the page in the preferences is not valid.")\r
    origin = f"{parts.scheme}://{parts.netloc}"\r
    if _bridge and _bridge.origin != origin:\r
        _bridge.stop()\r
        _bridge = None\r
    if _bridge is None:\r
        _bridge = Bridge(origin)\r
    if not bpy.app.timers.is_registered(run_jobs):\r
        bpy.app.timers.register(run_jobs, persistent=True)\r
    return _bridge\r
\r
\r
def offer(objects, page):\r
    """Leaves the hair ready for the page. Gives the address to open. Without hair, the page can still send its own."""\r
    bridge = get_bridge(page)\r
    message = build_message(objects) if objects else pack({"name": ""}, [])\r
    bridge.token = ""\r
    bridge.message = message\r
    bridge.targets = [{"name": o.name, "corners": topology(o.data)} for o in objects]\r
    bridge.token = secrets.token_urlsafe(24)\r
    bridge.last = "Waiting for the page"\r
    return f"{page.split('#')[0]}#blender={bridge.port}.{bridge.token}"\r
\r
\r
# --- Interface\r
\r
class HAIRCARDS_Preferences(bpy.types.AddonPreferences):\r
    bl_idname = __package__ or __name__\r
    page: bpy.props.StringProperty(name="Page", description="Address of HairCards", default=PAGE)\r
\r
    def draw(self, _context):\r
        self.layout.prop(self, "page")\r
\r
\r
def page_address(context):\r
    addon = context.preferences.addons.get(__package__ or __name__)\r
    return addon.preferences.page if addon and addon.preferences else PAGE\r
\r
\r
class HAIRCARDS_OT_send(bpy.types.Operator):\r
    bl_idname = "haircards.send"\r
    bl_label = "Send to HairCards"\r
    bl_description = "Open the selected hair in the HairCards page, to give it other cards"\r
\r
    @classmethod\r
    def poll(cls, context):\r
        if context.mode != "OBJECT":\r
            cls.poll_message_set("Leave Edit Mode first")\r
            return False\r
        if not any(o.type == "MESH" for o in context.selected_objects):\r
            cls.poll_message_set("Select the mesh of the hair")\r
            return False\r
        return True\r
\r
    def execute(self, context):\r
        objects = hair_objects(context)\r
        if not objects:\r
            self.report({"ERROR"}, "The selected mesh has no faces")\r
            return {"CANCELLED"}\r
        try:\r
            url = offer(objects, page_address(context))\r
        except (ValueError, OSError) as e:\r
            self.report({"ERROR"}, str(e))\r
            return {"CANCELLED"}\r
        bpy.ops.wm.url_open(url=url)\r
        self.report({"INFO"}, "Hair ready in the HairCards page")\r
        return {"FINISHED"}\r
\r
\r
class HAIRCARDS_OT_open(bpy.types.Operator):\r
    bl_idname = "haircards.open"\r
    bl_label = "Open HairCards"\r
    bl_description = "Open the page connected to this Blender, to make hair there and send it here"\r
\r
    def execute(self, context):\r
        try:\r
            url = offer([], page_address(context))\r
        except (ValueError, OSError) as e:\r
            self.report({"ERROR"}, str(e))\r
            return {"CANCELLED"}\r
        bpy.ops.wm.url_open(url=url)\r
        return {"FINISHED"}\r
\r
\r
class HAIRCARDS_OT_restore(bpy.types.Operator):\r
    bl_idname = "haircards.restore"\r
    bl_label = "Restore Original"\r
    bl_description = "Put back the material and UVs the selected hair had before HairCards"\r
    bl_options = {"REGISTER", "UNDO"}\r
\r
    @classmethod\r
    def poll(cls, context):\r
        return context.mode == "OBJECT" and any(OLD_COUNT in o for o in context.selected_objects)\r
\r
    def execute(self, context):\r
        for obj in context.selected_objects:\r
            if obj.type == "MESH" and OLD_COUNT in obj:\r
                restore(obj)\r
        return {"FINISHED"}\r
\r
\r
class HAIRCARDS_PT_panel(bpy.types.Panel):\r
    bl_label = "HairCards"\r
    bl_space_type = "VIEW_3D"\r
    bl_region_type = "UI"\r
    bl_category = "HairCards"\r
\r
    def draw(self, _context):\r
        col = self.layout.column()\r
        col.operator(HAIRCARDS_OT_send.bl_idname, icon="EXPORT")\r
        col.operator(HAIRCARDS_OT_open.bl_idname, icon="URL")\r
        col.operator(HAIRCARDS_OT_restore.bl_idname, icon="LOOP_BACK")\r
        if _bridge and _bridge.last:\r
            col.label(text=_bridge.last)\r
\r
\r
classes = (HAIRCARDS_Preferences, HAIRCARDS_OT_send, HAIRCARDS_OT_open, HAIRCARDS_OT_restore, HAIRCARDS_PT_panel)\r
\r
\r
def register():\r
    for c in classes:\r
        bpy.utils.register_class(c)\r
\r
\r
def unregister():\r
    global _bridge\r
    if bpy.app.timers.is_registered(run_jobs):\r
        bpy.app.timers.unregister(run_jobs)\r
    if _bridge:\r
        _bridge.stop()\r
        _bridge = None\r
    for c in reversed(classes):\r
        bpy.utils.unregister_class(c)\r
`,ou=`schema_version = "1.0.0"\r
id = "haircards_bridge"\r
version = "1.1.0"\r
name = "HairCards Bridge"\r
tagline = "Gives your hair the cards made in HairCards"\r
maintainer = "HairCards"\r
type = "add-on"\r
website = "https://github.com/Fr4ncisco/HairCards"\r
tags = ["UV", "Material"]\r
blender_version_min = "4.2.0"\r
license = ["SPDX:MIT"]\r
\r
[permissions]\r
network = "Shares hair with the HairCards page on this computer"\r
files = "Writes temporary textures"\r
`,su={support:`Support with PayPal`,reset:`Reset`,undo:`Undo`,redo:`Redo`,newProject:`New`,open:`Open`,save:`Save`,export:`Export`,confirmNew:`Discard the current design and start a new one?`,cards:`Cards`,add:`Add`,duplicate:`Duplicate`,remove:`Delete`,strands:`strands`,addType:`Add special card`,h_addType:`Cards for bangs, neck hair, loose strands and soft roots.`,moveLeft:`Move left`,moveRight:`Move right`,selectAll:`Select all`,cardCount:`Number of cards`,cardsSelected:`cards selected`,editMode:`Edit as`,offset:`Keep differences`,match:`Same value`,h_select:`Ctrl+click adds or removes a card. Shift+click selects a range.`,h_editMode:`Keep differences moves every card by the same amount. Same value makes them equal.`,texture:`Texture`,view3d:`3D`,mesh:`Mesh`,triangles:`triangles`,selectedTris:`selected`,material:`Material`,wire:`Wireframe`,uv:`UV`,onlySelected:`Only selected`,light:`Light`,loading3d:`Loading 3D view`,failed3d:`Could not open the 3D view`,g_size:`Size`,g_bend:`Shape`,g_topology:`Topology`,g_meshAll:`All cards`,meshLength:`Length`,meshWidth:`Width (0 = auto)`,tipWidth:`Tip width`,bend:`Bend`,bendPos:`Bend position`,twist:`Twist`,cup:`Cross curve`,meshWave:`Wave`,meshWaveCycles:`Wave cycles`,segLength:`Segments along`,segWidth:`Segments across`,planes:`Crossed planes`,trimUv:`Trim UVs to the hair`,roundNormals:`Rounded normals`,vertexColors:`Vertex colors`,alphaMode:`Transparency`,mask:`Masked (0.35)`,blend:`Blend`,textures:`Textures`,embedded:`Inside the GLB`,separate:`Separate files`,inZip:`Add the GLB to the ZIP`,exportTo:`Export`,target:`Send to`,to_blender:`Blender`,to_glb:`GLB file`,to_zip:`Only textures (ZIP)`,go_blender:`Send to Blender`,go_glb:`Export GLB`,go_zip:`Export ZIP`,onlyPicked:`Only the selected cards`,h_onlyPicked:`Leaves out the hair that uses other cards.`,willSend:`It will contain`,glbInZip:`With more maps you get a ZIP`,h_meshWidth:`0 follows the texture, so strands are not stretched.`,h_bendPos:`Low values bend near the root, high values near the tip.`,h_planes:`1 is a single card, 2 a cross, 3 a triple cross.`,h_vertexColors:`R goes from root to tip, G is random per card. Some viewers tint the texture with them.`,h_roundNormals:`Softens the light between neighbouring cards.`,h_alphaMode:`Masked is the light choice for games and VR. Blend has softer edges, but layers may be drawn in the wrong order.`,s_cards:`Cards`,head:`Head`,s_custom:`My hair`,s_female:`Female`,s_male:`Male`,g_use:`Hairstyles`,auto:`Use`,autoOn:`Automatic`,autoOff:`Only where chosen`,h_auto:`Automatic cards are dealt over the whole hairstyle. The others only appear in the zones and strips where you choose them.`,tipShape:`Tip shape`,rectangular:`Rectangular`,pointed:`Pointed`,tipStart:`Point starts at`,g_hair:`Hairstyle`,hairLength:`Length`,hairWidth:`Strip width`,hairVolume:`Volume`,showHead:`Show head`,hairNote:`The hairstyle sets length, width and bend. Everything else comes from each card.`,editStrips:`Edit strips`,g_strip:`Strip`,stripWidth:`Width`,stripCard:`Card`,stripZone:`Zone`,influence:`Influence`,mirror:`Mirror`,resetStyle:`Reset hairstyle`,strips:`Strips`,stripHint:`Click a strip of hair to edit it. Drag outside the points to turn the view.`,stripNote:`Drag the points to shape the strip, or click one to twist or widen it there. The white one is the root and stays on the head.`,surface:`Surface`,surfaces:`Surfaces`,layers:`Layers`,layerGap:`Layer gap`,spacing:`Random spacing`,release:`Convert to strips`,h_surface:`Fills an area with strips. Draw a line where the hair grows and another where it ends.`,rootsNote:`Step 1 of 2. Drag over the head along the line where the hair grows. Drag outside the head to turn the view.`,tipsNote:`Step 2 of 2. Drag along the line where the hair ends, on the head or in the air. Hold Alt and drag to turn the view. Press Esc to draw the first line again.`,surfaceNote:`Drag the points of the grid to shape the hair. The white ones are the roots and stay on the head.`,h_mirrorSurface:`Repeats the surface on the other side of the head.`,h_shuffleSurface:`Tries another random spacing and length.`,h_release:`Turns the surface into single strips to edit them one by one. They no longer follow the grid. You can undo it.`,tooManySurfaces:`This hairstyle has too many surfaces to add more.`,s_imported:`Imported`,importHair:`Import hair`,piecesFound:`cards found`,piece:`Card pieces`,piecesTotal:`Pieces`,piecesChanged:`Changed`,h_importHair:`Opens hair made in another program (GLB) and gives it these cards.`,importAgain:`This hair is not in this browser. Import the same file again and your choices come back.`,pieceNote:`Click a piece of hair to change its card. Ctrl+click adds more. Drag to turn the view.`,h_pieceCard:`Auto picks a card that suits the size and place of the piece.`,flipPiece:`Swap root and tip`,h_flipPiece:`For pieces whose hair grows the wrong way.`,mirrorPiece:`Mirror card`,h_mirrorPiece:`Exchanges left and right, so repeated cards look different.`,partWidth:`Card part`,h_partWidth:`How much of the width of the card the piece shows. Lower it on thin pieces to make strands thicker.`,partShift:`Part position`,h_partShift:`Which part of the card it shows, from left to right.`,similar:`Select similar`,h_similar:`Adds the pieces that shared the same place in the original texture.`,h_shufflePieces:`Tries another mix of cards. Pieces with a chosen card stay.`,resetPieces:`Reset pieces`,importNote:`The shape stays as it came. Only its UVs and texture change.`,sentBlender:`Sent to Blender`,fromBlender:`Connecting to Blender`,connected:`Connected to Blender`,getAddon:`Download the add-on`,blenderNote:`The mesh in Blender gets the new UVs and textures. It keeps its shape, weights and old UVs, and the add-on can put the old material back.`,noLink:`Connect Blender first: press Open HairCards in the HairCards tab of its sidebar (N).`,notConnected:`Blender is not connected`,addonTitle:`Install or update the add-on`,step_install:`Install the add-on, only once.`,step_panel:`In Blender, press N over the 3D view and open the HairCards tab.`,step_open:`Press Open HairCards, or select your hair and press Send to HairCards. Then you can send from here.`,dragAddon:`Drag into Blender to install`,h_dragAddon:`Drag this button into the Blender window (4.2 or newer).`,addonNote:`The first time, Blender asks to allow online access and to add this page as a repository. Then drag the button again. You can also download the ZIP and drag that. Use only one of the two ways: if you change, uninstall the other copy first.`,oldAddon:`Update the add-on: drag it again from Export into Blender.`,rootShade:`Low root shade`,h_rootShade:`Hair that starts low on the head skips the dark root of its card, so it does not show as a dark patch. Raise it to bring the dark root back.`,head_size:`Size`,head_up:`Up`,head_forward:`Forward`,head_turn:`Turn`,headNote:`The head is placed from the roots of the hair. It is only a reference and is not exported with imported hair.`,h_showHeadImported:`The head is not exported with imported hair.`,draw:`Draw`,drawHeight:`Height`,h_draw:`Drag over the head to add strips of hair.`,h_hairstyles:`My hair starts empty. The others are ready to use or change. Each one keeps its own changes.`,emptyNote:`The head is empty. Press Draw to add strips, Surface to fill an area, or choose a hairstyle from the list above.`,clearHair:`Clear hair`,h_clearHair:`Removes all the hair you made here. You can undo it.`,h_drawHeight:`Distance to the skin. Raise it to draw another layer over the hair.`,drawNote:`Press on the head where the hair grows and drag towards the tip. Drag outside the head to turn the view. Press D or Esc to stop and adjust the last strip.`,tooManyStrips:`This hairstyle has too many changed strips to add more.`,g_point:`Point`,pointWidth:`Point width`,pointRoll:`Point twist`,gizmoAll:`All`,gizmoMove:`Move`,gizmoRoll:`Twist`,gizmoWidth:`Width`,pointNote:`Arrows move the point, the ring twists the strip and the squares change its width. Keys: G, R and S.`,h_pointShape:`Influence sets how much the other points follow.`,h_editStrips:`Move, copy or delete single strips of this hairstyle.`,h_stripCard:`Zone uses the card chosen for that part of the head.`,h_influence:`How much the other points follow the one you move, twist or widen.`,h_mirror:`Copies the strip to the other side of the head.`,h_resetStyle:`Discards every change made to the strips of this hairstyle. You can undo it.`,g_zones:`Zones`,front:`Front`,top:`Top`,sides:`Sides`,back:`Back`,shuffle:`Shuffle`,z_auto:`Auto`,z_dense:`Dense`,z_medium:`Medium`,z_sparse:`Sparse`,z_random:`Random`,h_zone:`Which cards this part of the head uses. Dense, Medium and Sparse follow the real density of the cards.`,h_shuffle:`Tries another random mix. Needs a zone set to Random.`,h_showHead:`Also decides whether the head goes with the hair when you export it.`,fit:`Fit`,background:`Background`,checker:`Checker`,black:`Black`,custom:`Color`,card:`Card`,atlas:`Atlas`,color:`Color`,output:`Export`,name:`Name`,randomSeed:`Random`,g_strands:`Strands`,g_length:`Length`,g_clumping:`Clumping`,g_shape:`Shape`,g_layout:`Layout and seed`,width:`Width in atlas`,count:`Count`,thickness:`Thickness`,thicknessVar:`Thickness variation`,length:`Length`,lengthVar:`Length variation`,taper:`Tip taper`,rootVar:`Root variation`,clumps:`Clumps`,clumpRoot:`Strength at root`,clumpTip:`Strength at tip`,waveAmp:`Wave`,waveFreq:`Wave / curl cycles`,curl:`Curl`,frizz:`Frizz`,flyaways:`Flyaways`,seed:`Seed`,root:`Root`,tip:`Tip`,accent:`Accent`,gradientPos:`Gradient position`,gradientSoft:`Gradient softness`,hueVar:`Hue variation`,valueVar:`Brightness variation`,accentAmount:`Accent strands`,depthShade:`Depth shading`,size:`Width`,aspect:`Shape`,square:`Square`,wide:`2:1`,padding:`Padding`,normalFormat:`Normal and flow`,prefix:`File prefix`,packedTitle:`Packed channels`,maps:`Maps`,h_thickness:`Pixels at a 2048 atlas. Scales with the resolution.`,h_rootVar:`Strands start at different heights, so the root is not a straight line.`,h_padding:`Gap between cards, in pixels at a 2048 atlas.`,h_width:`Relative to the other cards. The atlas is always filled.`,h_curl:`Needs at least some cycles.`,h_normalFormat:`Unreal uses DirectX. Blender uses OpenGL.`,exporting:`Exporting`,exported:`Exported`,zipping:`Preparing`,noMaps:`Choose at least one map to export.`,openFailed:`Could not open the file`,exportFailed:`Export failed`,contextLost:`The graphics context was lost. Reload the page; your design is saved.`,saveFailed:`Autosave is unavailable. Use Save to keep your design.`},Q=e=>su[e],cu=`haircards.blender`,lu=`haircards.blender.mesh`,uu=`HCRD`;function du(e,t=!1){if(!e)return!1;try{return t&&sessionStorage.setItem(lu,e),sessionStorage.getItem(lu)===e}catch{return!1}}async function ed({port:e,token:t},n,r){let i;try{i=await fetch(`http://127.0.0.1:${e}/${n}`,{method:r?`POST`:`GET`,headers:{"X-HairCards":t},body:r,cache:`no-store`})}catch{throw Error(`Blender does not answer. Keep it open and allow this page to reach apps on your computer.`)}if(i.status===400)throw Error(Q(`oldAddon`));if(!i.ok)throw Error((await i.text()).slice(0,200)||`HTTP ${i.status}`);return i}async function td(e){let{info:t,parts:n}=function(e){if(e.byteLength<8||new TextDecoder().decode(new Uint8Array(e,0,4))!==uu)throw Error(`Unexpected answer from Blender.`);let t=new DataView(e).getUint32(4,!0),n=JSON.parse(new TextDecoder().decode(new Uint8Array(e,8,t))),r=8+(t+3&-4);return{info:n,parts:n.parts.map(t=>{let n=e.slice(r,r+t);return r+=t+3&-4,n})}}(await(await ed(e,`mesh`)).arrayBuffer());if(!n.length)return null;let[r,i,a,o,s]=n;return{name:String(t.name),positions:new Float32Array(r),sizes:new Uint32Array(i),corners:new Uint32Array(a),uvs:o.byteLength?new Float32Array(o):null,normals:new Float32Array(s)}}async function nd(e,t,{kind:n,material:r,maps:i,parts:a}){return(await ed(e,`apply`,function(e,t){let n=X(JSON.stringify({...e,parts:t.map(e=>e.byteLength)})),r=e=>e+3&-4,i=new Uint8Array(8+r(n.length)+t.reduce((e,t)=>e+r(t.byteLength),0));i.set(X(uu)),new DataView(i.buffer).setUint32(4,n.length,!0),i.set(n,8);let a=8+r(n.length);for(let e of t)i.set(e,a),a+=r(e.byteLength);return i}({kind:n,material:r,maps:i,...t},a))).text()}var rd=`https://fr4ncisco.github.io/HairCards/`,id=(e=rd)=>il({"__init__.py":X(au.replace(`PAGE = "${rd}"`,()=>`PAGE = ${JSON.stringify(e)}`)),"blender_manifest.toml":X(ou)}),ad=/^version = "(.+)"/m.exec(ou)[1],od=e=>`${e}addon/haircards_bridge-${ad}.zip?repository=./index.json&blender_version_min=4.2.0`,sd=()=>new Promise((e,t)=>{let n=indexedDB.open(`haircards`,1);n.onupgradeneeded=()=>n.result.createObjectStore(`meshes`),n.onsuccess=()=>e(n.result),n.onerror=()=>t(n.error)});async function cd(e,t){let n=await sd();try{return await new Promise((r,i)=>{let a=t(n.transaction(`meshes`,e).objectStore(`meshes`));a.onsuccess=()=>r(a.result),a.onerror=()=>i(a.error)})}finally{n.close()}}var ld=e=>cd(`readwrite`,t=>t.put(e,`last`)).then(()=>{},()=>{}),ud=()=>cd(`readonly`,e=>e.get(`last`)).catch(()=>void 0),dd=Math.PI*2,ef=(e,t,n)=>e+(t-e)*n,tf=(e,t,n)=>{let r=Math.min(1,Math.max(0,(n-e)/(t-e)));return r*r*(3-2*r)},nf=(e,t)=>{let n=Math.abs(e),r=t*.75;if(n<=r)return e;let i=t-r;return Math.sign(e)*(r+i*(1-Math.exp(-(n-r)/i)))},r=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
`,af=`${r}
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,of=`${r}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aTan;
layout(location=2) in vec4 aData; // side, t, half width, id
layout(location=3) in vec2 aRand; // tone, accent roll
uniform vec4 uTile; // origin, size (atlas units)
uniform float uMinHalf;
out vec3 vTan;
out float vSide, vT, vZ, vCover;
flat out vec3 vRand;
void main() {
  float l = length(aTan.xy);
  vec2 across = l > 1e-4 ? vec2(-aTan.y, aTan.x) / l : vec2(1.0, 0.0);
  vec2 p = aPos.xy + across * aData.x * max(aData.z, uMinHalf);
  vTan = aTan;
  vSide = aData.x;
  vT = aData.y;
  vZ = aPos.z;
  vCover = aData.z / uMinHalf;
  vRand = vec3(aData.w, aRand);
  gl_Position = vec4((p - uTile.xy) / uTile.zw * 2.0 - 1.0, -aPos.z * 0.99, 1.0);
}`,sf=`${r}
in vec3 vTan;
in float vSide, vT, vZ, vCover;
flat in vec3 vRand;
uniform vec3 uRoot, uTip, uAccent; // sRGB encoded
uniform vec2 uGrad; // position, softness
uniform vec4 uVar; // hue, value, accent amount, depth shade
layout(location=0) out vec4 oColor;
layout(location=1) out vec4 oNormal;
layout(location=2) out vec4 oData;
layout(location=3) out vec4 oFlow;
const float BAYER[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
void main() {
  // Strands thinner than a subsample keep their real coverage by dropping subsamples.
  ivec2 q = ivec2(gl_FragCoord.xy) & 3;
  if (vCover <= (BAYER[q.y * 4 + q.x] + 0.5) / 16.0) discard;

  vec3 T = normalize(vTan);
  float l = length(T.xy);
  vec3 across = l > 1e-4 ? vec3(-T.y, T.x, 0.0) / l : vec3(1.0, 0.0, 0.0);
  vec3 up = l > 1e-4 ? normalize(vec3(0.0, 0.0, 1.0) - T * T.z) : vec3(0.0, 0.0, 1.0);
  float s = clamp(vSide, -1.0, 1.0);
  float c = sqrt(max(0.0, 1.0 - s * s));
  vec3 n = across * s + up * c;

  float z01 = vZ * 0.5 + 0.5;
  float half_ = uGrad.y * 0.5;
  vec3 col = mix(uRoot, uTip, smoothstep(uGrad.x - half_, uGrad.x + half_, vT));
  if (vRand.z < uVar.z) col = uAccent;
  float hue = fract(vRand.x * 7.31) - 0.5;
  col *= 1.0 + hue * uVar.x * vec3(0.5, 0.0, -0.6);
  col *= exp2((vRand.y - 0.5) * uVar.y * 1.6);
  col = toLinear(clamp(col, 0.0, 1.0));
  col *= mix(1.0, (0.12 + 0.88 * z01) * (0.6 + 0.4 * c), uVar.w);

  // Atlas y grows downwards; stored vectors use y up (OpenGL).
  oColor = vec4(col, 1.0);
  oNormal = vec4(vec3(n.x, -n.y, n.z) * 0.5 + 0.5, 1.0);
  oData = vec4(vT, vRand.x, z01, 1.0);
  oFlow = vec4(vec3(T.x, -T.y, T.z) * 0.5 + 0.5, 1.0);
}`,cf=`${r}
uniform sampler2D uT0, uT1, uT2, uT3;
uniform ivec2 uOrigin; // tile origin in output pixels
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
layout(location=2) out vec4 o2;
layout(location=3) out vec4 o3;
void main() {
  ivec2 base = (ivec2(gl_FragCoord.xy) - uOrigin) * 4;
  vec4 a = vec4(0.0), b = a, c = a, d = a;
  for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) {
    ivec2 p = base + ivec2(x, y);
    a += texelFetch(uT0, p, 0); b += texelFetch(uT1, p, 0);
    c += texelFetch(uT2, p, 0); d += texelFetch(uT3, p, 0);
  }
  if (a.a < 0.5) { o0 = o1 = o2 = o3 = vec4(0.0); return; }
  float cov = a.a / 16.0;
  vec3 col = a.rgb / a.a;
  col = mix(col * 12.92, 1.055 * pow(max(col, 1e-6), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
  o0 = vec4(col, cov);
  o1 = vec4(b.rgb / b.a, cov);
  o2 = vec4(c.rgb / c.a, cov);
  o3 = vec4(d.rgb / d.a, cov);
}`,lf=`${r}
uniform sampler2D uData;
uniform float uRadius; // pixels
uniform vec2 uBounds; // card x range in pixels
out vec4 o;
void main() {
  ivec2 size = textureSize(uData, 0);
  vec4 me = texelFetch(uData, ivec2(gl_FragCoord.xy), 0);
  if (me.a == 0.0) { o = vec4(0.0); return; }
  float occ = 0.0, sum = 0.0;
  for (int i = 0; i < 48; i++) {
    float r = sqrt((float(i) + 0.5) / 48.0);
    float a = float(i) * 2.39996323;
    vec2 p = gl_FragCoord.xy + vec2(cos(a), sin(a)) * r * uRadius;
    float w = 1.0 - 0.7 * r;
    sum += w;
    if (p.x < uBounds.x || p.x > uBounds.y || p.y < 0.0 || p.y > float(size.y)) continue;
    vec4 s = texelFetch(uData, clamp(ivec2(p), ivec2(0), size - 1), 0);
    occ += w * s.a * smoothstep(0.02, 0.6, s.b - me.b);
  }
  o = vec4(vec3(clamp(1.0 - 1.7 * occ / sum, 0.0, 1.0)), me.a);
}`,uf=`${r}
uniform sampler2D uSrc;
out vec4 o;
void main() {
  ivec2 m = textureSize(uSrc, 0) - 1;
  ivec2 b = ivec2(gl_FragCoord.xy) * 2;
  vec4 s = vec4(0.0);
  for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
    vec4 t = texelFetch(uSrc, min(b + ivec2(x, y), m), 0);
    s += vec4(t.rgb * t.a, t.a);
  }
  o = s.a > 0.0 ? vec4(s.rgb / s.a, 1.0) : vec4(0.0);
}`,df=`${r}
uniform sampler2D uSrc;
uniform vec2 uSize;
out vec4 o;
void main() { o = vec4(texture(uSrc, gl_FragCoord.xy / uSize).rgb, 1.0); }`,ep=`${r}
uniform sampler2D uSrc, uFill;
uniform int uMode;
uniform float uFlipY; // 1 = DirectX
out vec4 o;
vec3 unit(vec3 v) {
  v = v * 2.0 - 1.0;
  v.y *= uFlipY > 0.5 ? -1.0 : 1.0;
  float l = length(v);
  return (l > 1e-3 ? v / l : vec3(0.0, 0.0, 1.0)) * 0.5 + 0.5;
}
void main() {
  vec4 s = texelFetch(uSrc, ivec2(gl_FragCoord.xy), 0);
  vec3 v = s.a > 0.0 ? s.rgb : texture(uFill, gl_FragCoord.xy / vec2(textureSize(uSrc, 0))).rgb;
  float g = 0.0;
  if (uMode == 0) { o = vec4(v, s.a); return; }
  if (uMode == 1) { o = vec4(unit(v), 1.0); return; }
  if (uMode == 2) g = s.a;
  else if (uMode == 3) g = s.b * s.a;
  else if (uMode == 4) g = v.r;
  else if (uMode == 5) g = v.g;
  else if (uMode == 6) g = unit(v).x;
  else if (uMode == 7) g = unit(v).y;
  else if (uMode == 8) g = 1.0;
  o = vec4(g);
}`,tp=`${r}
uniform sampler2D uTex;
uniform vec4 uView; // atlas origin and scale in canvas pixels (top-left based)
uniform float uCanvasH, uAspect;
uniform int uHasAlpha, uBack; // back: 0 checker, 1 colour
uniform vec3 uBackColor;
out vec4 o;
void main() {
  vec2 px = vec2(gl_FragCoord.x, uCanvasH - gl_FragCoord.y);
  vec2 uv = (px - uView.xy) / uView.z * vec2(1.0, uAspect);
  vec4 t = texture(uTex, uv);
  if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) { o = vec4(vec3(0.082), 1.0); return; }
  vec2 k = floor((px - uView.xy) / 12.0);
  vec3 back = uBack == 0 ? vec3(mod(k.x + k.y, 2.0) < 0.5 ? 0.32 : 0.40) : uBackColor;
  o = vec4(uHasAlpha == 1 ? mix(back, t.rgb, t.a) : t.rgb, 1.0);
}`,np=512,rp={BaseColor:[`color`,0],Alpha:[`color`,2],Normal:[`normal`,1],Depth:[`data`,3],AO:[`ao`,4],Root:[`data`,4],ID:[`data`,5],Flow:[`flow`,1]},ip={Black:[`color`,9],White:[`color`,8],Alpha:[`color`,2],Depth:[`data`,3],AO:[`ao`,4],Root:[`data`,4],ID:[`data`,5],FlowX:[`flow`,6],FlowY:[`flow`,7],NormalX:[`normal`,6],NormalY:[`normal`,7]},ap=new Set([2,3,8,9]),op=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)/255),sp=class{gl;maxSize;p;meshes=[];rects=[];project;ssFbo;ssTex;emptyVao;constructor(e){let t=e.getContext(`webgl2`,{antialias:!1,alpha:!1,powerPreference:`high-performance`});if(!t)throw Error(`WebGL2 is not available in this browser.`);this.gl=t,this.maxSize=t.getParameter(t.MAX_TEXTURE_SIZE),t.disable(t.DITHER),this.p={strand:this.program(of,sf),resolve:this.program(af,cf),ao:this.program(af,lf),push:this.program(af,uf),pull:this.program(af,df),output:this.program(af,ep),view:this.program(af,tp)},this.emptyVao=t.createVertexArray();let n=np*4;this.ssTex=[t.SRGB8_ALPHA8,t.RGBA8,t.RGBA8,t.RGBA8].map(e=>this.texture(n,n,e)),this.ssFbo=this.framebuffer(this.ssTex);let r=t.createRenderbuffer();t.bindRenderbuffer(t.RENDERBUFFER,r),t.renderbufferStorage(t.RENDERBUFFER,t.DEPTH_COMPONENT24,n,n),t.framebufferRenderbuffer(t.FRAMEBUFFER,t.DEPTH_ATTACHMENT,t.RENDERBUFFER,r)}setProject(e){let t=this.gl;for(this.project=e,this.rects=oe(e);this.meshes.length>e.cards.length;){let e=this.meshes.pop();t.deleteVertexArray(e.vao),t.deleteBuffer(e.vbo),t.deleteBuffer(e.ibo)}e.cards.forEach((n,r)=>{let i=z(this.rects[r],e.padding),o=JSON.stringify([n,i],(e,t)=>e===`name`||a.includes(e)?void 0:t),s=this.meshes[r];if(s?.key===o)return;s||(s=this.meshes[r]={key:o,vao:t.createVertexArray(),vbo:t.createBuffer(),ibo:t.createBuffer(),count:0,bounds:i},t.bindVertexArray(s.vao),t.bindBuffer(t.ARRAY_BUFFER,s.vbo),t.bindBuffer(t.ELEMENT_ARRAY_BUFFER,s.ibo),[[3,0],[3,3],[4,6],[2,10]].forEach(([e,n],r)=>{t.enableVertexAttribArray(r),t.vertexAttribPointer(r,e,t.FLOAT,!1,48,n*4)}));let c=function(e,t){let n=e.thickness/2/eo,r=(t.x1-t.x0)/2,i=(t.x0+t.x1)/2,a=Math.max(r*.1,r-n),o=e.curl/100,s=e.waveFreq,c=s>0?o*(.2+.35/Math.sqrt(e.clumps)):0,l=s>0?e.waveAmp/100*.6:0,u=c*r,d=Math.max(.3,1-c-l*.8),f=t.y1-t.y0-n-u,p=e.waveAmp>0||o>0?s:0,m=Math.ceil(32+p*(o>0?28:12)+e.frizz*.32),h=m+1,g=Math.round(e.count),_=Math.round(e.clumps),v=Array.from({length:_},(t,n)=>{let r=B(se(e.seed,1,n));return{x:((n+.5)/_*2-1)*.88+(r()-.5)*(1.1/_),z:(r()*2-1)*.45,phase:r()*dd,freq:.88+r()*.24,len:r(),drift:ce(r,8)}}),y=Math.min(...v.map(e=>e.len));for(let e of v)e.len-=y;let b=new Float32Array(g*h*2*12),x=new Uint32Array(g*m*6),S=new Float32Array(h),C=new Float32Array(h),w=new Float32Array(h),T={x0:1/0,x1:-1/0,y0:1/0,y1:-1/0},E=0,D=0;for(let p=0;p<g;p++){let g=B(se(e.seed,2,p)),y=g()*2-1,O=v[0],ee=1/0,k=(g()-.5)*(.9/_);for(let e of v){let t=Math.abs(y+k-e.x);t<ee&&(ee=t,O=e)}let A=g()<e.flyaways/100,j=g()*2-1,M=ef(g()**1.5,O.len,.4),te=e.length/100*(1-e.lengthVar/100*.8*M*(A?1.15:1)),N=n*(1-e.thicknessVar/100*.8*g())*(A?.75:1),ne=(g()-.5)*.28,P=(g()-.5)*(A?3:.9-.45*o),re=.75+g()*.5,F=(g()-.5)*1.5,I=g(),L=g(),ie=g(),ae=ce(g,32),R=ce(g,8),oe=e.frizz/100*(A?1.8:1),z=g()*.006*f,le=e.rootVar?e.rootVar/100*.35*B(se(e.seed,6,p))()**1.5:0;for(let p=0;p<h;p++){let h=le+(1-le)*(p/m),g=tf(0,.22,h),_=A?.25:1,v=ef(e.clumpRoot,e.clumpTip,h**.8)/100*_,b=ef(y,O.x+ne*(1-.6*h),v),x=ef(j,O.z+j*.4,v*.8);b*=ef(1,d,g),b+=O.drift(h*2.2)*.16*g*_,b+=R(h*2.5)*.09*g,A&&(b+=F*h*h);let T=dd*s*O.freq*h+O.phase+P*(.4+.6*h);l>0&&(b+=Math.sin(T)*l*re*g),b+=(ae(h*14)*.09+ae(h*30+7)*.035)*oe*(.3+.7*h);let E=h*te*f+z*(1-h);if(u>0){let e=c*(.85+.3*(re-.75))*g;b+=Math.cos(T)*e,x=x*(1-.5*o)+Math.sin(T)*.55*Math.min(1,o*2)*g,E+=(Math.sin(T)*.8+.2)*e*r*.8}S[p]=i+nf(b*r,a),C[p]=Math.min(t.y1-n,Math.max(t.y0,t.y0+E)),w[p]=nf(x,1)}let V=E/12,ue=e.taper/100;for(let e=0;e<h;e++){let t=Math.max(0,e-1),n=Math.min(m,e+1),i=S[n]-S[t],a=C[n]-C[t],o=(w[n]-w[t])*r*.5,s=Math.hypot(i,a,o)||1;i/=s,a/=s,o/=s;let c=le+(1-le)*(e/m),l=N*((le>0?Math.min(1,.15+(c-le)/.12):1)*(ue>0&&c>1-ue?((1-c)/ue)**.7:1));T.x0=Math.min(T.x0,S[e]-l),T.x1=Math.max(T.x1,S[e]+l),T.y0=Math.min(T.y0,C[e]-l),T.y1=Math.max(T.y1,C[e]+l);for(let t=-1;t<=1;t+=2)b[E++]=S[e],b[E++]=C[e],b[E++]=w[e],b[E++]=i,b[E++]=a,b[E++]=o,b[E++]=t,b[E++]=c,b[E++]=l,b[E++]=I,b[E++]=L,b[E++]=ie;if(e<m){let t=V+e*2;x[D++]=t,x[D++]=t+1,x[D++]=t+2,x[D++]=t+2,x[D++]=t+1,x[D++]=t+3}}}return{vertices:b,indices:x,bounds:T}}(n,i);t.bindVertexArray(s.vao),t.bindBuffer(t.ARRAY_BUFFER,s.vbo),t.bufferData(t.ARRAY_BUFFER,c.vertices,t.DYNAMIC_DRAW),t.bufferData(t.ELEMENT_ARRAY_BUFFER,c.indices,t.DYNAMIC_DRAW),s.key=o,s.count=c.indices.length,s.bounds=c.bounds}),t.bindVertexArray(null)}meshRects(){let{padding:e,mesh:t}=this.project;return this.rects.map((n,r)=>function(e,t,n,r){if(!r)return z(e,t);let i=4/eo;return{x0:Math.max(e.x0,n.x0-i),x1:Math.min(e.x1,n.x1+i),y0:Math.max(e.y0,n.y0-i),y1:Math.min(e.y1,n.y1+i)}}(n,e,this.meshes[r].bounds,t.trimUv))}createAtlas(e,t){let n=this.gl,[r,i,a,o,s,c]=Array.from({length:6},()=>this.texture(e,t,n.RGBA8)),l=[];for(let r=e,i=t;r>1||i>1;){r=Math.max(1,r>>1),i=Math.max(1,i>>1);let e=this.texture(r,i,n.RGBA8,n.LINEAR);l.push({tex:e,fbo:this.framebuffer([e])})}let u={w:e,h:t,color:r,normal:i,data:a,flow:o,ao:s,out:c,pyramid:l,filled:null,gbuf:this.framebuffer([r,i,a,o]),aoFbo:this.framebuffer([s]),outFbo:this.framebuffer([c])};if(n.getError()===n.OUT_OF_MEMORY)throw this.disposeAtlas(u),Error(`Not enough graphics memory for this resolution.`);return u}disposeAtlas(e){let t=this.gl;for(let n of[e.color,e.normal,e.data,e.flow,e.ao,e.out,...e.pyramid.map(e=>e.tex)])t.deleteTexture(n.id);for(let n of[e.gbuf,e.aoFbo,e.outFbo,...e.pyramid.map(e=>e.fbo)])t.deleteFramebuffer(n)}render(e){let t=this.gl,{color:n,cards:r}=this.project,i=R(this.project),a=np*4,o=e.w*4;e.filled=null,t.disable(t.BLEND);let s=this.p.strand;t.useProgram(s.id),t.uniform1f(s.u(`uMinHalf`),.5/o),t.uniform3fv(s.u(`uRoot`),op(n.root)),t.uniform3fv(s.u(`uTip`),op(n.tip)),t.uniform3fv(s.u(`uAccent`),op(n.accent)),t.uniform2f(s.u(`uGrad`),n.gradientPos/100,n.gradientSoft/100),t.uniform4f(s.u(`uVar`),n.hueVar/100,n.valueVar/100,n.accentAmount/100,n.depthShade/100);let c=this.p.resolve;t.useProgram(c.id),[0,1,2,3].forEach(e=>t.uniform1i(c.u(`uT${e}`),e));for(let n=0;n<e.h;n+=np){for(let o=0;o<e.w;o+=np){t.bindFramebuffer(t.FRAMEBUFFER,this.ssFbo),t.viewport(0,0,a,a),t.disable(t.SCISSOR_TEST),t.enable(t.DEPTH_TEST),t.depthMask(!0),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.enable(t.SCISSOR_TEST),t.useProgram(s.id),t.uniform4f(s.u(`uTile`),o/e.w,n/e.h*i,np/e.w,np/e.h*i);for(let n=0;n<r.length;n++){let r=Math.max(0,Math.round(this.rects[n].x0*e.w)-o)*4,i=Math.min(np,Math.round(this.rects[n].x1*e.w)-o)*4;i<=r||(t.scissor(r,0,i-r,a),t.bindVertexArray(this.meshes[n].vao),t.drawElements(t.TRIANGLES,this.meshes[n].count,t.UNSIGNED_INT,0))}t.disable(t.SCISSOR_TEST),t.disable(t.DEPTH_TEST),t.bindFramebuffer(t.FRAMEBUFFER,e.gbuf),t.viewport(o,n,Math.min(np,e.w-o),Math.min(np,e.h-n)),t.useProgram(c.id),t.uniform2i(c.u(`uOrigin`),o,n),this.ssTex.forEach((e,t)=>this.bind(t,e)),this.quad()}t.flush()}let l=this.p.ao;t.useProgram(l.id),t.bindFramebuffer(t.FRAMEBUFFER,e.aoFbo),t.viewport(0,0,e.w,e.h),this.bind(0,e.data),t.uniform1i(l.u(`uData`),0),t.uniform1f(l.u(`uRadius`),14/eo*e.w),t.enable(t.SCISSOR_TEST);for(let n of this.rects){let r=Math.round(n.x0*e.w),i=Math.round(n.x1*e.w);i<=r||(t.scissor(r,0,i-r,e.h),t.uniform2f(l.u(`uBounds`),r,i),this.quad())}t.disable(t.SCISSOR_TEST)}compose(e,t,n,r){let i=this.gl;t===`Packed`?(n.forEach((t,n)=>{this.output(e,...ip[t],r,[n===0,n===1,n===2,n===3])}),i.colorMask(!0,!0,!0,!0)):this.output(e,...rp[t],r)}readOut(e){let t=this.gl,n=new Uint8Array(e.w*e.h*4);return t.bindFramebuffer(t.FRAMEBUFFER,e.outFbo),t.readPixels(0,0,e.w,e.h,t.RGBA,t.UNSIGNED_BYTE,n),n}view(e,t,n){let r=this.gl,{width:i,height:a}=r.canvas;this.bind(0,e.out),r.generateMipmap(r.TEXTURE_2D),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR_MIPMAP_LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,t.scale>e.w*4?r.NEAREST:r.LINEAR),r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,i,a);let o=this.p.view;r.useProgram(o.id),r.uniform1i(o.u(`uTex`),0),r.uniform4f(o.u(`uView`),t.x,t.y,t.scale,0),r.uniform1f(o.u(`uCanvasH`),a),r.uniform1f(o.u(`uAspect`),e.w/e.h),r.uniform1i(o.u(`uHasAlpha`),+!!n),r.uniform1i(o.u(`uBack`),t.back===`checker`?0:1),r.uniform3fv(o.u(`uBackColor`),t.back===`checker`?[0,0,0]:op(t.back)),this.quad()}output(e,t,n,r,i=[!0,!0,!0,!0]){let a=this.gl;ap.has(n)||this.dilate(e,e[t]),a.bindFramebuffer(a.FRAMEBUFFER,e.outFbo),a.viewport(0,0,e.w,e.h),a.colorMask(...i);let o=this.p.output;a.useProgram(o.id),this.bind(0,e[t]),this.bind(1,e.pyramid[0].tex),a.uniform1i(o.u(`uSrc`),0),a.uniform1i(o.u(`uFill`),1),a.uniform1i(o.u(`uMode`),n),a.uniform1f(o.u(`uFlipY`),+!!r),this.quad()}dilate(e,t){if(e.filled===t)return;let n=this.gl;n.colorMask(!0,!0,!0,!0),n.activeTexture(n.TEXTURE1),n.bindTexture(n.TEXTURE_2D,null),n.useProgram(this.p.push.id),n.uniform1i(this.p.push.u(`uSrc`),0);let r=t;for(let t of e.pyramid)n.bindFramebuffer(n.FRAMEBUFFER,t.fbo),n.viewport(0,0,t.tex.w,t.tex.h),this.bind(0,r),this.quad(),r=t.tex;let i=this.p.pull;n.useProgram(i.id),n.uniform1i(i.u(`uSrc`),0),n.enable(n.BLEND),n.blendFunc(n.ONE_MINUS_DST_ALPHA,n.DST_ALPHA);for(let t=e.pyramid.length-2;t>=0;t--){let r=e.pyramid[t];n.bindFramebuffer(n.FRAMEBUFFER,r.fbo),n.viewport(0,0,r.tex.w,r.tex.h),n.uniform2f(i.u(`uSize`),r.tex.w,r.tex.h),this.bind(0,e.pyramid[t+1].tex),this.quad()}n.disable(n.BLEND),e.filled=t}quad(){this.gl.bindVertexArray(this.emptyVao),this.gl.drawArrays(this.gl.TRIANGLES,0,3)}bind(e,t){this.gl.activeTexture(this.gl.TEXTURE0+e),this.gl.bindTexture(this.gl.TEXTURE_2D,t.id)}texture(e,t,n,r=this.gl.NEAREST){let i=this.gl,a=i.createTexture();return i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,a),i.texImage2D(i.TEXTURE_2D,0,n,e,t,0,i.RGBA,i.UNSIGNED_BYTE,null),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,r),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,r),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),{id:a,w:e,h:t}}framebuffer(e){let t=this.gl,n=t.createFramebuffer();return t.bindFramebuffer(t.FRAMEBUFFER,n),e.forEach((e,n)=>t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0+n,t.TEXTURE_2D,e.id,0)),t.drawBuffers(e.map((e,n)=>t.COLOR_ATTACHMENT0+n)),n}program(e,t){let n=this.gl,r=n.createProgram();for(let[i,a]of[[n.VERTEX_SHADER,e],[n.FRAGMENT_SHADER,t]]){let e=n.createShader(i);if(n.shaderSource(e,a),n.compileShader(e),!n.getShaderParameter(e,n.COMPILE_STATUS))throw Error(`Shader error: ${n.getShaderInfoLog(e)}`);n.attachShader(r,e)}if(n.linkProgram(r),!n.getProgramParameter(r,n.LINK_STATUS))throw Error(`Shader link error: ${n.getProgramInfoLog(r)}`);let i=new Map;return{id:r,u:e=>(i.has(e)||i.set(e,n.getUniformLocation(r,e)),i.get(e))}}};function $(e,t={},...n){let r=document.createElement(e);for(let[e,n]of Object.entries(t))n!==void 0&&n!==!1&&(e.startsWith(`on`)?r.addEventListener(e.slice(2),n):e in r&&e!==`list`?r[e]=n:r.setAttribute(e,n===!0?``:String(n)));return r.append(...n),r}function cp(e){let t={min:String(e.min),max:String(e.max),step:String(e.step)},n=$(`input`,{type:`range`,...t,value:String(e.value),"aria-label":e.label}),r=$(`input`,{type:`number`,...t,value:String(e.value),"aria-label":`${e.label} value`}),i=()=>n.style.setProperty(`--fill`,`${(Number(n.value)-e.min)/(e.max-e.min)*100}%`);return n.addEventListener(`input`,()=>{r.value=n.value,i(),e.onInput(Number(n.value))}),n.addEventListener(`change`,e.onCommit),r.addEventListener(`input`,()=>{if(r.value===``||Number.isNaN(r.valueAsNumber))return;let t=(t=>Math.min(e.max,Math.max(e.min,t)))(r.valueAsNumber);n.value=String(t),i(),e.onInput(t)}),r.addEventListener(`change`,()=>{r.value=n.value,e.onCommit()}),i(),$(`div`,{className:`row slider`,title:e.hint??``},$(`span`,{className:`label`},e.label),n,$(`span`,{className:`num`},r,$(`i`,{},e.unit??``)),e.reset??``)}function lp(e,t,n,r,i=``){let a=$(`select`,{"aria-label":e},...n.map(([e,t])=>$(`option`,{value:e},t)));return a.value=t,a.addEventListener(`change`,()=>r(a.value)),$(`label`,{className:`row`,title:i},$(`span`,{className:`label`},e),a)}function up(e,t,n){let r=URL.createObjectURL(new Blob([e],{type:n}));$(`a`,{href:r,download:t}).click(),setTimeout(()=>URL.revokeObjectURL(r),6e4)}var dp=1024,em=2048,tm=class{canvas;renderer;getProject;onPick;el;map=`BaseColor`;back=`checker`;selected=0;selection=new Set([0]);onAtlas=null;lastMs=0;markers=$(`div`,{className:`markers`});atlases=new Map;shown=null;view={x:0,y:0,scale:1};fitted=!0;dirty=!1;frame=0;idle=0;constructor(e,t,n,r){this.canvas=e,this.renderer=t,this.getProject=n,this.onPick=r,this.el=$(`div`,{className:`viewport`},e,this.markers),new ResizeObserver(()=>this.resize()).observe(this.el),this.pointer()}invalidate(){this.dirty=!0,this.schedule()}refresh(e=!1){e&&this.shown&&!this.onAtlas&&this.compose(this.shown),this.schedule()}fit(){let e=this.getProject(),{width:t,height:n}=this.canvas,r=Math.min(t*.94,n*.94*e.aspect);this.view={scale:r,x:(t-r)/2,y:(n-r/e.aspect)/2},this.fitted=!0,this.schedule()}schedule(){this.frame||=requestAnimationFrame(()=>this.tick())}tick(){if(this.frame=0,this.dirty){this.dirty=!1;let e=performance.now();this.draw(dp),this.lastMs=performance.now()-e,clearTimeout(this.idle);let t=Math.min(em,this.renderer.maxSize);this.idle=window.setTimeout(()=>{this.draw(t),this.schedule()},300)}this.onAtlas||(this.shown&&this.renderer.view(this.shown,{...this.view,back:this.back},this.map===`BaseColor`),this.placeMarkers())}draw(e){let t=this.getProject(),n=`${e}x${e/t.aspect}`,r=this.atlases.get(n);if(!r){for(let[e,n]of this.atlases)n.w/n.h!==t.aspect&&(this.renderer.disposeAtlas(n),this.atlases.delete(e));r=this.renderer.createAtlas(e,e/t.aspect),this.atlases.set(n,r)}this.renderer.setProject(t),this.renderer.render(r),this.shown=r,this.onAtlas?this.onAtlas(r):this.compose(r)}compose(e){let t=this.getProject();this.renderer.compose(e,this.map,t.packed,t.normalFormat===`directx`)}resize(){let e=window.devicePixelRatio||1;this.canvas.width=Math.max(1,Math.round(this.el.clientWidth*e)),this.canvas.height=Math.max(1,Math.round(this.el.clientHeight*e)),this.fitted?this.fit():this.schedule()}placeMarkers(){let e=this.getProject(),t=oe(e),n=window.devicePixelRatio||1,{x:r,y:i,scale:a}=this.view;this.markers.replaceChildren(...[...this.selection].filter(e=>t[e]).map(o=>{let s=$(`div`,{className:`marker`});return Object.assign(s.style,{left:`${(r+t[o].x0*a)/n}px`,width:`${(t[o].x1-t[o].x0)*a/n}px`,top:`${i/n}px`,height:`${a/e.aspect/n}px`}),o===this.selected&&(s.dataset.name=e.cards[o].name),s}))}pointer(){let e=e=>{let t=this.canvas.getBoundingClientRect(),n=this.canvas.width/t.width;return{x:(e.clientX-t.left)*n,y:(e.clientY-t.top)*n}},t=null,n=0;this.canvas.addEventListener(`pointerdown`,r=>{t=e(r),n=0,this.canvas.setPointerCapture(r.pointerId)}),this.canvas.addEventListener(`pointermove`,r=>{if(!t)return;let i=e(r);(n+=Math.abs(i.x-t.x)+Math.abs(i.y-t.y))>4&&(this.view.x+=i.x-t.x,this.view.y+=i.y-t.y,this.fitted=!1,this.schedule()),t=i}),this.canvas.addEventListener(`pointerup`,e=>{if(t&&n<=4){let n=(t.x-this.view.x)/this.view.scale,r=oe(this.getProject()).findIndex(e=>n>=e.x0&&n<e.x1);r>=0&&this.onPick(r,e.ctrlKey||e.metaKey||e.shiftKey)}t=null}),this.canvas.addEventListener(`pointercancel`,()=>{t=null}),this.canvas.addEventListener(`dblclick`,()=>this.fit()),this.canvas.addEventListener(`wheel`,t=>{t.preventDefault();let n=e(t),r=Math.min(this.canvas.width*40,Math.max(120,this.view.scale*Math.exp(-t.deltaY*.0015))),i=r/this.view.scale;this.view={scale:r,x:n.x-(n.x-this.view.x)*i,y:n.y-(n.y-this.view.y)*i},this.fitted=!1,this.schedule()},{passive:!1})}},nm=new URL(`head-B3mvEw1G.bin`,import.meta.url).href,rm=new URL(`skull-Eq6PVzkW.bin`,import.meta.url).href,im=`modulepreload`,am={},om={},sm=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},cm=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=function(e,t){return new URL(e,t).href}(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=i.pathname.endsWith(`.css`);return sm(am,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?om[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:im,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete om[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(om[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},lm=e=>fetch(e).then(e=>{if(!e.ok)throw Error(`HTTP ${e.status}`);return e.arrayBuffer()}),um=null;function dm(){return(um??=Promise.all([lm(nm),lm(rm),cm(()=>import(`./hairstyles-CGMlz1w6.js`),[],import.meta.url)]).then(([e,t,n])=>({head:function(e){let[t,n]=new Uint32Array(e,0,2),r=8+t*24,i=new Uint16Array(e,r,n),a=new Uint8Array(e,r+n*2,n/3),o=e=>i.filter((t,n)=>a[Math.floor(n/3)]===e);return{positions:new Float32Array(e,8,t*3),normals:new Float32Array(e,8+t*12,t*3),skin:o(0),scalp:o(1)}}(e),skull:function(e){let t=new Uint32Array(e,0,3),[n,r,i,a]=new Float32Array(e,12,4),o=new Int16Array(e,28),s=[n,r,i],c=e=>{let n=[0,1,2].map(n=>Math.min(t[n]-1.001,Math.max(0,(e[n]-s[n])/a))),[r,i,c]=n.map(Math.floor),[l,u,d]=[n[0]-r,n[1]-i,n[2]-c],f=0;for(let e=0;e<8;e++){let[n,a,s]=[e&1,e>>1&1,e>>2];f+=(n?l:1-l)*(a?u:1-u)*(s?d:1-d)*o[r+n+t[0]*(i+a+t[1]*(c+s))]}return f/500};return{distance:c,normal:e=>{let t=[0,1,2].map(t=>{let[n,r]=[[...e],[...e]];return n[t]+=.4,r[t]-=.4,c(n)-c(r)}),n=Math.hypot(...t)||1;return[t[0]/n,t[1]/n,t[2]/n]}}}(t),styles:n.default}))).catch(()=>{um=null}),um}var eh=`haircards.project`,th=100,nh=class{project;storageOk=!0;past=[];future=[];current;constructor(){this.project=M();try{let e=localStorage.getItem(eh);e&&(this.project=ae(JSON.parse(e)))}catch{}this.current=JSON.stringify(this.project)}get canUndo(){return this.past.length>0}get canRedo(){return this.future.length>0}commit(){let e=JSON.stringify(this.project);e!==this.current&&(this.past.push(this.current),this.past.length>th&&this.past.shift(),this.future=[],this.current=e,this.persist())}replace(e){this.project=e,this.commit()}undo(){this.travel(this.past,this.future)}redo(){this.travel(this.future,this.past)}travel(e,t){this.commit();let n=e.pop();n&&(t.push(this.current),this.current=n,this.project=JSON.parse(n),this.persist())}persist(){try{localStorage.setItem(eh,this.current),this.storageOk=!0}catch{this.storageOk=!1}}},rh=document.getElementById(`app`),ih=[[`g_strands`,[`count`,`thickness`,`thicknessVar`]],[`g_length`,[`length`,`lengthVar`,`taper`,`rootVar`]],[`g_clumping`,[`clumps`,`clumpRoot`,`clumpTip`]],[`g_shape`,[`waveAmp`,`waveFreq`,`curl`,`frizz`,`flyaways`]]],ah=[[`g_size`,[`meshLength`,`meshWidth`]],[`tip`,[`tipShape`,`tipStart`,`tipWidth`]],[`g_bend`,[`bend`,`bendPos`,`twist`,`cup`,`meshWave`,`meshWaveCycles`]],[`g_topology`,[`segLength`,`segWidth`,`planes`]],[`g_use`,[`auto`]]],oh={tipShape:[`rectangular`,`pointed`],auto:[`autoOff`,`autoOn`]},sh=[[`all`,`gizmoAll`,``],[`move`,`gizmoMove`,`G`],[`roll`,`gizmoRoll`,`R`],[`width`,`gizmoWidth`,`S`]],ch=[`meshLength`,`meshWidth`,`bend`,`bendPos`],lh={thickness:`px`,meshLength:`cm`,meshWidth:`cm`,bend:`°`,twist:`°`,cup:`°`},uh=new Set([`count`,`clumps`,`waveFreq`,`seed`,`width`,`meshWaveCycles`,`segLength`,`segWidth`,`planes`]),dh={thickness:`h_thickness`,width:`h_width`,curl:`h_curl`,meshWidth:`h_meshWidth`,bendPos:`h_bendPos`,planes:`h_planes`,rootVar:`h_rootVar`,auto:`h_auto`},eg=Object.keys(C),tg=e=>a.includes(e);function ng(){let e=new nh,t=$(`canvas`,{}),n=new sp(t),r=new tm(t,n,()=>e.project,(e,t)=>dc(e,t?`toggle`:`one`)),a=`card`,l=!1,f=`offset`,_=null,v=!1,w=null,N=`material`,ne=!1,P=!1,F=null,I=null,L=`all`,ie=50,R=!1,oe=`strip`,z=null,B=null,se=null,ce=`custom`,le=new Map,tt=()=>le.get(e.project.imported?.key??``)??null,ot=new Set,{link:ct,fresh:tr}=function(){let e=/^#blender=(\d{2,5})\.([\w-]{16,80})$/.exec(location.hash);try{e&&(history.replaceState(null,``,location.pathname+location.search),sessionStorage.removeItem(lu),sessionStorage.setItem(cu,`${e[1]}.${e[2]}`));let[t,n]=e?[e[1],e[2]]:sessionStorage.getItem(cu)?.split(`.`)??[];return{link:t&&n?{port:Number(t),token:n}:null,fresh:!!e}}catch{return{link:e?{port:Number(e[1]),token:e[2]}:null,fresh:!!e}}}(),or=ct,sr=or?`blender`:`glb`,dr=!1,ti=new WeakMap,ni=e=>{if(!w)return null;let t=ti.get(e);return t||ti.set(e,t=ra(e,w.skull)),t},ii={card:`zone`,width:4,height:O.def,mirror:!1},U=null,si=null,W=$(`span`,{className:`status`,role:`status`}),li=$(`input`,{type:`number`,min:`1`,max:`24`,step:`1`,"aria-label":Q(`cardCount`),title:Q(`cardCount`)});li.addEventListener(`change`,()=>{Number.isFinite(li.valueAsNumber)&&(e.project.cards=function(e,t,n){let r=Math.min(24,Math.max(1,Math.round(t))),i=e.slice(0,r);for(;i.length<r;)i.push({...e[i.length%e.length],name:`Card ${i.length+1}`,seed:n()});return i}(e.project.cards,li.valueAsNumber,rg)),Y()});let ui=$(`button`,{title:`${Q(`selectAll`)} (Ctrl+A)`,onclick:()=>uc()},Q(`selectAll`)),di=$(`div`,{className:`cards`}),ta=$(`div`,{className:`tools`}),ia=$(`div`,{className:`maps`,role:`group`,"aria-label":`Map`}),aa=$(`div`,{className:`stage`},r.el),G=$(`span`,{}),sa=$(`label`,{className:`light`}),ca=$(`div`,{className:`panel`}),la=$(`div`,{className:`tabs`}),ua=$(`button`,{onclick:()=>{e.undo(),Y()}},Q(`undo`)),da=$(`button`,{onclick:()=>{e.redo(),Y()}},Q(`redo`)),eo=$(`button`,{className:`primary`,onclick:()=>{a=`atlas`,X(),Z()}},Q(`export`)),ro=$(`input`,{type:`file`,accept:`.json,.glb,application/json,model/gltf-binary`,hidden:!0});t.addEventListener(`webglcontextlost`,()=>{W.textContent=Q(`contextLost`)}),ro.addEventListener(`change`,async()=>{let t=ro.files?.[0];if(ro.value=``,t)try{if(/\.glb$/i.test(t.name)){await tc(oa(await t.arrayBuffer(),t.name.replace(/\.glb$/i,``)));return}e.replace(ae(JSON.parse(await t.text()))),cc(0),W.textContent=t.name,Y(),r.fit()}catch(e){W.textContent=`${Q(`openFailed`)}: ${e.message}`}});let io=[],ao=()=>{},oo=()=>{ao();for(let e of io)e.el.classList.toggle(`off`,e.same())},K=(e,t,n)=>{let r=`${Q(`reset`)} ${e}`,i=$(`button`,{className:`reset`,title:r,"aria-label":r,onclick:e=>{e.preventDefault(),n(),Y()}},`↺`);return io.push({el:i,same:t}),i},so=(e,t,n,...r)=>K(e,()=>r.every(e=>t[e]===n[e]),()=>{for(let e of r)t[e]=n[e]}),co=()=>{let{style:t}=e.project.hair;return P&&F!==null&&w&&p(t)?rt(e.project,w.styles,t,F):null},lo=()=>{let{style:t}=e.project.hair;return P&&B!==null&&p(t)?e.project.surfaces[t].find(e=>e.id===B)??null:null},uo=t=>{let{style:n}=e.project.hair;if(!p(n))return;let r=e.project.surfaces[n],i=r.findIndex(e=>e.id===t.id);i<0?r.push(t):r[i]=t},es=t=>{let{style:n}=e.project.hair;p(n)&&(e.project.surfaces[n]=e.project.surfaces[n].filter(e=>e.id!==t))},ts=()=>{F=I=B=null},ns=e=>{ts(),e!==null&&(B=nr(e),F=B===null?e:null),Z(),q()},rs=e=>{I=e,Z(),q()},is=e=>{L=e,Z(),q()},as=e=>{P=e,R=!1,z=null,ts(),e&&(ne=!1,a=`mesh`),X(),Z(),q()},os=(e,t=oe)=>{e&&!P&&as(!0),R=e,e&&(B=null),e&&t===`surface`&&ts(),oe=t,z=null,I=null,X(),Z(),q()},ss=(t,n)=>{let{style:r}=e.project.hair;if(!w||!p(r))return!1;if(oe===`surface`)return cs(r,t,n,w.skull);if(t===`start`){if(B=null,1e3-e.project.edits[r].length<(ii.mirror?2:1))return W.textContent=Q(`tooManyStrips`),!1;let t=nn(n,ii.height,w.skull);return!!(U=t&&{...t,id:at(e.project,r)})}if(!U)return!1;rn(U,n,ii.height,w.skull);let i=function(e,t,n,r,i,a){e.edits[t]=e.edits[t].filter(e=>e.id<n);let o=on(n,r,i,a);if(!o)return!1;let{length:s}=e.hair,c=s===100?o:{...o,drawn:s};return it(e,t,c),i.mirror&&c.points.some(e=>Math.abs(e[0])>.7)&&dn(e,t,c,!0,a),!0}(e.project,r,U.id,U,ii,w.skull);return F=i?U.id:null,t===`end`&&(U=null,i&&J(),Z()),q(),!0},cs=(t,n,r,i)=>{if(n===`start`){if(e.project.surfaces[t].length>=40)return W.textContent=Q(`tooManySurfaces`),!1;let n=nn(r,O.def,i)??(z&&ir(r,z.path[z.path.length>>1]));return!!(U=n&&{...n,id:rr(e.project,t)})}if(!U)return!1;rn(U,r,O.def,i);let a=()=>{if(!U||!z)return null;es(U.id);let t=function(e,t,n,r){let i=an(t.path,5),a=an(n.path,5);if(!i||!a)return null;en(i[0],a[0])+en(i[4],a[4])>en(i[0],a[4])+en(i[4],a[0])&&(a=a.reverse());let o=(e,t)=>H(V(e[Math.min(4,t+1)],e[Math.max(0,t-1)],-1)),s=i.flatMap((e,t)=>(an(function(e,t,n,r,i){let a=Array.from({length:19},(n,r)=>V(e,V(t,e,-1),r/18));if(a.every((e,t)=>t===0||t===18||i.distance(e)>=.1))return a;for(let e=0;e<60;e++)for(let t=1;t<18;t++){let o=e?V(V([0,0,0],a[t-1],.5),a[t+1],.5):a[t],s=i.distance(o);if(a[t]=o,s>=.1)continue;let c=i.normal(o),l=H(V(V([0,0,0],n,1-t/18),r,t/18)),u=V(c,l,-dt(c,l)),d=dt(u,u);a[t]=d>.25?V(o,u,(.1-s)/d):V(o,c,.1-s)}return a}(st(e,.1,r),a[t],o(i,t),o(a,t),r),er,0)??Array.from({length:er},(n,r)=>V(e,V(a[t],e,-1),r/(er-1)))).map(e=>e.map(nt))),c=Math.max(...[i,a].map(e=>e.slice(1).reduce((t,n,r)=>t+en(n,e[r]),0))),l=Math.min(20,Math.max(3,Math.round(c/2))),u=Math.round(Math.min(ee.max,Math.max(1,c/l*1.7))*10)/10;return{id:e,points:s,card:`zone`,mirror:!1,...Object.fromEntries(Object.entries(y).map(([e,t])=>[e,t.def])),count:l,width:u}}(U.id,z,U,i);return t&&uo({...t,...e.project.hair.length===100?{}:{drawn:e.project.hair.length}}),B=t&&t.id,t};if(n===`end`){let e=a();z||=an(U.path,2)&&{path:U.path,hanging:!1},U=null,e&&(z=null,R=!1,J()),Z(),q()}else ls||(ls=!0,requestAnimationFrame(()=>{ls=!1,U&&(a(),q())}));return!0},ls=!1,us=(t,n,r)=>{let{style:i}=e.project.hair;if(lo()){if(se??=lo(),I=t,n.kind===`move`&&w&&uo(function(e,t,n,r,i){let[a,o]=[Math.floor(t/er),t%er],s=V(n,e.points[t],-1),c=e.points.map((e,t)=>{let[n,c]=[Math.floor(t/er),t%er];if(c===0&&o!==0)return e;let l=sn(Math.hypot(n-a,c-o),r);if(!l)return e;let u=V(e,s,l);return(c===0||i.distance(u)<.1?st(u,.1,i):u).map(nt)});return{...e,points:c}}(se,t,ut(V(se.points[t],n.move,1),n.eye,w.skull),ie,w.skull)),q(),!r)return;se=null,J(),Z()}else(si??=co())&&w&&p(i)&&(I=t,it(e.project,i,n.kind===`move`?function(e,t,n,r,i){let a=e.points,o=n;t===0&&(o=st(o,Math.max(.08,i.distance(a[0])),i));let s=V(o,a[t],-1),c=a.map((e,n)=>V(e,s,n===0&&t!==0?0:sn(Math.abs(n-t),r)));return{...e,...lt(a,c,e.normals,i,t)}}(si,t,ut(V(si.points[t],n.move,1),n.eye,w.skull),ie,w.skull):n.kind===`roll`?un(si,t,{roll:ln(si,t)+n.degrees},ie):un(si,t,{width:cn(si,t)*n.factor},ie)),q(),r&&(si=null,J(),Z()))},ds=()=>{let{style:t}=e.project.hair;lo()?(es(B),ts(),Y()):co()&&w&&p(t)&&(function(e,t,n,r){let i=rt(e,t,n,r);i&&(r>=1e3?e.edits[n]=e.edits[n].filter(e=>e.id!==r):it(e,n,{...i,gone:!0}))}(e.project,w.styles,t,F),F=I=null,Y())},ec=t=>{if(!P)return null;let n=lo();if(n){let e=n.points;return{strip:null,drawing:R,row:6,handles:R?[]:e,lines:function(e){let t=e=>Array.from({length:(e.length-1)*5+1},(t,n)=>ur(e,n/5));return[...Array.from({length:5},(n,r)=>t(e.points.slice(r*er,(r+1)*er))),...Array.from({length:er},(n,r)=>t(ar(e,r)))]}(n),gizmo:I===null||R?null:{point:I,centre:e[I],axis:[0,1,0],side:[1,0,0],half:1,mode:`move`}}}if(R&&oe===`surface`)return{strip:null,drawing:R,row:1,handles:[],lines:[z,U].flatMap(e=>e&&e.path.length>1?[e.path]:[]),gizmo:null};let r=co(),i=e.project.cards[t.find(e=>e.strip===F)?.index??-1];if(!r||!i||R&&!U)return{strip:null,handles:[],row:1,lines:[],gizmo:null,drawing:R};let a=r.points.length-1,o=ri(r,i,e.project,w.skull),s=e=>o.frameAt(o.timeOf(e)).centre.map(e=>e*100),c=null;if(I!==null&&!R){let{side:e,face:t,scale:n=1}=o.frameAt(o.timeOf(I)),r=o.width*50*et(i,Math.min(1,o.timeOf(I)))*n;c={point:I,centre:s(I),axis:ue(e,t),side:e,half:r,mode:L}}return{strip:F,drawing:R,handles:R?[]:r.points.map((e,t)=>s(t)),row:6,lines:[Array.from({length:a*8+1},(e,t)=>s(t/8))],gizmo:c}};async function tc(t){let n=ci(t),r=e.project;le.set(n.key,n),ld(t),r.imported?.key!==n.key&&(r.imported=T(n.key,t.name)),ot=new Set,await sc(!0),await oc(`imported`),W.textContent=`${t.name}: ${n.pieces.length} ${Q(`piecesFound`)}`}let nc=(e,t)=>{e===null?ot.clear():t?ot.delete(e)||ot.add(e):ot=new Set([e]),a=`mesh`,X(),Z(),q()},rc=t=>{let n=e.project.imported;if(!n)return;let r=new Map(n.pieces.map(e=>[e.id,e]));for(let e of ot){let n={...b,...r.get(e),...t,id:e};Object.keys(b).every(e=>n[e]===b[e])?r.delete(e):r.set(e,n)}n.pieces=[...r.values()].sort((e,t)=>e.id-t.id)},ic=()=>{oo(),r.invalidate()},q=()=>{if(oo(),!v||!_)return;n.setProject(e.project),_.setShading(N);let t=e.project.hair.style===`imported`,i=tt(),a=t?i?ea(i,e.project,n.meshRects()):[]:oi(e.project,n.meshRects(),w?.styles??null,void 0,w?.skull),o=e=>e.reduce((e,t)=>e+t.mesh.indices.length/3,0),s=a.filter(e=>r.selection.has(e.index));G.textContent=`${o(a)} ${Q(`triangles`)} (${o(s)} ${Q(`selectedTris`)})`,_.setPieces(e.project,ne?s:a,r.selection,w?.head??null,ec(a),t&&i?{centre:i.centre,size:i.size,fit:ni(i),picked:ot}:null)};async function ac(){if(w||e.project.hair.style===`cards`)return!0;try{return w=await dm(),!0}catch(e){return W.textContent=`${Q(`failed3d`)}: ${e.message}`,!1}}async function oc(t){e.project.hair.style=t,await ac()||(e.project.hair.style=`cards`),ts(),z=null,p(e.project.hair.style)||(P=!1),a=`mesh`,J(),Z(),q(),_?.fit()}async function sc(t){if(t!==v){if(t&&!_){W.textContent=`${Q(`loading3d`)}…`;try{let{View3D:e}=await cm(async()=>{let{View3D:e}=await import(`./view3d-Bbadbqxx.js`);return{View3D:e}},[],import.meta.url);(_??=new e((e,t)=>dc(e,t?`toggle`:`one`),{onDraw:ss,canDraw:e=>oe===`surface`&&!!z||!!w&&!!tn(e,ii.height,w.skull),onStrip:ns,onPiece:nc,onPoint:rs,onDrag:us})).setBackground(r.back),aa.append(_.el),W.textContent=``}catch(e){W.textContent=`${Q(`failed3d`)}: ${e.message}`;return}}t&&!await ac()&&(e.project.hair.style=`cards`),v=t,P=!1,r.el.hidden=t,_.el.hidden=!t,r.onAtlas=t?t=>{let r=r=>(n.compose(t,r,e.project.packed,!1),n.readOut(t));_.setTextures(t.w,t.h,r(`BaseColor`),r(`Normal`)),q()}:null,t&&a===`card`&&(a=`mesh`),!t&&a===`mesh`&&(a=`card`),X(),Z(),ic()}}let J=()=>{e.commit(),e.storageOk||(W.textContent=Q(`saveFailed`)),X()},Y=()=>{let t=e.project.cards.length;r.selected=Math.min(r.selected,t-1),r.selection=new Set([...r.selection].filter(e=>e<t)).add(r.selected),p(e.project.hair.style)||(P=!1),J(),Z(),ic(),v&&ac().then(q)},cc=(...e)=>{r.selection=new Set(e),r.selected=e[0]},lc=()=>{a!==`mesh`&&(a=v?`mesh`:`card`),X(),Z(),r.refresh(),q()},uc=()=>{r.selection=new Set(e.project.cards.keys()),lc()},dc=(e,t)=>{let n=r.selection;if(t===`one`)cc(e);else if(t===`range`){let[t,n]=[Math.min(e,r.selected),Math.max(e,r.selected)];r.selection=new Set(Array.from({length:n-t+1},(e,n)=>t+n))}else n.has(e)?n.size>1&&(n.delete(e),r.selected===e&&(r.selected=Math.min(...n))):(n.add(e),r.selected=e);lc()};function X(){let{cards:t}=e.project,n=r.selected,i=[...r.selection].sort((e,t)=>e-t);li.value=String(t.length),ua.disabled=!e.canUndo,da.disabled=!e.canRedo,di.replaceChildren(...t.map((e,t)=>$(`button`,{className:`card`,"aria-pressed":String(r.selection.has(t)),title:Q(`h_select`),onclick:e=>{P=!1,dc(t,e.shiftKey?`range`:e.ctrlKey||e.metaKey?`toggle`:`one`)}},$(`b`,{},e.name),$(`span`,{},v?`${de(e)} tris`:`${e.count} ${Q(`strands`)}`))));let o=(...e)=>{let n=i[i.length-1]+1;t.splice(n,0,...e),cc(...e.map((e,t)=>n+t)),a!==`mesh`&&(a=`card`),Y()},s=e=>{t.splice(n+e,0,...t.splice(n,1)),cc(n+e),Y()},c=$(`select`,{disabled:t.length>=24,title:Q(`h_addType`),"aria-label":Q(`addType`)},$(`option`,{value:``},`${Q(`addType`)}…`),...te.map((e,t)=>$(`option`,{value:String(t)},e.name)));c.addEventListener(`change`,()=>{let e=te[Number(c.value)],n=e.name;for(;t.some(e=>e.name===n);)n+=` copy`;o({...e,name:n.slice(0,40),seed:n===e.name?e.seed:rg()})}),ta.replaceChildren($(`button`,{disabled:t.length>=24,onclick:()=>o(j(`Card ${t.length+1}`,{seed:rg()}))},Q(`add`)),$(`button`,{disabled:t.length+i.length>24,onclick:()=>o(...i.map(e=>({...t[e],name:`${t[e].name} copy`.slice(0,40)})))},Q(`duplicate`)),$(`button`,{disabled:t.length<=i.length,onclick:()=>{e.project.cards=t.filter((e,t)=>!r.selection.has(t)),cc(Math.min(i[0],e.project.cards.length-1)),Y()}},Q(`remove`)),$(`button`,{disabled:i.length>1||n===0,title:Q(`moveLeft`),"aria-label":Q(`moveLeft`),onclick:()=>s(-1)},`←`),$(`button`,{disabled:i.length>1||n===t.length-1,title:Q(`moveRight`),"aria-label":Q(`moveRight`),onclick:()=>s(1)},`→`),c),G.hidden=sa.hidden=!v;let l=$(`div`,{className:`modes`},...[!1,!0].map(e=>$(`button`,{"aria-pressed":String(v===e),onclick:()=>void sc(e)},Q(e?`view3d`:`texture`))));if(v){let{style:t}=e.project.hair,n=p(t);t!==`cards`&&(ce=t);let r=$(`div`,{className:`modes`},...[!1,!0].map(e=>$(`button`,{"aria-pressed":String(t!==`cards`===e),onclick:()=>void oc(e?ce:`cards`)},Q(e?`head`:`s_cards`)))),i=$(`select`,{title:Q(`h_hairstyles`),"aria-label":Q(`g_hair`)},...[...d,...e.project.imported?[`imported`]:[]].map(e=>$(`option`,{value:e,selected:e===t},Q(`s_${e}`))));i.addEventListener(`change`,()=>void oc(i.value)),ia.replaceChildren(l,r,...t===`cards`?[]:[i,$(`button`,{title:Q(`h_importHair`),onclick:()=>ro.click()},Q(`importHair`))],...[`material`,`wire`,`uv`].map(e=>$(`button`,{"aria-pressed":String(N===e),onclick:()=>{N=e,X(),q()}},Q(e))),...n?[$(`button`,{className:`edit`,title:Q(`h_editStrips`),"aria-pressed":String(P),onclick:()=>as(!P)},Q(`editStrips`)),$(`button`,{title:`${Q(`h_draw`)} (D)`,"aria-pressed":String(P&&R&&oe===`strip`),onclick:()=>os(!(P&&R&&oe===`strip`),`strip`)},Q(`draw`)),$(`button`,{title:`${Q(`h_surface`)} (F)`,"aria-pressed":String(P&&R&&oe===`surface`),onclick:()=>os(!(P&&R&&oe===`surface`),`surface`)},Q(`surface`))]:[],$(`button`,{className:`end`,"aria-pressed":String(ne),onclick:()=>{(ne=!ne)&&(P=!1),X(),Z(),q(),_?.fit()}},Q(`onlySelected`)))}else ia.replaceChildren(l,...no.map(e=>$(`button`,{"aria-pressed":String(r.map===e),onclick:()=>{r.map=e,X(),r.refresh(!0)}},e)));la.replaceChildren(...[`card`,`mesh`,`color`,`atlas`].map(e=>$(`button`,{"aria-pressed":String(a===e),onclick:()=>{a=e,X(),Z()}},Q(e===`atlas`?`output`:e))))}let el=()=>[$(`a`,{className:`dragaddon`,href:od(new URL(`.`,location.href).href),draggable:!0,title:Q(`h_dragAddon`),onclick:e=>{e.preventDefault(),W.textContent=Q(`h_dragAddon`)}},Q(`dragAddon`)),$(`p`,{className:`note`},Q(`addonNote`)),tl()],tl=()=>$(`button`,{className:`wide`,onclick:()=>up(id(location.origin+location.pathname),`haircards_bridge.zip`,`application/zip`)},Q(`getAddon`));function Z(){let t=e.project,d=M();io=[],ao=()=>{};let _=(e,n=``)=>{let r=$(`input`,{type:`checkbox`,checked:t.mesh[e]});return r.addEventListener(`change`,()=>{t.mesh[e]=r.checked,J(),q()}),$(`label`,{className:`check`,title:n},r,Q(e))};if(a===`mesh`&&t.hair.style===`imported`)(function(){let t=e.project,n=t.imported,r=tt();if(!n||!r){ca.replaceChildren(ig(Q(`s_imported`),$(`p`,{className:`note`},`${n?.name??``}. ${Q(`importAgain`)}`),$(`button`,{className:`wide`,onclick:()=>ro.click()},Q(`importHair`))));return}ot=new Set([...ot].filter(e=>e<r.pieces.length));let i=new Map(n.pieces.map(e=>[e.id,e])),a=[...ot].map(e=>({...b,id:e,...i.get(e)})),o=a[0],s=ei(t.cards).map(e=>e.length),c=[...new Set(t.cards.map(e=>e.name))],l=[...h.map((e,t)=>[e,t>0&&t<4?`${Q(`z_${e}`)} (${s[t-1]})`:Q(`z_${e}`)]),...c.map(e=>[g+e,e])],u=(e,t,n)=>{let r=$(`input`,{type:`checkbox`,checked:a.every(t=>t[e]),indeterminate:a.some(t=>t[e])&&!a.every(t=>t[e])});return r.addEventListener(`change`,()=>{rc({[e]:r.checked}),Y()}),$(`label`,{className:`check`,title:Q(n)},r,Q(t))},d=(e,t,n)=>cp({label:Q(t),hint:Q(n),value:o[e],...x[e],unit:`%`,onInput:t=>{rc({[e]:t}),q()},onCommit:J}),f=cp({label:Q(`rootShade`),hint:Q(`h_rootShade`),value:n.rootShade,...S,unit:`%`,onInput:e=>{n.rootShade=e,q()},onCommit:J,reset:K(Q(`rootShade`),()=>n.rootShade===S.def,()=>{n.rootShade=S.def})}),p=$(`input`,{type:`checkbox`,checked:t.hair.showHead});p.addEventListener(`change`,()=>{t.hair.showHead=p.checked,Y()}),ca.replaceChildren(ig(o?`${Q(`piece`)}: ${a.length}`:Q(`piece`),...o?[lp(Q(`stripCard`),l.some(([e])=>e===o.card)?o.card:`auto`,l,e=>{rc({card:e}),Y()},Q(`h_pieceCard`)),u(`flip`,`flipPiece`,`h_flipPiece`),u(`mirror`,`mirrorPiece`,`h_mirrorPiece`),d(`width`,`partWidth`,`h_partWidth`),d(`shift`,`partShift`,`h_partShift`),$(`div`,{className:`strip`},$(`button`,{title:Q(`h_similar`),onclick:()=>{ot=new Set([...ot].flatMap(e=>na(r,e))),Z(),q()}},Q(`similar`)),$(`button`,{onclick:()=>{rc(b),Y()}},Q(`reset`)))]:[$(`p`,{className:`note`},Q(`pieceNote`))]),ig(n.name||Q(`s_imported`),$(`p`,{className:`note`},`${Q(`piecesTotal`)}: ${r.pieces.length} · ${Q(`piecesChanged`)}: ${n.pieces.length}`),$(`button`,{className:`wide`,title:Q(`h_shufflePieces`),onclick:()=>{n.shuffle=rg(),Y()}},Q(`shuffle`)),$(`button`,{className:`wide`,disabled:!n.pieces.length,onclick:()=>{n.pieces=[],Y()}},Q(`resetPieces`)),f,$(`p`,{className:`note`},Q(`importNote`))),ig([Q(`head`),K(Q(`head`),()=>t.hair.showHead&&eg.every(e=>n.head[e]===C[e].def),()=>{t.hair.showHead=!0,n.head=T(``,``).head})],$(`label`,{className:`check`,title:Q(`h_showHeadImported`)},p,Q(`showHead`)),...eg.map(e=>cp({label:Q(`head_${e}`),value:n.head[e],...C[e],unit:{size:`%`,up:`cm`,forward:`cm`,turn:`°`}[e],onInput:t=>{n.head[e]=t,q()},onCommit:J,reset:K(Q(`head_${e}`),()=>n.head[e]===C[e].def,()=>{n.head[e]=C[e].def})})),$(`p`,{className:`note`},Q(`headNote`))))})();else if(a===`mesh`&&P&&p(t.hair.style)){let n=t.hair.style;{let t=e.project,r=co(),i=e=>{let r=co();r&&it(t,n,{...r,...e})},a=e=>{F=dn(t,n,r,e,w.skull),Y()},o=[...new Set(t.cards.map(e=>e.name))].map(e=>[g+e,e]),s=t.edits[n].length>=D,c=$(`input`,{type:`checkbox`,checked:ii.mirror});c.addEventListener(`change`,()=>{ii.mirror=c.checked});let l=lo(),u=e=>{let t=lo();t&&uo({...t,...e})},d=(e,t,n=``,r)=>cp({label:Q(t),value:l[e],...y[e],unit:n,hint:r&&Q(r),onInput:t=>{u({[e]:t}),q()},onCommit:J}),f=()=>{let e=$(`input`,{type:`checkbox`,checked:l.mirror});return e.addEventListener(`change`,()=>{u({mirror:e.checked}),Y()}),[ig(Q(`surface`),lp(Q(`stripCard`),o.some(([e])=>e===l.card)?l.card:`zone`,[[`zone`,Q(`stripZone`)],...o],e=>{u({card:e}),Y()},Q(`h_stripCard`)),d(`count`,`strips`),d(`width`,`stripWidth`,`cm`),d(`layers`,`layers`),d(`gap`,`layerGap`,`cm`),d(`height`,`drawHeight`,`cm`,`h_drawHeight`),d(`spacing`,`spacing`,`%`),d(`lengthVar`,`lengthVar`,`%`),$(`label`,{className:`check`,title:Q(`h_mirrorSurface`)},e,Q(`mirror`)),cp({label:Q(`influence`),hint:Q(`h_influence`),value:ie,min:0,max:100,step:1,unit:`%`,onInput:e=>{ie=e},onCommit:()=>{}}),$(`div`,{className:`strip`},$(`button`,{title:Q(`h_shuffleSurface`),onclick:()=>{u({seed:rg()}),Y()}},Q(`shuffle`)),$(`button`,{onclick:ds},Q(`remove`))),$(`button`,{className:`wide`,title:Q(`h_release`),onclick:()=>{(function(e,t,n,r){let i=e.surfaces[t].find(e=>e.id===n);if(!i)return!1;let a=cr(i,r);if(e.edits[t].length+a.length>1e3)return!1;for(let n of a)it(e,t,{...structuredClone(n),id:at(e,t)});return e.surfaces[t]=e.surfaces[t].filter(e=>e.id!==n),!0})(t,n,l.id,w.skull)?(ts(),Y()):W.textContent=Q(`tooManyStrips`)}},Q(`release`)),$(`p`,{className:`note`},Q(`surfaceNote`)))]},p=r?[lp(Q(`stripCard`),o.some(([e])=>e===r.card)?r.card:`zone`,[[`zone`,Q(`stripZone`)],...o],e=>{i({card:e}),Y()},Q(`h_stripCard`)),cp({label:Q(`stripWidth`),value:r.width,...ee,unit:`cm`,onInput:e=>{i({width:e}),q()},onCommit:J}),cp({label:Q(`influence`),hint:Q(`h_influence`),value:ie,min:0,max:100,step:1,unit:`%`,onInput:e=>{ie=e},onCommit:()=>{}}),$(`div`,{className:`strip`},$(`button`,{disabled:s,onclick:()=>a(!1)},Q(`duplicate`)),$(`button`,{disabled:s,title:Q(`h_mirror`),onclick:()=>a(!0)},Q(`mirror`)),$(`button`,{onclick:ds},Q(`remove`))),$(`p`,{className:`note`},Q(`stripNote`))]:[$(`p`,{className:`note`},Q(`stripHint`))],m=(e,r)=>{(si??=co())&&it(t,n,un(si,e,r,ie)),q()},h=(e,t,n,r,i)=>{let a=()=>{let n=co();return n?(t===`width`?cn:ln)(n,e):r.def},o=()=>{si=null};return cp({label:Q(n),value:a(),...r,unit:i,hint:Q(`h_pointShape`),onInput:n=>m(e,{[t]:n}),onCommit:()=>{o(),J()},reset:K(Q(n),()=>Math.abs(a()-r.def)<.05,()=>{m(e,{[t]:r.def}),o()})})},_=r&&I!==null?[ig(`${Q(`g_point`)} ${I+1}`,$(`div`,{className:`strip`},...sh.map(([e,t,n])=>$(`button`,{"aria-pressed":String(L===e),title:n?`${Q(t)} (${n})`:Q(t),onclick:()=>is(e)},Q(t)))),h(I,`width`,`pointWidth`,k,`%`),h(I,`roll`,`pointRoll`,A,`°`),$(`p`,{className:`note`},Q(`pointNote`)))]:[],v=$(`p`,{className:`note`}),b=$(`button`,{className:`wide`,title:Q(n===`custom`?`h_clearHair`:`h_resetStyle`),onclick:()=>{t.edits[n]=[],t.surfaces[n]=[],ts(),Y()}},Q(n===`custom`?`clearHair`:`resetStyle`));ao=()=>{v.textContent=`${Q(`strips`)}: ${(w?lr(w.styles,n).length:0)+t.edits[n].reduce((e,t)=>e+(t.id>=1e3?1:t.gone?-1:0),0)}${t.surfaces[n].length?` · ${Q(`surfaces`)}: ${t.surfaces[n].length}`:``}`,b.disabled=!t.edits[n].length&&!t.surfaces[n].length};let x=r&&F<1e3;ca.replaceChildren(...R?oe===`surface`?[ig(Q(`surface`),$(`p`,{className:`note`},Q(z?`tipsNote`:`rootsNote`)))]:[ig(Q(`draw`),lp(Q(`stripCard`),o.some(([e])=>e===ii.card)?ii.card:`zone`,[[`zone`,Q(`stripZone`)],...o],e=>{ii.card=e},Q(`h_stripCard`)),cp({label:Q(`stripWidth`),value:ii.width,...ee,unit:`cm`,onInput:e=>{ii.width=e},onCommit:()=>{}}),cp({label:Q(`drawHeight`),hint:Q(`h_drawHeight`),value:ii.height,...O,unit:`cm`,onInput:e=>{ii.height=e},onCommit:()=>{}}),$(`label`,{className:`check`,title:Q(`h_mirror`)},c,Q(`mirror`)),$(`p`,{className:`note`},Q(`drawNote`)))]:l?f():[ig(x?[Q(`g_strip`),K(Q(`g_strip`),()=>!t.edits[n].some(e=>e.id===F),()=>{t.edits[n]=t.edits[n].filter(e=>e.id!==F)})]:Q(`g_strip`),...p),..._],ig(Q(`s_${n}`),v,b))}}else if(a===`card`||a===`mesh`){let e=t.cards[r.selected],n=[...r.selection].sort((e,t)=>e-t),o=n.map(e=>t.cards[e]),s=n.indexOf(r.selected),c=o.length>1,l=o.map(e=>function(e){let t=e.replace(/( copy)+$/,``);return{...[...M().cards,...te].find(e=>e.name===t)??j(e)}}(e.name)),v=(e,t)=>K(e,()=>o.every((e,n)=>t.every(t=>e[t]===l[n][t])),()=>o.forEach((e,n)=>{for(let r of t)e[r]=l[n][r]})),y=null,b=t.hair,x=a===`mesh`&&p(b.style),S=(e,t)=>cp({label:Q(t),value:b[e],...u[e],unit:`%`,onInput:t=>{b[e]=t,q()},onCommit:J,reset:so(Q(t),b,d.hair,e)}),C=$(`input`,{type:`checkbox`,checked:b.showHead});C.addEventListener(`change`,()=>{b.showHead=C.checked,J(),q()});let T=t=>oh[t]?lp(Q(t),String(e[t]),oh[t].map((e,t)=>[String(t),Q(e)]),e=>{for(let n of o)n[t]=Number(e);Y()},dh[t]&&Q(dh[t])):cp({label:Q(t),hint:dh[t]&&Q(dh[t]),value:e[t],...i[t],unit:lh[t]??(uh.has(t)?``:`%`),onInput:e=>{y??=o.map(e=>e[t]),function(e,t,n,r,a,o){let{min:s,max:c}=i[r],l=a-t[n];e.forEach((e,i)=>{let u=i===n||o===`match`?a:t[i]+l;e[r]=Math.min(c,Math.max(s,Math.round(u*10)/10))})}(o,y,s,t,e,f),tg(t)?q():ic()},onCommit:()=>{y=null,J()},reset:v(Q(t),[t])}),E=$(`input`,{type:`text`,value:e.name,maxLength:40});E.addEventListener(`change`,()=>{let n=e.name;if(e.name=E.value.trim()||n,E.value=e.name,!t.cards.some(e=>e.name===n))for(let t of m)b[t]===`card:`+n&&(b[t]=g+e.name);if(!t.cards.some(e=>e.name===n))for(let r of[...Object.values(t.edits),...Object.values(t.surfaces),t.imported?.pieces??[]].flat())r.card===`card:`+n&&(r.card=g+e.name);J(),r.refresh()});let D=!p(b.style)||!w?[]:[...lr(w.styles,b.style),...t.edits[b.style].filter(e=>e.id>=1e3),...t.surfaces[b.style].flatMap(e=>cr(e,w.skull))],O=m.filter(e=>D.some(t=>ai(t)===e));ca.replaceChildren(c?$(`div`,{className:`multi`},$(`b`,{},`${o.length} ${Q(`cardsSelected`)}`),lp(Q(`editMode`),f,[[`offset`,Q(`offset`)],[`match`,Q(`match`)]],e=>{f=e},Q(`h_editMode`))):$(`label`,{className:`row`},$(`span`,{className:`label`},Q(`name`)),E),...x?[ig([Q(`g_hair`),so(Q(`g_hair`),b,d.hair,`length`,`width`,`volume`,`showHead`)],S(`length`,`hairLength`),S(`width`,`hairWidth`),S(`volume`,`hairVolume`),$(`label`,{className:`check`,title:Q(`h_showHead`)},C,Q(`showHead`)),$(`p`,{className:`note`},Q(O.length?`hairNote`:`emptyNote`))),...O.length?[(()=>{let e=ei(t.cards).map(e=>e.length),n=[...new Set(t.cards.map(e=>e.name))],r=[...h.map((t,n)=>[t,n>0&&n<4?`${Q(`z_${t}`)} (${e[n-1]})`:Q(`z_${t}`)]),...n.map(e=>[g+e,e])];return ig([Q(`g_zones`),so(Q(`g_zones`),b,d.hair,...m,`shuffle`)],...O.map(e=>lp(Q(e),r.some(([t])=>t===b[e])?b[e]:`auto`,r,t=>{b[e]=t,Y()},Q(`h_zone`))),$(`button`,{className:`wide`,title:Q(`h_shuffle`),disabled:!O.some(e=>b[e]===`random`),onclick:()=>{b.shuffle=rg(),Y()}},Q(`shuffle`)))})()]:[]]:[],...(a===`mesh`?ah:ih).map(([e,t])=>[e,t.filter(e=>!x||!ch.includes(e))]).filter(([,e])=>e.length).map(([e,t])=>ig([Q(e),v(Q(e),t)],...t.map(T))),a===`mesh`?ig(Q(`g_meshAll`),_(`trimUv`),_(`roundNormals`,Q(`h_roundNormals`)),_(`vertexColors`,Q(`h_vertexColors`))):ig([Q(`g_layout`),v(Q(`g_layout`),[`width`,`seed`])],T(`width`),T(`seed`),$(`button`,{className:`wide`,onclick:()=>{for(let e of o)e.seed=rg();Y()}},`${Q(`randomSeed`)} ${Q(`seed`).toLowerCase()}`)))}else if(a===`color`){let e=t.color;ca.replaceChildren($(`div`,{className:`swatches`},...[`root`,`tip`,`accent`].map(t=>function(e,t,n,r){let i=$(`input`,{type:`color`,value:t});return i.addEventListener(`input`,()=>n(i.value)),i.addEventListener(`change`,r),$(`label`,{className:`swatch`},i,e)}(Q(t),e[t],n=>{e[t]=n,ic()},J)),so(Q(`color`),e,d.color,`root`,`tip`,`accent`)),...Object.keys(o).map(t=>cp({label:Q(t),value:e[t],...o[t],unit:`%`,onInput:n=>{e[t]=n,ic()},onCommit:J,reset:so(Q(t),e,d.color,t)})))}else{let i=$(`input`,{type:`text`,value:t.prefix,maxLength:60});i.addEventListener(`change`,()=>{t.prefix=i.value=re(i.value),J()}),ca.replaceChildren(function(t){let n=e.project,r=sr,i=no.map(e=>{let t=s.includes(e),i=r===`zip`?n.exportMaps:n.extraMaps[r],a=$(`input`,{type:`checkbox`,checked:i.includes(e)||r!==`zip`&&!t,disabled:r!==`zip`&&!t});return a.addEventListener(`change`,()=>{let t=no.filter(t=>t===e?a.checked:i.includes(t));r===`zip`?n.exportMaps=t:n.extraMaps[r]=t,J(),Z()}),$(`label`,{},a,e)}),a=$(`input`,{type:`checkbox`,checked:dr});a.addEventListener(`change`,()=>{dr=a.checked}),nl=$(`button`,{className:`primary wide`,disabled:l,onclick:()=>void ul[r]()},Q(`go_${r}`));let o=r===`blender`&&sl(),c=lp(Q(`alphaMode`),n.mesh.alpha,[[`mask`,Q(`mask`)],[`blend`,Q(`blend`)]],e=>{n.mesh.alpha=e,J(),q()},Q(`h_alphaMode`));return ig(Q(`exportTo`),lp(Q(`target`),r,[[`blender`,Q(`to_blender`)],[`glb`,Q(`to_glb`)],[`zip`,Q(`to_zip`)]],e=>{sr=e,Z()}),...r===`zip`?[]:[c,...r===`glb`?[lp(Q(`textures`),n.mesh.embedTextures?`in`:`out`,[[`in`,Q(`embedded`)],[`out`,Q(`separate`)]],e=>{n.mesh.embedTextures=e===`in`,J()})]:[],...o?[]:[$(`label`,{className:`check`,title:Q(`h_onlyPicked`)},a,Q(`onlyPicked`))]],$(`h3`,{},Q(`maps`)),$(`div`,{className:`checks`},...i),...r===`zip`?[t(`inZip`)]:[],...r===`zip`?[]:[$(`p`,{className:`note`},o?Q(`blenderNote`):`${Q(`willSend`)}: ${Q(`s_${E(n)}`)}${r===`glb`&&n.extraMaps.glb.length?`. ${Q(`glbInZip`)}`:``}`)],...r===`blender`&&!or?[$(`div`,{className:`connect`},$(`h3`,{},Q(`notConnected`)),$(`ol`,{},$(`li`,{},Q(`step_install`),...el()),$(`li`,{},Q(`step_panel`)),$(`li`,{},Q(`step_open`))))]:[nl],...r===`blender`&&or?[$(`details`,{className:`addon`},$(`summary`,{},Q(`addonTitle`)),...el())]:[])}(_),ig(Q(`atlas`),lp(Q(`size`),String(t.size),to.filter(e=>e<=n.maxSize).map(e=>[String(e),`${e} px`]),e=>{t.size=Number(e),J()}),lp(Q(`aspect`),String(t.aspect),[[`1`,Q(`square`)],[`2`,Q(`wide`)]],e=>{t.aspect=e===`2`?2:1,J(),ic(),r.fit()}),cp({label:Q(`padding`),hint:Q(`h_padding`),value:t.padding,...c,unit:`px`,onInput:e=>{t.padding=e,ic()},onCommit:J,reset:so(Q(`padding`),t,d,`padding`)}),lp(Q(`normalFormat`),t.normalFormat,[[`directx`,`DirectX`],[`opengl`,`OpenGL`]],e=>{t.normalFormat=e,J(),r.refresh(!0)},Q(`h_normalFormat`)),$(`label`,{className:`row`},$(`span`,{className:`label`},Q(`prefix`)),i)),ig(Q(`packedTitle`),...[`R`,`G`,`B`,`A`].map((e,n)=>lp(e,t.packed[n],rf.map(e=>[e,e]),e=>{t.packed[n]=e,J(),r.refresh(!0)}))))}oo()}let nl=$(`button`,{}),rl=(e,t,n)=>{W.textContent=`${Q(`exporting`)} ${n} (${e+1}/${t})`};async function il(e){if(!l){l=nl.disabled=!0,W.textContent=`${Q(`zipping`)}…`;try{await new Promise(e=>setTimeout(e,30)),W.textContent=await e()}catch(e){W.textContent=`${Q(`exportFailed`)}: ${e.message}`}finally{l=nl.disabled=!1,r.refresh()}}}let ol=e=>il(async()=>{let{data:t,name:n}=await e();return up(t,n,n.endsWith(`.zip`)?`application/zip`:`model/gltf-binary`),`${Q(`exported`)} ${n} (${(t.length/1048576).toFixed(1)} MB)`}),sl=()=>e.project.hair.style===`imported`&&du(tt()?.key),cl=()=>dr?new Set(r.selection):void 0,ll=async t=>t&&p(e.project.hair.style)?dm():null,ul={blender:()=>il(async()=>{if(!or)throw Error(Q(`noLink`));let t=await ru(n,e.project,await ll(!0),tt(),sl(),cl(),rl);return await nd(or,{alpha:e.project.mesh.alpha,cutoff:al},t),Q(`sentBlender`)}),glb:()=>ol(async()=>iu(n,e.project,await ll(!0),tt(),cl(),rl)),zip:async()=>{let t=e.project;!t.exportMaps.length&&!t.mesh.inZip?W.textContent=Q(`noMaps`):await ol(async()=>({name:`${t.prefix}_${t.size}.zip`,data:await nu(n,t,await ll(t.mesh.inZip),tt(),rl)}))}},dl=$(`input`,{type:`color`,value:`#c8a58c`,"aria-label":Q(`custom`)}),eu=e=>{r.back=e,r.refresh(),_?.setBackground(e)},tu=$(`input`,{type:`range`,min:`-180`,max:`180`,value:`-40`,"aria-label":Q(`light`)});tu.addEventListener(`input`,()=>_?.setLight(Number(tu.value))),sa.append(Q(`light`),tu),dl.addEventListener(`input`,()=>eu(dl.value)),rh.append($(`header`,{},$(`h1`,{},`HairCards`),$(`div`,{className:`bar`},$(`button`,{onclick:()=>{confirm(Q(`confirmNew`))&&(e.replace(M()),cc(0),Y(),r.fit())}},Q(`newProject`)),$(`button`,{onclick:()=>ro.click()},Q(`open`)),$(`button`,{onclick:()=>up(JSON.stringify(e.project,null,2),`${e.project.prefix}_project.json`,`application/json`)},Q(`save`)),ua,da),W,eo,ro),$(`aside`,{className:`left`},$(`div`,{className:`cardhead`},$(`h2`,{},Q(`cards`)),li,ui),di,ta,$(`a`,{className:`support`,href:`https://www.paypal.com/donate/?hosted_button_id=VQD3T4CVS3L4J`,target:`_blank`,rel:`noopener noreferrer`},Q(`support`))),$(`main`,{},ia,aa,$(`footer`,{},$(`button`,{onclick:()=>v?_?.fit():r.fit()},Q(`fit`)),G,sa,$(`span`,{className:`spacer`}),$(`span`,{},Q(`background`)),$(`button`,{onclick:()=>eu(`checker`)},Q(`checker`)),$(`button`,{onclick:()=>eu(`#000000`)},Q(`black`)),dl)),$(`aside`,{className:`right`},la,ca)),window.addEventListener(`keydown`,t=>{let n=t.ctrlKey||t.metaKey||t.altKey||t.target.matches(`input, select`)?``:t.key.toUpperCase();if((n===`D`||n===`F`)&&v&&p(e.project.hair.style)){let e=n===`D`?`strip`:`surface`;os(!(P&&R&&oe===e),e);return}if(t.key===`Escape`&&v&&e.project.hair.style===`imported`&&ot.size){nc(null,!1);return}if(P&&!t.target.matches(`input, select`)){if(t.key===`Escape`&&R){z?(z=null,Z(),q()):os(!1);return}if(t.key===`Escape`){F===null&&!lo()?as(!1):I===null?ns(null):rs(null);return}let e=!t.ctrlKey&&!t.metaKey&&!t.altKey&&I!==null&&F!==null&&sh.find(([,,e])=>e===t.key.toUpperCase());if(e){is(L===e[0]?`all`:e[0]);return}if(t.key===`Delete`){ds();return}}if(!(t.ctrlKey||t.metaKey)||t.target.matches(`input[type=text], input[type=number]`))return;let r=t.key.toLowerCase(),i=v&&e.project.hair.style===`imported`?tt():null;if(r===`a`)t.preventDefault(),i?(ot=new Set(i.pieces.keys()),Z(),q()):uc();else{if(r===`z`&&!t.shiftKey)e.undo();else if(r===`y`||r===`z`&&t.shiftKey)e.redo();else return;t.preventDefault(),Y()}}),X(),Z(),ic(),function(e,t,n){if(typeof BroadcastChannel>`u`)return;let r=new BroadcastChannel(cu),i=()=>{let t=e();t&&r.postMessage(t)};r.onmessage=({data:e})=>{if(e===`ask`)i();else if(Number.isInteger(e?.port)&&typeof e.token==`string`){try{sessionStorage.setItem(cu,`${e.port}.${e.token}`)}catch{}n({port:e.port,token:e.token})}},t?i():e()||r.postMessage(`ask`)}(()=>or,tr,e=>{or=e,sr=`blender`,W.textContent=Q(`connected`),a===`atlas`&&Z()}),or&&tr?(W.textContent=`${Q(`fromBlender`)}…`,td(or).then(async t=>{t?(await tc(t),du(e.project.imported?.key,!0)):(W.textContent=Q(`connected`),a=`atlas`,X()),Z()}).catch(e=>{W.textContent=`${Q(`openFailed`)}: ${e.message}`})):e.project.imported&&ud().then(async t=>{if(!t)return;let n=ci(t);le.set(n.key,n),e.project.hair.style===`imported`&&await ac(),v&&(Z(),q(),_?.fit())})}var rg=()=>Math.floor(Math.random()*(i.seed.max+1)),ig=(e,...t)=>$(`details`,{open:!0},$(`summary`,{},...[e].flat()),...t);try{ng()}catch(e){rh.replaceChildren($(`p`,{className:`fatal`},e.message))}export{al as n,p as r,$ as t};
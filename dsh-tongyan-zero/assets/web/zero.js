window.WhaleZero=(()=>{
// Coordinates in master pixels. Columns: x, top lash, lash root, lower rim, closed curve.
// Cubic Hermite interpolation of independent eyelid rails. Both corners are pinned.
const eyes=[
[[396,417,425,425,424],[403,413,426,429,426],[410,409,424,436,429],[420,408,420,441,432],[435,405,415,444,435],[448,404,413,443,435],[460,404,413,440,433],[470,405,414,436,429],[479,411,417,427,424],[486,417,419,419,419]],
[[551,412,412,412,412],[557,399,407,414,410],[565,391,400,416,411],[577,383,391,417,410],[590,378,386,416,407],[604,373,383,411,401],[614,371,382,403,395],[620,370,383,394,390],[627,369,381,384,383],[633,374,378,378,378]]
];
function rails(a,x){
 let i=0;while(i<a.length-2&&x>a[i+1][0])i++;
 const p=a[i],q=a[i+1],l=a[Math.max(0,i-1)],r=a[Math.min(a.length-1,i+2)];
 let w=q[0]-p[0],t=(x-p[0])/w;
 return [1,2,3,4].map(k=>p[k]+(q[k]-p[k])*t*t*(3-2*t)+w*t*(1-t)*((1-t)*(q[k]-l[k])/(q[0]-l[0])-t*(r[k]-p[k])/(r[0]-p[0])))
}
const clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>(t=clamp(t),t*t*(3-2*t)),mix=(a,b,t)=>a+(b-a)*t;
function makeBlink(img){
 const scale=3,canvas=document.createElement('canvas');canvas.width=300*scale;canvas.height=108*scale;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 g.scale(scale,scale);g.translate(-370,-350);g.drawImage(img,0,0);
 const raw=g.getImageData(0,0,canvas.width,canvas.height),base=raw.data;
 const out=g.createImageData(raw.width,raw.height);
 // Keep the foreground fringe unmodified, even where it crosses the lashes.
 g.clearRect(370,350,300,108);
 g.fill(new Path2D('M445 360 Q436 397 416 423 Q431 408 451 364Z M475 360 Q492 408 473 434 Q494 415 493 360Z M596 350 L597 390 L600 350Z M614 350 L619 381 L619 350Z M515 350 L565 350 Q559 399 545 413 L510 415Z'));
 const hair=g.getImageData(0,0,raw.width,raw.height).data;
 const layers=eyes.map((a,index)=>{
 let cols=[];
 for(let i=0;i<raw.width;i++){
 let x=370+(i+.5)/scale;
 if(x<a[0][0]||x>a.at(-1)[0])continue;
 let [top,root,bottom,closed]=rails(a,x);
 const edge=ease(Math.min(x-a[0][0],a.at(-1)[0]-x)/8);
 const start=Math.floor((Math.max(350,top-11)-350)*scale),end=Math.ceil((bottom+10-350)*scale);
 const stride=4*raw.width,offset=i*4;
 // Independent columns of original lash, eye aperture and lower lash texture.
 function cut(lo,hi){
 let first=Math.floor((lo-350)*scale)-2,n=Math.ceil((hi-lo)*scale)+7;
 let data=new Uint8ClampedArray(n*3);
 for(let j=0;j<n;j++)for(let k=0;k<3;k++)data[3*j+k]=base[offset+stride*(first+j)+k];
 return (y,k)=>{let v=Math.max(0,Math.min(n-1.01,(y-350)*scale-.5-first)),j=v|0;return mix(data[j*3+k],data[j*3+k+3],v-j)};
 }
 const tint=[0,1,2].map(k=>{
 let a=0,b=0;
 for(let z=0;z<6;z++){
 const ix=Math.round(((index?581:447)+.38*(x-(index?581:447))-370)*scale);
 const row=Math.round(((index?422:450)+z*.55-(index?.22:.05)*(x-(index?581:447))-350)*scale);
 const k0=row*stride+ix*4;
 if(base[k0]>204&&base[k0]>base[k0+2]+5){a+=base[k0+k];b++}
 }
 return b?a/b:[241,218,218][k]
 });
 const upper=cut(top-11,root+1),globe=cut(root-1,bottom+1),lower=cut(bottom-3,bottom+8);
 cols.push({tint,top,root,bottom,closed,edge,start,end,stride,offset,upper,globe,lower,x})
 }
 return cols
 });
 function frame(close){
 if(close<=0){g.putImageData(raw,0,0);return}
 for(let e=0;e<2;e++){
 let u=ease(close),d=u*(.72+.28*u);
 for(const c of layers[e]){
 const {top,root,bottom,closed,edge,start,end,stride,offset,upper,globe,lower,x}=c;
 const thickness=root-top,mid=(top+root)/2;
 const center=mix(mid,closed,u),th=thickness*(1-.54*u),low=mix(bottom,closed,d);
 const rim=center+th/2,cap=center-th/2;
 for(let j=start;j<end;j++){
 let y=350+(j+.5)/scale,p=offset+stride*j;
 let alpha=edge*(1-hair[p+3]/255)*ease((y-top+10)/6)*ease((bottom+10-y)/10);
 let blue=base[p+2]-base[p];
 if(y<top+1)alpha*=1-ease((blue-32)/28);
 if(!alpha)continue;
 let lidY=mid+(y-center)*thickness/th;
 let lash=ease((y-cap+1.3)/1.6)*(1-ease((y-rim+.55)/1.1));
 let aperture=ease((y-rim+.9)/1.4)*(1-ease((y-low+2)/2))*ease((low-rim+.8)/2);
 let lowerWeight=ease((y-low+2)/1.8)*ease((low+6-y)/4)*(1-u);
 let dusk=Math.exp(-Math.pow((y-cap+1)/5,2))*edge;
 let crease=Math.exp(-Math.pow((y-(top-5+u*8))/1.05,2))*(1-.83*u);
 for(let k=0;k<3;k++){
 let skin=mix([240,215,216][k],c.tint[k],ease((y-top+4)/(bottom-top+6)))-[7,20,19][k]*dusk-[22,38,35][k]*crease;
 let color=mix(skin,globe(y,k),aperture);
 color=mix(color,lower(y-low+bottom,k),lowerWeight);
 color=mix(color,Math.min(upper(lidY,k),[129,92,100][k]),lash);
 let tip=e?ease((574-x)/17):ease((x-463)/15);
 let end=e?ease((x-597)/24):ease((428-x)/23);
 let ink=[61,43,58][k];
 let dark=mix(ink,Math.min(ink+22,upper(lidY,k)),.45);
 let line=ease((th*.32+.96-Math.abs(y-center))/1.6)*(1-tip*.95);
 color=mix(color,mix(skin,dark,line),ease((u-.62)/.38)*.93);
 let flick=Math.abs(y-center-1.25-end*1.8);
 color=mix(color,ink,ease((1.25-flick)/1.2)*end*ease(u)*.74);
 const f=e?x-605:420-x;
 if(f>0&&f<16){let z=(f%6)/6;
 color=mix(color,ink,ease(1-Math.abs(y-center-1.3-3*z))*u*(1-z)*.8)}
 out.data[p+k]=mix(base[p+k],color,alpha*ease(u/.20));
 }
 }
 }}
 g.putImageData(out,0,0)
 }
 out.data.set(base);
 return {canvas,frame}
}
function blinkAt(ms){
 // 92ms down, 34ms contact, 176ms recovery.
 if(ms<0||ms>=302)return 0;
 if(ms<92)return ms/92;
 if(ms<126)return 1;
 let t=(ms-126)/176;
 return 1-t*(1.44-.44*t)
}


// Split along the jaw. Extend the back hair and neck only under the moving head.
function splitHead(bg,surface){
 const head=surface(1024,1082),src=bg.getImageData(0,0,1024,620),p=src.data,fg=head.createImageData(1024,620),f=fg.data;
 const seam=[[0,421],[292,433],[310,437],[367,430],[391,424],[417,469],[430,481],[442,494],[452,504],[460,510],[470,516],[479,520],[500,528],[520,534],[536,538],[542,539],[546,538],[556,531],[567,523],[579,512],[592,501],[603,488],[611,477],[618,459],[630,411],[715,377],[1024,357]];
 let index=0;
 for(let x=0;x<1024;x++){
 while(x>seam[index+1][0])index++;
 let [xa,ya]=seam[index],[xb,yb]=seam[index+1];
 const jaw=Math.ceil(mix(ya,yb,(x-xa)/(xb-xa)))+1;
 const face=ease(Math.min((x-385)/37,(660-x)/40)),fade=1+(1-face)*135;
 const floor=Math.floor(jaw+fade);
 for(let y=0;y<=floor;y++){
 let o=4*(y*1024+x),m=ease((floor-y)/fade);
 f.set(p.subarray(o,o+4),o);f[o+3]*=m;
 if(m<.999){if(p[o+3]<242)p[o+3]*=(1-m)/(1-m*p[o+3]/255);continue}
 if(y<jaw-46&&!(x>=452&&x<=592&&y>=423)||x<313||x>684){p.fill(0,o,o+4);continue}
 if(x<434||x>612){p.set([66,79,140,254],o);continue}
 // Continue the neck behind the angle of the jaw, including the grazing light.
 if(x>=451&&x<=593){
 const edge=Math.min(x-475+Math.min(12,(518-y)*.34),575-x+Math.min(8,(514-y)*.14));
 const light=ease((x+y-1100)/9);
 const depth=clamp((y-508)/35);
 const hair=[60,70,120],line=[77,49,75],skin=[195+11*depth+30*light,154+12*depth+32*light,168+7*depth+26*light];
 for(let c=0;c<3;c++)p[o+c]=mix(mix(hair[c],line[c],ease((edge+1.9)/1.8)),skin[c],ease((edge+.2)/1.85));
 // Match the original neck shadow exactly where the hidden paint meets it.
 const join=ease((y-jaw+17)/17)*ease((x-477)/7)*ease((575-x)/6);
 for(let c=0;c<3;c++){
 const sample=p[4*((jaw+3)*1024+x)+c];
 p[o+c]=mix(p[o+c],sample,join)
 }
 p[o+3]=255;
 }else p.set([65,77,134,254],o);
 if(x>438&&x<609&&p[o+3]<224)p[o+3]=252;
 }
 }
 bg.putImageData(src,0,0);head.putImageData(fg,0,0);
 const neck=surface(168,134);
 neck.drawImage(bg.canvas,-441,-423);
 const soft=neck.createLinearGradient(0,0,168,0);
 for(const [at,color] of [[0,'transparent'],[.13,'black'],[.87,'black'],[1,'transparent']])soft.addColorStop(at,color);
 neck.globalCompositeOperation='destination-in';neck.fillStyle=soft;neck.fillRect(0,0,168,134);
 return {base:bg.canvas,head:head.canvas,neck:neck.canvas}
}

// Master coordinates. The last two values are the breadth of the root fade and swing in degrees.
const cutList=[
 ['呆毛',380,0,210,130,437,86,35,11.5,'M392 0H581V80L516 70L462 76L429 116L393 104Z'],
 ['左鳍耳',175,297,165,207,312,406,54,7.2,'M200 470Q248 431 308 308L325 339L324 445Q296 472 264 479Q232 485 200 473Z'],
 ['右鳍耳',667,251,160,175,698,349,45,-7.3,'M680 254Q738 343 808 384L807 389Q745 424 689 399Z'],
 ['左缎带',444,642,110,136,526,678,23,6.2,'M492 689L538 651L520 766L491 748L462 746Z'],
 ['右缎带',540,640,120,146,575,675,23,-6.2,'M552 651L611 690L644 740L619 743L593 768Z'],
 ['左鬓发',337,552,151,372,434,621,65,1.95,'M411 578L450 567L486 638L463 683L454 731L423 747L416 775L470 819L451 899L404 912L355 915L390 882L393 838L349 813L353 773L369 745L361 697L404 659Z'],
 ['右鬓发',590,512,132,380,632,581,62,-2.05,'M606 548L650 523L651 609L664 644L711 684L707 723L720 776L702 795L681 812L672 843L702 851L691 882L647 879L616 842L637 801L666 767L661 727L630 703L618 655L593 618Z'],
 ['刘海',442,200,137,259,512,271,62,1.92,'M451 225L554 218L567 305L565 359L553 410L532 432L497 446L476 440L481 419L477 361L459 297Z'],
 ['左袖',181,601,200,481,296,712,94,1.0,'M304 607Q288 625 267 686Q167 790 265 855L254 993L223 1082H329L341 998L354 858L376 851L340 701Z'],
 ['右袖',656,605,173,477,743,706,94,-1.0,'M743 638Q772 685 795 735Q832 806 765 860L765 1000L792 1082H676L680 1000L672 896L705 850L723 750Z'],
 ['左侧长发',0,495,246,587,170,639,118,1.92,'M0 512H236L209 718L203 819L248 956L208 1082H0Z'],
 ['右侧长发',804,482,220,600,849,639,118,-1.92,'M818 500H1024V1082H896L851 980L835 866L852 800Z']
];
function separate(img){
 const surface=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})};
 const bg=surface(1024,1082);bg.drawImage(img,0,0);
 const layers=cutList.map(([name,x,y,w,h,u,v,range,max,path],i)=>{
 const plate=surface(w,h);plate.translate(-x,-y);plate.fill(new Path2D(path));
 const inside=plate.getImageData(0,0,w,h).data,original=bg.getImageData(x,y,w,h),p=original.data;
 const ink=plate.createImageData(w,h),front=ink.data,mask=new Uint8Array(w*h),weight=new Float32Array(w*h);
 for(let j=0;j<h;j++)for(let k=0;k<w;k++){
 let n=k+w*j,o=n*4,X=k+x,Y=j+y;
 if(!inside[o+3])continue;
 if(i===1&&Y>=479&&X>=254)continue;
 let blue=p[o+2]-p[o],light=p[o],a=p[o+3];
 let t=i===0?(94-Y)/range:i===1?(u-X)/range:i===2?(X-u)/range:(Y-v)/range;
 if(i===0&&X>506)t=1;
 if(i===5||i===6){
 if(i===5&&X<390)t*=ease((X-354)/36);
 if(i===6&&X>677)t*=ease((710-X)/33);
 if(blue<38||p[o+2]<108)continue;
 if(i===5&&Y>831&&X<404)t*=ease((X-377)/28);
 if(i===6&&Y>803&&X>681)t*=ease((698-X)/18);
 }
 if(i===7&&(blue<11||X<484&&Y>405||X>552&&Y>396||Y>438&&X<480||Y>435&&X>516))continue;
 if(i===3||i===4){if(light>164)continue}
 if(i===8||i===9){if(light>128)continue;t*=ease((Y-v)/180)}
 if(i>=10){
 let depth=ease((Y-806)/87);t*=ease((i===10?207+33*depth-k:k-21+17*depth)/103);
 if(Y>958)t*=ease((i===10?241-k:k-4)/93);
 }
 if(t<=0)continue;
 mask[n]=1;weight[n]=ease(t);
 }
 // Retain the thin original edge pixels. Expand the selection on light cloth only.
 let expanded=mask.slice();
 if(i>=3&&i<=9)for(let loop=0;loop<2;loop++){const previous=expanded.slice();for(let n=w+1;n<mask.length-w-1;n++){
 if(!previous[n])continue;
 for(let d of [-1,1,w,-w])if(!previous[n+d]){
 expanded[n+d]=1;weight[n+d]=Math.max(weight[n+d],weight[n])
 }}
 } // Extend the neighboring surface underneath the ink. Blend from each successive
 // boundary ring, without crossing to the opposite side of the strand at its edge.
 let fill=p.slice(),ring=new Uint8Array(mask.length),next=[];
 const dirs=[-1,1,w,-w];
 for(let n=0;n<mask.length;n++){
 if(!expanded[n])continue;
 let o=n*4,z=weight[n],X=x+n%w,Y=y+(n/w|0);
 front.set(p.subarray(o,o+4),o);front[o+3]*=z;
 if(p[o+3]>206 && i>0 && i<10){p[o+3]=255;front[o+3]=255*z}
 if(z<.999){
 if(p[o+3]<213)p[o+3]*=(1-z)/(1-z*p[o+3]/255);
 continue}
 let transparent=i===0||(i===1&&X<255)||(i===2&&X>744)||i>=10;
 if(transparent){p.fill(0,o,o+4);continue}
 ring[n]=1;
 }
 for(let n=0;n<ring.length;n++)if(ring[n]&&dirs.some(d=>ring[n+d]===0))next.push(n);
 for(let step=0;step<22&&next.length;step++){
 const todo=next;next=[];
 for(let n of todo){
 let o=n*4,count=0,rgba=[0,0,0,0];
 for(let d of dirs)if(ring[n+d]===0){let q=(n+d)*4;count++;for(let k=0;k<4;k++)rgba[k]+=fill[q+k]}
 for(let k=0;k<4;k++)p[o+k]=rgba[k]/count;
 if(i===1||i===2){let X=x+n%w,Y=y+(n/w|0);if(i===1&&Y>456&&X>268||i===2&&Y>392&&X<722)p.set([74,86,144,253],o);else p.fill(0,o,o+4)}
 if(i===7){let Y=y+(n/w|0),X=x+n%w;if(Y>298){p.set([241,217,218,255],o);if(Y>349&&X<482&&Y<353)p.set([106,94,128,255],o)}}
 if(i===3||i===4||i===5||i===6||i===8||i===9)p[o+3]=255;
 }
 for(let n of todo){ring[n]=0;let o=n*4;fill.set(p.subarray(o,o+4),o)}
 for(let n of todo)for(let d of dirs)if(ring[n+d]===1){ring[n+d]=2;next.push(n+d)}
 }
 if(i===1){
 // Continue the fine outer hair wisp under the raised fin.
 for(let Y=458;Y<479;Y++)for(let X=254;X<268;X++){
 let o=((Y-y)*w+X-x)*4;
 let s=Math.abs(X-(260+.43*(479-Y)));
 if(s<2.5)p.set([78,96,152,Math.round(239*ease((2.5-s)/1.4))],o);
 else if(X<258&&Y>=477)p[o+3]=0;
 }}
 plate.putImageData(ink,0,0);bg.putImageData(original,x,y);
 return {name,x,y,w,h,u,v,max,im:plate.canvas}
 });
 return {...splitHead(bg,surface),layers}
}

function play(cv,img,rig){
 const g=cv.getContext('2d'),{base,head,neck,layers}=rig||separate(img),input=cv.closest('.figure')||cv;
 const blink=makeBlink(head),events=new AbortController(),opt={signal:events.signal,capture:true};
 const ref=cv.cloneNode(),rc=ref.getContext('2d');rc.drawImage(img,48,38);
 const sprites=layers.map(l=>l.im.getContext('2d').getImageData(0,0,l.w,l.h).data);
 const start=performance.now(),clock=()=>(performance.now()-start)/1000;
 let last=0,solo=-1,hold=false,drag=null,suppress=false,stopped=false,tap=-10,next=2.3;
 let aimX=0,aimY=0,lookX=0,lookY=0,until=-1,speak=-10,duration=0,smile=-10;
 let tickTime=0,yaw=0,nod=0,roll=0,vy=0,vn=0,vr=0,breath=0,tilt=-10,level=1;
 const attached=i=>i<=2||i===7;
 function matrix(){
 return new DOMMatrix().translate(521+yaw*6.2,469+nod*6.1-1.5*ease(tickTime/.7)).rotate(roll*3.15).scale(1-.012*yaw*yaw,1-.012*nod*nod).translate(-521,-469)
 }
 const rate=[2.15,1.6,1.65,1.82,1.75,1.32,1.46,1.56,1.47,1.47,1.18,1.28];
 const spring=[133,207,207,160,160,96,96,150,83,83,69,69];
 const strength=[.21,.13,.13,.13,.14,.24,.25,.19,.12,.12,.20,.21];
 for(const l of layers)Object.assign(l,{a:0,velocity:0,hit:-10,boost:0});
 function kick(i,t,amount=1){let l=layers[i];l.hit=t;l.boost=amount}
 function react(i,t){
 kick(i,t);
 if(i===0||i===7){tilt=t;kick(i===0?7:0,t+.045,.68);kick(1,t+.10,.37);kick(2,t+.16,.39);smile=t}
 if(i===1||i===2){kick(i===1?5:6,t+.07,.61);kick(0,t+.085,.4);tap=t+.07}
 if(i===3||i===4)kick(i===3?4:3,t+.055,.52);
 if(i===5||i===6)kick(i===5?10:11,t+.095,.55);
 if(i===8||i===9)kick(i===8?5:6,t+.08,.44);
 if(i>=10)kick(i===10?5:6,t+.04,.70)
 }
 function eyesAt(d,gx,gy){
 // Source the open eye from the uncovered plate, under the foreground fringe.
 if(d>0){blink.frame(d);g.drawImage(blink.canvas,370,350,300,108)}
 let alpha=1-ease(d/.48);
 if(alpha>0&&Math.abs(gx)+Math.abs(gy)>.015){
 g.save();g.globalAlpha=alpha;
 g.clip(new Path2D('M411 424 Q443 410 475 417 Q463 444 438 443 Q420 442 411 424Z M558 405 Q587 383 615 382 Q608 410 579 415 Q562 419 558 405Z'));
 g.drawImage(head,389,360,247,100,389+gx,360+gy,247,100);g.restore()
 }}
 function mouthAt(t){
 let age=t-speak,opening=age<0||age>duration?0:ease(age/.07)*ease((duration-age)/.12)*(.52+.33*Math.sin(age*24)+.15*Math.sin(age*36));
 let s=t-smile,joy=ease(s/.24)*ease((1.75-s)/.54);
 if(opening<.01&&joy<.01)return;
 g.save();g.translate(538,499);g.rotate(-.21);g.globalAlpha=Math.max(ease(opening/.2),joy);
 g.beginPath();g.ellipse(0,0,11,4.1,0,0,Math.PI*2);g.clip();g.rotate(.21);g.drawImage(head,526,486,24,9,-12,-4,24,9);g.restore();
 g.save();g.translate(538,499);g.rotate(-.21);g.globalAlpha=Math.max(ease(opening/.19),joy);
 let w=7+joy*2+opening*1.8;g.beginPath();g.moveTo(-w,-joy*1.7);g.quadraticCurveTo(0,joy*4-opening*3,w,-joy*1.7);
 g.strokeStyle='#aa646c';g.lineWidth=.97;g.stroke();
 if(opening>.01){g.quadraticCurveTo(0,opening*13+joy*4,-w,-joy*1.7);g.fillStyle='#974e5c';g.fill();
 g.clip();g.fillStyle='#ea999f';g.beginPath();g.ellipse(0,opening*6,w*.78,opening*3,0,0,Math.PI*2);g.fill()}
 g.restore()
 }
 function render(d=0,gx=0,gy=0,t=0){
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,1120,1120);
 if(hold||(!rig&&!d&&!gx&&!gy&&t===0&&layers.every(l=>l.a===0))){g.drawImage(ref,0,0);return}
 g.translate(48,38+breath);g.drawImage(base,0,0);
 function part(i){
 const l=layers[i];g.save();g.translate(l.u,l.v);g.rotate(l.max*l.a*Math.PI/180);g.drawImage(l.im,l.x-l.u,l.y-l.v);g.restore()
 }
 for(const i of [11,10,9,8,4,3,6,5])part(i);
 // Collar stays at y=557. The top of the neck follows the skull, never the pointer.
 const m=matrix(),join=m.transformPoint({x:521,y:506});
 const neckShift=(521-join.x)*.68/51;
 g.save();g.translate(441,557);g.transform(1,0,neckShift,1,0,0);g.drawImage(neck,0,-134);g.restore();
 g.transform(m.a,m.b,m.c,m.d,m.e,m.f);
 g.drawImage(head,0,0);
 eyesAt(d,gx,gy);mouthAt(t);
 for(const i of [2,1,7,0])part(i);
 }
 function draw(t,force){
 tickTime=t;const dt=Math.max(0,Math.min(.06,t-last));last=t;
 if(t>=next){if(t-tap>.6)tap=t;next=t+3.86+.92*Math.sin(2.41*t)}
 let d=force??blinkAt((t-tap)*1000);
 let gaze=t<until,acc=1-Math.exp(-dt*12);
 lookX+=((gaze?aimX:.41*Math.sin(t*.99))-lookX)*acc;
 lookY+=((gaze?aimY:.19*Math.sin(t*1.6))-lookY)*acc;
 const guided=solo===-1||solo===13,held=drag&&(drag.i===13||drag.i===7||drag.i===0);
 let tx=held?drag.mx:gaze?aimX/3.3:.13*Math.sin(.84*t)+.09*Math.sin(1.39*t+.7);
 let ty=held?drag.my:gaze?aimY/1.9:.15*Math.sin(1.48*t);
 let ageTilt=t-tilt;
 if(ageTilt>0&&ageTilt<1.3&&!held)ty+=.94*Math.sin(ageTilt*7.1)*Math.exp(-ageTilt*2.7);
 if(solo===13&&!held){tx=.84*Math.sin(1.85*t);ty=.85*Math.sin(2.62*t)}
 const target=held?tx:tx*.68+.11*Math.sin(t*1.17);
 breath=guided?1.32*Math.sin(t*1.44):0;
 for(let j=0;j<5;j++){
 let h=dt/5;
 vy+=((Math.max(-1,Math.min(1,tx))-yaw)*87-16*vy)*h;
 vn+=((Math.max(-1,Math.min(1,ty))-nod)*95-16*vn)*h;
 vr+=((target-roll)*60-12*vr)*h;
 yaw+=h*vy;nod+=h*vn;roll+=h*vr
 }
 let load=Math.hypot(yaw,nod);if(load>1.12){yaw*=1.12/load;nod*=1.12/load}
 if(!guided)yaw=nod=roll=vy=vn=vr=0;
 for(let i=0;i<layers.length;i++){
 let l=layers[i],age=t-l.hit;
 if(solo!==-1&&i!==solo){l.a=l.velocity=0;continue}
 let goal=strength[i]*(.71*Math.sin(rate[i]*t+i*.74)+.29*Math.sin(t*.91+i*.45));
 if(i===1||i===2)goal+=.28*Math.pow(Math.max(0,Math.sin(t*1.04+i*.27)),16);
 if(i===8||i===9)goal=.135*Math.sin(t*1.43);
 if(i===5||i===6)goal+=.12*layers[i+5].a;
 if(i===7)goal+=.17*layers[0].a;
 if(age>=0&&age<1.45)goal+=l.boost*2.15*Math.sin(age*8.7)*Math.exp(-age*3.6);
 if(i===0)goal-=.042*vr+.04*vy+.17*roll;
 if(i===7)goal+=.08*vy+.12*roll;
 if(i===1||i===2)goal+=.064*vn+(i===1?1:-1)*.105*vr;
 if(i===5||i===6||i===10||i===11)goal+=Math.sign(l.max)*(.095*vy+.064*vr-.21*yaw);
 if(i===3||i===4)goal+=.051*vn;
 if(drag?.i===i&&suppress)goal=drag.angle;
 goal*=level;
 goal=Math.max(-.94,Math.min(.94,goal));
 let k=spring[i],damp=Math.sqrt(k)*(drag?.i===i?1.77:1.27);
 for(let j=0;j<6;j++){l.velocity+=((goal-l.a)*k-l.velocity*damp)*dt/6;l.a=Math.max(-1,Math.min(1,l.a+l.velocity*dt/6))}
 }
 render(solo<0||solo===12?d:0,solo<0||solo===12?lookX:0,solo<0||solo===12?lookY:0,t)
 }
 function xy(e){let r=cv.getBoundingClientRect();return [(e.clientX-r.left)*1120/r.width-48,(e.clientY-r.top)*1120/r.height-38]}
 function hit(x,y){
 for(let i=0;i<layers.length;i++){
 let point=attached(i)?matrix().inverse().transformPoint({x,y:y-breath}):{x,y:y-breath};
 let {x:a,y:b,w,h,u,v,max}=layers[i],angle=-max*layers[i].a*Math.PI/180;
 let xx=Math.floor(u+(point.x-u)*Math.cos(angle)-(point.y-v)*Math.sin(angle)-a),yy=Math.floor(v+(point.x-u)*Math.sin(angle)+(point.y-v)*Math.cos(angle)-b);
 if(xx>=0&&xx<w&&yy>=0&&yy<h&&sprites[i][4*(xx+w*yy)+3]>29)return i}
 if(y>577&&y<1068&&x>35&&x<983&&(x<224||x>810))return x<500?10:11;
 if(y<342&&y>105&&x>307&&x<681)return 13;
 if(y>=330&&y<527&&x>360&&x<660)return 13;
 if(y>614&&y<697&&x>463&&x<630)return x<545?3:4;
 if(y>622&&y<800&&(x>236&&x<307||x>726&&x<783))return x<500?8:9;
 return -1
 }
 function aim(x,y,t){aimX=2.65*Math.tanh((x-505)/200);aimY=1.18*Math.tanh((y-415)/190);until=t+1.35}
 input.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||hold)return;
 let [x,y]=xy(e),i=hit(x,y),t=clock();suppress=false;
 drag={i,x,y,id:e.pointerId,angle:0,mx:yaw,my:nod,ox:yaw,oy:nod};e.target.setPointerCapture(e.pointerId);
 if(i===13){if(y<320)react(0,t);else{tap=t;smile=t;if(y>474){speak=t;duration=.66}}}
 else if(i>=0)react(i,t);
 else if(x>364&&x<655&&y>323&&y<534){tap=t;smile=t;if(y>474){speak=t;duration=.66}}
 },opt);
 input.addEventListener('pointermove',e=>{
 if(!e.isPrimary||hold)return;
 let [x,y]=xy(e);aim(x,y,clock());
 if(!drag||drag.id!==e.pointerId)return;
 let {i}=drag,dx=x-drag.x,dy=y-drag.y;
 if(Math.hypot(dx,dy)>9)suppress=true;
 if(i===13||i===7||i===0){
 drag.mx=Math.tanh(drag.ox+dx/72);drag.my=Math.tanh(drag.oy+dy/66);if(i===13)return}
 if(i<0)return;
 let l=layers[i];drag.angle=Math.tanh((i===1||i===2?-dy:Math.sign(l.max)*(i===0?dx:-dx))/38)
 },opt);
 for(let name of ['pointerup','pointercancel','lostpointercapture'])input.addEventListener(name,e=>{if(e.pointerId===drag?.id){if([0,7,13].includes(drag.i))until=0;drag=null}},opt);
 input.addEventListener('click',e=>{if(suppress&&e.detail){suppress=false;e.stopImmediatePropagation()}},opt);
 function act(n,length){let t=clock();if(n==='talk'){speak=t;duration=Math.max(.25,Math.min(7,length||1))}if(n==='pet'){smile=t;tap=t;react(0,t)}}
 function loop(){if(stopped||!cv.isConnected)return;if(!document.hidden&&!hold)draw(clock());requestAnimationFrame(loop)}
 render();if(!window.manual)loop();
 return {layers,base,head,neck,draw,hit,act,react,setLevel(v){level=v},pose(f,d=0){yaw=roll=nod=f;layers.forEach(l=>l.a=f);render(d)},select(i){solo=i;hold=i===-2;layers.forEach(l=>{l.a=l.velocity=0;l.hit=-10});if(hold)render();else if(i===12)tap=clock();else if(i>=0&&i<12)kick(i,clock())},stop(){stopped=true;events.abort()}}
}

let clear,active;
return {mount(host,img){clear?.();if(!img)return;
let cv=document.createElement('canvas'),p,done=false;cv.width=cv.height=1120;cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';img.after(cv);
clear=()=>{active=null;done=true;p?.stop();cv.remove();img.style.visibility=''};
img.decode().then(()=>{if(!done){active=p=play(cv,img);img.style.visibility='hidden'}}).catch(()=>cv.remove())},act(n,d){active?.act(n,d)}}
})();

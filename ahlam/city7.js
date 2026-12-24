/* مدينة البلوكات: تحميل، رسم، وتصادم.
   الماب الأصلي: "Minecraft City Map" by JoepHc (sketchfab.com/joepio2005), CC BY 4.0. أعيد بناؤه وإضاءته للعبة. */
const makeCity=(gl,prog,WARP,FOG)=>{
const VS=`layout(location=0)in vec4 p;layout(location=1)in vec2 uv;layout(location=2)in float lay;uniform mat4 VP,LVP;uniform vec3 O,dim;${WARP}
out vec3 vW,vN,vP;out vec2 vU;out vec4 vS;flat out float vK,vM;
const vec3 NN[7]=vec3[7](vec3(1,0,0),vec3(-1,0,0),vec3(0,1,0),vec3(0,-1,0),vec3(0,0,1),vec3(0,0,-1),vec3(0,1,0));
void main(){int c=int(p.w+.5),d=c&15;vM=float(c>>4);vK=lay;vN=NN[d];vec3 g=p.xyz*.01,w=g-O;vP=(g+(d==6?vec3(0):vN*.5))/dim;vU=uv/256.;vW=w;vS=LVP*vec4(w+vN*.06,1.);gl_Position=VP*vec4(warp(w),1.);}`;
const FS=`in vec3 vW,vN,vP;in vec2 vU;in vec4 vS;flat in float vK,vM;uniform vec3 eye,topC;uniform float T,night,cut;uniform mediump sampler2DArray tx;uniform mediump sampler3D vol;uniform sampler2DShadow sh;${FOG}out vec4 o;
vec3 skyc(vec3 d){return mix(fogC,topC,pow(smoothstep(0.,.75,max(d.y,0.)),.7));}
void main(){vec2 q=vU*16.,s0=floor(q+.5),fw=max(fwidth(q),1e-4);q=s0+clamp((q-s0)/fw,-.5,.5);vec4 t=textureGrad(tx,vec3(q/16.,vK),dFdx(vU),dFdy(vU));if(cut>.5&&t.a<.42)discard;
vec3 N=vN,V=normalize(eye-vW),c=t.rgb,l=texture(vol,vP).rgb;int m=int(vM+.5);float dist=distance(vW,eye);
if(m==2&&N.y>.5){vec2 a=vW.xz;N=normalize(vec3(sin(a.x*1.7+T*1.3)+sin(a.y*2.9-T*1.7+a.x),22.,cos(a.y*1.9+T*1.1)+sin(a.x*3.1+T*1.9-a.y)));c=vec3(.03,.16,.24)+c*.12;}
float nl=max(dot(N,sunD),0.),s=l.g;
if(nl>0.){vec3 h=vS.xyz/vS.w*.5+.5;if(h.x>0.&&h.x<1.&&h.y>0.&&h.y<1.&&h.z<1.){float b=.0012,e=.00055;float r=(texture(sh,vec3(h.xy+vec2(e,e),h.z-b))+texture(sh,vec3(h.xy+vec2(-e,e),h.z-b))+texture(sh,vec3(h.xy+vec2(e,-e),h.z-b))+texture(sh,vec3(h.xy-vec2(e,e),h.z-b)))*.25;vec2 g=abs(h.xy-.5)*2.;s=mix(r,s,smoothstep(.8,.98,max(g.x,g.y)));}}
float side=1.-.12*abs(N.x);
vec3 L=ambC*(l.r*l.r*.55+l.r*.75+.05)*mix(vec3(.72,.62,.64),vec3(1.05,1.05,1.15),N.y*.5+.5)*side+sunC*nl*s+sunC*vec3(1.,.82,.66)*.1*l.g*(1.-nl)+vec3(1.,.62,.3)*l.b*(1.1+night*1.6)+vec3(.05,.045,.05);
c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.18),0.);vec3 r=c*L;float f=pow(1.-max(dot(N,V),0.),5.),a=1.;vec3 H=normalize(V+sunD);
if(m==3)r=mix(r,c*(2.1+night),.75);
else if(m==2){float F=.05+.95*f;vec3 R=reflect(-V,N);r=mix(r,skyc(R)*(l.r*.8+.2),F)+sunC*pow(max(dot(N,H),0.),260.)*3.*s;a=.8+.2*F;}
else if(m==1){float F=.08+.9*f;r=mix(r,skyc(reflect(-V,N))*l.r,F)+sunC*pow(max(dot(N,H),0.),120.)*2.*s;a=clamp(t.a*.75+F,0.,1.);}
else r+=sunC*pow(max(dot(N,H),0.),24.)*.05*s+fogC*f*.1*l.r;
r=mix(hs(r),fogC,1.-exp(-dist*dist*fogK*fogK));o=vec4(tone(r),a);}`;
const P=prog(VS,FS),Q=prog(`layout(location=0)in vec4 p;layout(location=1)in vec2 uv;layout(location=2)in float lay;uniform mat4 LVP;uniform vec3 O;out vec2 vU;flat out float vK;void main(){vU=uv/256.;vK=lay;gl_Position=LVP*vec4(p.xyz*.01-O,1.);}`,
`in vec2 vU;flat in float vK;uniform mediump sampler2DArray tx;uniform float cut;out vec4 o;void main(){if(cut>.5&&texture(tx,vec3(vU,vK)).a<.42)discard;o=vec4(1);}`);
const C={ready:false,far:999,inr:46,O:[141,38,131],parts:[],P};let H,SK,X,Y,Z,TX,VT;
C.load=async(url,step)=>{
 const r=await fetch(url);if(!r.ok)throw Error('city '+r.status);
 const rd=r.body.getReader(),bits=[];let got=0;for(;;){const{done,value}=await rd.read();if(done)break;bits.push(value);got+=value.length;step(Math.min(got/3608275,1))}
 const J=JSON.parse(await new Blob(bits).text());bits.length=0;
 const z=(s=>{const t=atob(s),n=t.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=t.charCodeAt(i);return u})(J.b64);J.b64='';
 const raw=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 [X,Y,Z]=J.dim;const n=J.verts;let o=0;
 /* الرؤوس: كل عمود محفوظ كفروقات */
 const v=new Int16Array(n*8);for(let c=0;c<7;c++){const a=new Int16Array(raw,o,n);let s=0;for(let i=0;i<n;i++){s=(s+a[i])<<16>>16;v[i*8+c]=s}o+=n*2}
 const tiles=new Uint8Array(raw,o,J.parts[1]);o+=J.parts[1];const N=X*Y*Z,pl=new Uint8Array(raw,o,N*3);o+=N*3;H=new Uint8Array(raw.slice(o,o+N));SK=pl.slice(0,N);
 const vb=gl.createBuffer(),ib=gl.createBuffer(),ix=new Uint16Array(16000*6);for(let i=0;i<16000;i++)ix.set([0,1,2,0,2,3].map(k=>i*4+k),i*6);
 gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,ix,gl.STATIC_DRAW);
 for(const[cx,cz,g,q0,qn,y0,y1]of J.chunks)for(let k=0;k<qn;k+=16000){const va=gl.createVertexArray(),b=(q0+k)*64;gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.SHORT,false,16,b);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.SHORT,false,16,b+8);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,1,gl.SHORT,false,16,b+12);
  C.parts.push({va,g,n:Math.min(16000,qn-k)*6,x:cx*32+16-C.O[0],z:cz*32+16-C.O[2],y0:y0-C.O[1],y1:y1-C.O[1],d:0})}
 gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE1);TX=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,TX);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.SRGB8_ALPHA8,16,16,J.layers,0,gl.RGBA,gl.UNSIGNED_BYTE,tiles);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D_ARRAY,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
 const li=new Uint8Array(N*3);for(let i=0;i<N;i++){li[i*3]=pl[i];li[i*3+1]=pl[N+i];li[i*3+2]=pl[2*N+i]}
 gl.activeTexture(gl.TEXTURE2);VT=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,VT);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGB8,X,Y,Z,0,gl.RGB,gl.UNSIGNED_BYTE,li);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_3D,a,b);
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);C.dim=J.dim;C.vt=VT;gl.activeTexture(gl.TEXTURE0);C.ready=true};
/* التصادم */
const at=(x,y,z)=>x<0||z<0||x>=X||z>=Z||y>=Y?0:y<0?16:H[(z*Y+y)*X+x];
C.hit=(x,y,z)=>{x+=C.O[0];y+=C.O[1];z+=C.O[2];const j=Math.floor(y);return at(Math.floor(x),j,Math.floor(z))>(y-j)*16};
C.solid=(x,y,z)=>at(Math.floor(x+C.O[0]),Math.floor(y+C.O[1]),Math.floor(z+C.O[2]))==16;
C.sky=(x,y,z)=>{x=Math.floor(x+C.O[0]);y=Math.floor(y+C.O[1]);z=Math.floor(z+C.O[2]);return x<0||z<0||x>=X||z>=Z||y>=Y||y<0?0:SK[(z*Y+y)*X+x]};
C.floor=(x,z,ym,r)=>{const a=Math.floor(x-r+C.O[0]),b=Math.floor(x+r+C.O[0]),c=Math.floor(z-r+C.O[2]),d=Math.floor(z+r+C.O[2]);ym+=C.O[1];let f=-99;for(let k=c;k<=d;k++)for(let i=a;i<=b;i++)for(let j=Math.min(Y-1,Math.floor(ym));j>=-1&&j+1>f;j--){const h=at(i,j,k);if(h&&j+h/16<=ym+.001){f=Math.max(f,j+h/16);break}}return f-C.O[1]};
C.boxes=(x,z,r,y0,y1)=>{const L=[],a=Math.floor(x-r+C.O[0]),b=Math.floor(x+r+C.O[0]),c=Math.floor(z-r+C.O[2]),d=Math.floor(z+r+C.O[2]);for(let j=Math.floor(y0+C.O[1]);j<=Math.floor(y1+C.O[1]);j++)for(let k=c;k<=d;k++)for(let i=a;i<=b;i++){const h=at(i,j,k);if(h)L.push({x0:i-C.O[0],x1:i+1-C.O[0],y0:j-C.O[1],y1:j+h/16-C.O[1],z0:k-C.O[2],z1:k+1-C.O[2]})}return L};
/* الرسم */
const seen=(p,m)=>{for(let k=0;k<5;k++){const a=k>>1,s=k&1?-1:1,A=k==4?m[3]:m[3]+s*m[a],B=k==4?m[7]:m[7]+s*m[4+a],D=k==4?m[11]:m[11]+s*m[8+a],E=k==4?m[15]:m[15]+s*m[12+a];if(A*(p.x+(A>0?17:-17))+B*(B>0?p.y1:p.y0)+D*(p.z+(D>0?17:-17))+E<0)return false}return true};
const bind=(p,L)=>{gl.useProgram(p.p);gl.uniform3fv(p.u.O,C.O);gl.uniformMatrix4fv(p.u.LVP,false,L);gl.uniform1i(p.u.tx,1);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D_ARRAY,TX);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_3D,VT);gl.activeTexture(gl.TEXTURE0)};
const go=p=>{gl.bindVertexArray(p.va);gl.drawElements(gl.TRIANGLES,p.n,gl.UNSIGNED_SHORT,0);C.tris+=p.n/3};
C.shadow=(L,x,z)=>{bind(Q,L);for(const g of[0,1]){gl.uniform1f(Q.u.cut,g);for(const p of C.parts)if(p.g==g&&Math.abs(p.x-x)<58&&Math.abs(p.z-z)<58)go(p)}};
C.draw=(env,VP,L,top,ex,ez,all)=>{C.tris=0;bind(P,L);env(P);gl.uniform3fv(P.u.topC,top);gl.uniform3f(P.u.dim,X,Y,Z);gl.uniform1i(P.u.sh,0);gl.uniform1i(P.u.vol,2);
 C.vis=C.parts.filter(p=>{p.d=Math.hypot(p.x-ex,p.z-ez);return(p.g!=3||p.d<C.inr)&&p.d<C.far+23&&(all||seen(p,VP))}).sort((a,b)=>a.d-b.d);
 gl.enable(gl.CULL_FACE);gl.uniform1f(P.u.cut,0);for(const p of C.vis)if(p.g==0)go(p);gl.disable(gl.CULL_FACE);gl.uniform1f(P.u.cut,1);for(const p of C.vis)if(p.g==1||p.g==3)go(p)};
C.glass=(env,VP,L,top)=>{bind(P,L);env(P);gl.uniform3fv(P.u.topC,top);gl.uniform1f(P.u.cut,0);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(let i=C.vis.length;i--;)if(C.vis[i].g==2)go(C.vis[i]);gl.depthMask(true);gl.disable(gl.BLEND)};
return C};

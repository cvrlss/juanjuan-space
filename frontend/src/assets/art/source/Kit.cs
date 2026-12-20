using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;

struct V {
 public double x,y,z;
 public V(double a,double b,double c){x=a;y=b;z=c;}
 public static V operator +(V a,V b){return new V(a.x+b.x,a.y+b.y,a.z+b.z);}
 public static V operator -(V a,V b){return new V(a.x-b.x,a.y-b.y,a.z-b.z);}
 public static V operator *(V a,double t){return new V(a.x*t,a.y*t,a.z*t);}
 public static V operator *(V a,V b){return new V(a.x*b.x,a.y*b.y,a.z*b.z);}
 public double dot(V b){return x*b.x+y*b.y+z*b.z;}
 public V cross(V b){return new V(y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x);}
 public double len(){return Math.Sqrt(dot(this));}
 public V norm(){return this*(1/Math.Max(1e-14,len()));}
 public V yaw(double a){return new V(x*Math.Cos(a)+z*Math.Sin(a),y,z*Math.Cos(a)-x*Math.Sin(a));}
 public V roll(double a){return new V(x*Math.Cos(a)-y*Math.Sin(a),x*Math.Sin(a)+y*Math.Cos(a),z);}
 public V pitch(double a){return new V(x,y*Math.Cos(a)-z*Math.Sin(a),z*Math.Cos(a)+y*Math.Sin(a));}
}
class Kit {
 const double pi=3.141592653589793;
 static V v(double x,double y,double z){return new V(x,y,z);}
 static V rgb(int c){return v(c>>16&255,c>>8&255,c&255);}
 static V mix(V a,V b,double f){return a+(b-a)*sat(f);}
 static double sat(double f){return f<0?0:f>1?1:f;}
 static double pow(double x,double n){return Math.Sign(x)*Math.Pow(Math.Abs(x),n);}
 static double sq(double x){return x*x;}
 static double smooth(double a,double b,double x){double t=sat((x-a)/(b-a));return t*t*(3-2*t);}
 struct Pt{public V p,n,c,lit;public double fur,gloss;}
 static List<Pt> pv=new List<Pt>();
 static List<int> ids=new List<int>();
 static V Up=v(0,1,0),F=v(0,0,1),X=v(1,0,0),W=v(255,255,255);
 static void grid(int h,int w,Func<double,double,V> shape,Func<V,double,double,V> paint,double fur=0,double gloss=0,bool flip=false){
  int start=pv.Count;
  double eps=.00002;
  for(int i=0;i<=h;i++)for(int j=0;j<=w;j++){
   double a=(double)i/h,b=(double)j/w,aa=Math.Max(.0001,Math.Min(.9999,a)),bb=Math.Max(.0001,Math.Min(.9999,b));
   V p=shape(a,b),du=shape(aa+eps,bb)-shape(aa-eps,bb),dv=shape(aa,bb+eps)-shape(aa,bb-eps);
   V n=(flip?du.cross(dv):dv.cross(du)).norm();
   int k=pv.Count;
   pv.Add(new Pt{p=p,n=n,c=paint(p,a,b),fur=fur,gloss=gloss});
   if(i*j>0){ids.Add(k);ids.Add(k-1);ids.Add(k-w-2);ids.Add(k);ids.Add(k-w-2);ids.Add(k-w-1);}
  }
 }
 static V sphere(double u,double a,double e=1){
  double t=pi*(u-.5),s=2*pi*a;
  return v(pow(Math.Sin(s)*Math.Cos(t),e),pow(Math.Sin(t),e),pow(Math.Cos(s)*Math.Cos(t),e));
 }
 static void blob(V c,V r,V col,double fur=0,double e=1,double rot=0,double gloss=0,Func<V,V> dye=null,int res=44){
  grid(res,res*2,(a,b)=>c+(sphere(a,b,e)*r).roll(rot),(p,a,b)=>dye==null?col:dye(p),fur,gloss);
 }
 static void pipe(Func<double,V> curve,Func<double,double> radius,Func<double,V> dye,double fur=0,double gloss=0,int res=60,V? axis=null){
  grid(res,20,(u,b)=>{
   V dir=(curve(u+.0001)-curve(u-.0001)).norm(),l=dir.cross(axis??F).norm(),r=l.cross(dir);
   return curve(u)+(r*Math.Cos(b*2*pi)+l*Math.Sin(b*2*pi))*radius(u);
  },(p,a,b)=>dye(a),fur,gloss,false);
 }
 static void stroke(Func<double,V> f,double rad,V col,double fur=0,double spec=0,int steps=24){
  pipe(f,u=>rad,u=>col,fur,spec,steps);
  foreach(double a in new double[]{0,1})blob(f(a),v(rad,rad,rad),col,fur,1,0,spec,null,10);
 }
 static V cream=rgb(0xffefd2),orange=rgb(0xffae51),cocoa=rgb(0x442331),rust=rgb(0xd77129),rose=rgb(0xff9480),ink=rgb(0x2e1b30),gold=rgb(0xffc558);
 static V face(double u,double b){
  V a=sphere(u,b,.9);return v(a.x*1.085*(1-a.y*.085),a.y*.858+.457,a.z*.879);
 }
 static V coat(V p,double u,double b){
  double x=Math.Abs(p.x),y=p.y,z=p.z;
  double seam=.004*Math.Sin(37*x+8*y+5*z)+.004*Math.Sin(y*58+5*x-6*z);
  V baseC=mix(orange,rgb(0xffc470),.46+.41*Math.Cos((x+y)*3));
  double peak=.07+.495*Math.Exp(-sq(x/.235))+.18*Math.Exp(-sq((x-.46)/.4));
  if(z<.3)peak-=.36*smooth(.3,-.15,z);
  V col=mix(baseC,cream,smooth(-.02,.02,peak-y+seam));
  double stripe=Math.Min((y>.835?sq(x/.092)+sq((y-1.36)/.515):2),sq((x-.35+.19*(1.28-y))/.087)+sq((y-1.35)/.398));
  if(y>.86)col=mix(col,rust,.89*smooth(1.05,.88,stripe+seam*10));
  if(x>.70){
   double d=Math.Min(sq((y-.56+.24*z)/.058)+sq((z-.02)/.57),sq((y-.34+.21*z)/.053)+sq((z-.09)/.495));
   col=mix(col,rust,.87*smooth(1.1,.85,d+seam*15));
  }
  if(z>.3)col=mix(col,rose,.87*smooth(1.35,.46,sq((x-.605)/.158)+sq((y-.245)/.076)));
  if(z<-.6)col=mix(col,rust,.28*smooth(.006,.001,Math.Abs(p.x)));
  return col;
 }
 static void kitten(){
  grid(126,208,face,coat,.054);
  blob(v(0,-.696,-.09),v(.837,.805,.678),orange,.053,.9,0,0,p=>mix(orange,cream,smooth(.5,.43,Math.Abs(p.x))*smooth(.12,.34,p.z)));
  Func<double,V> tail=t=>v(.57+.84*Math.Sin(t*2.39),-1.24+1.24*t-.16*Math.Sin(t*5.76),-.235-.17*Math.Sin(t*pi));
  Func<double,V> tailTone=t=>t>.88?cream:mix(orange,rust,.85*smooth(.15,.4,Math.Sin(t*26)));
  pipe(tail,t=>.187+.025*t,tailTone,.065,0,110);
  blob(tail(1),v(.214,.214,.214),cream,.066);
  for(int s=-1;s<=1;s+=2){
   int k=s;
   grid(56,96,(t,b)=>{
    double a=t*.5+.5,ang=b*2*pi;double w=Math.Pow(Math.Max(0,1-t),.61)*Math.Pow(1+t*6,.16)*.451;
    double yy=.715+.886*t,xx=.635+.226*t;
    return v(s*xx+w*Math.Sin(ang),yy,.012+w*.61*Math.Cos(ang));
   },(p,t,b)=>{
    double x= Math.Abs(p.x)-(.635+.226*t);
    double border=Math.Abs(x+.026*s)-.257*Math.Pow(sat((.84-t)/.84),.70);
    return mix(orange,rgb(0xff9684),smooth(.025,-.01,border)*smooth(.86,.8,t)*smooth(.04,.11,p.z));
   },.049);
   blob(v(s*.85,1.544,.015),v(.104,.094,.082),orange,.042);
   blob(v(s*.606,-1.236,.435),v(.304,.244,.342),cream,.043,.90,s*.15);
   blob(v(s*.712,-.77,.366),v(.231,.464,.313),orange,.045,1,s*-.26);
   // Eyes, a glint, and round frames.
   blob(v(s*.398,.45,.879),v(.082,.103,.078),rgb(0x321d22),0,.94,0,.67);
   blob(v(s*.398-.022,.49,.951),v(.019,.019,.014),rgb(0xfff9ee),0,1,0,.3,null,16);
   V frame=rgb(0x512f31);
   pipe(t=>v(s*.414+.306*Math.Cos(2*pi*t),.476+.300*Math.Sin(2*pi*t),.991-.098*s*Math.Cos(2*pi*t)),t=>.021,t=>frame,0,.86,110);
   stroke(t=>v(s*(.715+.316*t),.503+.035*t,.881-.539*t),.021,frame,0,.5);
   blob(v(s*.73,.5,.889),v(.038,.032,.026),gold,0,1,0,.73,null,13);
   for(int i=0;i<2;i++)stroke(t=>v(s*(.67+.27*t),.20-.088*i+(.058-.08*i)*t+.015*Math.Sin(t*pi),.737-.116*t),.0106,rgb(0x8e5037),.002);
   stroke(t=>v(s*t*.128,.28-.045*Math.Sin(t*pi)-.002*t,.937-.008*t),.014,cocoa,.004);
  }
  stroke(t=>v((t-.5)*.211,.47+.036*Math.Sin(pi*t),1.088+.009*Math.Sin(pi*t)),.019,rgb(0x593236),0,.7);
  blob(v(0,.336,.944),v(.061,.041,.037),rgb(0x954539),.005,.9,0,.1);
  stroke(t=>v(0,.311-.03*t,.945),.012,cocoa,.002);
  book();
 }

 static void box(V c,V half,double rad,Func<V,V> fn,Func<V,V,V> paint,int steps=26,double gloss=.1,bool inv=false){
  for(int i=0;i<6;i++){
   V norm=(i%3==0?X:i%3==1?Up:F)*(i<3?1:-1);
   V ex=i%3==0?F:X,ey=norm.cross(ex);
   grid(steps,steps,(u,b)=>{
    V raw=(norm+ex*(2*b-1)+ey*(2*u-1))*half,a=half-v(rad,rad,rad);
    V inner=v(Math.Max(-a.x,Math.Min(a.x,raw.x)),Math.Max(-a.y,Math.Min(a.y,raw.y)),Math.Max(-a.z,Math.Min(a.z,raw.z)));
    return fn(c+inner+(raw-inner).norm()*rad);
   },(p,a,b)=>paint(p,norm),0,gloss,inv);
  }
 }
 static V plum=rgb(0x8872eb);
 static void book(){
  foreach(int s in new int[]{1,-1}){
   Func<V,V> bend=p=>v(s*(p.x-.031*p.z),p.y-.892+.163*p.x+.046*Math.Sin(3.7*p.x)-.23*p.z,1.09-.46*p.x+.043*Math.Sin(3.7*p.x)+p.z-.231*p.y);
   V cov=s>0?rgb(0x8361da):rgb(0xa18af6);
   box(v(.396,0,.01),v(.412,.375,.037),.025,bend,(p,n)=>cov,44,.24,s<0);
   box(v(.417,0,-.048),v(.382,.379,.053),.025,bend,(p,n)=>mix(cream,rgb(0xe5b589),.55*sq(Math.Sin(p.z*151+p.y*31))),34,.1,s<0);
   box(v(.391,0,-.104),v(.418,.389,.017),.014,bend,(p,n)=>cov,30,.1,s<0);
   stroke(t=>bend(v(.05,.351*(2*t-1),.048)),.006,rgb(0x684cbc));
   blob(v(s*.793,-.663,.807),v(.161,.178,.20),cream,.036,.93,-s*.21);
   if(s==1){
    for(int i=0;i<4;i++){
     double theta=i*pi/2;
     grid(8,22,(t,b)=>bend(v(.378,.005,.052)+v(.101*t*sq(1-b),.112*t*sq(b),0).roll(theta)),(p,t,b)=>rgb(0xffdf96),0,.2,true);
    }
   }else{
    box(v(.571,.26,.057),v(.041,.126,.012),.009,bend,(p,n)=>gold,16,.14,true);
   }
  }
  stroke(t=>v(0,t*.739-1.261,1.103-.23*(t*.74-.37)),.044,rgb(0x7254c6));
 }
 static Pt[] pts;static int[] idx;
 struct P2 {public float x,y,z;}
 static P2 project(V p,V l,V u,V dir,double ofs,double scale){
  return new P2{x=(float)(ofs+scale*l.dot(p)),y=(float)(ofs-scale*u.dot(p)),z=(float)(scale*dir.dot(p))};
 }
 static P2[] vertices(V dir,V right,V up,int S,double scale){
  P2[] r=new P2[pts.Length];
  for(int i=0;i<pts.Length;i++)r[i]=project(pts[i].p,right,up,dir,S*.5,scale);
  return r;
 }
 static float[] mesh(P2[] pp,int S,V[] img,V[] cols){
  float[] z=new float[S*S];
  for(int i=0;i<z.Length;i++)z[i]=-99999;
  for(int t=0;t<idx.Length;t+=3){
   int ia=idx[t],ib=idx[t+1],ic=idx[t+2]; P2 a=pp[ia],b=pp[ib],c=pp[ic];
   float bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,d=bx*cy-by*cx;
   if(Math.Abs(d)<1e-6)continue;
   int x0=Math.Max(0,(int)Math.Ceiling(Math.Min(Math.Min(a.x,b.x),c.x))),x1=Math.Min(S-1,(int)Math.Max(Math.Max(a.x,b.x),c.x));
   int y0=Math.Max(0,(int)Math.Ceiling(Math.Min(Math.Min(a.y,b.y),c.y))),y1=Math.Min(S-1,(int)Math.Max(Math.Max(a.y,b.y),c.y));
   float w1=cy/d,w2=-cx/d,w3=-by/d,w4=bx/d;
   for(int yy=y0;yy<=y1;yy++)for(int xx=x0;xx<=x1;xx++){
    float u=(xx-a.x)*w1+(yy-a.y)*w2,vv=(xx-a.x)*w3+(yy-a.y)*w4;
    if(u<-.0001||vv<-.0001||u+vv>1.0001)continue;
    float h=a.z+(b.z-a.z)*u+(c.z-a.z)*vv;int k=yy*S+xx;
    if(h>z[k]){
     z[k]=h;
     if(img!=null)img[k]=cols[ia]*(1-u-vv)+cols[ib]*u+cols[ic]*vv;
    }
   }
  }
  return z;
 }
 static V sun=v(-.56,.82,.64).norm(),rim=v(.73,.62,-.65).norm();
 static void light(){
  pts=pv.ToArray();idx=ids.ToArray();
  int n=pts.Length,S=550,steps=80;
  Console.WriteLine(n+" vertices, "+idx.Length/3+" faces");
  V[][] bake=new V[steps][];
  Parallel.For(0,steps,new ParallelOptions{MaxDegreeOfParallelism=6},i=>{
   V d=sphere(Math.Asin(((i+.5)/steps)*2-1)/pi+.5,i*.61803398875);
   V x=Up.cross(d).norm(),y=d.cross(x);
   var pp=vertices(d,x,y,S,S/3.95);var z=mesh(pp,S,null,null);
   var arr=new V[n];bake[i]=arr;
   V lightcol=(mix(v(.45,.378,.405),v(.67,.68,.82),d.y*.6+.48)+v(1.7,1.55,1.37)*Math.Pow(sat(d.dot(sun)),5)+v(2.4,2.26,2.45)*Math.Pow(sat(d.dot(rim)),9))*(4.0/steps);
   for(int j=0;j<n;j++){
    double dot=pts[j].n.dot(d);if(dot<=0)continue;
    int k=(int)(pp[j].x+.5)+S*(int)(pp[j].y+.5);
    if(k>=0&&k<z.Length&&z[k]-pp[j].z<1.5/dot)arr[j]=lightcol*dot;
   }
  });
  for(int i=0;i<n;i++){
   V l=v(.1,.085,.105);
   for(int j=0;j<steps;j++){l+=bake[j][i];bake[j][i]=new V();}
   double floor=smooth(-1.51,-1.23,pts[i].p.y);
   pts[i].lit=v(Math.Sqrt(l.x),Math.Sqrt(l.y),Math.Sqrt(l.z))*(.71+.31*floor);
  }
 }
 struct Strand{public V p,tip,col;public double size;}
 static Strand[] fur;
 static void groom(){
  var fibers=new List<Strand>();Random rng=new Random(394);Func<double> rand=()=>rng.NextDouble();
  for(int t=0;t<idx.Length;t+=3){
   Pt a=pts[idx[t]],b=pts[idx[t+1]],c=pts[idx[t+2]];
   if(a.fur<=0)continue;
   double area=(b.p-a.p).cross(c.p-a.p).len()*.5;int num=(int)(area*39000+rand());
   for(int k=0;k<num;k++){
    double r=rand(),s=rand();if(r+s>1){r=1-r;s=1-s;}double h=1-r-s;
    V p=a.p*h+b.p*r+c.p*s,n=(a.n*h+b.n*r+c.n*s).norm(),baseCol=a.c*h+b.c*r+c.c*s,lum=a.lit*h+b.lit*r+c.lit*s;
    double x=p.x,y=p.y,z=p.z;
    V comb=v(x*.56+.24*Math.Sin(y*18+Math.Sin(x*26)+z*23),-.52+.22*Math.Cos(x*17+z*38),-.32+.12*Math.Sin(z*50-y*8));
    V dir=(n*.9+comb-n*comb.dot(n)+v(rand()-.5,rand()-.5,rand()-.5)*.92).norm();
    double size=(.56+rand()*.63+.071*Math.Sin(y*83+11*Math.Cos(z*40)+x*54))*a.fur;
    double value=.795+.393*rand()+.041*Math.Sin(x*86+4*Math.Sin(y*22)+z*90)+.037*Math.Cos(y*148+3*Math.Sin(x*85)-z*67);
    V col=baseCol*lum*value;
    fibers.Add(new Strand{p=p,tip=p+dir*size,col=col,size=size});
   }
  }
  fur=fibers.ToArray();Console.WriteLine(fur.Length+" fibers");
 }

 static byte chan(double x){return (byte)(x<=0?0:x>=255?255:x);}
 static void render(string name,double a,double el,int width,int aa){
  int S=width*aa;double scale=S/(mode==0?3.63:3.4);
  V d=F.pitch(-el).yaw(a),x=Up.cross(d).norm(),y=d.cross(x),bis=(sun+d).norm();
  var pp=vertices(d,x,y,S,scale);var pic=new V[S*S];V[] cols=new V[pts.Length];
  for(int i=0;i<pts.Length;i++){
   Pt q=pts[i];double spec=Math.Pow(sat(q.n.dot(bis)),35)*q.gloss;
   cols[i]=q.c*q.lit*(q.fur>0?.8:1)+v(245,233,227)*(spec*.9)+v(66,60,81)*(q.gloss*Math.Pow(1-sat(q.n.dot(d)),2));
  }
  var depth=mesh(pp,S,pic,cols);
  foreach(Strand hair in fur){
   var p=project(hair.p,x,y,d,S*.5,scale);
   var tip=project(hair.tip,x,y,d,S*.5,scale);
   float dx=tip.x-p.x,dy=tip.y-p.y,dz=tip.z-p.z;
   if(dz<-.65*hair.size*scale)continue;
   int steps=(int)(Math.Max(Math.Abs(dx),Math.Abs(dy))*1.08)+1;
   float inc=1f/steps;
   double shine=1-.56*dz/(hair.size*scale);
   for(int j=steps;j>=0;j--){
    float f=j*inc;int cx=(int)(p.x+dx*f+.5),cy=(int)(p.y+dy*f+.5);
    if(cx<0||cx>=S||cy<0||cy>=S)continue;
    int k=cy*S+cx;float h=p.z+dz*f;
    if(h>depth[k]){depth[k]=h;pic[k]=hair.col*(.79+.26*f)+v(16,13,14)*(shine*shine*f);}
   }
  }
  byte[] output=new byte[width*width*4];
  for(int i=0;i<width;i++)for(int j=0;j<width;j++){
   V total=new V();int hits=0;
   for(int yy=0;yy<aa;yy++)for(int xx=0;xx<aa;xx++){int k=(i*aa+yy)*S+j*aa+xx;if(depth[k]>-9999){hits++;total+=pic[k];}}
   if(hits==0)continue;total=total*(1.0/hits);
   int off=(i*width+j)*4;output[off]=chan(total.x);output[off+1]=chan(total.y);output[off+2]=chan(total.z);output[off+3]=chan(hits*255.0/(aa*aa));
  }
  File.WriteAllBytes("raw/"+name+".rgba",output);
 }
 static void study(){
  V[] covers={rgb(0x8164e6),rgb(0xffae50),rgb(0xa488ff)};
  for(int i=0;i<3;i++){
   int k=i;
   V edge=covers[i];
   Func<V,V> q=p=>(p.yaw(k==1?.24:-.084)+v(k==1?-.018:0,(k-1)*.454,0)).roll(.13);
   box(v(.043,0,-.044),v(1.031,.190,.671),.102,q,(p,n)=>mix(rgb(0xfff7e2),rgb(0xe3b0a6),.49*sq(Math.Cos((p.y-.132*p.x)*92))),70,.085);
   foreach(int s in new int[]{-1,1})box(v(0,s*.190,0),v(1.13,.04,.758),.037,q,(p,n)=>edge,44,.24);
   box(v(0,0,-.68),v(1.13,.23,.122),.117,q,(p,n)=>edge,50,.24);
   foreach(int s in new int[]{-1,1})box(v(s*.951,0,-.673),v(.039,.231,.131),.032,q,(p,n)=>rgb(0xfadd98),24,.2);
   if(k==2){
    box(v(-.15,.235,-.018),v(.64,.008,.032),.007,q,(p,n)=>cream,17);
    box(v(-.29,.235,.138),v(.5,.008,.03),.007,q,(p,n)=>cream,17);
    box(v(-.55,.235,-.316),v(.23,.008,.075),.007,q,(p,n)=>gold,17);
   }
   if(k!=1){
    double px=k==2?.545:-.512;
    V ribbon=k==0?rgb(0xa188ff):rgb(0xffae42);
    grid(25,27,(u,b)=>{
     double vv=u*1.75;
     return q(v(px+.27*(b-.5),.13-.448*sq(u)+.122*sq(u)*(1-Math.Abs(2*b-1)),.56+.362*Math.Sin(vv)+.072*u));
    },(p,u,b)=>ribbon,.002,.16,true);
   }
  }
 }
 static void terminal(){
  Func<V,V> body=p=>p.roll(-.132);
  V shell=rgb(0xf68159),inner=rgb(0x3b2932);
  box(v(0,.04,-.04),v(1.27,.998,.407),.236,body,(p,n)=>shell,76,.32);
  box(v(0,.04,.228),v(1.199,.917,.159),.154,body,(p,n)=>rgb(0xffb187),64,.31);
  box(v(0,.04,.272),v(1.155,.881,.145),.141,body,(p,n)=>inner,62,.13);
  for(int i=0;i<3;i++)blob(body(v(-.854+i*.192,.626,.421)),v(.057,.057,.031),rgb(new int[]{0xff8050,0xffd473,0xa4e3b8}[i]),0,1,0,.25,null,16);
  box(v(0,.44,.42),v(1.05,.007,.002),.001,body,(p,n)=>rgb(0x745461),32);
  for(int s=-1;s<=1;s+=2)stroke(t=>body(v(-.633+.317*t,-.118+.282*s*(1-t),.458)),.065,rgb(0xffc18b),0,.21);
  stroke(t=>body(v(-.028+.45*t,-.405,.458)),.062,rgb(0xffead3),0,.16);
  for(int i=0;i<12;i++){
   int k=i;
   double angle=i*pi/6;
   Func<V,V> ray=p=>body((p+v(.264,0,0)).roll(angle)+v(1.013,-.550,.535));
   box(v(0,0,0),v(.256,.056,.108),.039,ray,(p,n)=>rgb(0xff976b),27,.23);
  }
  blob(body(v(1.013,-.550,.54)),v(.18,.18,.107),rgb(0xff976b),0,.89,0,.1,null,24);
 }

 static int mode;
 static void puzzle(){
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
   bool top=j==1;
   V c=v(i*.608,j*.614,k*.608);
   Func<V,V> q=p=>p.yaw(top?-.29:0).roll(-.09);
   box(c,v(.298,.298,.298),.085,q,(p,n)=>rgb(0x174b51),24,.22);
   V a=rgb((j==-1&&i==1)||(j==1&&i==0)?0xffbc63:0x43dbb4);
   V b=rgb((k==0&&j==0)||(k==1&&j==1)?0x5cdeb6:0x46b2c1);
   V l=rgb(i==-1&&k==1||i==1&&k==0?0x68ccc2:i==0&&k==0?0xffd786:0x95f0cd);
   if(k==1)box(c+F*.292,v(.269,.269,.041),.04,q,(p,n)=>a,27,.37);
   if(i==1)box(c+X*.292,v(.041,.269,.269),.04,q,(p,n)=>b,27,.37);
   if(top)box(c+Up*.292,v(.269,.041,.269),.04,q,(p,n)=>l,27,.37);
   if(top&&i==-1)box(c-X*.292,v(.041,.269,.269),.04,q,(p,n)=>rgb(0x51d4b1),26,.3);
   if(k==-1)box(c-F*.292,v(.269,.269,.041),.04,q,(p,n)=>a,25,.32);
  }
 }
 static void Main(string[] args){
  Directory.CreateDirectory("raw"); mode=int.Parse(args[0]);
  if(mode==0)kitten();else if(mode==1)study();else if(mode==3)puzzle();else terminal();
  light();groom();
  if(mode==3)render("puzzle",.68,.57,560,3);
  if(mode==1)render("books",.625,.635,560,3);if(mode==2)render("terminal",-.51,.36,560,3);
  if(mode==0){
   render("front",.195,.119,900,2);
   if(args.Length>1)Parallel.For(0,int.Parse(args[1]),new ParallelOptions{MaxDegreeOfParallelism=5},i=>render("turn"+i.ToString("D2"),.195+2*pi*i/72,.119,480,2));
   else render("back",2.61,.11,560,2);
  }
 }
}

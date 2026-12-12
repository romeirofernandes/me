// Offline sky texture generator, independent of the browser build.
// c++ -std=c++17 -O3 -ffast-math tools/cloud-bake.cpp -o /tmp/clouds
// /tmp/clouds > /tmp/clouds.ppm && cwebp -q 94 -m 5 -sharp_yuv /tmp/clouds.ppm -o assets/clouds.webp
#include <algorithm>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>

namespace {
constexpr float pi = 3.14159265359f;
float saturate(float x){ return std::clamp(x,0.f,1.f); }
float mix(float a,float b,float f){return a+f*(b-a);}
float step(float a,float b,float x){
  const float f=saturate((x-a)/(b-a));
  return f*f*(3-2*f);
}

template<class F> void parallel(int n,F run){
  std::atomic<int> next{0};
  std::vector<std::thread> workers;
  for(unsigned int i=0;i<std::clamp(std::thread::hardware_concurrency(),1u,8u);++i)
    workers.emplace_back([&]{
      for(int j=next++;j<n;j=next++)run(j);
    });
  for(auto& thread:workers)thread.join();
}

float noise[64][64][64];
float field(float x,float y,float z){
  const int i=std::floor(x),j=std::floor(y),k=std::floor(z);
  const float a=step(0,1,x-i),b=step(0,1,y-j),c=step(0,1,z-k);
  auto sample=[&](int j,int k){
    auto p=noise[k&63][j&63];
    return mix(p[i&63],p[(i+1)&63],a);
  };
  return mix(mix(sample(j,k),sample(j+1,k),b),mix(sample(j,k+1),sample(j+1,k+1),b),c);
}

// A flat condensation level, rising towers, wind shear and finer erosion.
// The curve at large distances lets the bottoms of distant clouds meet the haze.
float density(float x,float y,float z){
  float wx=x+.51f*y,wz=z+.14f*y;
  float weather=field(wx*.132f,8.2f,wz*.132f);
  float coverage=.68f*weather+.32f*field(wx*.342f,2.6f,wz*.342f);
  float height=1.32f+2.42f*step(.26f,.78f,weather);
  float bottom=step(0,.39f,y+.21f*(coverage-.5f));
  float top=1-step(.23f*height,height,y);
  float macro=coverage+.38f*bottom*top-.989f;
  if(macro<-.34f || y>height+.2f)return 0;
  float cloud=macro+.404f*(field(wx*.68f,y*.67f+4.1f,wz*.68f)-.5f);
  cloud+=.235f*(field(wz*1.48f,wx*1.48f,1.3f*y+2.3f)-.5f);
  cloud+=.123f*(field(wx*3.2f,y*3.04f,wz*3.23f)-.5f);
  cloud+=.077f*(field(wz*7.5f,y*7.47f,wx*7.4f)-.5f);
  cloud+=.046f*(field(wx*15.3f,y*14.8f,wz*15.6f)-.5f);
  cloud+=.036f*(field(wx*33.2f,wz*32.6f,y*29.17f)-.5f);
  cloud+=.017f*(field(wz*63.1f,y*68.7f,wx*61.3f)-.5f);
  return step(.0f,.114f,cloud)*bottom*top*7.4f;
}

// Volume and its optical depth towards three incident light directions.
// Columns are shared by all rays. One parallel pass per slice, top to bottom.
constexpr int width=1024, layers=72;
constexpr float scale=18.f;
struct Voxel { uint8_t density,overhead,east,north; };
std::vector<Voxel> data(width*width*layers);
Voxel& at(int x,int y,int z){return data[(y*width+(z&(width-1)))*width+(x&(width-1))];}
uint8_t encode(float x){return uint8_t(saturate(x)*255+.5f);}
void bake(){
  uint32_t seed=3466;
  for(auto& plane:noise)for(auto& row:plane)for(float& value:row){
    seed=1664525u*seed+1013904223u;value=float(seed>>8)/16777216.f;
  }
  parallel(layers,[](int y){
    for(int z=0;z<width;z++)for(int x=0;x<width;x++){
      float d=density((x-width/2)/scale,y/scale,(z-width/2)/scale);
      at(x,y,z).density=encode(d/7.4f);
    }
  });
  parallel(layers,[](int y){
    for(int z=0;z<width;z++)for(int x=0;x<width;x++){
      auto& v=at(x,y,z);
      if(!v.density)continue;
      float top=0,east=0,west=0,north=0,south=0;
      for(int k=1;k<=23 && k+y<layers;k++){
        top+=at(x,y+k,z).density;
        east+=at(x+k,y+k,z).density;west+=at(x-k,y+k,z).density;
        north+=at(x,y+k,z+k).density;south+=at(x,y+k,z-k).density;
      }
      auto trans=[](float t){return std::exp(-.00079f*t);};
      v.overhead=encode(.68f*trans(top)+.08f*(trans(east)+trans(west)+trans(north)+trans(south)));
      v.east=encode(.5f+.5f*(trans(east)-trans(west)));
      v.north=encode(.5f+.5f*(trans(north)-trans(south)));
    }
  });
}

struct Sample { float d=0,lit=0,side=0; };
Sample sample(float x,float y,float z,float tx,float tz) {
  int a=int(x),b=int(y),c=int(z);
  if(a<0||c<0||b<0||a>=width-1||c>=width-1||b>=layers-1)return {};
  float u=x-a,v=y-b,w=z-c;
  Sample s;
  for(int j=0;j<2;j++)for(int k=0;k<2;k++){
    float weight=(j?v:1-v)*(k?w:1-w);
    auto& p=at(a,b+j,c+k);auto& q=at(a+1,b+j,c+k);
    if(p.density==0 && q.density==0)continue;
    float d0=p.density*(1-u)*weight,d1=q.density*u*weight;
    s.d+=d0+d1;
    s.lit+=d0*p.overhead+d1*q.overhead;
    s.side+=(d0*(p.east-127.5f)+d1*(q.east-127.5f))*tx+
            (d0*(p.north-127.5f)+d1*(q.north-127.5f))*tz;
  }
  return s;
}
struct Pixel {uint8_t cover,light,side;};
Pixel trace(float az,float elevation){
  float sn=std::sin(az),cs=std::cos(az),v=std::sin(elevation),h=std::cos(elevation);
  float trans=1,lit=0,side=0;
  // Height above the condensation level along the view ray.
  float k=h*h*.0095f;
  float start=6.8f/(v+std::sqrt(v*v+13.6f*k));
  for(float t=start;t<30 && trans>.004f;){
    float y=t*v+k*t*t-3.4f;
    if(y>3.87f)break;
    float step=.018f+t*.00115f;
    float x=t*h*sn,z=t*h*cs;
    Sample s=sample(x*scale+width/2,y*scale,z*scale+width/2,cs,-sn);
    if(s.d>.01f){
      // Resolve fine wisps in front of the cached light field. At a
      // cloud's edge the voxel spacing would otherwise blur the silhouette.
      float d=density(x,y,z);
      float dt=d*step*1.735f;
      float opacity=trans*(1-std::exp(-dt));
      float haze=std::exp(-.014f*t);
      // Break the outer edge into small tufts below the voxel scale.
      float tuft=field(x*21,y*23,z*20)-.5f;
      lit+=opacity*mix(.78f,s.lit/(s.d*255)+tuft*.075f+.12f*(.5f-d/7.4f),haze);
      side+=opacity*haze*s.side/(s.d*255);
      trans-=opacity;
    }
    t+=step;
  }
  // An optically thin, wind-sheared ice layer many kilometres higher.
  float u=sn*h/(v+.19f),w=cs*h/(v+.19f);
  float drift=field(u*1.9f,10.f,w*.97f);
  float f=field(u*1.2f,19.4f,w*1.17f)*.57f+field(u*3,15.f,w*2.5f)*.43f;
  float q=w+(drift-.5f)*.18f+std::sin(u*2)*.103f;
  float bands=.55f*field(u*4.1f,9.5f,q*15.7f)+.27f*field(u*9,18.3f,q*34.1f)+
    .18f*field(u*18.7f,15.8f,q*65.5f);
  float wisps=.31f*step(.463f,.874f,bands)*step(.365f,.659f,f);
  lit+=trans*wisps;
  trans*=1-wisps;
  return {encode(1-trans),encode(lit),encode(.5f+side)};
}
}

int main(int argc,char** argv){
  int w=argc>1?std::atoi(argv[1]):3584,h=w/4;
  bake();
  std::vector<Pixel> pixels(w*h);
  parallel(h,[&](int y){
    for(int x=0;x<w;x++)pixels[y*w+x]=trace(2*pi*((x+.5f)/w-.5f),pi*.5f*(1-(y+.5f)/h));
  });
  std::printf("P6\n%d %d\n255\n",w,h);
  std::fwrite(pixels.data(),sizeof(Pixel),pixels.size(),stdout);
}

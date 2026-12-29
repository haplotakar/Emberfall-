#include <jni.h>
#include <stable-diffusion.h>
#include <chrono>
#include <stdexcept>
#include <string>
#include <cstdlib>
#include <memory>
struct Reporter {JNIEnv *env; jobject screen; jmethodID method;};
static void step(int index,int total,float,void* user){
    auto* r=static_cast<Reporter*>(user);
    r->env->CallVoidMethod(r->screen,r->method,index,total);
}
static std::string text(JNIEnv *env,jbyteArray a){
    std::string r(env->GetArrayLength(a),'\0');
    env->GetByteArrayRegion(a,0,(int)r.size(),reinterpret_cast<jbyte*>(r.data()));
    return r;
}
extern "C" JNIEXPORT jintArray JNICALL Java_app_fableweave_PortraitService_paint(JNIEnv* env,jobject self,jbyteArray file,jbyteArray prompt,jint steps,jint height){
  const bool landscape=height==448;
  const int width=landscape?768:512;
  height=landscape?448:(height==768?768:512);
  try{
    const auto path=text(env,file),positive=text(env,prompt);
    sd_ctx_params_t options;
    sd_ctx_params_init(&options);
    options.model_path=path.c_str();options.n_threads=4;
    options.enable_mmap=true;options.free_params_immediately=true;
    options.vae_decode_only=true;options.wtype=SD_TYPE_F16;
    std::unique_ptr<sd_ctx_t,decltype(&free_sd_ctx)> ctx(new_sd_ctx(&options),free_sd_ctx);
    if(!ctx)throw std::runtime_error("Could not load this portrait model. Use the recommended file.");
    sd_img_gen_params_t params;
    sd_img_gen_params_init(&params);
    params.prompt=positive.c_str();
    params.negative_prompt=landscape?"low quality, text, watermark, portrait, people, crowd, signature, nsfw":"low quality, lowres, blurry, text, letters, watermark, bad anatomy, extra fingers, deformed, nudity, nsfw, child, baby, cropped head, more than one person";
    params.width=width;params.height=height;params.batch_count=1;
    params.seed=std::chrono::steady_clock::now().time_since_epoch().count()&0x7fffffff;
    params.clip_skip=2;
    params.sample_params.sample_method=DPMPP2M_SAMPLE_METHOD;
    params.sample_params.scheduler=KARRAS_SCHEDULER;
    params.sample_params.sample_steps=steps;
    params.sample_params.guidance.txt_cfg=7.0f;
    params.vae_tiling_params.enabled=true;
    params.vae_tiling_params.tile_size_x=32;params.vae_tiling_params.tile_size_y=32;params.vae_tiling_params.target_overlap=.25f;
    Reporter r{env,self,env->GetMethodID(env->GetObjectClass(self),"paintingProgress","(II)V")};
    sd_set_progress_callback(step,&r);
    auto images=generate_image(ctx.get(),&params);
    sd_set_progress_callback(nullptr,nullptr);
    if(!images||!images[0].data)throw std::runtime_error("No portrait was rendered.");
    auto& im=images[0];
    if(im.width!=width||im.height!=height||im.channel<3){free(im.data);free(images);throw std::runtime_error("Invalid portrait size.");}
    auto result=env->NewIntArray(width*height);
    if(!result){free(im.data);free(images);return nullptr;}
    for(int y=0;y<height;y++){
      jint row[768];
      for(int x=0;x<width;x++){
        auto p=im.data+(y*width+x)*im.channel;
        row[x]=0xff000000|(p[0]<<16)|(p[1]<<8)|p[2];
      }
      env->SetIntArrayRegion(result,y*width,width,row);
    }
    free(im.data);free(images);return result;
  }catch(...){
    sd_set_progress_callback(nullptr,nullptr);
    env->ThrowNew(env->FindClass("java/lang/IllegalStateException"),"Rendering failed. Check the image model and available memory.");return nullptr;
  }
}

// A single inference thread owns the model. Each message gets a completely new
// KV context, so the last speaker's hidden context cannot cross to another NPC.
#include <llama.h>
#include <algorithm>
#include <atomic>
#include <string>
#include <vector>
#include <mutex>
#include <stdexcept>
#include <memory>
#include <random>
using namespace std;
static atomic_bool stopped{false};
static llama_model* model=nullptr;
static once_flag backend;
static bool aborted(void*) {return stopped.load();}
static void unloadModel(){if(model){llama_model_free(model);model=nullptr;}}
static string reply(const string& path,const string& sys,const string& msg){
    call_once(backend,[](){llama_backend_init();});
    stopped=false;
    if(!model){
        auto mp=llama_model_default_params();mp.n_gpu_layers=0;mp.use_mmap=true;
        mp.progress_callback=[](float,void*){return !stopped.load();};
        model=llama_model_load_from_file(path.c_str(),mp);
        if(!model)throw runtime_error("Could not load this GGUF. Choose a supported, single-file chat model.");
    }
    const auto *v=llama_model_get_vocab(model);
    auto params=llama_context_default_params();
    params.n_ctx=4096;params.n_batch=256;params.n_ubatch=128;
    params.n_threads=4;params.n_threads_batch=4;params.abort_callback=aborted;
    unique_ptr<llama_context,decltype(&llama_free)> ctx(llama_init_from_model(model,params),llama_free);
    if(!ctx)throw runtime_error("Insufficient memory for the local model.");
    const llama_chat_message turns[]={{"system",sys.c_str()},{"user",msg.c_str()}};
    vector<char> buf(2*(sys.size()+msg.size())+8192);
    const char* tmpl=llama_model_chat_template(model,nullptr);
    int n=llama_chat_apply_template(tmpl,turns,2,true,buf.data(),(int)buf.size());
    if(n<0)n=llama_chat_apply_template("chatml",turns,2,true,buf.data(),(int)buf.size());
    if(n<=0||n>(int)buf.size())throw runtime_error("Unsupported chat template.");
    vector<llama_token> tokens(n+8);
    int count=llama_tokenize(v,buf.data(),n,tokens.data(),(int)tokens.size(),true,true);
    if(count<1)throw runtime_error("Could not tokenize this message.");
    tokens.resize(count);
    if(count>3800)tokens.erase(tokens.begin()+500,tokens.end()-3300);
    auto chainParams=llama_sampler_chain_default_params();
    unique_ptr<llama_sampler,decltype(&llama_sampler_free)> sampler(llama_sampler_chain_init(chainParams),llama_sampler_free);
    auto chain=sampler.get();
    llama_sampler_chain_add(chain,llama_sampler_init_penalties(64,1.10f,0.0f,0.0f));
    llama_sampler_chain_add(chain,llama_sampler_init_top_k(40));
    llama_sampler_chain_add(chain,llama_sampler_init_top_p(.93f,1));
    llama_sampler_chain_add(chain,llama_sampler_init_temp(.83f));
    llama_sampler_chain_add(chain,llama_sampler_init_dist(LLAMA_DEFAULT_SEED));
    for(size_t i=0;i<tokens.size();i+=256){
        const auto length=min<size_t>(256,tokens.size()-i);
        if(stopped||llama_decode(ctx.get(),llama_batch_get_one(tokens.data()+i,(int)length)))throw runtime_error("Generation interrupted.");
    }
    string result;
    for(int i=0;i<160&&!stopped;i++){
        auto token=llama_sampler_sample(chain,ctx.get(),-1);
        if(llama_vocab_is_eog(v,token))break;
        char chunk[2048];int len=llama_token_to_piece(v,token,chunk,sizeof(chunk),0,false);
        if(len>0)result.append(chunk,len);
        if(result.find("\n\n")!=string::npos&&result.size()>100)break;
        if(llama_decode(ctx.get(),llama_batch_get_one(&token,1)))break;
    }
    if(result.empty()||stopped)throw runtime_error("No text generated.");
    return result;
}
#ifdef __ANDROID__
#include <jni.h>
static string decode(JNIEnv* e,jbyteArray a){
    string r(e->GetArrayLength(a),'\0');
    e->GetByteArrayRegion(a,0,(int)r.size(),reinterpret_cast<jbyte*>(r.data()));
    return r;
}
extern "C" JNIEXPORT jbyteArray JNICALL Java_app_fableweave_Main_localReply(JNIEnv* e,jclass,jbyteArray path,jbyteArray sys,jbyteArray msg){
    try{
        auto result=reply(decode(e,path),decode(e,sys),decode(e,msg));
        jbyteArray arr=e->NewByteArray((int)result.size());
        if(arr)e->SetByteArrayRegion(arr,0,result.size(),reinterpret_cast<const jbyte*>(result.data()));
        return arr;
    }catch(const exception& ex){
        e->ThrowNew(e->FindClass("java/lang/IllegalStateException"),ex.what());return nullptr;
    }
}
extern "C" JNIEXPORT void JNICALL Java_app_fableweave_Main_stopLocal(JNIEnv*,jclass){stopped=true;}
extern "C" JNIEXPORT void JNICALL Java_app_fableweave_Main_releaseLocal(JNIEnv*,jclass){unloadModel();}
#else
#include <iostream>
#include <fstream>
int main(int argc,char** argv){
    if(argc<2)return 2;
    if(argc==2){
        for(const char *topic:{"The bar door opens","The forest is dark"})
            cout<<reply(argv[1],"You are Elara. Respond in character.",topic)<<endl;
    }else for(int i=2;i<argc;i++){
        ifstream stream(argv[i]);
        string sys,user;getline(stream,sys,'\0');getline(stream,user,'\0');
        if(sys.empty()||user.empty())return 3;
        cout<<reply(argv[1],sys,user)<<endl;
    }
    unloadModel();
}
#endif

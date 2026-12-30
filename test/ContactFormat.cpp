// Host-only test for the Android grammar with a real chat model's vocabulary.
// No tensor weights, inference, credentials or network connection required.
#include "../android/dialogue-format.h"
#include <llama.h>
#include <cmath>
#include <iostream>
#include <memory>
#include <stdexcept>
#include <vector>

static bool accepts(const llama_vocab* vocab,const std::string& rules,const char* root,const std::string& answer){
    std::unique_ptr<llama_sampler,decltype(&llama_sampler_free)> grammar(
        llama_sampler_init_grammar(vocab,rules.c_str(),root),llama_sampler_free);
    if(!grammar)throw std::runtime_error("Invalid grammar");
    std::vector<llama_token> tokens(answer.size()+20);
    int n=llama_tokenize(vocab,answer.data(),answer.size(),tokens.data(),tokens.size(),false,false);
    if(n<=0)throw std::runtime_error("No tokens");
    tokens.resize(n);tokens.push_back(llama_vocab_eos(vocab));
    for(auto id:tokens){
        llama_token_data token{id,0.0f,0};
        llama_token_data_array candidate{&token,1,-1,false};
        llama_sampler_apply(grammar.get(),&candidate);
        if(!std::isfinite(token.logit))return false;
        llama_sampler_accept(grammar.get(),id);
    }
    return true;
}
int main(int argc,char** argv){
    if(argc!=2)return 1;
    llama_backend_init();
    auto params=llama_model_default_params();params.vocab_only=true;
    std::unique_ptr<llama_model,decltype(&llama_model_free)> model(
        llama_model_load_from_file(argv[1],params),llama_model_free);
    if(!model)return 2;
    auto v=llama_model_get_vocab(model.get());
    int tests=0;
    auto verify=[&](bool ok){if(!ok)throw std::runtime_error("Contact check "+std::to_string(tests+1));tests++;};
    using emberfall::contactGrammar;
    const auto call=contactGrammar(R"({"kind":"call","event":"Are you free?"})");
    verify(accepts(v,call,"speech",R"("I have class in a minute.")"));
    verify(!accepts(v,call,"speech","I check my watch. *nods*"));
    const auto text=contactGrammar(R"({"kind":"text","event":"hi"})");
    verify(accepts(v,text,"speech",R"("Gimme a second 🙂")"));
    verify(accepts(v,text,"root",R"({"recall":"lunch tomorrow"})"));
    verify(!accepts(v,text,"speech","I sit down. *I sigh.*"));
    verify(!accepts(v,text,"speech","\"Hey.\"\nI start walking."));
    verify(!accepts(v,text,"speech",R"("Hey *waves*")"));
    verify(contactGrammar(R"({"kind":"speech","meetingSpot":"Library"})").empty());
    verify(contactGrammar(R"({"kind":"call","event":"\"meetingSpot\":\"test\""})")==call);
    verify(contactGrammar(R"({"kind":"call","meetingSpot":"hello\\n\"bad"})")==call);
    const auto garden=contactGrammar(R"({"kind":"call","meetingSpot":"Main gate"})");
    for(const auto* s:{R"("Main gate.")",R"("The main gate!")",R"("By the main gate, under the clock.")",R"("I’m still at the main gate. See the red scarf?")",R"("Right by the main gate. Where are you?")"})
        verify(accepts(v,garden,"speech",s));
    for(const auto* s:{R"("I'm on my way.")",R"("You're late. Again.")",R"("At the café.")",R"("I can't find it.")",R"("Main gate." *I wave.*)"})
        verify(!accepts(v,garden,"speech",s));
    const auto other=contactGrammar(R"({"kind":"text","meetingSpot":"Studio B"})");
    verify(accepts(v,other,"speech",R"("I'm at Studio B.")"));
    verify(!accepts(v,other,"speech",R"("I'm at Studio C.")"));
    const auto unicode=contactGrammar(R"({"kind":"call","meetingSpot":"Café 杏"})");
    verify(accepts(v,unicode,"speech",R"("Café 杏. Table by the window.")"));
    const auto* search=R"({"recall":"pottery cup"})";
    verify(!accepts(v,garden,"speech",search));verify(accepts(v,garden,"root",search));
    verify(accepts(v,garden,"root",R"("Still at the main gate.")"));
    std::cout<<tests<<" native speech, location and memory checks passed\n";
    model.reset();llama_backend_free();
}

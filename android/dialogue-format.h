#pragma once
#include <string>

namespace emberfall {
// A local speech turn is still sampled token by token. Bound only the
// channel and, for a direct question about a waiting person's location,
// the name of the actual meeting area. No canned answer is substituted.
inline std::string contactGrammar(const std::string& event) {
    const bool call=event.find(R"("kind":"call")")!=std::string::npos;
    const bool message=event.find(R"("kind":"text")")!=std::string::npos;
    if(!call&&!message)return {};
    // Top-level field written by localDialogue. Ordinary dialogue is
    // JSON-escaped, so text containing the marker cannot become a rule.
    const std::string marker=R"("meetingSpot":")";
    auto pos=event.find(marker);
    std::string spot;
    if(pos!=std::string::npos){
        pos+=marker.size();
        auto end=event.find('"',pos);
        if(end!=std::string::npos&&end-pos<=192)spot=event.substr(pos,end-pos);
        for(unsigned char ch:spot){
            if(ch<' '||ch=='\\'||ch=='"'||ch=='*'){spot.clear();break;}
        }
    }
    // Both kinds are remote. Require a single message or spoken line.
    // Free-form scene dialogue and the model's choice of words remain
    // untouched. The renderer removes quotation marks from a text.
    std::string rules=R"GRAM(
search ::= "{\"recall\":" " "? "\"" [^"\\\n\r]+ "\"}"
root ::= speech | search
)GRAM";
    if(spot.empty()){
        rules+=R"GRAM(speech ::= "\"" [^"\n\r*]+ "\""
)GRAM";
    }else{
        // A direct request to find each other needs the real location.
        // Let the character choose the phrasing and everything after it.
        std::string lower=spot;
        for(auto& c:lower)if(c>='A'&&c<='Z')c+=('a'-'A');
        rules+=R"GRAM(speech ::= "\"" intro? spot [^"\n\r*]* "\""
intro ::= "The " | ("At " | "By " | "Near " | "Still at " | "Right by " | "Over by " | "Just by " | ("I'm " | "I’m " | "I am ") ("still " | "right ")? ("at " | "by " | "near ")) "the "?
)GRAM";
        rules+="spot ::= \""+spot+"\"";
        if(lower!=spot)rules+=" | \""+lower+"\"";
        rules+='\n';
    }
    return rules;
}
}

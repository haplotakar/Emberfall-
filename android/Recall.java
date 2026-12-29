package app.fableweave;

import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;
import org.json.*;

/** One bounded, in-process memory lookup for an Android dialogue job.
 * The only searchable material is one speaker's snapshot for one timeline.
 * No disk access, network, or caller-controlled collection identifiers. */
final class Recall {
    private static final Pattern DIACRITICS=Pattern.compile("\\p{M}+");
    private static final Pattern BREAKS=Pattern.compile("[^\\p{L}\\p{N}]+");
    private static final Pattern THINK=Pattern.compile("(?is)<think>.*?</think>");
    private final HashSet<String> skip=new HashSet<>();
    private final JSONObject aliases;
    final String event,system;
    final int count;

    static String query(String raw){
        if(raw==null||raw.length()>12000)return "";
        String text=THINK.matcher(raw).replaceAll("").trim()
                .replaceFirst("(?i)^"+fence()+"(?:json)?\\s*","").replaceFirst("\\s*"+fence()+"$","").trim();
        if(!text.startsWith("{")||!text.endsWith("}")||text.length()>500)return "";
        try{
            JSONTokener parser=new JSONTokener(text);
            Object decoded=parser.nextValue();
            if(!(decoded instanceof JSONObject)||parser.nextClean()!=0)return "";
            JSONObject object=(JSONObject)decoded;
            Object v=object.opt("recall");
            if(object.length()!=1||!(v instanceof String)||((String)v).length()>160)return "";
            return ((String)v).trim();
        }catch(JSONException ignored){return "";}
    }
    private static String fence(){return "\u0060\u0060\u0060";}
    private Set<String> terms(String input,int limit){
        Set<String> result=new HashSet<>();
        String lower=Normalizer.normalize(input,Normalizer.Form.NFKD).toLowerCase(Locale.ROOT);
        for(String t:BREAKS.split(DIACRITICS.matcher(lower).replaceAll(""))){
            if(t.length()<2||skip.contains(t))continue;
            result.add(aliases.optString(t,t));
            if(result.size()==limit)break;
        }
        return result;
    }
    Recall(String snapshot,String sys,String firstEvent,String query)throws JSONException{
        JSONObject box=new JSONObject(snapshot);
        JSONArray stopWords=box.getJSONArray("skip");
        for(int i=0;i<stopWords.length();i++)skip.add(stopWords.getString(i));
        aliases=box.getJSONObject("synonyms");
        Set<String> words=terms(query,18);
        JSONArray rows=box.getJSONArray("rows");
        JSONObject[] best=new JSONObject[4];
        int[] scores=new int[4];
        // Input is newest-first. Ties keep the newer entry.
        for(int i=0;i<rows.length()&&!words.isEmpty();i++){
            JSONObject row=rows.getJSONObject(i);
            Set<String> tokens=terms(row.getString("text")+" "+row.optString("place"),800);
            int score=0;
            for(String w:words)if(tokens.contains(w))score+=w.length()>4?3:2;
            if(score<=scores[3])continue;
            int pos=3;
            while(pos>0&&scores[pos-1]<score){
                best[pos]=best[pos-1];scores[pos]=scores[pos-1];pos--;
            }
            best[pos]=row;scores[pos]=score;
        }
        JSONArray matches=new JSONArray();
        for(JSONObject row:best)if(row!=null)matches.put(row);
        count=matches.length();
        JSONObject result=new JSONObject().put("result",count>0?"found":"no_match").put("memories",matches);
        event=new JSONObject(firstEvent).put("memoryLookup",result).toString();
        String instruction=box.optString("ask");
        system=(instruction.isEmpty()?sys:sys.replace(instruction,"")).trim()+" "+box.getString("finish");
    }
}

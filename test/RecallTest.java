package app.fableweave;

import org.json.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;

/** Host test using Android's org.json API and the actual Java lookup path. */
public class RecallTest {
    public static void main(String[] args) throws Exception {
        String snapshot=new String(Files.readAllBytes(Paths.get(args[0])),StandardCharsets.UTF_8);
        String q=Recall.query("{\"recall\":\"swore opal\"}");
        check(q.equals("swore opal"));
        check(Recall.query("{\"recall\":\"key\",\"id\":\"other\"}").isEmpty());
        check(Recall.query("[\"secret\"]").isEmpty());
        check(Recall.query("“Do you remember?”").isEmpty());
        Recall result=new Recall(snapshot,"You are a character.","{\"event\":\"How did it go?\"}",q);
        check(result.count==1);
        JSONObject event=new JSONObject(result.event);
        check(event.getString("event").equals("How did it go?"));
        check(event.getJSONObject("memoryLookup").getJSONArray("memories").getJSONObject(0)
            .getString("text").contains("lilac"));
        check(!result.event.contains("decoy")&&!result.event.contains("synonyms"));
        check(result.system.contains("No more lookups"));
        check(new Recall(snapshot,"system","{}","swore").count==1);
        check(new Recall(snapshot,"system","{}","quartz").count==0);
        check(new Recall(snapshot,"system","{}","decoy").count==4);
        System.out.println("Android search verified against a long history, one speaker, synonyms, empty results, query validation and four-result limit.");
    }
    private static void check(boolean ok){if(!ok)throw new AssertionError();}
}

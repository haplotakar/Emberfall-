package app.fableweave;

import java.io.*;
import java.net.*;
import java.nio.file.*;
import java.lang.reflect.*;
import org.json.*;

/** Capture the real Android request without connecting to a provider. */
public final class DialogueWire {
    static ByteArrayOutputStream body;

    static final class Recorded extends HttpURLConnection {
        Recorded(URL url) {super(url);body=new ByteArrayOutputStream();}
        public void connect() {throw new AssertionError("Unexpected network connection");}
        public void disconnect() {}
        public boolean usingProxy() {return false;}
        public OutputStream getOutputStream() {
            if(!"POST".equals(getRequestMethod())||!"Bearer test".equals(getRequestProperty("Authorization"))
               ||getInstanceFollowRedirects())throw new AssertionError("Request headers");
            return body;
        }
        public int getResponseCode() {return 200;}
        public InputStream getInputStream() throws IOException {
            String answer="{\"model\":\"test/served\",\"id\":\"gen-ab_12\",\"usage\":{\"total_tokens\":495},"
                +"\"choices\":[{\"message\":{\"content\":\"I kept the cup.\"}}]}";
            return new ByteArrayInputStream(answer.getBytes("UTF-8"));
        }
    }
    static void check(Object job,String key,Object expected) throws Exception {
        Field f=job.getClass().getDeclaredField(key);
        f.setAccessible(true);
        if(!expected.equals(f.get(job)))throw new AssertionError("Receipt field "+key);
    }
    static void rejected(String body,String label)throws Exception{
        try{
            ReplyService.answer(new JSONObject(body));
            throw new AssertionError("Expected a safe failure");
        }catch(Main.ProviderFailure e){
            String text=e.getMessage();
            if(!text.contains(label)||text.contains("private"))throw new AssertionError("Unexpected diagnostics");
        }
    }
    static void replies()throws Exception{
        String parts="{\"choices\":[{\"message\":{\"content\":[{\"type\":\"text\",\"text\":\"Near \"},{\"type\":\"reasoning\",\"text\":\"private\"},{\"type\":\"text\",\"text\":\"the gate.\"}]}}]}";
        if(!"Near the gate.".equals(ReplyService.answer(new JSONObject(parts))))throw new AssertionError("Multipart text");
        rejected("{\"choices\":[{\"message\":{\"content\":null,\"reasoning\":\"private\"},\"finish_reason\":\"length\"}]}","output limit");
        rejected("{\"error\":{\"code\":402,\"message\":\"private\"}}","credits");
        rejected("{\"choices\":[{\"error\":{\"code\":429,\"message\":\"private\"}}]}","rate limiting");
        rejected("{\"choices\":[{\"finish_reason\":\"content_filter\"}]}","declined");
        rejected("{\"choices\":[{\"message\":{\"content\":\"  \",\"reasoning\":\"private\"}}]}","no visible text");
        rejected("{\"choices\":[]}","no visible text");
        if(!ReplyService.connectionFailure(new SocketTimeoutException("private")).contains("timed out"))throw new AssertionError("Timeout");
        if(!ReplyService.connectionFailure(new UnknownHostException("private")).contains("reach"))throw new AssertionError("Network");
    }
    public static void main(String[] args) throws Exception {
        replies();
        URL.setURLStreamHandlerFactory(protocol->new URLStreamHandler(){
            protected URLConnection openConnection(URL u) {
                if(!u.toString().equals("https://openrouter.ai/api/v1/chat/completions"))throw new AssertionError(u);
                return new Recorded(u);
            }
        });
        Class<?> actor=Class.forName("app.fableweave.ReplyService$Job");
        Constructor<?> create=actor.getDeclaredConstructor(String.class,String.class,String.class,String.class,String.class,String.class,int.class);
        create.setAccessible(true);
        Method remote=ReplyService.class.getDeclaredMethod("remote",actor,String.class,String.class);
        remote.setAccessible(true);
        JSONArray tests=new JSONArray(new String(Files.readAllBytes(Paths.get(args[0])),"UTF-8"));
        JSONArray actual=new JSONArray();
        for(int i=0;i<tests.length();i++){
            JSONObject row=tests.getJSONObject(i);
            String system=row.getString("system"),event=row.getString("event");
            ReplyService.LocalTurn turn=ReplyService.localTurn(system,event);
            String[] local=new String(turn.history,"UTF-8").split("\0",-1);
            if(row.optBoolean("localIncident",false)){
                if(local.length%2!=1)throw new AssertionError("Local turn count");
                JSONArray roles=new JSONArray().put(new JSONObject().put("role","system").put("content",new String(turn.system,"UTF-8")));
                for(int n=0;n<local.length;n++)
                    roles.put(new JSONObject().put("role",n%2==0?"user":"assistant").put("content",local[n]));
                actual.put(new JSONObject().put("messages",roles));continue;
            }
            if(!new String(turn.system,"UTF-8").equals(system))throw new AssertionError("Changed unrelated local header");
            Object job=create.newInstance(row.optString("jobId","test"+i),system,event,row.optString("model","test/selected"),"test","",row.optInt("limit",1024));
            if(!"I kept the cup.".equals(remote.invoke(null,job,system,event)))throw new AssertionError("Reply content");
            check(job,"generationId","gen-ab_12");
            check(job,"actualModel","test/served");
            check(job,"totalTokens",495);
            JSONObject post=new JSONObject(body.toString("UTF-8"));
            JSONArray sent=post.getJSONArray("messages");
            JSONArray compact=ReplyService.chatMessages(system,event);
            if(local.length!=sent.length()-1||compact.length()!=sent.length()||local.length%2!=1)throw new AssertionError("Local count");
            for(int j=0;j<local.length;j++){
                JSONObject line=compact.getJSONObject(j+1);
                if(!line.getString("role").equals(sent.getJSONObject(j+1).getString("role")))
                    throw new AssertionError("Remote dialogue role");
                if(j<local.length-1&&!line.getString("content").equals(sent.getJSONObject(j+1).getString("content")))
                    throw new AssertionError("Changed earlier chat line");
                if(!(j%2==0?"user":"assistant").equals(line.getString("role"))
                        ||!local[j].equals(line.getString("content").replace('\0',' ')))
                    throw new AssertionError("Local dialogue role");
            }
            actual.put(post);
        }
        Files.write(Paths.get(args[1]),actual.toString().getBytes("UTF-8"));
    }
}

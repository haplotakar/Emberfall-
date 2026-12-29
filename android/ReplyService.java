package app.fableweave;

import android.app.*;
import android.content.*;
import android.os.IBinder;
import android.os.PowerManager;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ConcurrentHashMap;

/** Inference is independent of the WebView lifecycle. Only the response is
 * written to app-private storage. Job records and intent extras never include credentials. */
public final class ReplyService extends Service {
    private static final String CHANNEL="fableweave_dialogue";
    private static final int WORK=11,READY=12;
    private static final class Job {
        final String id,sys,event,model,key,memories;
        int matches=-1;
        volatile boolean cancelled;
        volatile HttpURLConnection request;
        Job(String i,String s,String e,String m,String k,String records){id=i;sys=s;event=e;model=m;key=k;memories=records;}
    }
    private static final ConcurrentHashMap<String,Job> jobs=new ConcurrentHashMap<>();
    static boolean active(){return !jobs.isEmpty();}
    static void enqueue(Context c,String id,String sys,String event,String model,String key,String memories){
        if(!id.matches("[a-zA-Z0-9_-]{1,80}"))return;
        Job j=new Job(id,sys,event,model,key,memories);
        if(jobs.putIfAbsent(id,j)!=null)return;
        try{
            c.startForegroundService(new Intent(c,ReplyService.class).putExtra("jobId",id));
        }catch(Exception e){finish(c,j,"","Android blocked background work. Reopen the app to retry.");}
    }
    static String poll(Context c,String id){
        if(jobs.containsKey(id))return "pending";
        return c.getSharedPreferences("answers",MODE_PRIVATE).getString(id,"lost");
    }
    static void acknowledge(Context c,String id){
        c.getSharedPreferences("answers",MODE_PRIVATE).edit().remove(id).apply();
        if(Main.visible)clearReady(c);
    }
    static void clearReady(Context c){
        c.getSystemService(NotificationManager.class).cancel(READY);
    }
    static void cancel(Context c,String id){
        Job j=jobs.get(id);
        if(j!=null){
            j.cancelled=true;
            if(j.request!=null)j.request.disconnect();
            if(j.model.isEmpty()&&Main.available)Main.stopLocal();
        }
        acknowledge(c,id);
    }
    static void finish(Context c,Job j,String text,String error){
        if(!j.cancelled){
            try{
                String json=new JSONObject().put("text",text).put("error",error).put("matches",j.matches).toString();
                c.getSharedPreferences("answers",MODE_PRIVATE).edit().putString(j.id,json).commit();
            }catch(Exception ignored){}
        }
        jobs.remove(j.id);
    }
    @Override public IBinder onBind(Intent i){return null;}
    private Notification status(String text,boolean ongoing){
        Intent i=new Intent(this,Main.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi=PendingIntent.getActivity(this,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        return new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_dialog_email)
            .setContentTitle("Emberfall").setContentText(text).setContentIntent(pi)
            .setOngoing(ongoing).setAutoCancel(!ongoing).setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE).build();
    }
    private int lastStart;
    private void stopWhenIdle(){
        // Local and cloud work can complete in either order. Resolve start IDs
        // on the main thread so an older job cannot stop a newer one.
        new android.os.Handler(getMainLooper()).post(()->{
            if(jobs.isEmpty()&&stopSelfResult(lastStart))stopForeground(STOP_FOREGROUND_REMOVE);
        });
    }
    @Override public int onStartCommand(Intent i,int flags,int start){
        lastStart=start;
        NotificationManager nm=getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Character replies",NotificationManager.IMPORTANCE_LOW));
        startForeground(WORK,status("Writing your character’s reply…",true));
        String id=i==null?null:i.getStringExtra("jobId");
        if(id==null){stopWhenIdle();return START_NOT_STICKY;}
        Job j=jobs.get(id);
        if(j==null){stopWhenIdle();return START_NOT_STICKY;}
        // Limit CPU wakefulness to one user-requested job, at most ten minutes.
        PowerManager.WakeLock lock=getSystemService(PowerManager.class)
                .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Emberfall:reply");
        lock.acquire(10*60*1000L);
        (j.model.isEmpty()?Main.modelThread:Main.cloudReplies).execute(()->{
            String text="",err="";
            try{
                if(!j.cancelled){
                    text=infer(j,j.sys,j.event);
                    String query=j.memories.isEmpty()?"":Recall.query(text);
                    if(!j.cancelled&&!query.isEmpty()){
                        Recall recall=new Recall(j.memories,j.sys,j.event,query);
                        j.matches=recall.count;
                        if(!j.cancelled)text=infer(j,recall.system,recall.event);
                    }
                    if(text.trim().isEmpty())throw new IOException("Empty reply.");
                }
            }catch(Main.ProviderFailure e){err=e.getMessage();}
            catch(Throwable e){err=j.model.isEmpty()?"The local model couldn’t finish. Check free memory or the GGUF file.":"No cloud reply. Check your connection, model and API key.";}
            finally { if(lock.isHeld())lock.release(); }
            finish(this,j,text,err);
            if(!j.cancelled&&!Main.visible){
                try{nm.notify(READY,status(err.isEmpty()?"A character has replied.":"Open your story to review the last turn.",false));}
                catch(SecurityException ignored){}
            }
            stopWhenIdle();
        });
        return START_NOT_STICKY;
    }
    private static byte[] bytes(String str){return str.getBytes(StandardCharsets.UTF_8);}
    private String infer(Job j,String sys,String event)throws Exception{
        if(j.cancelled)throw new InterruptedIOException();
        if(!j.model.isEmpty())return remote(j,sys,event);
        if(!Main.available)throw new IOException("Local AI is unavailable.");
        File file=new File(getFilesDir(),"chat.gguf");
        if(!file.exists())throw new IOException("No local model installed.");
        return new String(Main.localReply(bytes(file.getPath()),bytes(sys),bytes(event)),StandardCharsets.UTF_8);
    }
    static String remote(Job j,String sys,String event)throws Exception{
        HttpURLConnection conn=(HttpURLConnection)new URL("https://openrouter.ai/api/v1/chat/completions").openConnection();
        j.request=conn;
        try{
            conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(18000);conn.setReadTimeout(75000);
            conn.setRequestMethod("POST");conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type","application/json");
            conn.setRequestProperty("Authorization","Bearer "+j.key);
            JSONArray messages=new JSONArray()
                .put(new JSONObject().put("role","system").put("content",sys))
                .put(new JSONObject().put("role","user").put("content",event));
            JSONObject data=new JSONObject().put("model",j.model).put("messages",messages).put("temperature",.82).put("max_tokens",350);
            byte[] payload=bytes(data.toString());
            conn.setFixedLengthStreamingMode(payload.length);
            if(j.cancelled)throw new InterruptedIOException();
            try(OutputStream out=conn.getOutputStream()){out.write(payload);}
            int status=conn.getResponseCode();
            if(status!=200)throw new Main.ProviderFailure(status);
            try(BufferedReader in=new BufferedReader(new InputStreamReader(conn.getInputStream(),StandardCharsets.UTF_8))){
                StringBuilder b=new StringBuilder();String line;
                while((line=in.readLine())!=null&&b.length()<500000)b.append(line);
                return new JSONObject(b.toString()).getJSONArray("choices").getJSONObject(0).getJSONObject("message").getString("content");
            }
        }finally{conn.disconnect();}
    }
}

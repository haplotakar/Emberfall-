package app.fableweave;

import android.app.*;
import android.content.*;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Base64;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** A user-initiated render outlives the activity. Job records never store or redeliver a credential.
 * Local chat and diffusion share a single model worker so their peak allocations don't overlap.
 * Finished images are published atomically before the UI or a notification can see them. */
public final class PortraitService extends Service {
    private static final String CHANNEL="emberfall_portraits", PREFS="portrait_jobs";
    private static final int WORK=21, READY=22;
    private static final Map<String,Job> live=new ConcurrentHashMap<>();
    private static final class Job {
        final String id, provider, model, prompt, key, label, reference;
        final boolean full,landscape;
        final int steps, attempt;
        final long created;
        volatile boolean cancelled,started;
        volatile HttpURLConnection request;
        volatile int progress;
        Job(String id, JSONObject o, String key,int attempt)throws Exception{
            this.id=id;this.key=key;this.attempt=attempt;
            provider=o.getString("provider");model=o.optString("model","");
            prompt=o.getString("prompt");reference=o.optString("reference","");label=o.optString("label","Portrait");
            steps=Math.max(6,Math.min(32,o.optInt("steps",18)));
            landscape=o.optBoolean("landscape",false);full=!landscape&&o.optBoolean("full",false);created=o.optLong("created",System.currentTimeMillis());
        }
        boolean local(){return provider.equals("local");}
        JSONObject info(String state,String message)throws JSONException{
            return new JSONObject().put("id",id).put("label",label).put("provider",provider)
                .put("steps",steps).put("progress",progress).put("state",state).put("full",full).put("landscape",landscape)
                .put("message",message).put("attempt",attempt).put("created",created);
        }
    }
    private Job running;
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences(PREFS,MODE_PRIVATE);}
    private static boolean valid(String id){return id!=null&&id.matches("[a-zA-Z0-9_-]{1,80}");}
    private static File output(Context c,String id){return new File(c.getFilesDir(),"portrait-"+id+".png");}
    private static File partial(Context c,String id){return new File(c.getFilesDir(),"portrait-"+id+".tmp");}
    private static void save(Context c,Job j,String status,String error){
        try{
            JSONObject obj=j.info(status,error);
            if(j.local()&&(status.equals("working")||status.equals("waiting")))obj.put("prompt",j.prompt);
            prefs(c).edit().putString(j.id,obj.toString()).commit();
        }catch(Exception ignored){}
    }
    static synchronized String enqueue(Context c,String id,String payload,String key){
        if(!valid(id)||payload==null||payload.length()>1650000||key==null||key.length()>2048)return "Invalid portrait request.";
        if(prefs(c).contains(id)||live.containsKey(id))return "This drawing is already in the studio.";
        try{
            JSONObject data=new JSONObject(payload);
            String provider=data.getString("provider");
            if(!"local".equals(provider)&&key.isEmpty())key=KeyVault.take(c,provider);
            Job j=new Job(id,data,key,0);
            if(j.prompt.trim().isEmpty()||j.prompt.length()>4000||j.label.length()>90||j.model.length()>180)return "Check the portrait description.";
            if(!j.reference.isEmpty()&&(!j.provider.equals("openrouter")||!j.reference.startsWith("data:image/jpeg;base64,")||j.reference.length()>1600000))return "Check the portrait reference.";
            if(!Arrays.asList("local","gemini","openai","openrouter").contains(j.provider))return "Unknown image provider.";
            if(j.local()&&!new File(c.getFilesDir(),"portrait.safetensors").isFile())return "Install the portrait model first.";
            if(!j.local()&&(key.isEmpty()||j.model.isEmpty()))return "Enter the model name and API key.";
            if(!live.isEmpty())return "Another drawing is in progress. Open the portrait studio to check it.";
            if(c.getFilesDir().getUsableSpace()<40000000L)return "Free some space for this picture first.";
            live.put(id,j);save(c,j,"waiting","");
            try{c.startForegroundService(new Intent(c,PortraitService.class).putExtra("job",id));}
            catch(Exception ex){live.remove(id);prefs(c).edit().remove(id).commit();return "Android blocked the render. Start it while Emberfall is open.";}
            return "";
        }catch(Exception ex){return "The portrait request could not be prepared.";}
    }
    static String list(Context c){
        JSONArray result=new JSONArray();
        for(Map.Entry<String,?> e:prefs(c).getAll().entrySet()){
            try{
                String id=e.getKey();
                if(!valid(id))continue;
                JSONObject info=new JSONObject((String)e.getValue());info.remove("prompt");
                Job j=live.get(id);
                if(j!=null){
                    info.put("progress",j.progress);
                    if(j.cancelled)info.put("state","stopping");
                }else if(output(c,id).isFile())info.put("state","ready");
                else if(!info.optString("state").equals("failed")){
                    info.put("state","interrupted");
                    info.put("message",info.optString("provider").equals("local")?
                        "Android interrupted this drawing. You can start it again from the beginning.":
                        "The request was interrupted. Check your provider before retrying. It may have used credits.");
                }
                result.put(info);
            }catch(Exception ignored){}
        }
        return result.toString();
    }
    static synchronized String retry(Context c,String id){
        if(!valid(id)||!live.isEmpty()||output(c,id).exists())return "The portrait is busy or ready.";
        try{
            JSONObject info=new JSONObject(prefs(c).getString(id,"{}"));
            if(!info.optString("provider").equals("local")||!info.has("prompt"))return "Choose the character and create a new drawing.";
            String old=info.toString();prefs(c).edit().remove(id).commit();
            String err=enqueue(c,id,old,"");
            if(!err.isEmpty())prefs(c).edit().putString(id,old).commit();
            return err;
        }catch(Exception ex){return "Choose the character and create a new drawing.";}
    }
    static synchronized void discard(Context c,String id){
        if(!valid(id))return;
        Job job=live.get(id);
        if(job!=null){
            job.cancelled=true;
            if(job.request!=null)job.request.disconnect();
            return;
        }
        prefs(c).edit().remove(id).commit();output(c,id).delete();partial(c,id).delete();
    }
    static String picture(Context c,String id){
        if(!valid(id))return "";
        File f=output(c,id);
        if(!f.isFile()||f.length()<=0||f.length()>12000000)return "";
        try(DataInputStream in=new DataInputStream(new FileInputStream(f))){
            byte[] data=new byte[(int)f.length()];in.readFully(data);
            return "data:image/png;base64,"+Base64.encodeToString(data,Base64.NO_WRAP);
        }catch(IOException ex){return "";}
    }
    private Notification notice(String text,boolean working,int done,int steps){
        Intent tap=new Intent(this,Main.class).setAction("app.fableweave.PORTRAITS").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open=PendingIntent.getActivity(this,21,tap,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_menu_gallery)
            .setContentTitle("Emberfall · Portrait studio").setContentText(text).setContentIntent(open)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setOngoing(working).setAutoCancel(!working).setOnlyAlertOnce(true);
        if(working)b.setProgress(steps,done,done<=0);
        return b.build();
    }
    private void update(int code,Notification n){
        try{getSystemService(NotificationManager.class).notify(code,n);}catch(SecurityException ignored){}
    }
    public void paintingProgress(int step,int total){
        Job j=running;
        if(j==null||j.cancelled||total!=j.steps||step<=j.progress||step>total)return;
        j.progress=step;
        update(WORK,notice(step==total?"Finishing the image…":"Drawing · "+step+" of "+total,true,step,total));
    }
    private native int[] paint(byte[] file,byte[] prompt,int steps,int height);
    private static byte[] bytes(String s){return s.getBytes(StandardCharsets.UTF_8);}
    @Override public IBinder onBind(Intent i){return null;}
    @Override public int onStartCommand(Intent i,int flags,int start){
        NotificationManager nm=getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Portrait progress",NotificationManager.IMPORTANCE_LOW));
        startForeground(WORK,notice("Preparing a portrait…",true,0,1));
        final String id=i==null?null:i.getStringExtra("job");
        if(!valid(id)){stopSelf(start);return START_NOT_STICKY;}
        Job next=live.get(id);
        if(next==null&&!output(this,id).isFile()){
            try{
                JSONObject old=new JSONObject(prefs(this).getString(id,"{}"));
                // A single restart after Android reclaims the process. A remote POST
                // may already have been billed, so never submit it again.
                if(old.optString("provider").equals("local")&&old.has("prompt")&&old.optInt("attempt")==0&&live.isEmpty()){
                    next=new Job(id,old,"",1);live.put(id,next);
                }
            }catch(Exception ignored){}
        }
        if(next==null){stopSelf(start);return START_NOT_STICKY;}
        if(next.started)return START_REDELIVER_INTENT;
        next.started=true;
        final Job j=next;
        (j.local()?Main.modelThread:Main.cloudImages).execute(()->process(j,start));
        return j.local()?START_REDELIVER_INTENT:START_NOT_STICKY;
    }
    private void process(Job j,int start){
        PowerManager.WakeLock lock=getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Emberfall:portrait");
        String error="";
        File tmp=partial(this,j.id);
        running=j;
        try{
            lock.acquire(120*60*1000L);
            save(this,j,"working","");
            if(!j.cancelled){
                Bitmap bitmap;
                if(j.local()){
                    if(Main.available)Main.releaseLocal();
                    System.loadLibrary("fableart");
                    int w=j.landscape?768:512,h=j.landscape?448:j.full?768:512;
                    int[] pixels=paint(bytes(new File(getFilesDir(),"portrait.safetensors").getPath()),bytes(j.prompt),j.steps,h);
                    bitmap=Bitmap.createBitmap(pixels,w,h,Bitmap.Config.ARGB_8888);
                }else{
                    update(WORK,notice("Waiting for the image provider…",true,0,1));
                    bitmap=remote(j);
                }
                try(FileOutputStream stream=new FileOutputStream(tmp)){
                    if(!bitmap.compress(Bitmap.CompressFormat.PNG,100,stream))throw new IOException();
                    stream.getFD().sync();
                }finally{bitmap.recycle();}
                if(tmp.length()>12000000||!tmp.renameTo(output(this,j.id)))throw new IOException();
            }
        }catch(Main.ProviderFailure ex){
            error=ex.getMessage();
        }catch(Throwable ex){
            error=j.local()?"Drawing stopped. Check available memory and try a smaller portrait.":
                "The image provider did not return a usable picture. Check your model, account and connection before retrying.";
        }finally{
            tmp.delete();running=null;
            if(lock.isHeld())lock.release();
        }
        synchronized(PortraitService.class){
            if(j.cancelled){output(this,j.id).delete();prefs(this).edit().remove(j.id).commit();}
            else save(this,j,error.isEmpty()?"ready":"failed",error);
            live.remove(j.id);
        }
        if(!j.cancelled)update(READY,notice(error.isEmpty()?"Portrait ready. Tap to review it.":"Open the studio to review the render.",false,0,1));
        stopForeground(STOP_FOREGROUND_REMOVE);stopSelf(start);
    }
    private static Bitmap remote(Job j)throws Exception{
        boolean gemini=j.provider.equals("gemini"),openai=j.provider.equals("openai");
        String address=gemini?"https://generativelanguage.googleapis.com/v1beta/models/"+URLEncoder.encode(j.model,"UTF-8")+":generateContent":
            openai?"https://api.openai.com/v1/images/generations":"https://openrouter.ai/api/v1/images";
        String ratio=j.landscape?"16:9":j.full?"2:3":"1:1",prompt=j.landscape?j.prompt:"Original illustration. One fully clothed adult. No nudity or sexual imagery. "+j.prompt;
        JSONObject post=new JSONObject();
        if(gemini){
            post.put("contents",new JSONArray().put(new JSONObject().put("parts",new JSONArray().put(new JSONObject().put("text",prompt)))));
            post.put("generationConfig",new JSONObject().put("responseModalities",new JSONArray().put("TEXT").put("IMAGE"))
                    .put("imageConfig",new JSONObject().put("aspectRatio",ratio)));
        }else if(openai)post.put("model",j.model).put("n",1).put("prompt",prompt).put("size",j.landscape?"1536x1024":j.full?"1024x1536":"1024x1024").put("quality","medium");
        else {
            post.put("model",j.model).put("prompt",j.prompt).put("aspect_ratio",ratio);
            if(j.model.equals("krea/krea-2-medium")||j.model.equals("krea/krea-2-medium-turbo"))post.put("resolution","1K");
            else post.put("response_format","b64_json");
            if(!j.reference.isEmpty()){
                JSONObject ref=new JSONObject().put("type","image_url").put("image_url",new JSONObject().put("url",j.reference));
                post.put("input_references",new JSONArray().put(ref));
            }
        }
        HttpURLConnection conn=(HttpURLConnection)new URL(address).openConnection();
        j.request=conn;
        try{
            conn.setInstanceFollowRedirects(false);conn.setConnectTimeout(20000);conn.setReadTimeout(240000);
            conn.setRequestMethod("POST");conn.setDoOutput(true);
            conn.setRequestProperty("Content-Type","application/json");
            conn.setRequestProperty(gemini?"x-goog-api-key":"Authorization",gemini?j.key:"Bearer "+j.key);
            byte[] body=bytes(post.toString());conn.setFixedLengthStreamingMode(body.length);
            try(OutputStream out=conn.getOutputStream()){out.write(body);}
            int status=conn.getResponseCode();
            if(status!=200)throw new Main.ProviderFailure(status);
            ByteArrayOutputStream buffer=new ByteArrayOutputStream();
            try(InputStream in=conn.getInputStream()){
                byte[] b=new byte[32768];int n;
                while((n=in.read(b))!=-1){
                    if(j.cancelled||buffer.size()+n>22000000)throw new IOException();
                    buffer.write(b,0,n);
                }
            }
            JSONObject json=new JSONObject(buffer.toString("UTF-8"));
            String encoded=null;
            if(gemini){
                JSONArray parts=json.getJSONArray("candidates").getJSONObject(0).getJSONObject("content").getJSONArray("parts");
                for(int i=0;i<parts.length();i++){
                    JSONObject data=parts.getJSONObject(i).optJSONObject("inlineData");
                    if(data!=null&&data.optString("mimeType").startsWith("image/")){encoded=data.getString("data");break;}
                }
            }else encoded=json.getJSONArray("data").getJSONObject(0).getString("b64_json");
            if(encoded==null)throw new IOException();
            byte[] data=Base64.decode(encoded,Base64.DEFAULT);
            BitmapFactory.Options opt=new BitmapFactory.Options();opt.inJustDecodeBounds=true;
            BitmapFactory.decodeByteArray(data,0,data.length,opt);
            if(opt.outHeight<1||opt.outWidth<1||(long)opt.outHeight*opt.outWidth>56000000)throw new IOException();
            opt.inJustDecodeBounds=false;opt.inSampleSize=1;
            while(Math.max(opt.outWidth,opt.outHeight)/opt.inSampleSize>2048)opt.inSampleSize*=2;
            Bitmap image=BitmapFactory.decodeByteArray(data,0,data.length,opt);
            if(image==null)throw new IOException();
            return image;
        }finally{j.request=null;conn.disconnect();}
    }
}

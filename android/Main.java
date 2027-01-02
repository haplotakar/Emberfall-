package app.fableweave;

import android.app.*;
import android.os.*;
import android.view.*;
import android.widget.*;
import android.graphics.*;
import android.net.Uri;
import android.webkit.*;
import android.content.*;
import android.database.Cursor;
import android.provider.OpenableColumns;
import android.util.Base64;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import org.json.JSONObject;

public class Main extends Activity {
    static final String ORIGIN="https://appassets.androidplatform.net/";
    static final int PICK=10,EXPORT=11,MODEL=12,PICTURE=13,CARD=14;
    // Chat runs independently of the network workers.
    static final ExecutorService modelThread=Executors.newSingleThreadExecutor();
    static final ExecutorService cloudReplies=Executors.newSingleThreadExecutor();
    static final ExecutorService cloudImages=Executors.newSingleThreadExecutor();

    static final class ProviderFailure extends java.io.IOException{
        ProviderFailure(int status){super(message(status));}
        ProviderFailure(String reason){super(reason);}
        static String message(int status){
            switch(status){
                case 400:case 422:return "The provider could not use that request. Check the model and description.";
                case 401:return "The provider rejected the API key. Replace the saved key and try again.";
                case 402:return "The provider reported insufficient credits. Check the account balance.";
                case 403:return "The provider declined this request. Check its account settings and content rules.";
                case 404:return "The model was not found. Check the model ID or choose another model.";
                case 429:return "The provider is rate limiting requests. Wait before trying again.";
                default:return "The provider returned HTTP "+status+". Check recent activity before trying again.";
            }
        }
    }
    static final ExecutorService io=Executors.newSingleThreadExecutor();
    static final boolean available;
    static {
        boolean success=false;
        try {System.loadLibrary("ember");success=true;}catch(UnsatisfiedLinkError error){}
        available=success;
    }
    static native byte[] localReply(byte[] path,byte[] sys,byte[] user);
    static native void stopLocal();
    static native void releaseLocal();
    private static byte[] bytes(String text){return text.getBytes(StandardCharsets.UTF_8);}
    private WebView web;
    private ValueCallback<Uri[]> openResult;
    private String backup,exportPicture;
    private BackupFile staged;
    private synchronized BackupFile takeSave(){
        BackupFile file=staged;staged=null;return file;
    }
    private synchronized void discardSave(){
        if(staged!=null){staged.close();staged=null;}
    }
    private Uri pending;
    private boolean ready,keyboardVisible;
    private File model;
    private volatile boolean importing=false;
    @Override public void onCreate(Bundle saved){
        super.onCreate(saved);
        model=new File(getFilesDir(),"chat.gguf");
        io.execute(()->BackupFile.clearOld(getCacheDir()));
        getWindow().setStatusBarColor(0xff10131b);getWindow().setNavigationBarColor(0xff10131b);
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(0xff10131b);
        web=new WebView(this);web.setBackgroundColor(0xff10131b);
        root.addView(web);setContentView(root);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,ins)->{
                Insets i=ins.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);
                boolean visible=ins.isVisible(WindowInsets.Type.ime());
                if(visible!=keyboardVisible){
                    keyboardVisible=visible;
                    web.post(()->js("window.onEmberKeyboard?.("+visible+")"));
                }
                return WindowInsets.CONSUMED;
            });
            root.requestApplyInsets();
        }
        WebSettings ws=web.getSettings();
        ws.setJavaScriptEnabled(true);ws.setDomStorageEnabled(true);ws.setAllowFileAccess(false);
        ws.setAllowContentAccess(false);ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        ws.setJavaScriptCanOpenWindowsAutomatically(false);ws.setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptCookie(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
                String url=req.getUrl().toString();
                if(url.startsWith("https://generativelanguage.googleapis.com/v1beta/models/")||url.equals("https://openrouter.ai/api/v1/chat/completions")||url.equals("https://openrouter.ai/api/v1/models")||url.equals("https://openrouter.ai/api/v1/images/models")||url.matches("https://openrouter[.]ai/api/v1/images/models/[a-zA-Z0-9_.~-]+/[a-zA-Z0-9_.:~+-]+/endpoints")||url.equals("https://openrouter.ai/api/v1/images")||url.equals("https://api.openai.com/v1/images/generations"))return null;
                if(url.startsWith(ORIGIN)){
                    String path=req.getUrl().getPath().substring(1);
                    if(path.isEmpty())path="index.html";
                    if(path.matches("[a-zA-Z0-9_./-]+")&&!path.contains("..")){
                        String ext=path.substring(path.lastIndexOf('.')+1);
                        String mime=ext.equals("js")?"text/javascript":ext.equals("css")?"text/css":ext.equals("woff2")?"font/woff2":ext.equals("webmanifest")?"application/manifest+json":ext.equals("webp")?"image/webp":ext.equals("svg")?"image/svg+xml":ext.equals("png")?"image/png":"text/html";
                        try {
                            WebResourceResponse local=new WebResourceResponse(mime,"utf-8",getAssets().open(path));
                            java.util.HashMap<String,String> headers=new java.util.HashMap<>();
                            headers.put("Cache-Control","no-store");
                            headers.put("Content-Security-Policy","default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src https://generativelanguage.googleapis.com https://openrouter.ai https://api.openai.com; frame-src 'none'; object-src 'none'; base-uri 'none'");
                            local.setResponseHeaders(headers);return local;
                        }catch(IOException ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView view,String url){ready=true;deliverImage();}
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(openResult!=null)openResult.onReceiveValue(null);openResult=cb;
                String[] types=params.getAcceptTypes();
                pick(PICK,types.length>0&&types[0].startsWith("image")?"image/*":"*/*");
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(),"EmberNative");
        receive(getIntent());web.loadUrl(ORIGIN+"index.html");
    }
    private void notifyUser(String text){runOnUiThread(()->Toast.makeText(Main.this,text,Toast.LENGTH_LONG).show());}
    private void js(String script){runOnUiThread(()->{if(web!=null&&!isFinishing())web.evaluateJavascript(script,null);});}
    private String quote(String s){return JSONObject.quote(s);}
    private void pick(int code,String type){
        Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type);
        try{startActivityForResult(intent,code);}catch(ActivityNotFoundException e){
            if(openResult!=null){openResult.onReceiveValue(null);openResult=null;}
            notifyUser("No document picker found.");
        }
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);receive(i);}
    private void receive(Intent i){
        if("app.fableweave.PORTRAITS".equals(i.getAction())){studio=true;if(ready)js("window.showStudio?.()");}
        if(Intent.ACTION_SEND.equals(i.getAction())&&i.getType()!=null&&i.getType().startsWith("image/")){
            Parcelable value=i.getParcelableExtra(Intent.EXTRA_STREAM);
            if(value instanceof Uri&&"content".equals(((Uri)value).getScheme())){pending=(Uri)value;deliverImage();}
        }
    }
    private void deliverImage(){
        if(!ready||pending==null)return;
        Uri image=pending;pending=null;
        io.execute(()->{
            try{
                BitmapFactory.Options opt=new BitmapFactory.Options();opt.inJustDecodeBounds=true;
                try(InputStream src=getContentResolver().openInputStream(image)){BitmapFactory.decodeStream(src,null,opt);}
                int max=Math.max(opt.outWidth,opt.outHeight);
                if(max<1||max>18000)throw new IOException();
                opt.inJustDecodeBounds=false;opt.inSampleSize=Math.max(1,max/900);
                Bitmap decoded;
                try(InputStream src=getContentResolver().openInputStream(image)){decoded=BitmapFactory.decodeStream(src,null,opt);}
                if(decoded==null)throw new IOException();
                ByteArrayOutputStream out=new ByteArrayOutputStream();decoded.compress(Bitmap.CompressFormat.JPEG,90,out);decoded.recycle();
                js("window.receivePortrait?.('data:image/jpeg;base64,"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP)+"')");
            }catch(Exception e){notifyUser("Couldn't open the shared image. Try importing it from Files.");}
        });
    }
    @Override protected void onActivityResult(int req,int status,Intent data){
        super.onActivityResult(req,status,data);
        Uri uri=status==RESULT_OK&&data!=null?data.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        final Uri doc=uri;
        if(req==PICK&&openResult!=null){openResult.onReceiveValue(doc==null?null:new Uri[]{doc});openResult=null;}
        if(req==EXPORT){
            final BackupFile stage=takeSave();
            if(doc==null){if(stage!=null)stage.close();}
            else if(stage==null)notifyUser("Export interrupted. Open Emberfall and export again.");
            else io.execute(()->{
                try(BackupFile file=stage;OutputStream out=getContentResolver().openOutputStream(doc,"wt")){
                    file.copyTo(out);
                }catch(Exception e){notifyUser("Backup failed. Choose a different folder.");return;}
                notifyUser("Backup saved.");
            });
        }
        if(req==CARD){
            String value=backup;backup=null;
            if(doc!=null&&value!=null)io.execute(()->{
                try(OutputStream out=getContentResolver().openOutputStream(doc,"wt")){out.write(bytes(value));out.flush();notifyUser("Character card saved.");}
                catch(Exception e){notifyUser("Could not save the character card.");}
            });
        }
        if(req==PICTURE){
            final String id=exportPicture;exportPicture=null;
            if(doc!=null&&id!=null)io.execute(()->{
                try(OutputStream out=getContentResolver().openOutputStream(doc,"wt")){
                    String encoded=PortraitService.picture(Main.this,id);
                    if(encoded.isEmpty())throw new IOException();
                    out.write(Base64.decode(encoded.substring(encoded.indexOf(',')+1),Base64.DEFAULT));out.flush();
                    notifyUser("Picture saved.");
                }catch(Exception e){notifyUser("Picture could not be saved.");}
            });
        }
        if(req==MODEL&&doc!=null)installModel(doc);
    }
    private void installModel(Uri doc){
        importing=true;notifyUser("Copying the model into Emberfall. Keep the app open.");
        js("window.importProgress?.(0)");
        modelThread.execute(()->{
            File temp=new File(getFilesDir(),"incoming.gguf");
            try{
                String label="Local model";
                long size=0;
                try(Cursor c=getContentResolver().query(doc,new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE},null,null,null)){
                    if(c!=null&&c.moveToFirst()){label=c.getString(0);size=c.getLong(1);}
                }
                if(size>getFilesDir().getUsableSpace()-300000000L)throw new IOException("Not enough free space to copy the model.");
                try(InputStream input=getContentResolver().openInputStream(doc);
                    BufferedInputStream in=new BufferedInputStream(input);FileOutputStream out=new FileOutputStream(temp)){
                    if(in.read()!='G'||in.read()!='G'||in.read()!='U'||in.read()!='F')throw new IOException("Choose a single .gguf model file.");
                    out.write(bytes("GGUF"));byte[] buf=new byte[1024*256];int n;long total=4,reported=0;
                    while((n=in.read(buf))!=-1){
                        total+=n;if(total>13000000000L)throw new IOException("Choose a model smaller than 13 GB.");
                        out.write(buf,0,n);
                        if(total-reported>67108864){reported=total;js("window.importProgress?.("+(total/1048576)+")");}
                    }
                    if(total<1000000L||(size>0&&size!=total))throw new IOException("The GGUF file is incomplete.");
                    out.getFD().sync();
                }
                if(available)releaseLocal();
                if(!temp.renameTo(model))throw new IOException("Model could not be saved.");
                getPreferences(MODE_PRIVATE).edit().putString("model",label).apply();
                js("window.onModelChange?.(true,'')");
            }catch(Exception e){
                temp.delete();js("window.onModelChange?.(false,"+quote(e.getMessage()==null?"Import failed.":e.getMessage())+")");
            }finally{importing=false;}
        });
    }
    private volatile boolean studio;
    // Upgrade cleanup is opt-in. Only the retired downloader wrote these two
    // files. Studio art, world saves and imported chat models are separate.
    private File[] oldImageDownloads(){
        return new File[]{new File(getFilesDir(),"portrait.safetensors"),new File(getFilesDir(),"image.part")};
    }
    private void keepAwake(boolean on){
        runOnUiThread(()->{if(web!=null)web.setKeepScreenOn(on);});
    }
    static volatile boolean visible;
    @Override protected void onStart(){super.onStart();visible=true;ReplyService.clearReady(this);}
    @Override protected void onStop(){visible=false;super.onStop();}
    public class Bridge {
        @JavascriptInterface public boolean hasApiKey(String provider){return KeyVault.has(Main.this,provider);}
        @JavascriptInterface public boolean saveApiKey(String provider,String key){return KeyVault.save(Main.this,provider,key);}
        @JavascriptInterface public boolean forgetApiKey(String provider){return KeyVault.forget(Main.this,provider);}
        @JavascriptInterface public String startReply(String id,String sys,String event,String model,String key,int limit){
            return startCharacterReply(id,sys,event,model,key,"",limit);
        }
        @JavascriptInterface public String startCharacterReply(String id,String sys,String event,String model,String key,String memories,int limit){
            return enqueueDialogue(id,sys,event,model,key,memories,"openrouter",limit);
        }
        // No provider name is accepted from the WebView. Portraits and
        // regular dialogue always use their original credential slot.
        @JavascriptInterface public String startAlternateReply(String id,String sys,String event,String model,String memories,int limit){
            if(model==null||model.isEmpty())return "Choose a second OpenRouter model.";
            return enqueueDialogue(id,sys,event,model,"",memories,"openrouter2",limit);
        }
        private String enqueueDialogue(String id,String sys,String event,String model,String key,String memories,String provider,int limit){
            if(memories==null||memories.length()>9000000)return "Character memory is too large for this request.";
            if(model==null||key==null)return "Missing dialogue settings.";
            if(!model.isEmpty()&&key.isEmpty()){
                key=KeyVault.take(Main.this,provider);
                if(key.isEmpty())return "openrouter2".equals(provider)?
                    "Enter your second key again in Character dialogue.":"Enter your OpenRouter key again in Character dialogue.";
            }
            ReplyService.enqueue(Main.this,id,sys,event,model,key,memories,limit);
            return "";
        }
        @JavascriptInterface public String readReply(String id){return ReplyService.poll(Main.this,id);}
        @JavascriptInterface public void ackReply(String id){ReplyService.acknowledge(Main.this,id);}
        @JavascriptInterface public void abortReply(String id){ReplyService.cancel(Main.this,id);}
        @JavascriptInterface public void notifications(){runOnUiThread(()->{
            if(Build.VERSION.SDK_INT>=33)requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},101);
            else notifyUser("Replies and portraits use your notification settings.");
        });}
        @JavascriptInterface public long oldImageBytes(){
            long size=0;
            for(File file:oldImageDownloads())if(file.isFile())size+=file.length();
            return size;
        }
        @JavascriptInterface public boolean clearOldImageDownload(){
            boolean ok=true;
            for(File file:oldImageDownloads())if(file.isFile()&&!file.delete())ok=false;
            return ok;
        }
        @JavascriptInterface public void download(){
            if(importing)return;
            importing=true;keepAwake(true);
            modelThread.execute(()->{
                String result="";
                try{
                    if(available)releaseLocal();
                    Models.install(Main.this,model,n->js("window.downloadProgress?.("+n+")"));
                    getPreferences(MODE_PRIVATE).edit().putString("model","Stheno 8B · Q4_K_M").apply();
                }catch(Exception e){result=e.getMessage()==null?"Download failed.":e.getMessage();}
                finally{importing=false;keepAwake(false);js("window.downloadDone?.("+quote(result)+")");}
            });
        }
        @JavascriptInterface public void pauseDownload(){Models.cancel=true;}
        @JavascriptInterface public String newPicture(String id,String payload,String key){
            if(importing)return "Wait for the model installation to finish.";
            return PortraitService.enqueue(Main.this,id,payload,key);
        }
        @JavascriptInterface public boolean studioRequested(){boolean wanted=studio;studio=false;return wanted;}
        @JavascriptInterface public String listPictures(){return PortraitService.list(Main.this);}
        @JavascriptInterface public String readPicture(String id){return PortraitService.picture(Main.this,id);}
        @JavascriptInterface public void removePicture(String id){PortraitService.discard(Main.this,id);}

        @JavascriptInterface public void exportPicture(String id){
            if(id==null||!id.matches("[a-zA-Z0-9_-]{1,80}"))return;
            exportPicture=id;runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("image/png").putExtra(Intent.EXTRA_TITLE,"Emberfall-portrait.png"),PICTURE));
        }
        @JavascriptInterface public void exportCard(String data){
            if(data.length()>12000000){notifyUser("Choose a smaller portrait for this card.");return;}
            backup=data;
            runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                .putExtra(Intent.EXTRA_TITLE,"Emberfall-character.json"),CARD));
        }
        @JavascriptInterface public boolean beginSave(int count){
            synchronized(Main.this){
                if(staged!=null)return false;
                try{staged=new BackupFile(getCacheDir(),count);return true;}
                catch(IOException e){return false;}
            }
        }
        @JavascriptInterface public boolean savePart(String data){
            synchronized(Main.this){
                if(staged==null)return false;
                try{staged.append(data);return true;}
                catch(IOException e){discardSave();return false;}
            }
        }
        @JavascriptInterface public void cancelSave(){discardSave();}
        @JavascriptInterface public boolean finishSave(){
            synchronized(Main.this){
                if(staged==null)return false;
                try{staged.finish();}catch(IOException e){discardSave();return false;}
            }
            runOnUiThread(()->{
                try{
                    startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT)
                        .addCategory(Intent.CATEGORY_OPENABLE).setType("application/json")
                        .putExtra(Intent.EXTRA_TITLE,"Emberfall-save.json"),EXPORT);
                }catch(ActivityNotFoundException e){discardSave();notifyUser("No file picker available.");}
            });
            return true;
        }
        @JavascriptInterface public void modelInfo(){
            final String url="https://huggingface.co/bartowski/L3-8B-Stheno-v3.2-GGUF";
            runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));}catch(ActivityNotFoundException e){notifyUser("No browser available.");}});
        }
        @JavascriptInterface public void openGPT(String prompt){
            runOnUiThread(()->{
                ((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Portrait prompt",prompt));
                try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://chatgpt.com/")));}catch(ActivityNotFoundException e){notifyUser("Prompt copied. Open ChatGPT and paste it.");}
            });
        }
        @JavascriptInterface public void chooseModel(){if(!importing)runOnUiThread(()->pick(MODEL,"*/*"));}
        @JavascriptInterface public boolean hasModel(){return available&&model.isFile()&&!importing;}
        @JavascriptInterface public String modelName(){return getPreferences(MODE_PRIVATE).getString("model","Local AI");}
        @JavascriptInterface public void respond(String id,String sys,String user){
            modelThread.execute(()->{
                try{
                    if(!hasModel())throw new IllegalStateException("No local model is loaded.");
                    ReplyService.LocalTurn turn=ReplyService.localTurn(sys,user);
                    String result=new String(localReply(bytes(model.getPath()),turn.system,turn.history),StandardCharsets.UTF_8);
                    js("window.onEmberReply?.("+quote(id)+","+quote(result)+",'')");
                }catch(Throwable e){js("window.onEmberReply?.("+quote(id)+",'',"+quote(e.getMessage()==null?"Could not run this model.":e.getMessage())+")");}
            });
        }
        @JavascriptInterface public void cancel(){if(available)stopLocal();}
        @JavascriptInterface public void unload(){if(available)modelThread.execute(Main::releaseLocal);}
        @JavascriptInterface public void removeModel(){if(available)modelThread.execute(()->{releaseLocal();model.delete();notifyUser("Private copy removed.");});}
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("window.tryBack?.()===true",result->{if(!"true".equals(result))moveTaskToBack(true);});
    }
    @Override protected void onDestroy(){
        if(available&&!ReplyService.active()){stopLocal();modelThread.execute(Main::releaseLocal);}
        if(web!=null){web.destroy();web=null;}discardSave();super.onDestroy();
    }
}

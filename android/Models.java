package app.fableweave;

import android.content.Context;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Locale;
final class Models {
    static final String artUrl="https://huggingface.co/Meina/MeinaMix/resolve/main/MeinaPastelV2%20-%20baked%20VAE-%20pruned.safetensors";
    static final String chatUrl="https://huggingface.co/bartowski/L3-8B-Stheno-v3.2-GGUF/resolve/main/L3-8B-Stheno-v3.2-Q4_K_M.gguf";
    static final String artHash="78e31334ea9953dc5b49001f24f2eaa7627e45041730b50c2d9325fbba30aa02";
    static final String chatHash="8e98c1953f9c04e060fd9640bbe866685c844363a2360f09099b79c6c9195fc4";
    interface Update {void progress(int percent);}
    static volatile boolean cancel;
    static void install(Context c,boolean image,File dest,Update callback)throws Exception{
        cancel=false;
        File part=new File(c.getFilesDir(),image?"image.part":"text.part");
        long bytes=image?2132651163L:4920734240L;
        if(part.length()>bytes)part.delete();
        if(c.getFilesDir().getUsableSpace()<bytes-part.length()+250000000L)
            throw new IOException("Free more storage before downloading.");
        if(part.length()<bytes){
            HttpURLConnection conn=null;
            URL url=new URL(image?artUrl:chatUrl);
            for(int i=0;i<8;i++){
                if(!url.getProtocol().equals("https"))throw new IOException("Download needs HTTPS.");
                conn=(HttpURLConnection)url.openConnection();
                conn.setRequestProperty("Accept-Encoding","identity");
                conn.setInstanceFollowRedirects(false);
                if(part.length()>0)conn.setRequestProperty("Range","bytes="+part.length()+"-");
                conn.setConnectTimeout(20000);conn.setReadTimeout(60000);
                int status=conn.getResponseCode();
                if(status==200||status==206)break;
                if(status<300||status>=400)throw new IOException("Model download returned HTTP "+status+". Retry later.");
                url=new URL(url,conn.getHeaderField("Location"));conn.disconnect();conn=null;
            }
            if(conn==null)throw new IOException("Download link failed.");
            boolean append=conn.getResponseCode()==206;
            try(InputStream in=conn.getInputStream();FileOutputStream out=new FileOutputStream(part,append)){
                long done=append?part.length():0;
                byte[] buf=new byte[256*1024];int size,last=-1;
                while((size=in.read(buf))!=-1){
                    if(cancel)throw new IOException("Download paused. Select Download again to resume.");
                    done+=size;
                    if(done>bytes)throw new IOException("Model size changed. Installation stopped.");
                    out.write(buf,0,size);int pct=(int)(done*100/bytes);
                    if(last!=pct){callback.progress(pct);last=pct;}
                }
                out.getFD().sync();
            }finally{conn.disconnect();}
        }
        if(part.length()!=bytes)throw new IOException("Incomplete file. Select Download to resume.");
        callback.progress(100);
        MessageDigest sha=MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(part)){
            byte[] buf=new byte[1024*512];int size;
            while((size=in.read(buf))!=-1){if(cancel)throw new IOException("Verification paused.");sha.update(buf,0,size);}
        }
        StringBuilder text=new StringBuilder();
        for(byte b:sha.digest())text.append(String.format(Locale.US,"%02x",b&255));
        if(!text.toString().equals(image?artHash:chatHash)){part.delete();throw new IOException("File verification failed. Download again.");}
        if(!part.renameTo(dest))throw new IOException("Couldn't save the model.");
    }
}

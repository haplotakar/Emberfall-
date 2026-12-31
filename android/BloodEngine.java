package app.fableweave;

import android.webkit.JavascriptInterface;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.util.Base64;

// Dedicated bridge for the experimental package. No filesystem, network,
// model access or player text crosses this interface. Only the packed public
// town state, seed and numeric rules are passed to the native simulator.
public final class BloodEngine {
    private static final int WORDS=208, HEADER=WORDS*4, LIMIT=120*417*24;
    private static final int NATIVE_ABI;
    private static native int version();
    private static native int simulate(int[] meta, byte[] pages);

    static {
        int loaded=0;
        try {
            System.loadLibrary("bloodbridge");
            loaded=version();
        } catch(LinkageError ignored) {
            // The independently compiled Blood WebAssembly module still works.
        }
        NATIVE_ABI=loaded;
    }

    @JavascriptInterface public int abi(){return NATIVE_ABI;}

    @JavascriptInterface public String advance(String header,String input){
        if(NATIVE_ABI!=1||header==null||input==null||
           header.length()!=4*((HEADER+2)/3)||input.length()>LIMIT/3*4||input.length()%32!=0)return "";
        try{
            byte[] meta=Base64.getDecoder().decode(header);
            if(meta.length!=HEADER)return "";
            int[] words=new int[WORDS];
            ByteBuffer.wrap(meta).order(ByteOrder.LITTLE_ENDIAN).asIntBuffer().get(words);
            int target=words[1],n=words[11];
            if(target<1000||target>50000||n<1||n>120||words[10]!=0)return "";
            int stride=((target+119)/120)*24;
            byte[] pages=new byte[n*stride],old=Base64.getDecoder().decode(input);
            int k=0;
            for(int i=0;i<n;i++){
                int rows=words[88+i];
                if(rows<0||rows>stride/24||rows*24>old.length-k)return "";
                System.arraycopy(old,k,pages,i*stride,rows*24);
                k+=rows*24;
            }
            if(k!=old.length||simulate(words,pages)!=0)return "";
            // Return just the populated part of each page. Its length is a
            // multiple of three so base64 records can be sliced without padding.
            k=0;
            for(int i=0;i<n;i++){
                int rows=words[88+i];
                if(rows<0||rows>stride/24)return "";
                System.arraycopy(pages,i*stride,pages,k,rows*24);
                k+=rows*24;
            }
            ByteBuffer.wrap(meta).order(ByteOrder.LITTLE_ENDIAN).asIntBuffer().put(words);
            byte[] live=k==pages.length?pages:java.util.Arrays.copyOf(pages,k);
            return Base64.getEncoder().encodeToString(meta)+Base64.getEncoder().encodeToString(live);
        }catch(IllegalArgumentException|LinkageError e){return "";}
    }
}

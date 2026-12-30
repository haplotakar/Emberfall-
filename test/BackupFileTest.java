// Host validation of the same bounded temporary file used by Android.
package app.fableweave;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Arrays;

public final class BackupFileTest {
    interface Step {void run() throws Exception;}
    static void require(boolean ok){if(!ok)throw new AssertionError();}
    static void refused(Step step)throws Exception{
        try{step.run();throw new AssertionError("accepted a bad transfer");}catch(IOException expected){}
    }
    public static void main(String[] args)throws Exception{
        File dir=Files.createTempDirectory("ember-export").toFile();
        try{
            refused(()->new BackupFile(dir,0));
            refused(()->new BackupFile(dir,BackupFile.LIMIT+1));
            String json="{\"name\":\"夏の庭 🌿\",\"note\":\"clock\"}";
            try(BackupFile f=new BackupFile(dir,json.length())){
                f.append(json.substring(0,5));refused(f::finish);
                f.append(json.substring(5));f.finish();
                refused(()->f.append("!"));
                ByteArrayOutputStream out=new ByteArrayOutputStream();
                f.copyTo(out);require(Arrays.equals(json.getBytes(StandardCharsets.UTF_8),out.toByteArray()));
            }
            try(BackupFile f=new BackupFile(dir,12)){
                refused(()->f.append("part\uD83C"));refused(()->f.append("\uDF3Ftail"));
                refused(()->f.copyTo(new ByteArrayOutputStream()));
            }
            // Send 32 MiB several chunks at a time with a 24 MiB Java heap.
            final int n=256;final String part=new String(new char[BackupFile.CHUNK]).replace('\0','x');
            try(BackupFile f=new BackupFile(dir,n*part.length())){
                for(int i=0;i<n;i++)f.append(part);
                f.finish();final int[] seen={0};
                f.copyTo(new OutputStream(){
                    public void write(int b){seen[0]++;}
                    public void write(byte[] buf,int off,int len){seen[0]+=len;}
                });
                require(seen[0]==n*part.length());
            }
            require(dir.list().length==0);
            System.out.println("Backup file tests passed. 32 MiB transfer under a 24 MiB Java heap, Unicode, interruptions and cleanup.");
        }finally{dir.delete();}
    }
}

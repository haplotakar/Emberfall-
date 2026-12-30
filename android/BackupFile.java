package app.fableweave;

import java.io.*;
import java.nio.charset.StandardCharsets;

// A save can contain several populations, years of memories and large portrait
// strings. Do not pass the whole string through the WebView bridge or hold two
// copies in the Java heap while the player chooses a destination.
final class BackupFile implements Closeable {
    static final int LIMIT=96*1024*1024;
    static final int CHUNK=128*1024;
    private final File path;
    private final int expected;
    private OutputStream stream;
    private int chars,bytes;
    private boolean ready;
    BackupFile(File cache,int count) throws IOException {
        if(count<1||count>LIMIT)throw new IOException("Invalid backup length.");
        expected=count;
        path=File.createTempFile("story-export-",".partial",cache);
        try {stream=new BufferedOutputStream(new FileOutputStream(path));}
        catch(IOException e){path.delete();throw e;}
    }
    void append(String part) throws IOException {
        if(stream==null||part==null||part.isEmpty()||part.length()>CHUNK||chars+part.length()>expected||
           Character.isHighSurrogate(part.charAt(part.length()-1))||Character.isLowSurrogate(part.charAt(0)))
            throw new IOException("Invalid backup segment.");
        byte[] chunk=part.getBytes(StandardCharsets.UTF_8);
        if(bytes+chunk.length>LIMIT)throw new IOException("Backup exceeds 96 MiB.");
        stream.write(chunk);
        bytes+=chunk.length;
        chars+=part.length();
    }
    void finish() throws IOException {
        if(stream==null||chars!=expected)throw new IOException("Incomplete save.");
        stream.close();stream=null;
        if(path.length()!=bytes)throw new IOException("Incomplete save.");
        ready=true;
    }
    void copyTo(OutputStream out) throws IOException {
        if(!ready||path.length()!=bytes||out==null)throw new IOException("Incomplete save.");
        int copied=0;
        try(InputStream in=new FileInputStream(path)){
            byte[] chunk=new byte[65536];int n;
            while((n=in.read(chunk))!=-1){out.write(chunk,0,n);copied+=n;}
            if(copied!=bytes)throw new IOException("Incomplete save.");
            out.flush();
        }
    }
    @Override public void close(){
        if(stream!=null)try{stream.close();}catch(IOException ignored){}
        stream=null;ready=false;path.delete();
    }
    static void clearOld(File cache){
        File[] files=cache.listFiles((dir,name)->name.startsWith("story-export-")&&name.endsWith(".partial"));
        if(files!=null)for(File file:files)if(file.lastModified()<System.currentTimeMillis()-86400000L)file.delete();
    }
}

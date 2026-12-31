package app.fableweave;

import java.io.BufferedReader;
import java.io.InputStreamReader;

// Run the Android Java adapter and JNI entry points under a desktop JVM
// against the same Blood sources compiled for the build host.
public final class BloodBridgeTest {
    public static void main(String[] args) throws Exception {
        BloodEngine engine = new BloodEngine();
        if (engine.abi() != 1) throw new AssertionError("JNI version");
        if (!engine.advance(null,"").isEmpty() || !engine.advance("", "invalid").isEmpty())
            throw new AssertionError("invalid input");
        BufferedReader input = new BufferedReader(new InputStreamReader(System.in, "US-ASCII"));
        String header;
        int i = 0;
        while ((header=input.readLine())!=null) {
            String pages=input.readLine();
            String expected=input.readLine();
            String reply=engine.advance(header,pages);
            if (expected==null || !reply.equals(expected)) throw new AssertionError("packet "+i);
            i++;
        }
        if(i==0)throw new AssertionError("No packets");
        System.out.println("Blood native JNI matched "+i+" packets");
    }
}

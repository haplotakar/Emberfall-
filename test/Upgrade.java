import com.android.apksig.ApkVerifier;
import java.io.File;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.util.Arrays;
public class Upgrade {
  private static byte[] verified(String file)throws Exception{
    ApkVerifier.Result r=new ApkVerifier.Builder(new File(file)).build().verify();
    if(!r.isVerified()||r.getSignerCertificates().size()!=1)throw new Exception("Unverified or multi-signer build.");
    X509Certificate cert=r.getSignerCertificates().get(0);
    return MessageDigest.getInstance("SHA-256").digest(cert.getEncoded());
  }
  public static void main(String[] args)throws Exception{
    if(!Arrays.equals(verified(args[0]),verified(args[1])))throw new Exception("Signing certificates differ.");
    System.out.println("Both APK signatures pass and signing certificates match.");
  }
}

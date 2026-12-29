import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.security.*;
import java.security.cert.*;
import java.util.*;
import java.io.*;
public class Sign {
  public static void main(String[] args) throws Exception {
    char[] password=System.getenv("BUILD_KEYPASS").toCharArray();
    KeyStore store=KeyStore.getInstance("PKCS12");
    try(InputStream stream=new FileInputStream(args[0])){store.load(stream,password);}
    String alias="fableweave";
    ApkSigner.SignerConfig signer=new ApkSigner.SignerConfig.Builder(alias,(PrivateKey)store.getKey(alias,password),Collections.singletonList((X509Certificate)store.getCertificate(alias))).build();
    File out=new File(args[2]);
    new ApkSigner.Builder(Collections.singletonList(signer)).setInputApk(new File(args[1])).setOutputApk(out)
      .setMinSdkVersion(28).setV1SigningEnabled(true).setV2SigningEnabled(true).setV3SigningEnabled(true).setV4SigningEnabled(false).build().sign();
    ApkVerifier.Result r=new ApkVerifier.Builder(out).build().verify();
    System.out.println("Verified: "+r.isVerified()+" v2: "+r.isVerifiedUsingV2Scheme()+" v3: "+r.isVerifiedUsingV3Scheme());
    System.out.println(r.getErrors());
    if(!r.isVerified()||!r.isVerifiedUsingV3Scheme())System.exit(3);
  }
}

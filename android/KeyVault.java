package app.fableweave;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** One non-exportable Android Keystore key per provider. Only native code may
 * open a saved credential, immediately before sending to that provider. */
final class KeyVault {
    private static final String STORE = "AndroidKeyStore";
    private static final String TRANSFORM = "AES/GCM/NoPadding";
    private static final int NONCE = 12;
    private static String alias(String provider) {
        if (!"openrouter".equals(provider) && !"openrouter2".equals(provider) && !"openai".equals(provider) && !"gemini".equals(provider))
            throw new IllegalArgumentException();
        return "app.fableweave.key.v1." + provider;
    }
    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("encrypted_credentials_v1", Context.MODE_PRIVATE);
    }
    private static KeyStore store() throws Exception {
        KeyStore ks = KeyStore.getInstance(STORE);
        ks.load(null);
        return ks;
    }
    private static SecretKey create(String alias) throws Exception {
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE);
        kg.init(new KeyGenParameterSpec.Builder(alias, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256).setRandomizedEncryptionRequired(true).build());
        return kg.generateKey();
    }
    static synchronized boolean save(Context c, String provider, String text) {
        if (text == null || text.length() > 2048 || !text.matches("[!-~]+")) return false;
        byte[] plain = text.getBytes(StandardCharsets.UTF_8);
        try {
            String name = alias(provider);
            SecretKey key = (SecretKey) store().getKey(name, null);
            if (key == null) key = create(name);
            Cipher box = Cipher.getInstance(TRANSFORM);
            box.init(Cipher.ENCRYPT_MODE, key);
            box.updateAAD(name.getBytes(StandardCharsets.UTF_8));
            byte[] iv = box.getIV();
            if (iv.length != NONCE) return false;
            byte[] data = box.doFinal(plain);
            byte[] combined = Arrays.copyOf(iv, iv.length + data.length);
            System.arraycopy(data, 0, combined, iv.length, data.length);
            return prefs(c).edit().putString(name, Base64.encodeToString(combined, Base64.NO_WRAP)).commit();
        } catch (Exception ignored) {
            return false;
        } finally { Arrays.fill(plain, (byte) 0); }
    }
    private static byte[] open(Context c, String provider) throws Exception {
        String name = alias(provider);
        String value = prefs(c).getString(name, null);
        if (value == null) return null;
        byte[] data = Base64.decode(value, Base64.NO_WRAP);
        if (data.length <= NONCE + 16 || data.length > 2048 + NONCE + 16) return null;
        SecretKey key = (SecretKey) store().getKey(name, null);
        if (key == null) return null;
        Cipher box = Cipher.getInstance(TRANSFORM);
        box.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(128, data, 0, NONCE));
        box.updateAAD(name.getBytes(StandardCharsets.UTF_8));
        return box.doFinal(data, NONCE, data.length - NONCE);
    }
    static synchronized boolean has(Context c, String provider) {
        try {
            byte[] raw = open(c, provider);
            if (raw == null) return false;
            Arrays.fill(raw, (byte) 0);
            return true;
        } catch (Exception ignored) { return false; }
    }
    static synchronized String take(Context c, String provider) {
        try {
            byte[] raw = open(c, provider);
            if (raw == null) return "";
            try { return new String(raw, StandardCharsets.UTF_8); }
            finally { Arrays.fill(raw, (byte) 0); }
        } catch (Exception ignored) { return ""; }
    }
    static synchronized boolean forget(Context c, String provider) {
        try {
            String name = alias(provider);
            KeyStore ks = store();
            if (ks.containsAlias(name)) ks.deleteEntry(name);
            return prefs(c).edit().remove(name).commit();
        } catch (Exception ignored) { return false; }
    }
    private KeyVault() {}
}

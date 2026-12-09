import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;

import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.Collections;

/** Firma un APK con el esquema v2 (el que usa Android 7 y posteriores; el v1 antiguo no hace falta con minSdk 24)
 *  usando una clave de un almacén JKS/PKCS12, y comprueba el resultado.
 *  Uso: Firma almacen clave alias entrada.apk salida.apk minSdk */
public class Firma {
    public static void main(String[] a) throws Exception {
        KeyStore ks = KeyStore.getInstance(KeyStore.getDefaultType());
        try (FileInputStream in = new FileInputStream(a[0])) { ks.load(in, a[1].toCharArray()); }
        PrivateKey k = (PrivateKey) ks.getKey(a[2], a[1].toCharArray());
        X509Certificate c = (X509Certificate) ks.getCertificate(a[2]);
        int min = Integer.parseInt(a[5]);
        ApkSigner.SignerConfig sc = new ApkSigner.SignerConfig.Builder("CERT", k, Collections.singletonList(c)).build();
        new ApkSigner.Builder(Collections.singletonList(sc)).setInputApk(new File(a[3])).setOutputApk(new File(a[4]))
                .setMinSdkVersion(min).setV1SigningEnabled(false).setV2SigningEnabled(true).build().sign();
        ApkVerifier.Result r = new ApkVerifier.Builder(new File(a[4])).setMinCheckedPlatformVersion(min).build().verify();
        System.out.println("firma: verificada=" + r.isVerified() + " v1=" + r.isVerifiedUsingV1Scheme() + " v2=" + r.isVerifiedUsingV2Scheme());
        for (ApkVerifier.IssueWithParams e : r.getErrors()) System.out.println("  ERROR " + e);
        if (!r.isVerified()) System.exit(1);
    }
}

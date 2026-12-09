package app.madrizgamberro.pruebas;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Envoltorio de pruebas: el juego va dentro del APK (carpeta assets/madriz) y se sirve a un WebView
 *  desde un origen https ficticio, para que el guardado (localStorage) funcione como en la web. */
public class MainActivity extends Activity {
    private static final String HOST = "madriz.local";
    private static final String INICIO = "https://" + HOST + "/index.html";
    private WebView web;

    @Override
    protected void onCreate(Bundle guardado) {
        super.onCreate(guardado);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WebView.setWebContentsDebuggingEnabled(true);
        web = new WebView(this);
        web.setBackgroundColor(0xFF14162B);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (u == null || !HOST.equals(u.getHost())) return null;
                return sirve(u.getPath());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (u != null && HOST.equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { /* sin navegador */ }
                return true;
            }
        });
        setContentView(web);
        if (guardado == null) web.loadUrl(INICIO); else web.restoreState(guardado);
    }

    private WebResourceResponse sirve(String ruta) {
        if (ruta == null || ruta.length() < 2) ruta = "/index.html";
        Map<String, String> cab = new HashMap<String, String>();
        cab.put("Cache-Control", "no-store");
        if (ruta.indexOf("..") >= 0) return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", cab, new ByteArrayInputStream(new byte[0]));
        try {
            InputStream in = getAssets().open("madriz" + ruta);
            String tipo = tipo(ruta);
            return new WebResourceResponse(tipo, texto(tipo) ? "utf-8" : null, 200, "OK", cab, in);
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", cab, new ByteArrayInputStream(new byte[0]));
        }
    }

    private static boolean texto(String tipo) {
        return tipo.startsWith("text/") || tipo.equals("application/javascript") || tipo.equals("application/json") || tipo.equals("image/svg+xml");
    }

    private static String tipo(String ruta) {
        String r = ruta.toLowerCase();
        if (r.endsWith(".html")) return "text/html";
        if (r.endsWith(".js")) return "application/javascript";
        if (r.endsWith(".css")) return "text/css";
        if (r.endsWith(".json")) return "application/json";
        if (r.endsWith(".woff2")) return "font/woff2";
        if (r.endsWith(".png")) return "image/png";
        if (r.endsWith(".jpg") || r.endsWith(".jpeg")) return "image/jpeg";
        if (r.endsWith(".svg")) return "image/svg+xml";
        if (r.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }

    /** Pantalla completa de verdad: sin barra de estado ni de navegación (vuelven deslizando desde el borde). */
    private void inmersivo() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }

    @Override
    public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (foco) inmersivo();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
        inmersivo();
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onSaveInstanceState(Bundle fuera) {
        super.onSaveInstanceState(fuera);
        web.saveState(fuera);
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** Atrás: si se está jugando, pausa; si no, manda la app al fondo sin perder la partida. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(function(){try{if(M.game.state==='play'){M.input.pauseQ=true;return 1}}catch(e){}return 0})()", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (!"1".equals(v)) moveTaskToBack(true);
            }
        });
    }
}

package io.github.chrissorbadere.jackhammer;

import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.webkit.MimeTypeMap;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.File;
import java.io.IOException;

/**
 * Jack Hammer : plein écran paysage, et mises à jour légères.
 * Une mise à jour (LiveUpdate) ne contient que le code et les fichiers d'assets/ nouveaux ou modifiés :
 * ce qui manque dans le paquet est lu dans l'APK.
 */
public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        pleinEcran();
        final Bridge pont = getBridge();
        if (pont != null) pont.setWebViewClient(new Fichiers(pont));
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) pleinEcran();
    }

    private void pleinEcran() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }

    private class Fichiers extends BridgeWebViewClient {

        private final Bridge pont;

        Fichiers(Bridge pont) {
            super(pont);
            this.pont = pont;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String chemin = url.getPath(), base = pont.getServerBasePath();
            boolean paquet = base != null && base.startsWith("/");       // une mise à jour est en place (dossier de l'appli)
            if (paquet && chemin != null && chemin.startsWith("/assets/") && !chemin.contains("..")
                && url.getHost() != null && url.getHost().equalsIgnoreCase(pont.getHost()) && !new File(base, chemin).isFile()) {
                try {
                    String ext = chemin.substring(chemin.lastIndexOf('.') + 1).toLowerCase();
                    String type = ext.equals("json") ? "application/json" : MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                    return new WebResourceResponse(type != null ? type : "application/octet-stream", null, getAssets().open("public" + chemin));
                } catch (IOException absent) {
                    // ni dans la mise à jour ni dans l'APK : réponse normale (404)
                }
            }
            return super.shouldInterceptRequest(view, request);
        }
    }
}

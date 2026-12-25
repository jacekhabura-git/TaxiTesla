package pl.taxikrakow.gra;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Pokazuje grę z plików zapisanych w aplikacji. Moduły JavaScript wymagają adresu https, więc pliki podajemy pod wewnętrznym adresem. */
public class MainActivity extends Activity {
  private static final String HOST = "appassets.androidplatform.net";
  private static final Map<String, String> TYPES = new HashMap<>();
  static {
    TYPES.put("html", "text/html"); TYPES.put("css", "text/css"); TYPES.put("js", "text/javascript"); TYPES.put("woff2", "font/woff2");
  }
  private WebView web;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    web = new WebView(this);
    web.setBackgroundColor(0xff1f2f3f);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true); // zapis postępu
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return serve(r); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
    });
    web.addJavascriptInterface(new Bridge(), "TaxiApp"); // strona pochodzi tylko z plików aplikacji, obce adresy są zablokowane
    setContentView(web);
    web.loadUrl("https://" + HOST + "/index.html");
  }

  /** Przycisk „Zapisz i zamknij”. Kopia zapisu trafia też do pamięci aplikacji, bo przeglądarka zapisuje swoją z opóźnieniem. */
  private class Bridge {
    @JavascriptInterface public String wczytaj() { return getSharedPreferences("gra", MODE_PRIVATE).getString("zapis", ""); }
    @JavascriptInterface public void zamknij(String zapis) {
      getSharedPreferences("gra", MODE_PRIVATE).edit().putString("zapis", zapis).commit();
      runOnUiThread(new Runnable() { @Override public void run() { finishAndRemoveTask(); } });
    }
  }

  private WebResourceResponse serve(WebResourceRequest r) {
    String path = r.getUrl().getPath();
    if (HOST.equals(r.getUrl().getHost()) && path != null) {
      String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
      if (type != null) try {
        return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, getAssets().open("www" + path));
      } catch (IOException e) { /* brak pliku: 404 poniżej */ }
    }
    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
  }

  @Override public void onWindowFocusChanged(boolean focus) {
    super.onWindowFocusChanged(focus);
    if (focus) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }

  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  /** Wstecz działa jak Esc: zamyka okno gry albo włącza pauzę. Na ekranie startowym chowa aplikację. */
  @Override public void onBackPressed() {
    web.evaluateJavascript("(function(){if(!document.getElementById('title').hidden&&document.getElementById('cars').hidden)return 'wyjscie';dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));dispatchEvent(new KeyboardEvent('keyup',{code:'Escape'}));return 'gra'})()", new android.webkit.ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (v == null || v.contains("wyjscie") || v.equals("null")) moveTaskToBack(true); }
    });
  }
}

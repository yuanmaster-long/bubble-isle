package app.bubbleisle.pond;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

public class PondActivity extends Activity {
  private static final String ROOT = "https://bubble.local.invalid/";
  private WebView web;
  private final ExecutorService worker = Executors.newFixedThreadPool(2);
  private final ConcurrentHashMap<String, HttpsURLConnection> pending = new ConcurrentHashMap<>();

  @Override protected void onCreate(Bundle state){
    super.onCreate(state);
    FrameLayout frame = new FrameLayout(this);
    frame.setBackgroundColor(0xfffffaf4);
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    if(android.os.Build.VERSION.SDK_INT>=30){
      getWindow().setDecorFitsSystemWindows(false);
      frame.setOnApplyWindowInsetsListener((v,w)->{
        android.graphics.Insets area=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.ime()|WindowInsets.Type.displayCutout());
        v.setPadding(area.left,area.top,area.right,area.bottom);
        return WindowInsets.CONSUMED;
      });
    }
    web=new WebView(this);
    frame.addView(web,new FrameLayout.LayoutParams(-1,-1));setContentView(frame);
    WebSettings cfg=web.getSettings();
    cfg.setJavaScriptEnabled(true);cfg.setDomStorageEnabled(true);
    cfg.setAllowFileAccess(false);cfg.setAllowContentAccess(false);
    cfg.setJavaScriptCanOpenWindowsAutomatically(false);
    cfg.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
    web.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
      @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
        String url=req.getUrl().toString();
        if(url.startsWith(ROOT)){
          String path=url.substring(ROOT.length());
          if(path.matches("index[.]html|(icons|core|island|tide|app|home|zero|house)[.]js|(style|tide|house)[.]css|((maid|mini)([789]|1[0-3])?|mood|ocean|zero|hall)[.]png|(sea|f[0-5])[.]svg")){
            String mime=path.endsWith(".png")?"image/png":path.endsWith(".svg")?"image/svg+xml":path.endsWith(".css")?"text/css":path.endsWith(".js")?"text/javascript":"text/html";
            try{return new WebResourceResponse(mime,"UTF-8",getAssets().open(path));}catch(IOException ignored){}
          }
        }
        return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
      }
    });
    web.addJavascriptInterface(new ChatBridge(),"Isle");
    web.loadUrl(ROOT+"index.html");
  }

  private void respond(String id,int status,String body){
    runOnUiThread(()->{
      if(!isFinishing()&&!isDestroyed())web.evaluateJavascript("window.replyBridge("+JSONObject.quote(id)+","+status+","+JSONObject.quote(body)+")",null);
    });
  }
  public final class ChatBridge {
    @JavascriptInterface public void cancel(String id){
      HttpsURLConnection c=pending.remove(id);if(c!=null)worker.execute(c::disconnect);
    }
    @JavascriptInterface public void chat(String id,String endpoint,String secret,String body){
      if(!id.matches("[a-f0-9-]{36}")||body.length()>32000||!secret.matches("[!-~]{1,600}")){respond(id,400,"");return;}
      worker.execute(()->{
        HttpsURLConnection c=null;
        try{
          URL u=new URL(endpoint);
          if(!"https".equals(u.getProtocol())||u.getUserInfo()!=null||u.getQuery()!=null||u.getRef()!=null||
             !(endpoint.equals("https://api.openai.com/v1/responses")||u.getPath().endsWith("/chat/completions")))throw new IOException();
          c=(HttpsURLConnection)u.openConnection();
          pending.put(id,c);c.setInstanceFollowRedirects(false);
          c.setRequestMethod("POST");c.setConnectTimeout(10000);c.setReadTimeout(39000);c.setDoOutput(true);
          c.setRequestProperty("Authorization","Bearer "+secret);
          c.setRequestProperty("Content-Type","application/json");
          byte[] bytes=body.getBytes(StandardCharsets.UTF_8);
          c.setFixedLengthStreamingMode(bytes.length);
          try(OutputStream out=c.getOutputStream()){out.write(bytes);}
          int status=c.getResponseCode();
          if(status!=200){respond(id,status,"{}");return;}
          try(InputStream in=c.getInputStream();ByteArrayOutputStream buf=new ByteArrayOutputStream()){
            byte[] block=new byte[4096];int n;
            while((n=in.read(block))!=-1){
              if(buf.size()+n>1048576)throw new IOException();
              buf.write(block,0,n);
            }
            respond(id,status,buf.toString("UTF-8"));
          }
        }catch(Exception err){respond(id,0,"");}
        finally{pending.remove(id);if(c!=null)c.disconnect();}
      });
    }
  }
  @Override public void onBackPressed(){
    web.evaluateJavascript("window.back && window.back()",v->{if(!"true".equals(v))finish();});
  }
  @Override protected void onPause(){
    web.evaluateJavascript("window.pondPause && window.pondPause()",null);
    super.onPause();
  }
  @Override protected void onDestroy(){
    for(HttpsURLConnection c:pending.values())worker.execute(c::disconnect);
    worker.shutdownNow();web.destroy();super.onDestroy();
  }
}

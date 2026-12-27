package vn.bepmay.asmr;

import android.app.Activity;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

public class MainActivity extends Activity {
    private static final String TAG = "BepMay";
    private static final String GAME_URL = "file:///android_asset/index.html";
    private FrameLayout root;
    private WebView game;
    private boolean restarted;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(255, 244, 224));
        setContentView(root);
        showGame();
        root.post(this::immerse);
        if (state == null) root.post(() -> KitchenApp.offerPreviousReport(this));
    }

    private void showGame() {
        stopGame();
        root.removeAllViews();
        try {
            game = new WebView(this);
            game.setBackgroundColor(Color.rgb(255, 244, 224));
            game.setOverScrollMode(View.OVER_SCROLL_NEVER);
            game.getSettings().setJavaScriptEnabled(true);
            game.getSettings().setDomStorageEnabled(true);
            // Only bundled media, after an in-game action. No remote navigation or media.
            game.getSettings().setMediaPlaybackRequiresUserGesture(false);
            // Bundled android_asset URLs still work; external file/content access does not.
            game.getSettings().setAllowFileAccess(false);
            game.getSettings().setAllowContentAccess(false);
            game.getSettings().setBlockNetworkLoads(true);
            game.getSettings().setAllowFileAccessFromFileURLs(false);
            game.getSettings().setAllowUniversalAccessFromFileURLs(false);
            game.setWebViewClient(new GameClient());
            root.addView(game, new FrameLayout.LayoutParams(-1, -1));
            game.loadUrl(GAME_URL);
        } catch (RuntimeException | LinkageError error) {
            Log.e(TAG, "Could not start Android WebView", error);
            KitchenApp.record(this, "webview_start", error);
            showUnavailable(KitchenApp.local(MainActivity.this, "Không mở được bộ hiển thị của game. Anh cập nhật hoặc bật lại Android System WebView rồi thử lại nhé.", "Please enable or update Android System WebView and try again."));
        }
    }

    private final class GameClient extends WebViewClient {
        // API 23 calls the string overload. Keep the same navigation policy.
        @SuppressWarnings("deprecation")
        @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return !GAME_URL.equals(url);
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            return !GAME_URL.equals(req.getUrl().toString());
        }

        @Override public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
            if (req.isForMainFrame()) root.post(() -> {
                if (game == view) showUnavailable(KitchenApp.local(MainActivity.this, "Không tải được màn chơi. Anh thử lại hoặc cài lại từ file APK.", "Could not load the game. Please retry or reinstall the app."));
            });
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            Log.w(TAG, "WebView renderer stopped");
            KitchenApp.record(MainActivity.this, detail.didCrash() ? "renderer_crashed" : "renderer_stopped", null);
            if (game == view) {
                stopGame();
                if (!restarted) {
                    restarted = true;
                    root.post(() -> { if (!isFinishing() && !isDestroyed()) showGame(); });
                } else {
                    root.post(() -> { if (!isFinishing() && !isDestroyed()) showUnavailable(KitchenApp.local(MainActivity.this, "Màn chơi vừa bị dừng. Anh bấm Thử lại nhé.", "The game stopped. Tap Retry.")); });
                }
            }
            return true;
        }
    }

    private void showUnavailable(String message) {
        if (isFinishing() || isDestroyed()) return;
        stopGame();
        root.removeAllViews();
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        panel.setPadding(pad, pad, pad, pad);
        TextView text = new TextView(this);
        text.setText(message);
        text.setTextSize(18);
        text.setGravity(Gravity.CENTER);
        text.setTextColor(Color.rgb(92, 52, 77));
        Button retry = new Button(this);
        retry.setText(KitchenApp.local(MainActivity.this, "Thử lại", "Retry"));
        retry.setOnClickListener(v -> { restarted = false; showGame(); immerse(); });
        panel.addView(text);
        panel.addView(retry);
        if (KitchenApp.hasReport(this)) {
            Button report = new Button(this);
            report.setText(KitchenApp.local(MainActivity.this, "Xem báo cáo lỗi", "View error report"));
            report.setOnClickListener(v -> KitchenApp.showReport(this));
            panel.addView(report);
        }
        root.addView(panel, new FrameLayout.LayoutParams(-1, -1));
    }

    private void stopGame() {
        WebView old = game;
        game = null;
        if (old == null) return;
        if (old.getParent() instanceof ViewGroup) ((ViewGroup) old.getParent()).removeView(old);
        old.destroy();
    }

    @SuppressWarnings("deprecation") private void immerse() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.systemBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else getWindow().getDecorView().setSystemUiVisibility(5894);
    }

    @Override public void onWindowFocusChanged(boolean focused) { super.onWindowFocusChanged(focused); if (focused) immerse(); }
    @Override protected void onPause() { if (game != null) game.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (game != null) game.onResume(); }
    @Override protected void onDestroy() { stopGame(); super.onDestroy(); }
}

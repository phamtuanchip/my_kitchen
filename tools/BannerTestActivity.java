package vn.bepmay.asmr;

import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import com.google.ads.mediation.admob.AdMobAdapter;
import com.google.android.gms.ads.*;

/** QA variant only. Neither the SDK nor its permissions are in the offline release. */
public final class BannerTestActivity extends MainActivity {
    private AdView banner;
    private boolean started;
    private int px(int dp) {
        return Math.round(dp * getResources().getDisplayMetrics().density);
    }

    @Override public void setContentView(View game) {
        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setGravity(Gravity.CENTER_HORIZONTAL);
        column.setBackgroundColor(0xfff5f5f5);
        column.addView(game, new LinearLayout.LayoutParams(-1, 0, 1));
        super.setContentView(column);
        column.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob) -> {
            // Keep 480dp for play, 48dp of dead space, 50dp banner and 16dp bottom inset.
            if (r-l < px(640) || b-t < px(594)) {
                removeBanner(column);
                return;
            }
            if (started) return;
            ConnectivityManager cm = getSystemService(ConnectivityManager.class);
            NetworkCapabilities caps = cm.getNetworkCapabilities(cm.getActiveNetwork());
            if (caps == null || !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)) return;
            started = true;
            column.post(() -> startBanner(column));
        });
    }

    private void startBanner(LinearLayout column) {
        if (isDestroyed() || isFinishing() || column.getHeight() < px(594) || column.getWidth() < px(640)) return;
        MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
                .setAgeRestrictedTreatment(AgeRestrictedTreatment.CHILD)
                .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_G).build());
        AdView ad = new AdView(this);
        banner = ad;
        ad.setAdSize(AdSize.BANNER);
        ad.setAdUnitId("ca-app-pub-3940256099942544/6300978111");
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(px(320), px(50));
        lp.topMargin = px(48);
        lp.bottomMargin = px(16);
        column.addView(ad, lp);
        ad.setAdListener(new AdListener() {
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (banner == ad) removeBanner(column);
            }
        });
        Bundle extras = new Bundle();
        extras.putString("npa", "1");
        ad.loadAd(new AdRequest.Builder().addNetworkExtrasBundle(AdMobAdapter.class, extras).build());
    }

    private void removeBanner(LinearLayout column) {
        AdView old = banner;
        banner = null;
        if (old != null) {
            column.removeView(old);
            old.destroy();
        }
    }
    @Override protected void onPause() {
        if (banner != null) banner.pause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (banner != null) banner.resume();
    }
    @Override protected void onDestroy() {
        if (banner != null) banner.destroy();
        banner = null;
        super.onDestroy();
    }
}

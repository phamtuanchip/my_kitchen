package vn.bepmay.asmr;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.Application;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;

public final class KitchenApp extends Application {
    private static final String REPORT = "last-startup-report.txt";

    @Override public void onCreate() {
        super.onCreate();
        Thread.UncaughtExceptionHandler original = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((thread, failure) -> {
            try { record(this, "fatal", failure); }
            finally {
                if (original != null) original.uncaughtException(thread, failure);
                else android.os.Process.killProcess(android.os.Process.myPid());
            }
        });
    }

    static void record(Context context, String stage, Throwable initial) {
        try (FileOutputStream out = context.openFileOutput(REPORT, MODE_PRIVATE)) {
            StringBuilder clean = new StringBuilder(local(context, "Bếp Mây", "Little Kitchen Studio")).append('\n');
            clean.append("Android API: ").append(Build.VERSION.SDK_INT).append('\n');
            clean.append("Stage: ").append(stage).append('\n');
            // Only exception types and stack frames. Never include exception messages, user content or IDs.
            Throwable t = initial;
            for (int depth = 0; t != null && depth < 3; depth++, t = t.getCause()) {
                clean.append(t.getClass().getName()).append('\n');
                StackTraceElement[] frames = t.getStackTrace();
                for (int i = 0; i < Math.min(18, frames.length); i++) {
                    StackTraceElement f = frames[i];
                    clean.append("  ").append(f.getClassName()).append('.').append(f.getMethodName())
                        .append(':').append(f.getLineNumber()).append('\n');
                }
            }
            out.write(clean.toString().getBytes(StandardCharsets.UTF_8));
        } catch (Exception ignored) { /* reporting must never block the original handler */ }
    }

    static boolean hasReport(Context context) { return context.getFileStreamPath(REPORT).isFile(); }

    @SuppressWarnings("deprecation")
    static String local(Context context, String vi, String en) {
        return "en".equals(context.getResources().getConfiguration().locale.getLanguage()) ? en : vi;
    }

    static void offerPreviousReport(Activity activity) {
        if (!activity.isFinishing() && hasReport(activity)) showReport(activity);
    }

    static void showReport(Activity activity) {
        if (activity.isFinishing()) return;
        try (FileInputStream in = activity.openFileInput(REPORT)) {
            ByteArrayOutputStream contents = new ByteArrayOutputStream();
            byte[] buffer = new byte[1024];
            int n;
            while (contents.size() < 16_384 && (n = in.read(buffer)) > 0) contents.write(buffer, 0, n);
            String preview = new String(contents.toByteArray(), StandardCharsets.UTF_8);
            new AlertDialog.Builder(activity).setTitle(local(activity, "Báo cáo lỗi trên máy", "Local error report"))
                .setMessage(preview)
                .setNegativeButton(local(activity, "Đóng", "Close"), null)
                .setNeutralButton(local(activity, "Xóa log", "Delete report"), (dialog, which) -> activity.deleteFile(REPORT))
                .setPositiveButton(local(activity, "Chia sẻ…", "Share…"), (dialog, which) -> {
                    Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain")
                        .putExtra(Intent.EXTRA_TEXT, preview);
                    activity.startActivity(Intent.createChooser(send, local(activity, "Chia sẻ báo cáo lỗi", "Share error report")));
                }).show();
        } catch (Exception ignored) { /* if no report can be read just return to game */ }
    }
}

package com.example.callannouncer;

import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.widget.ImageView;

import androidx.appcompat.app.AppCompatActivity;

import java.io.InputStream;

public class SplashActivity extends AppCompatActivity {

    private static final long SPLASH_DELAY_MS = 2000L;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable launchMainRunnable = () -> {
        if (!isFinishing() && !isDestroyed()) {
            Intent intent = new Intent(SplashActivity.this, MainActivity.class);
            startActivity(intent);
            finish();
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_splash);

        ImageView ivSplashLogo = findViewById(R.id.ivSplashLogo);
        loadOwnerProfilePhoto(ivSplashLogo);

        handler.postDelayed(launchMainRunnable, SPLASH_DELAY_MS);
    }

    private void loadOwnerProfilePhoto(ImageView imageView) {
        SharedPreferences prefs = getSharedPreferences("CallAnnouncerPrefs", MODE_PRIVATE);
        String photoUriStr = prefs.getString("owner_profile_photo_uri", "");
        if (photoUriStr != null && !photoUriStr.isEmpty()) {
            try (InputStream is = getContentResolver().openInputStream(Uri.parse(photoUriStr))) {
                if (is != null) {
                    Bitmap bitmap = BitmapFactory.decodeStream(is);
                    if (bitmap != null) {
                        imageView.setImageBitmap(bitmap);
                        return;
                    }
                }
            } catch (Exception ignored) {
            }
        }
        imageView.setImageResource(R.drawable.ic_profile_logo);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacks(launchMainRunnable);
        super.onDestroy();
    }
}

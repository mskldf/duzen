package io.github.mskldf.duzen;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * Düzen'i tam ekran açan kabuk. Her açılışta akşam hatırlatmalarını kurar;
 * Android 13 ve sonrasında bildirim iznini ilk açılışta bir kez sorar, sonra siteyi açar.
 */
public class AnaEkran extends LauncherActivity {
    private static final int IZIN = 7;
    private static final String TERCIH = "duzen", SORULDU = "bildirim_izni_soruldu";

    private boolean izinSorulacak;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        izinSorulacak = Build.VERSION.SDK_INT >= 33
            && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            && !getSharedPreferences(TERCIH, MODE_PRIVATE).getBoolean(SORULDU, false);
        super.onCreate(savedInstanceState);
        Hatirlatma.hepsiniKur(this);
        if (izinSorulacak && !isFinishing()) {
            getSharedPreferences(TERCIH, MODE_PRIVATE).edit().putBoolean(SORULDU, true).apply();
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, IZIN);
        }
    }

    @Override
    protected boolean shouldLaunchImmediately() {
        return !izinSorulacak;
    }

    @Override
    public void onRequestPermissionsResult(int kod, @NonNull String[] izinler, @NonNull int[] sonuc) {
        super.onRequestPermissionsResult(kod, izinler, sonuc);
        if (kod == IZIN) launchTwa();
    }
}

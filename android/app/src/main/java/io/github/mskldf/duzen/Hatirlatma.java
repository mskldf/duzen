package io.github.mskldf.duzen;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import java.util.Calendar;

/**
 * Akşam hatırlatmaları: eskiden Google Takvim'deki "Günü kapat" ve "Okumaya geç" etkinlikleriydi.
 * Telefonun kendi alarmıyla her gün aynı saatte bildirim gelir; internet ya da tarayıcı gerekmez.
 * Bildirime dokununca Düzen ilgili sayfada açılır.
 */
final class Hatirlatma {
    static final String KANAL = "hatirlatma";
    static final String EK_ID = "id";

    /** Saatler uyku hedefine göre: ışık 22:30, ondan önceki yarım saat okuma. */
    static final Hatirlatma[] HEPSI = {
        new Hatirlatma(1, 21, 50, "Günü kapat", "Düzen'de günü kapat.",
            "https://mskldf.github.io/duzen/?kapat#bugun"),
        new Hatirlatma(2, 22, 0, "Okumaya geç", "Işıktan önceki yarım saat: telefonsuz okuma. Işık 22:30.",
            "https://mskldf.github.io/duzen/#bugun"),
    };

    final int id, saat, dakika;
    final String baslik, metin, adres;

    private Hatirlatma(int id, int saat, int dakika, String baslik, String metin, String adres) {
        this.id = id; this.saat = saat; this.dakika = dakika;
        this.baslik = baslik; this.metin = metin; this.adres = adres;
    }

    static Hatirlatma bul(int id) {
        for (Hatirlatma h : HEPSI) if (h.id == id) return h;
        return null;
    }

    /** Hepsinin bir sonraki alarmını kurar; aynı alarm tekrar kurulursa eskisinin yerine geçer. */
    static void hepsiniKur(Context c) {
        kanalAc(c);
        for (Hatirlatma h : HEPSI) h.kur(c);
    }

    void kur(Context c) {
        Calendar z = Calendar.getInstance();
        z.set(Calendar.HOUR_OF_DAY, saat);
        z.set(Calendar.MINUTE, dakika);
        z.set(Calendar.SECOND, 0);
        z.set(Calendar.MILLISECOND, 0);
        if (z.getTimeInMillis() <= System.currentTimeMillis() + 1000) z.add(Calendar.DAY_OF_YEAR, 1);

        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, id,
            new Intent(c, HatirlatmaAlici.class).setAction("io.github.mskldf.duzen.HATIRLATMA").putExtra(EK_ID, id),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        boolean tam = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms();
        if (tam) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, z.getTimeInMillis(), pi);
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, z.getTimeInMillis(), pi);
    }

    void goster(Context c) {
        kanalAc(c);
        Intent ac = new Intent(Intent.ACTION_VIEW, Uri.parse(adres), c, AnaEkran.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent pi = PendingIntent.getActivity(c, id, ac,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, KANAL)
            .setSmallIcon(R.drawable.ic_bildirim)
            .setContentTitle(baslik)
            .setContentText(metin)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(metin))
            .setCategory(NotificationCompat.CATEGORY_REMINDER)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(pi)
            .setAutoCancel(true);
        try {
            NotificationManagerCompat.from(c).notify(id, b.build());
        } catch (SecurityException e) {
            // Bildirim izni verilmemiş; sessizce geç
        }
    }

    private static void kanalAc(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel k = new NotificationChannel(KANAL, "Hatırlatmalar", NotificationManager.IMPORTANCE_HIGH);
        k.setDescription("Günü kapat ve okuma hatırlatmaları");
        c.getSystemService(NotificationManager.class).createNotificationChannel(k);
    }
}

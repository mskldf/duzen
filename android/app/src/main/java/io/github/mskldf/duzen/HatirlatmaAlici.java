package io.github.mskldf.duzen;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Alarm çalınca bildirimi gösterir ve ertesi günü kurar; açılışta ve saat değişince alarmları yeniden kurar. */
public class HatirlatmaAlici extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        if ("io.github.mskldf.duzen.HATIRLATMA".equals(i.getAction())) {
            Hatirlatma h = Hatirlatma.bul(i.getIntExtra(Hatirlatma.EK_ID, 0));
            if (h != null) {
                h.goster(c);
                h.kur(c);
            }
            return;
        }
        // BOOT_COMPLETED, TIME_SET, TIMEZONE_CHANGED, MY_PACKAGE_REPLACED, izin değişimi
        Hatirlatma.hepsiniKur(c);
    }
}

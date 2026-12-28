package ma.vortex.assistant

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import org.json.JSONObject
import java.util.Collections

class VortexNotificationListener : NotificationListenerService() {

    override fun onNotificationPosted(sbn: StatusBarNotification?) {
        super.onNotificationPosted(sbn)
        if (sbn == null) return
        val extras = sbn.notification.extras
        val title = extras.getString(Notification.EXTRA_TITLE) ?: return
        val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString() ?: ""

        val item = JSONObject()
            .put("id", sbn.key)
            .put("app", sbn.packageName)
            .put("title", title)
            .put("body", text)
            .put("timestamp", sbn.postTime)

        synchronized(recentNotifications) {
            recentNotifications.add(0, item)
            while (recentNotifications.size > 20) {
                recentNotifications.removeAt(recentNotifications.lastIndex)
            }
        }
    }

    companion object {
        val recentNotifications: MutableList<JSONObject> = Collections.synchronizedList(mutableListOf())
    }
}

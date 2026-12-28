package ma.vortex.assistant

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.BatteryManager
import android.os.Build
import android.provider.AlarmClock
import android.provider.CalendarContract
import android.provider.Settings
import android.webkit.JavascriptInterface
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject

class VortexBridge(private val activity: MainActivity) {

    @JavascriptInterface
    fun isNativeAndroid(): Boolean = true

    @JavascriptInterface
    fun getBatteryStatus(): String {
        val intent = activity.registerReceiver(null, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
        val level = intent?.getIntExtra(BatteryManager.EXTRA_LEVEL, -1) ?: -1
        val scale = intent?.getIntExtra(BatteryManager.EXTRA_SCALE, -1) ?: -1
        val status = intent?.getIntExtra(BatteryManager.EXTRA_STATUS, -1) ?: -1
        val pct = if (level >= 0 && scale > 0) (level * 100f / scale).toInt() else -1
        val charging = status == BatteryManager.BATTERY_STATUS_CHARGING || status == BatteryManager.BATTERY_STATUS_FULL
        return JSONObject()
            .put("level", if (pct >= 0) pct else JSONObject.NULL)
            .put("charging", charging)
            .toString()
    }

    @JavascriptInterface
    fun getDeviceInfo(): String {
        return JSONObject()
            .put("manufacturer", Build.MANUFACTURER)
            .put("model", Build.MODEL)
            .put("androidVersion", Build.VERSION.RELEASE)
            .toString()
    }

    @JavascriptInterface
    fun getNetworkStatus(): String {
        val cm = activity.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork
        val caps = cm.getNetworkCapabilities(network)
        val online = caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        val type = when {
            caps == null -> "Offline"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "Wi-Fi"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "Mobile Data"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "Ethernet"
            else -> "Connected"
        }
        return JSONObject()
            .put("online", online)
            .put("type", type)
            .toString()
    }

    @JavascriptInterface
    fun openApp(packageName: String): String {
        return try {
            val intent = if (packageName == "com.android.settings") {
                Intent(Settings.ACTION_SETTINGS)
            } else {
                activity.packageManager.getLaunchIntentForPackage(packageName)
            }
            if (intent != null) {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                activity.startActivity(intent)
                JSONObject().put("success", true).put("message", "Launched $packageName.").toString()
            } else {
                JSONObject().put("success", false).put("message", "App not installed: $packageName").toString()
            }
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", e.message ?: "Failed to launch app.").toString()
        }
    }

    @JavascriptInterface
    fun openSystemSettings(setting: String): String {
        val action = when (setting.lowercase()) {
            "wifi" -> Settings.ACTION_WIFI_SETTINGS
            "bluetooth" -> Settings.ACTION_BLUETOOTH_SETTINGS
            "location" -> Settings.ACTION_LOCATION_SOURCE_SETTINGS
            "sound" -> Settings.ACTION_SOUND_SETTINGS
            "brightness", "display" -> Settings.ACTION_DISPLAY_SETTINGS
            "battery" -> Intent.ACTION_POWER_USAGE_SUMMARY
            "apps" -> Settings.ACTION_APPLICATION_SETTINGS
            "notifications" -> Settings.ACTION_APP_NOTIFICATION_SETTINGS
            else -> Settings.ACTION_SETTINGS
        }
        return try {
            val intent = Intent(action).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                if (action == Settings.ACTION_APP_NOTIFICATION_SETTINGS) {
                    putExtra(Settings.EXTRA_APP_PACKAGE, activity.packageName)
                }
            }
            activity.startActivity(intent)
            JSONObject().put("success", true).put("message", "Opened $setting settings.").toString()
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", e.message ?: "Unable to open settings.").toString()
        }
    }

    @JavascriptInterface
    fun prepareWhatsAppMessage(recipient: String, body: String): String {
        return try {
            val clean = recipient.replace(Regex("[^\\d]"), "")
            val uri = Uri.parse("https://wa.me/$clean?text=${Uri.encode(body)}")
            val intent = Intent(Intent.ACTION_VIEW, uri).apply {
                setPackage("com.whatsapp")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            activity.startActivity(intent)
            JSONObject().put("success", true).put("message", "Opened WhatsApp draft. Confirm send in WhatsApp.").toString()
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", "WhatsApp is not available: ${e.message}").toString()
        }
    }

    @JavascriptInterface
    fun prepareSms(recipient: String, body: String): String {
        return try {
            val clean = recipient.replace(Regex("[^\\d+]"), "")
            val intent = Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:$clean")).apply {
                putExtra("sms_body", body)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            activity.startActivity(intent)
            JSONObject().put("success", true).put("message", "Opened SMS draft. Confirm send in Messages.").toString()
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", e.message ?: "Failed to prepare SMS.").toString()
        }
    }

    @JavascriptInterface
    fun initiatePhoneCall(phoneNumber: String): String {
        return try {
            val clean = phoneNumber.replace(Regex("[^\\d+]"), "")
            if (clean.isEmpty()) {
                return JSONObject().put("success", false).put("message", "Invalid phone number.").toString()
            }
            val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$clean")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            activity.startActivity(intent)
            JSONObject().put("success", true).put("message", "Opened dialer for $clean.").toString()
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", e.message ?: "Dialer error.").toString()
        }
    }

    @JavascriptInterface
    fun setAlarm(hour: Int, minute: Int, label: String): String {
        return try {
            val intent = Intent(AlarmClock.ACTION_SET_ALARM).apply {
                putExtra(AlarmClock.EXTRA_HOUR, hour.coerceIn(0, 23))
                putExtra(AlarmClock.EXTRA_MINUTES, minute.coerceIn(0, 59))
                putExtra(AlarmClock.EXTRA_MESSAGE, label)
                putExtra(AlarmClock.EXTRA_SKIP_UI, false)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            activity.startActivity(intent)
            JSONObject().put("success", true).put("message", "Alarm handed to Android Clock.").toString()
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", e.message ?: "Could not set alarm.").toString()
        }
    }

    @JavascriptInterface
    fun createReminder(title: String, timestampMs: Long, notes: String): String {
        return try {
            val intent = Intent(Intent.ACTION_INSERT).apply {
                data = CalendarContract.Events.CONTENT_URI
                putExtra(CalendarContract.Events.TITLE, title)
                putExtra(CalendarContract.Events.DESCRIPTION, notes)
                putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, timestampMs)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            activity.startActivity(intent)
            JSONObject().put("success", true).put("message", "Opened Calendar event draft.").toString()
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", e.message ?: "Calendar unavailable.").toString()
        }
    }

    @JavascriptInterface
    fun shareText(title: String, text: String): String {
        return try {
            val intent = Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_SUBJECT, title)
                putExtra(Intent.EXTRA_TEXT, text)
            }
            activity.startActivity(Intent.createChooser(intent, title).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            JSONObject().put("success", true).put("message", "Opened Android share sheet.").toString()
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", e.message ?: "Share failed.").toString()
        }
    }

    @JavascriptInterface
    fun performNavigation(action: String): String = runAccessibilityAction {
        it.performNavigation(action)
    }

    @JavascriptInterface
    fun tapScreen(x: Float, y: Float): String = runAccessibilityAction { it.tap(x, y) }

    @JavascriptInterface
    fun swipeScreen(x1: Float, y1: Float, x2: Float, y2: Float, durationMs: Long): String =
        runAccessibilityAction { it.swipe(x1, y1, x2, y2, durationMs) }

    @JavascriptInterface
    fun tapText(label: String): String = runAccessibilityAction { it.clickText(label) }

    @JavascriptInterface
    fun typeFocusedText(value: String): String = runAccessibilityAction { it.typeText(value) }

    @JavascriptInterface
    fun scrollScreen(forward: Boolean): String = runAccessibilityAction { it.scroll(forward) }

    private fun runAccessibilityAction(action: (VortexAccessibilityService) -> Boolean): String {
        val service = VortexAccessibilityService.instance
            ?: return JSONObject().put("success", false).put("message", "Enable VORTEX Accessibility in Android Settings first.").toString()
        return try {
            val ok = action(service)
            JSONObject().put("success", ok).put("message", if (ok) "Action dispatched." else "Action could not be completed on the current screen.").toString()
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", e.message ?: "Accessibility action failed.").toString()
        }
    }

    @JavascriptInterface
    fun getNotifications(): String {
        val arr = JSONArray()
        for (item in VortexNotificationListener.recentNotifications) {
            arr.put(item)
        }
        return arr.toString()
    }

    @JavascriptInterface
    fun getPermissionStatus(): String {
        val hasMic = ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        val hasCall = ContextCompat.checkSelfPermission(activity, Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED
        val hasLoc = ContextCompat.checkSelfPermission(activity, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED
        val hasNotif = NotificationManagerCompat.from(activity).areNotificationsEnabled()
        val enabledListeners = Settings.Secure.getString(activity.contentResolver, "enabled_notification_listeners") ?: ""
        val listenerEnabled = enabledListeners.contains(activity.packageName)

        val smsIntent = Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:"))
        val hasSmsHandler = smsIntent.resolveActivity(activity.packageManager) != null

        return JSONObject()
            .put("microphone", if (hasMic) "granted" else "prompt")
            .put("notifications", if (hasNotif) "granted" else "prompt")
            .put("geolocation", if (hasLoc) "granted" else "prompt")
            .put("androidPhoneCall", if (hasCall) "granted" else "prompt")
            .put("androidSms", if (hasSmsHandler) "granted" else "unavailable")
            .put("androidNotificationListener", if (listenerEnabled) "granted" else "prompt")
            .put("androidForegroundVoice", if (hasMic) "granted" else "prompt")
            .put("androidAccessibility", if (VortexAccessibilityService.isRunning) "granted" else "prompt")
            .toString()
    }

    @JavascriptInterface
    fun requestPermission(permission: String) {
        activity.runOnUiThread {
            when (permission) {
                "NOTIFICATION_LISTENER" -> activity.startActivity(
                    Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                )
                "ACCESSIBILITY_SERVICE" -> activity.startActivity(
                    Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                )
                else -> activity.requestRuntimePermissions()
            }
        }
    }

    @JavascriptInterface
    fun startWakeService(): String {
        val intent = Intent(activity, VortexVoiceService::class.java)
        return try {
            ContextCompat.startForegroundService(activity, intent)
            JSONObject().put("success", true).put("message", "VORTEX foreground voice service started.").toString()
        } catch (e: Exception) {
            JSONObject().put("success", false).put("message", e.message ?: "Failed to start voice service.").toString()
        }
    }

    @JavascriptInterface
    fun stopWakeService(): String {
        activity.stopService(Intent(activity, VortexVoiceService::class.java))
        return JSONObject().put("success", true).put("message", "VORTEX foreground voice service stopped.").toString()
    }

    @JavascriptInterface
    fun speak(text: String, lang: String, rate: Float) {
        activity.speak(text, lang, rate)
    }

    @JavascriptInterface
    fun stopSpeaking() {
        activity.stopSpeaking()
    }

    @JavascriptInterface
    fun startVoiceRecognition(lang: String) {
        activity.startSpeechRecognition(lang)
    }

    @JavascriptInterface
    fun stopVoiceRecognition() {
        activity.stopSpeechRecognition()
    }
}

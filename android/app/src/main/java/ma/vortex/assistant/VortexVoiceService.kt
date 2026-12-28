package ma.vortex.assistant

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.core.app.NotificationCompat

/**
 * User-controlled foreground service with a persistent notification for "Hey VORTEX" listening.
 * Uses MainLooper for SpeechRecognizer safety, API 34+ foregroundServiceType declaration,
 * and exponential backoff on recognition errors to protect battery life.
 */
class VortexVoiceService : Service() {

    private val mainHandler = Handler(Looper.getMainLooper())
    private var recognizer: SpeechRecognizer? = null
    private var active = false
    private var backoffMs = 600L

    override fun onCreate() {
        super.onCreate()
        createChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopSelf()
            return START_NOT_STICKY
        }

        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                NOTIF_ID,
                notification,
                ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
            )
        } else {
            startForeground(NOTIF_ID, notification)
        }

        active = true
        backoffMs = 600L
        scheduleListenCycle(0L)
        return START_STICKY
    }

    private fun scheduleListenCycle(delayMs: Long) {
        mainHandler.removeCallbacksAndMessages(null)
        mainHandler.postDelayed({
            if (active) beginListenCycleOnMain()
        }, delayMs)
    }

    private fun beginListenCycleOnMain() {
        if (!active || !SpeechRecognizer.isRecognitionAvailable(this)) return

        try {
            recognizer?.destroy()
            recognizer = SpeechRecognizer.createSpeechRecognizer(this).apply {
                setRecognitionListener(object : RecognitionListener {
                    override fun onReadyForSpeech(params: Bundle?) {
                        backoffMs = 600L
                    }
                    override fun onBeginningOfSpeech() {}
                    override fun onRmsChanged(rmsdB: Float) {}
                    override fun onBufferReceived(buffer: ByteArray?) {}
                    override fun onEndOfSpeech() {}
                    override fun onEvent(eventType: Int, params: Bundle?) {}

                    override fun onError(error: Int) {
                        if (!active) return
                        backoffMs = (backoffMs * 2).coerceAtMost(8000L)
                        scheduleListenCycle(backoffMs)
                    }

                    override fun onResults(results: Bundle?) {
                        backoffMs = 600L
                        val text = results
                            ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            ?.firstOrNull()
                            ?.lowercase() ?: ""
                        if (
                            text.contains("hey vortex") ||
                            text.contains("hi vortex") ||
                            text.contains("ok vortex") ||
                            text.contains("هاي فورتكس") ||
                            text.contains("يا فورتكس") ||
                            text.contains("آ فورتكس")
                        ) {
                            val wakeIntent = Intent(this@VortexVoiceService, MainActivity::class.java).apply {
                                flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                                putExtra("VORTEX_WAKE_TRIGGERED", true)
                            }
                            startActivity(wakeIntent)
                        }
                        if (active) scheduleListenCycle(400L)
                    }

                    override fun onPartialResults(partialResults: Bundle?) {}
                })
            }

            val recIntent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ar-MA")
            }
            recognizer?.startListening(recIntent)
        } catch (_: Exception) {
            if (active) {
                backoffMs = (backoffMs * 2).coerceAtMost(8000L)
                scheduleListenCycle(backoffMs)
            }
        }
    }

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "VORTEX Voice Service",
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = "Shown whenever VORTEX microphone wake-word listening is active."
            }
            val nm = getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(channel)
        }
    }

    private fun buildNotification(): Notification {
        val openIntent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
        }
        val openPending = PendingIntent.getActivity(this, 1, openIntent, PendingIntent.FLAG_IMMUTABLE)

        val stopIntent = Intent(this, VortexVoiceService::class.java).apply { action = ACTION_STOP }
        val stopPending = PendingIntent.getService(this, 0, stopIntent, PendingIntent.FLAG_IMMUTABLE)

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("VORTEX is listening")
            .setContentText("Say \"Hey VORTEX\" · Tap Stop to disable microphone.")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(openPending)
            .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Stop", stopPending)
            .setOngoing(true)
            .build()
    }

    override fun onDestroy() {
        active = false
        mainHandler.removeCallbacksAndMessages(null)
        mainHandler.post {
            recognizer?.destroy()
            recognizer = null
        }
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        const val CHANNEL_ID = "vortex_voice_channel"
        const val NOTIF_ID = 4101
        const val ACTION_STOP = "ma.vortex.assistant.STOP_VOICE"
    }
}

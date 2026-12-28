package ma.vortex.assistant

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.widget.TextView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import org.json.JSONObject
import java.util.Locale

class MainActivity : AppCompatActivity(), TextToSpeech.OnInitListener {

    private lateinit var webView: WebView
    private var tts: TextToSpeech? = null
    private var speechRecognizer: SpeechRecognizer? = null
    private var ttsReady = false

    private val requestPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
            webView.post {
                webView.evaluateJavascript(
                    "window.onVortexPermissionsChanged && window.onVortexPermissionsChanged();",
                    null
                )
            }
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        tts = TextToSpeech(this, this)

        webView = WebView(this)
        webView.setBackgroundColor(Color.parseColor("#06070A"))
        setContentView(webView)

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.mediaPlaybackRequiresUserGesture = false
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.allowFileAccess = false
        settings.allowContentAccess = false

        val configuredUri = try { Uri.parse(BuildConfig.VORTEX_WEB_URL) } catch (_: Exception) { null }
        val allowedHost = if (configuredUri?.scheme == "https") {
            configuredUri.host?.takeIf { !it.contains("YOUR_VORTEX_BACKEND_URL") }
        } else null
        if (allowedHost == null) {
            setContentView(TextView(this).apply {
                text = "VORTEX setup required\nBuild with -PVORTEX_WEB_URL=https://your-deployed-domain"
                setTextColor(Color.WHITE)
                setBackgroundColor(Color.parseColor("#06070A"))
                textSize = 18f
                setPadding(32, 48, 32, 32)
            })
            return
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: return false
                if (scheme == "tel" || scheme == "sms" || scheme == "mailto" || scheme == "whatsapp") {
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                        true
                    } catch (_: Exception) {
                        true
                    }
                }
                if (scheme == "http" || scheme == "https") {
                    if (scheme == "https" && uri.host == allowedHost) return false
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                        true
                    } catch (_: Exception) {
                        true
                    }
                }
                return scheme != "https"

            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val hasMic = ContextCompat.checkSelfPermission(
                        this@MainActivity,
                        Manifest.permission.RECORD_AUDIO
                    ) == PackageManager.PERMISSION_GRANTED
                    if (hasMic && request.resources.all { it == PermissionRequest.RESOURCE_AUDIO_CAPTURE }) {
                        request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                    } else {
                        request.deny()
                        requestRuntimePermissions()
                    }
                }
            }
        }

        val bridge = VortexBridge(this)
        webView.addJavascriptInterface(bridge, "VortexAndroid")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        webView.loadUrl(BuildConfig.VORTEX_WEB_URL)
        handleWakeIntent(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleWakeIntent(intent)
    }

    private fun handleWakeIntent(intent: Intent?) {
        if (intent?.getBooleanExtra("VORTEX_WAKE_TRIGGERED", false) == true) {
            webView.post {
                webView.evaluateJavascript("window.onVortexWakeDetected && window.onVortexWakeDetected();", null)
            }
        }
    }

    fun requestRuntimePermissions() {
        val perms = mutableListOf(
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.ACCESS_COARSE_LOCATION
        )
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            perms.add(Manifest.permission.POST_NOTIFICATIONS)
        }
        requestPermissionLauncher.launch(perms.toTypedArray())
    }

    override fun onInit(status: Int) {
        ttsReady = status == TextToSpeech.SUCCESS
    }

    fun speak(text: String, langTag: String, rate: Float) {
        if (!ttsReady) return
        val locale = Locale.forLanguageTag(langTag)
        tts?.language = locale
        tts?.setSpeechRate(rate.coerceIn(0.6f, 1.5f))
        tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "vortex_utterance")
    }

    fun stopSpeaking() {
        tts?.stop()
    }

    fun startSpeechRecognition(langTag: String) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestRuntimePermissions()
            emitVoiceError(SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS)
            return
        }
        runOnUiThread {
            if (!SpeechRecognizer.isRecognitionAvailable(this)) {
                emitVoiceError(SpeechRecognizer.ERROR_AUDIO)
                return@runOnUiThread
            }
            speechRecognizer?.destroy()
            speechRecognizer = SpeechRecognizer.createSpeechRecognizer(this).apply {
                setRecognitionListener(object : RecognitionListener {
                    override fun onReadyForSpeech(params: Bundle?) {}
                    override fun onBeginningOfSpeech() {}
                    override fun onRmsChanged(rmsdB: Float) {}
                    override fun onBufferReceived(buffer: ByteArray?) {}
                    override fun onEndOfSpeech() {}
                    override fun onEvent(eventType: Int, params: Bundle?) {}

                    override fun onError(error: Int) {
                        emitVoiceError(error)
                    }

                    override fun onPartialResults(partialResults: Bundle?) {
                        val text = partialResults
                            ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            ?.firstOrNull() ?: return
                        emitVoiceResult(text, false)
                    }

                    override fun onResults(results: Bundle?) {
                        val text = results
                            ?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                            ?.firstOrNull() ?: return
                        emitVoiceResult(text, true)
                    }
                })
            }

            val recIntent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, langTag)
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true)
            }
            speechRecognizer?.startListening(recIntent)
        }
    }

    fun stopSpeechRecognition() {
        runOnUiThread {
            speechRecognizer?.stopListening()
        }
    }

    private fun emitVoiceResult(transcript: String, isFinal: Boolean) {
        val safe = JSONObject.quote(transcript)
        webView.post {
            webView.evaluateJavascript(
                "window.onVortexVoiceResult && window.onVortexVoiceResult($safe, $isFinal);",
                null
            )
        }
    }

    private fun emitVoiceError(errorCode: Int) {
        webView.post {
            webView.evaluateJavascript(
                "window.onVortexVoiceError && window.onVortexVoiceError($errorCode);",
                null
            )
        }
    }

    override fun onDestroy() {
        speechRecognizer?.destroy()
        tts?.stop()
        tts?.shutdown()
        super.onDestroy()
    }
}

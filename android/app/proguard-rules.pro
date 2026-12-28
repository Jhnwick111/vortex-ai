# Keep JavascriptInterface bridge methods intact during R8/ProGuard minification
-keepattributes JavascriptInterface
-keep class ma.vortex.assistant.VortexBridge
-keepclassmembers class ma.vortex.assistant.VortexBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class ma.vortex.assistant.VortexNotificationListener { *; }
-keep class ma.vortex.assistant.VortexAccessibilityService { *; }
-keep class ma.vortex.assistant.VortexVoiceService { *; }

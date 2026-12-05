# Capacitor & WebView ProGuard / R8 keep rules for Bülbül (az.bulbul.app)
-keepattributes SourceFile,LineNumberTable
-keepattributes *Annotation*

# Preserve Capacitor core & plugin bridge classes / @PluginMethod / @JavascriptInterface
-keep class com.getcapacitor.** { *; }
-keep class com.capacitorjs.** { *; }
-keep class com.getcapacitor.community.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod <methods>;
    @android.webkit.JavascriptInterface <methods>;
}

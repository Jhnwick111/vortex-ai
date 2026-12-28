plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "ma.vortex.assistant"
    compileSdk = 35

    defaultConfig {
        applicationId = "ma.vortex.assistant"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        // Set with -PVORTEX_WEB_URL=https://your-deployed-vortex-domain (never embed GEMINI_API_KEY).
        val vortexWebUrl = providers.gradleProperty("VORTEX_WEB_URL")
            .orElse("https://YOUR_VORTEX_BACKEND_URL")
            .get()
        buildConfigField("String", "VORTEX_WEB_URL", "\"${vortexWebUrl.replace("\"", "\\\"")}\"")
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.activity:activity-ktx:1.9.3")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.google.android.material:material:1.12.0")
}

// Compiles every Kotlin source of the component, the Compose views with them, as android-host's application does: the
// Android Gradle plugin, Kotlin and the Compose compiler at android-host's versions, Compose from its bill of materials.
// tests/native.py copies this project to a temporary folder and passes every path as a property.
plugins {
    id("com.android.application") version "8.13.2"
    id("org.jetbrains.kotlin.android") version "2.4.21"
    id("org.jetbrains.kotlin.plugin.compose") version "2.4.21"
}

fun path(name: String) = file(findProperty(name) as String? ?: error("-P$name is missing"))

layout.buildDirectory.set(path("buildRoot"))

android {
    namespace = "com.clodhub.bookingcalendar.check"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.clodhub.bookingcalendar.check"
        minSdk = 26
        targetSdk = 36
    }
    buildFeatures { compose = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    sourceSets.getByName("main") {
        java.srcDir(path("sources"))
        manifest.srcFile(path("manifest"))
    }
}

kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }

dependencies {
    implementation(platform("androidx.compose:compose-bom:2025.12.01"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.activity:activity-compose:1.12.4")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.10.0")
}

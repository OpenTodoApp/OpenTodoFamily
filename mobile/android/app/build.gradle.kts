import java.util.Properties
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("com.android.application")
}

// The version comes from the tag in CI (FAMILY_VERSION=0.6.0); local builds are 0.0.0-dev.
val appVersion: String = (System.getenv("FAMILY_VERSION") ?: "0.0.0-dev").removePrefix("v")
val versionParts = Regex("""^(\d+)\.(\d+)\.(\d+)""").find(appVersion)?.destructured?.toList()?.map { it.toInt() } ?: listOf(0, 0, 0)

// Release signing only when CI writes keystore.properties from the repository's secrets; never committed.
val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "app.opentodo.family"
    compileSdk = 36
    buildToolsVersion = "36.0.0"

    defaultConfig {
        applicationId = "app.opentodo.family"
        minSdk = 26
        targetSdk = 36
        versionCode = (versionParts[0] * 10000 + versionParts[1] * 100 + versionParts[2]).coerceAtLeast(1)
        versionName = appVersion
    }

    // The cases both apps share (mobile/shared), read by the unit tests as server-address/cases.json.
    sourceSets.getByName("test").resources.srcDir("../../shared")
    // The web app's drawings, made by scripts/drawings.mjs (OpenSpec change native-lived-in).
    sourceSets.getByName("main").assets.srcDir("../../shared/drawings")

    signingConfigs {
        if (keystoreProps.getProperty("storeFile") != null) {
            create("release") {
                storeFile = rootProject.file(keystoreProps.getProperty("storeFile"))
                storePassword = keystoreProps.getProperty("storePassword")
                keyAlias = keystoreProps.getProperty("keyAlias")
                keyPassword = keystoreProps.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfigs.findByName("release")?.let { signingConfig = it }
            vcsInfo.include = false
        }
        debug {
            // Installs beside the store app.
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
    }

    // Nothing in the APK but the source and the version: no dependency block, no commit.
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }

    buildFeatures { buildConfig = true }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        abortOnError = true
        disable += setOf("GradleDependency", "OldTargetApi", "AndroidGradlePluginVersion", "NewerVersionAvailable")
        // Accessibility: a missing description or label fails the build.
        error += setOf("ContentDescription", "LabelFor", "ClickableViewAccessibility", "MissingTranslation")
    }
    testOptions { unitTests.isReturnDefaultValues = true }
}

kotlin { compilerOptions { jvmTarget.set(JvmTarget.JVM_17) } }

dependencies {
    // AndroidX only: checkDependencies fails on anything else.
    implementation("androidx.appcompat:appcompat:1.8.0")
    implementation("androidx.webkit:webkit:1.18.0")
    implementation("androidx.work:work-runtime-ktx:2.12.0")
    testImplementation("junit:junit:4.13.2")
    // org.json on the JVM for unit tests (Android has it on devices).
    testImplementation("org.json:json:20260814")
}

/** Fails when the app would ship anything but AndroidX and Kotlin: no third-party SDK, no tracker. */
tasks.register("checkDependencies") {
    group = "verification"
    description = "Fails on a runtime dependency that is not AndroidX or Kotlin."
    doLast {
        val allowed = listOf("androidx.", "org.jetbrains.kotlin", "org.jetbrains.kotlinx", "org.jetbrains:annotations", "com.google.guava:listenablefuture", "org.jspecify")
        val bad = configurations.getByName("releaseRuntimeClasspath").resolvedConfiguration.resolvedArtifacts
            .map { "${it.moduleVersion.id.group}:${it.moduleVersion.id.name}" }
            .filter { coord -> allowed.none { coord.startsWith(it) } }
            .distinct()
        if (bad.isNotEmpty()) throw GradleException("Only AndroidX may ship in the app: $bad")
    }
}

/** The permissions the store listing declares are the manifest's, and both listings are there. */
tasks.register("checkStoreMetadata") {
    group = "verification"
    doLast {
        val manifest = Regex("""<uses-permission android:name="android\.permission\.([A-Z_]+)"""")
            .findAll(file("src/main/AndroidManifest.xml").readText()).map { it.groupValues[1] }.toSortedSet()
        val declared = rootProject.file("store/permissions.txt").readLines().map { it.trim() }
            .filter { it.isNotEmpty() && !it.startsWith("#") }.toSortedSet()
        if (manifest != declared) throw GradleException("store/permissions.txt $declared does not match the manifest $manifest")
        val listing = rootProject.file("store/listings")
        val missing = listOf("en-US", "it-IT").filter { l ->
            listOf("title", "short_description", "full_description").any { !File(listing, "$l/$it.txt").exists() }
        }
        if (missing.isNotEmpty()) throw GradleException("Store listing missing for $missing in store/listings")
        // Google Play's limits, in characters.
        for (l in listOf("en-US", "it-IT")) for ((name, most) in listOf("title" to 30, "short_description" to 80, "full_description" to 4000)) {
            val n = File(listing, "$l/$name.txt").readText().trim().codePointCount(0, File(listing, "$l/$name.txt").readText().trim().length)
            if (n > most) throw GradleException("store/listings/$l/$name.txt has $n characters, Google Play takes $most")
        }
    }
}

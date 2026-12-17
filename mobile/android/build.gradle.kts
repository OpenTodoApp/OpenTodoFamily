// The same toolchain as OpenTodo's Android app (mobile/android there), so both build on the same CI image.
plugins {
    id("com.android.application") version "9.5.3" apply false
    // Not applied: AGP 9 builds Kotlin itself. Declared only to pin the Kotlin compiler it uses.
    id("org.jetbrains.kotlin.android") version "2.5.0" apply false
}

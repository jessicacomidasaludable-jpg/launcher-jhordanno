import type {
  GeneratedFile,
  GradleConfig,
  LauncherPrefs,
} from '../types/launcher';
import { ACCENT_SEEDS, APP_CATALOG } from '../data/defaults';

function hexToKotlinColor(hex: string): string {
  const clean = hex.replace('#', '').toUpperCase();
  return `Color(0xFF${clean})`;
}

export function generateAndroidProject(
  gradle: GradleConfig,
  prefs: LauncherPrefs
): GeneratedFile[] {
  const pkgPath = gradle.namespace.replace(/\./g, '/');
  const accent = ACCENT_SEEDS.find((a) => a.id === prefs.accentId) ?? ACCENT_SEEDS[0];
  const hiddenApps = APP_CATALOG.filter((a) => prefs.hiddenIds.includes(a.id));
  const hiddenPackagesKotlin =
    hiddenApps.length > 0
      ? hiddenApps.map((a) => `        "${a.packageName}"`).join(',\n')
      : '        // No hidden packages configured yet';

  const cornerDp =
    prefs.iconShape === 'circle'
      ? '50'
      : prefs.iconShape === 'rounded'
      ? '12'
      : prefs.iconShape === 'teardrop'
      ? '20'
      : '16';

  const settingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "LauncherJhordanno"
include(":app")
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "${gradle.agpVersion}" apply false
    id("org.jetbrains.kotlin.android") version "${gradle.kotlinVersion}" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "${gradle.kotlinVersion}" apply false
}
`;

  const appBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "${gradle.namespace}"
    compileSdk = ${gradle.compileSdk}

    defaultConfig {
        applicationId = "${gradle.applicationId}"
        minSdk = ${gradle.minSdk}
        targetSdk = ${gradle.targetSdk}
        versionCode = ${gradle.versionCode}
        versionName = "${gradle.versionName}"
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_${gradle.jvmTarget}
        targetCompatibility = JavaVersion.VERSION_${gradle.jvmTarget}
    }

    kotlinOptions {
        jvmTarget = "${gradle.jvmTarget}"
    }
}

dependencies {
    implementation(platform("androidx.compose:compose-bom:${gradle.composeBom}"))
    implementation("androidx.activity:activity-compose:${gradle.activityCompose}")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.security:security-crypto:${gradle.securityCrypto}")
}
`;

  const launcherCategoryLine = gradle.includeLauncherCategory
    ? '\n                <category android:name="android.intent.category.LAUNCHER" />'
    : '';

  const manifestXml = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
    </queries>

    <application
        android:allowBackup="false"
        android:icon="@mipmap/ic_launcher"
        android:label="${gradle.appLabel}"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.NoActionBar">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask">

            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />${launcherCategoryLine}
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

  const themeKt = `package ${gradle.namespace}.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val DarkPalette = darkColorScheme(
    primary = ${hexToKotlinColor(accent.primaryDark)},
    primaryContainer = ${hexToKotlinColor(accent.containerDark)},
    onPrimaryContainer = ${hexToKotlinColor(accent.onContainerDark)},
    background = Color(0xFF0E1216),
    surface = Color(0xFF161C22),
)

private val LightPalette = lightColorScheme(
    primary = ${hexToKotlinColor(accent.primary)},
    primaryContainer = ${hexToKotlinColor(accent.containerLight)},
    onPrimaryContainer = ${hexToKotlinColor(accent.onContainerLight)},
    background = Color(0xFFF6F7F9),
    surface = Color(0xFFFFFFFF),
)

@Composable
fun JhordannoLauncherTheme(
    darkTheme: Boolean = ${prefs.darkPhone ? 'true' : 'false'},
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkPalette else LightPalette,
        content = content
    )
}
`;

  const vaultStorageKt = `package ${gradle.namespace}.data

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import java.security.MessageDigest

class VaultStorage(context: Context) {

    private val masterKey: MasterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val prefs: SharedPreferences = EncryptedSharedPreferences.create(
        context,
        PREFS_FILE,
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    fun getHiddenPackages(): Set<String> {
        val stored = prefs.getStringSet(KEY_HIDDEN_PACKAGES, null)
        return stored ?: DEFAULT_HIDDEN_PACKAGES
    }

    fun setPackageHidden(packageName: String, hidden: Boolean) {
        val next = getHiddenPackages().toMutableSet()
        if (hidden) next.add(packageName) else next.remove(packageName)
        prefs.edit().putStringSet(KEY_HIDDEN_PACKAGES, next).apply()
    }

    fun hasPin(): Boolean = prefs.contains(KEY_PIN_HASH)

    fun setPin(pin: String) {
        prefs.edit().putString(KEY_PIN_HASH, sha256(pin)).apply()
    }

    fun verifyPin(pin: String): Boolean {
        val saved = prefs.getString(KEY_PIN_HASH, null) ?: return false
        return saved == sha256(pin)
    }

    private fun sha256(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(("jhordanno.salt:$input").toByteArray(Charsets.UTF_8))
        return digest.joinToString("") { "%02x".format(it) }
    }

    companion object {
        private const val PREFS_FILE = "jhordanno_vault_encrypted"
        private const val KEY_HIDDEN_PACKAGES = "hidden_packages"
        private const val KEY_PIN_HASH = "vault_pin_hash"

        val DEFAULT_HIDDEN_PACKAGES = setOf(
${hiddenPackagesKotlin}
        )
    }
}
`;

  const localEncryptionManagerKt = `package ${gradle.namespace}

import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

class LocalEncryptionManager(context: Context) {

    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val prefs = EncryptedSharedPreferences.create(
        context,
        "jhordanno_secure_prefs",
        masterKey,
        // Keys require deterministic AES256_SIV (PrefKeyEncryptionScheme does not expose AES256_GCM)
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    fun saveNote(key: String, value: String) {
        prefs.edit().putString(key, value).apply()
    }

    fun getNote(key: String): String = prefs.getString(key, "") ?: ""

    fun deleteNote(key: String) {
        prefs.edit().remove(key).apply()
    }

    fun listNotes(): List<Pair<String, String>> {
        return prefs.all.entries
            .mapNotNull { (k, v) -> (v as? String)?.let { k to it } }
            .sortedBy { it.first.lowercase() }
    }
}
`;

  const mainActivityKt = `package ${gradle.namespace}

import android.content.Intent
import android.content.pm.ResolveInfo
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.colorResource
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch

data class AppEntry(
    val label: String,
    val packageName: String
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val encryptionManager = LocalEncryptionManager(this)
        val installedApps = loadLaunchableApps()

        setContent {
            MaterialTheme(colorScheme = darkColorScheme()) {
                LauncherScreen(
                    apps = installedApps,
                    initialNote = encryptionManager.getNote("quick_note"),
                    onSaveNote = { encryptionManager.saveNote("quick_note", it) },
                    onLaunchApp = { pkg ->
                        packageManager.getLaunchIntentForPackage(pkg)?.let { intent ->
                            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                            startActivity(intent)
                        }
                    }
                )
            }
        }
    }

    private fun loadLaunchableApps(): List<AppEntry> {
        val intent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }
        val resolveInfos: List<ResolveInfo> = packageManager.queryIntentActivities(intent, 0)
        return resolveInfos
            .mapNotNull { info ->
                val pkg = info.activityInfo?.packageName ?: return@mapNotNull null
                val label = info.loadLabel(packageManager).toString()
                AppEntry(label = label, packageName = pkg)
            }
            .distinctBy { it.packageName }
            .sortedBy { it.label.lowercase() }
    }
}

@Composable
fun LauncherScreen(
    apps: List<AppEntry>,
    initialNote: String,
    onSaveNote: (String) -> Unit,
    onLaunchApp: (String) -> Unit
) {
    var note by remember { mutableStateOf(initialNote) }
    var searchQuery by remember { mutableStateOf("") }
    var statusMessage by remember { mutableStateOf<String?>(null) }
    val snackbarHostState = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    val filteredApps = remember(apps, searchQuery) {
        val query = searchQuery.trim().lowercase()
        if (query.isEmpty()) {
            apps
        } else {
            apps.filter { app ->
                app.label.lowercase().contains(query) ||
                    app.packageName.lowercase().contains(query)
            }
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(hostState = snackbarHostState) }
    ) { innerPadding ->
        Surface(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            Column(modifier = Modifier.padding(16.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Box(
                        modifier = Modifier
                            .size(48.dp)
                            .clip(RoundedCornerShape(12.dp))
                            .background(colorResource(id = R.color.launcher_bg_dark)),
                        contentAlignment = Alignment.Center
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.ic_launcher_jhordanno_fg),
                            contentDescription = "Logo Launcher Jhordanno",
                            modifier = Modifier.size(44.dp)
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Text(
                        text = "LAUNCHER JHORDANNO",
                        style = MaterialTheme.typography.headlineSmall,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))

                OutlinedTextField(
                    value = note,
                    onValueChange = {
                        note = it
                        statusMessage = null
                    },
                    label = { Text("Nota cifrada local") },
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(modifier = Modifier.height(8.dp))

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Button(
                        onClick = {
                            onSaveNote(note)
                            val msg = "Nota guardada con cifrado local"
                            statusMessage = msg
                            scope.launch {
                                snackbarHostState.currentSnackbarData?.dismiss()
                                snackbarHostState.showSnackbar(msg)
                            }
                        }
                    ) {
                        Text("Guardar cifrado")
                    }

                    statusMessage?.let { msg ->
                        Text(
                            text = msg,
                            style = MaterialTheme.typography.bodySmall,
                            fontFamily = FontFamily.Monospace,
                            color = MaterialTheme.colorScheme.primary
                        )
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    label = { Text("Buscar aplicación") },
                    singleLine = true,
                    trailingIcon = {
                        if (searchQuery.isNotEmpty()) {
                            TextButton(onClick = { searchQuery = "" }) {
                                Text("Limpiar")
                            }
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                )

                Spacer(modifier = Modifier.height(12.dp))

                Text(
                    text = "Aplicaciones (\${filteredApps.size} / \${apps.size})",
                    style = MaterialTheme.typography.titleMedium,
                    fontFamily = FontFamily.Monospace
                )

                Spacer(modifier = Modifier.height(8.dp))

                LazyColumn(modifier = Modifier.fillMaxSize()) {
                    items(filteredApps, key = { it.packageName }) { app ->
                        ListItem(
                            headlineContent = { Text(app.label, fontFamily = FontFamily.Monospace) },
                            supportingContent = { Text(app.packageName) },
                            modifier = Modifier.clickable { onLaunchApp(app.packageName) }
                        )
                        HorizontalDivider()
                    }
                }
            }
        }
    }
}
`;

  const homeScreenKt = `package ${gradle.namespace}.ui

import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import ${gradle.namespace}.AppEntry

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun HomeScreen(
    apps: List<AppEntry>,
    columns: Int,
    showLabels: Boolean,
    showSearchBar: Boolean,
    iconCornerDp: Int,
    onLaunch: (String) -> Unit,
    onHide: (String) -> Unit,
    onOpenVault: () -> Unit
) {
    var query by remember { mutableStateOf("") }
    val filtered = remember(apps, query) {
        if (query.isBlank()) apps
        else apps.filter { it.label.contains(query, ignoreCase = true) }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 20.dp)
        ) {
            Spacer(Modifier.height(24.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "Jhordanno",
                    style = MaterialTheme.typography.headlineMedium,
                    fontWeight = FontWeight.SemiBold
                )
                TextButton(onClick = onOpenVault) {
                    Text("Vault")
                }
            }

            if (showSearchBar) {
                Spacer(Modifier.height(16.dp))
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    placeholder = { Text("Search apps") },
                    shape = RoundedCornerShape(16.dp)
                )
            }

            Spacer(Modifier.height(24.dp))

            LazyVerticalGrid(
                columns = GridCells.Fixed(columns),
                verticalArrangement = Arrangement.spacedBy(20.dp),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.weight(1f)
            ) {
                items(filtered, key = { it.packageName }) { app ->
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier
                            .clip(RoundedCornerShape(12.dp))
                            .combinedClickable(
                                onClick = { onLaunch(app.packageName) },
                                onLongClick = { onHide(app.packageName) }
                            )
                            .padding(vertical = 4.dp)
                    ) {
                        Box(
                            modifier = Modifier
                                .size(52.dp)
                                .clip(RoundedCornerShape(iconCornerDp.dp))
                                .background(MaterialTheme.colorScheme.primaryContainer),
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = app.label.take(1).uppercase(),
                                color = MaterialTheme.colorScheme.onPrimaryContainer,
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                        if (showLabels) {
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = app.label,
                                style = MaterialTheme.typography.labelSmall,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }
    }
}
`;

  const vaultScreenKt = `package ${gradle.namespace}.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import ${gradle.namespace}.AppEntry
import ${gradle.namespace}.data.VaultStorage

@Composable
fun VaultScreen(
    hiddenApps: List<AppEntry>,
    vault: VaultStorage,
    onLaunch: (String) -> Unit,
    onUnhide: (String) -> Unit,
    onClose: () -> Unit
) {
    var unlocked by remember { mutableStateOf(false) }
    var pinInput by remember { mutableStateOf("") }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(24.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Private Vault", style = MaterialTheme.typography.headlineSmall)
                TextButton(onClick = onClose) { Text("Done") }
            }

            Spacer(Modifier.height(24.dp))

            if (!unlocked) {
                Text(
                    text = if (vault.hasPin()) "Enter your PIN to decrypt hidden apps."
                    else "Create a 4-digit PIN for EncryptedSharedPreferences.",
                    style = MaterialTheme.typography.bodyMedium
                )
                Spacer(Modifier.height(16.dp))
                OutlinedTextField(
                    value = pinInput,
                    onValueChange = { if (it.length <= 6) pinInput = it },
                    label = { Text("Vault PIN") },
                    singleLine = true,
                    visualTransformation = PasswordVisualTransformation(),
                    modifier = Modifier.fillMaxWidth()
                )
                errorMessage?.let { msg ->
                    Spacer(Modifier.height(8.dp))
                    Text(msg, color = MaterialTheme.colorScheme.error)
                }
                Spacer(Modifier.height(16.dp))
                Button(
                    onClick = {
                        if (!vault.hasPin() && pinInput.length >= 4) {
                            vault.setPin(pinInput)
                            unlocked = true
                        } else if (vault.verifyPin(pinInput)) {
                            unlocked = true
                            errorMessage = null
                        } else {
                            errorMessage = "Incorrect PIN."
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (vault.hasPin()) "Unlock Vault" else "Save PIN & Open")
                }
            } else {
                LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(hiddenApps, key = { it.packageName }) { app ->
                        ListItem(
                            headlineContent = { Text(app.label) },
                            supportingContent = { Text(app.packageName) },
                            trailingContent = {
                                TextButton(onClick = { onUnhide(app.packageName) }) {
                                    Text("Restore")
                                }
                            },
                            modifier = Modifier.clickable { onLaunch(app.packageName) }
                        )
                    }
                }
            }
        }
    }
}
`;

  return [
    {
      path: 'app/build.gradle.kts',
      language: 'gradle',
      summary: 'Module Gradle script synced to your SDK levels and dependencies.',
      content: appBuildGradle,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      summary: 'Registers the HOME intent filter so Android lists this app as a launcher.',
      content: manifestXml,
    },
    {
      path: `app/src/main/java/${pkgPath}/MainActivity.kt`,
      language: 'kotlin',
      summary: 'Entry activity querying installed launchable packages and routing to Home or Vault.',
      content: mainActivityKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/LocalEncryptionManager.kt`,
      language: 'kotlin',
      summary: 'Your encrypted key-value note manager (uses AES256_SIV for PrefKeyEncryptionScheme).',
      content: localEncryptionManagerKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/data/VaultStorage.kt`,
      language: 'kotlin',
      summary: 'EncryptedSharedPreferences wrapper using MasterKey AES-256-GCM.',
      content: vaultStorageKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/ui/HomeScreen.kt`,
      language: 'kotlin',
      summary: 'Compose grid layout synced to your column count, corner radius, and labels.',
      content: homeScreenKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/ui/VaultScreen.kt`,
      language: 'kotlin',
      summary: 'PIN-locked Compose vault screen for restoring or launching hidden apps.',
      content: vaultScreenKt,
    },
    {
      path: `app/src/main/java/${pkgPath}/ui/theme/LauncherTheme.kt`,
      language: 'kotlin',
      summary: 'Material 3 color scheme derived from your selected seed accent.',
      content: themeKt,
    },
    {
      path: 'app/src/main/res/drawable/ic_launcher_jhordanno_fg.xml',
      language: 'xml',
      summary: 'Your custom 108dp adaptive icon foreground vector (LJ monogram + encryption mark).',
      content: `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <!-- Marco interior seguro (zona central de 72dp para iconos adaptativos) -->
    <path
        android:fillColor="#00E5FF"
        android:pathData="M24,24h60v4h-60zM24,80h60v4h-60z" />
    <!-- Trazo estilizado "LJ" en estética monoespaciada -->
    <path
        android:fillColor="#FFFFFF"
        android:pathData="M30,38h7v24h14v6H30zM64,38h7v24c0,5.5 -3.5,9 -9,9h-5v-6h4.5c2.2,0 3.5,-1.2 3.5,-3.2z" />
    <!-- Indicador de cifrado en la esquina superior derecha -->
    <path
        android:fillColor="#00E5FF"
        android:pathData="M74,30h4v4h-4z" />
</vector>
`,
    },
    {
      path: 'app/src/main/res/values/colors.xml',
      language: 'xml',
      summary: 'Color resource defining launcher_bg_dark (#0B1017).',
      content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="launcher_bg_dark">#0B1017</color>
</resources>
`,
    },
    {
      path: 'app/src/main/res/drawable/ic_launcher_background.xml',
      language: 'xml',
      summary: 'Adaptive icon background matching @color/launcher_bg_dark (#0B1017).',
      content: `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="@color/launcher_bg_dark"
        android:pathData="M0,0h108v108h-108z" />
</vector>
`,
    },
    {
      path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
      language: 'xml',
      summary: 'Adaptive launcher icon descriptor combining launcher_bg_dark and ic_launcher_jhordanno_fg.',
      content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/launcher_bg_dark" />
    <foreground android:drawable="@drawable/ic_launcher_jhordanno_fg" />
    <monochrome android:drawable="@drawable/ic_launcher_jhordanno_fg" />
</adaptive-icon>
`,
    },
    {
      path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
      language: 'xml',
      summary: 'Round adaptive launcher icon descriptor for Android 8+ launchers.',
      content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/launcher_bg_dark" />
    <foreground android:drawable="@drawable/ic_launcher_jhordanno_fg" />
    <monochrome android:drawable="@drawable/ic_launcher_jhordanno_fg" />
</adaptive-icon>
`,
    },
    {
      path: 'build.gradle.kts',
      language: 'gradle',
      summary: 'Top-level plugin declarations for AGP and Kotlin Compose.',
      content: rootBuildGradle,
    },
    {
      path: 'settings.gradle.kts',
      language: 'gradle',
      summary: 'Project name and Google/Maven Central repositories.',
      content: settingsGradle,
    },
    {
      path: 'gradle.properties',
      language: 'properties',
      summary: 'Enables AndroidX and Compose resolution for Gradle CLI builds.',
      content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
    },
    {
      path: 'gradle/wrapper/gradle-wrapper.properties',
      language: 'properties',
      summary: 'Pins Gradle 8.9 distribution for AGP 8.7.3 compatibility.',
      content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.9-bin.zip
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
    },
    {
      path: 'gradlew',
      language: 'shell',
      summary: 'Lightweight shell wrapper delegating to installed Gradle.',
      content: `#!/bin/sh
exec gradle "$@"
`,
    },
    {
      path: '.github/workflows/build.yml',
      language: 'yaml',
      summary: 'GitHub Actions workflow using setup-gradle@v4 to build and upload app-debug.apk.',
      content: `name: Build Launcher Jhordanno APK

on:
  push:
    branches: [ "main", "master" ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK ${gradle.jvmTarget}
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "${gradle.jvmTarget}"
          cache: gradle

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: "8.9"

      - name: Assemble debug APK
        run: gradle assembleDebug --no-daemon

      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: launcher-jhordanno-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
`,
    },
  ];
}

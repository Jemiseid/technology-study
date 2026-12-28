#!/usr/bin/env python3
import sys
sys.path.insert(0, "scripts")
from content_builder import append_chapters

SPECS = [
dict(am="ሁኔታ (State) እና አሰሳ (Navigation) — ViewModel እና NavController", en="State and Navigation — ViewModel & NavController", min=55,
terms=[
["ሁኔታ","State","አፕሊኬሽኑ (Application) አሁን ያለበት ውሂብ (Current Data)፦ ለምሳሌ ተጠቃሚው የጻፈው ጽሑፍ (User Text)፤ የተመረጠው ንጥር (Selected Item)፤ የጫነው ዝርዝር (Loaded List)።"],
["ViewModel","ViewModel","ከአክቲቪቲ (Activity) ያልተበላሸ የሚኖር የውሂብ መያዣ (Data Holder)፦ በማዞር (Rotation) ወይም በስክሪን ለውጥ (Screen Change) ላይ አይጠፋም (Survives)፤ <code>by viewModels()</code> (By Viewmodels (በViewModelዎች (By ViewModels)))።"],
["አሰሳ","Navigation (NavController)","ከአንድ ስክሪን (Screen) ወደ ሌላ (Another) መሄድ (Moving)፦ <code>NavController</code> (Navcontroller (የአሰሳ መቆጣጠሪያ (Navigation Controller)))፤ <code>NavHost</code> (Navhost (የአሰሳ አስተዋይ (Navigation Host)))፤ <code>navController.navigate(\"detail/42\")</code> (Navcontroller.Navigate(\"Detail/42\"))።"],
["የተቀመጠ ሁኔታ","SavedState (SavedStateHandle)","ትንሽ ሁኔታ (Small State) ለሂደት ሞት (Process Death) ለማስቀመጥ (Saving) የሚያገለግል፦ <code>savedStateHandle[\"id\"]</code> (Savedstatehandle[\"Id\"])፤ ትልቅ ዝርዝርን (Large List) እዚህ አታስቀምጥ (Do Not Put Here)።"]],
flow=[
"በመጀመሪያ የUI ሁኔታውን (UI State) በ <code>data class</code> (Data Class) ውስጥ ግለጽ (Define)፦ <code>data class UiState(val text: String = \"\", val loading: Boolean = false)</code> (Data Class Uistate(Val Text: String = \"\"፤ Val Loading: Boolean = False))።",
"ከዚያ <code>ViewModel</code> (Viewmodel) ፈጠር (Create) እና ሁኔታውን (State) በ <code>MutableStateFlow</code> (Mutablestateflow) ውስጥ አስቀምጥ (Hold)፦ <code>private val _uiState = MutableStateFlow(UiState())</code> (Private Val _UiState = Mutablestateflow(Uistate()))።",
"UI (UI) ውስጥ ሁኔታውን በ <code>collectAsStateWithLifecycle()</code> (Collectasstatewithlifecycle) ተከታተል (Observe)፦ <code>val state by viewModel.uiState.collectAsStateWithLifecycle()</code> (Val State By Viewmodel.Uistate.Collectasstatewithlifecycle())።",
"አሰስ (Navigate) በ <code>NavHost</code> (Navhost) ውስጥ መንገዶችን (Routes) በግልጽ ፍጠር (Create Explicitly) እና <code>navController.navigate(...)</code> (Navcontroller.Navigate(...))ን ተጠቀም።",
"ማለፊያ (Passing) መለያዎችን (Arguments/IDs) በ <code>SavedStateHandle</code> (Savedstatehandle) አንብብ (Read)፤ ሙሉውን ዕቃ (Whole Object)ን በአሰሳ (Navigation) ላይ አታላልፍ (Do Not Pass)፤ በመለያ (By ID) አግኘው (Look It Up)።",
"በመጨረሻም በማዞር (Rotation)፤ በផ្ទ-false እንደገና መክፈት (Reopening) እና በሂደት ሞት (Process Death) ሞክር (Test) እና ሁኔታው (State) እንደሚቆይ (Survives) አረጋግጥ (Verify)።"],
code="// ViewModel (የእይታ ሞዴል (View Model)) + Compose State (የCompose ሁኔታ (Compose State))\nclass CounterViewModel : ViewModel() {\n  private val _count = MutableStateFlow(0)\n  val count: StateFlow<Int> = _count.asStateFlow()\n  fun increment() { _count.value++ }\n}\n@Composable fun Counter(vm: CounterViewModel = viewModel()) {\n  val count by vm.count.collectAsStateWithLifecycle()\n  Button(onClick = { vm.increment() }) { Text(\"\" + count) }\n}",
warn="<b>ሁኔታ (State)</b>ን በActivity (Activity) ውስጥ ብቻ (Only) አታስቀምጥ (Do Not Store)፦ በማዞር (Rotation) ይጠፋል (Is Lost)። ትልቅ ውሂብን (Large Data) በ<code>SavedStateHandle</code> (Savedstatehandle) ውስጥ አታስቀምጥ (Do Not Store)፤ ለቆሸሸ (Persistent) ማከማቻ (Storage) Room (Room) ወይም DataStore (Datastore)ን ተጠቀም (Use) (በምዕራፍ 7 (Chapter 7) ውስጥ)።",
symptom="«ስክሪኑን ስያዙር (When Rotating the Screen) የጻፍኩት ጽሑፍ (My Text) ጠፍቷል (Disappeared)» (My written text disappeared on rotation)።"),

dict(am="ማከማቻ (Storage) — Room፣ DataStore እና SharedPreferences", en="Storage — Room, DataStore & SharedPreferences", min=55,
terms=[
["Room","Room (Database)","በSQLite (SQLite) ላይ የተገነባ የAndroid ማከማቻ መጽሐፍ ቤት (Android Storage Library)፦ <code>@Entity</code> (Entity (አካል))፤ <code>@Dao</code> (Dao)፤ <code>@Database</code> (Database)።"],
["DAO","DAO (Data Access Object)","ከውሂብ ጎጓቴ ጋር የሚወራው (Talks to the Database) ክፍል (Class)፦ <code>@Query(\"SELECT * FROM users\")</code> (@Query(\"Select * From Users\"))፤ <code>@Insert</code> (@Insert (አስገባ)))።"],
["DataStore","DataStore (Preferences)","ለትንሽ ቅንብሮች (Small Settings) አዲስ መንገድ (Modern Way)፦ <code>preferencesDataStore</code> (Preferencesdatastore)፤ የድሮ (Old) SharedPreferencesን ይተካል (Replaces)።"],
["SharedPreferences","SharedPreferences (Legacy)","የድሮ (Old) የቁልፍ-እሴት ማከማቻ (Key-Value Storage)፦ <code>getSharedPreferences(\"prefs\", MODE_PRIVATE)</code> (Getsharedpreferences(\"Prefs\"፤ Mode_Private))፤ ሚስጥራዊ (Sensitive) ውሂብን እዚህ አታስቀምጥ (Never Store Secrets Here)።"]],
flow=[
"በመጀመሪያ የ <code>Room</code> (Room) አካልን (Entity) በ <code>@Entity</code> (Entity) ግለጽ (Define)፦ <code>@Entity data class User(@PrimaryKey val id: Int, val name: String)</code> (@Entity Data Class User(@Primarykey Val Id: Int፤ Val Name: String))።",
"ከዚያ የDAO (DAO) ጥያቄዎችን (Queries) በ <code>@Dao</code> (Dao) ውስጥ ጻፍ (Write)፦ <code>@Query(\"SELECT * FROM user\") suspend fun getAll(): List<User></code> (@Query(\"Select * From User\") Suspend Fun Getall(): List<User>)።",
"የውሂብ ጎጓቴውን (Database) በ <code>Room.databaseBuilder(...).build()</code> (Room.Databasebuilder(...).Build()) አንድ ጊዜ (Once) ፈጠር (Create)፤ በ <code>Application</code> (Application) ውስጥ አስቀምጥ (Hold)።",
"ለትንሽ ቅንብሮች (Small Settings) <code>DataStore</code> (Datastore)ን ተጠቀም (Use)፦ <code>val CounterKey = intPreferencesKey(\"counter\")</code> (Val Counterkey = Intpreferenceskey(\"Counter\"))፤ <code>dataStore.data.map { it[CounterKey] ?: 0 }.collect { }</code> (Datastore.Data.Map { It[Counterkey] ?: 0 }.Collect { })።",
"ሁሉንም የውሂብ ጎጓቴ ሥራ (Database Work) በ <code>Dispatchers.IO</code> (Dispatchers.Io) ላይ አስኬድ (Run)፤ በዋና ክር (Main Thread) ላይ በፍጹም (Never)፤ አለ ሌለሆነ (Otherwise) አፕሊኬሽኑ ይቋረጣል (App Freezes)።",
"የስሪት ለውጥን (Version Change) በ <code>Migration</code> (Migration) አያይዝ (Handle)፤ የነበረውን ውሂብ (Existing Data) መሰረዝ (Deleting) የ <code>fallbackToDestructiveMigration()</code> (Fallbacktodestructivemigration) ተጠቃሚዎችን (Users) ይጎዳል (Harms)።"],
code="// Room (Room) — Entity (አካል) + DAO (DAO) + Database (ዳታቤዝ)\n@Entity data class User(@PrimaryKey val id: Int, val name: String)\n@Dao interface UserDao {\n  @Query(\"SELECT * FROM user\") suspend fun getAll(): List<User>\n  @Insert suspend fun insert(user: User)\n}\n@Database(entities = [User::class], version = 1)\nabstract class AppDatabase : RoomDatabase() {\n  abstract fun userDao(): UserDao\n}",
warn="<b>Room</b> ጥያቄዎችን (Queries) በዋና ክር (Main Thread) ላይ አታስኬድ (Never Run)፤ ሁል ጊዜ በ<code>Dispatchers.IO</code> (Dispatchers.Io) ተጠቀም። <b>ሚስጥራዊ (Sensitive)</b> ውሂብን (Data) በSharedPreferences (Sharedpreferences) ወይም DataStore (Datastore) ውስጥ አታስቀምጥ (Never Store)፤ ለሚስጥር (Secret) የተጠበቀ ማከማቻ (Encrypted Storage) ያስፈልጋል (Required)።",
symptom="«አፕሊኬሽኑ ሲጀምር ይቋረጣል (App Freezes on Start) እና UI (UI) ምንም ምላሽ አይሰጥም (No Response)»።"),

dict(am="ፍቃዶች (Permissions) እና ኢንቴንቶች (Intents)", en="Permissions and Intents", min=50,
terms=[
["ፍቃድ","Permission (Normal/Dangerous)","አፕሊኬሽኑ (Application) ምን ማድረግ እንደሚፈቀድለት (Allowed) የሚገልጽ (Declares) ነገር፦ធម្មታ ፍቃድ (Normal Permission) ለኢንተርኔት (Internet)፤ አደገኛ (Dangerous) ለካሜራ (Camera)፤ አካባቢ (Location)፤ ማይክሮፎን (Microphone)።"],
["የአፈጻጸም ጊዜ ፍቃድ","Runtime Permission","በአሂድ ጊዜ (At Runtime) ከተጠቃሚው (User) የሚጠየቅ (Requested) ፍቃድ፦ ካሜራ (Camera)፤ አካባቢ (Location)፤ ማከማቻ (Storage)፤ ማስጠንቅቂያዎች (Notifications)።"],
["ኢንቴንት","Intent (Explicit/Implicit)","አፕሊኬሽኖችን (Apps) ወይም ክፍሎችን (Components) ለማገናኘት (Connecting) የመልእክት (Message) ነገር፦ ግልጽ (Explicit) ለራስህ አክቲቪቲ (Own Activity)፤ ዋና (Implicit) ለሌላ አፕ (Other App)።"],
["የውጤት አስጀምሪ","ActivityResultLauncher","ከሌላ አክቲቪቲ (Activity) ውጤት (Result) ለመቀበል (Receiving) አዲስ መንገድ (Modern Way)፦ <code>registerForActivityResult(...)</code> (Registerforactivityresult(...))፤ የድሮ (Old) <code>startActivityForResult</code> (Startactivityforresult)ን ይተካል (Replaces)።"]],
flow=[
"በመጀመሪያ ፍቃዱን (Permission) በ <code>AndroidManifest.xml</code> (Androidmanifest.Xml) ውስጥ አስታወቅ (Declare)፦ <code><uses-permission android:name=\"android.permission.CAMERA\" /></code> (Uses-Permission Android:Name=\"Android.Permission.Camera\" /)።",
"ከዚያ በአሂድ ጊዜ (At Runtime) ፍቃዱን (Permission) ጠይቅ (Request) በ <code>RequestPermission</code> (Requestpermission) አስጀምሪ (Launcher) ወይም በ <code>checkSelfPermission(...)</code> (Checkselfpermission(...))።",
"ፍቃዱ ካልተፈቀደ (If Permission Denied) ለተጠቃሚው (User) ምክንያቱን (Reason) አስብራ (Explain) እና በፍጹም (Finally) ወደ ቅንብሮች (Settings) መሄድ እንዳለበት (Should Go) አሳይ (Show)።",
"ኢንቴንቱን (Intent) ፍጠር (Create) — ለራስህ ስክሪን (Own Screen) ግልጽ (Explicit)፦ <code>Intent(this, DetailActivity::class.java)</code> (Intent(This፤ Detailactivity::class.Java))፤ ለሌላ አፕ (Other App) ዋና (Implicit)፦ <code>Intent(Intent.ACTION_VIEW, uri)</code> (Intent(Intent.Action_View፤ Uri))።",
"ውጤቱን (Result) በ <code>ActivityResultLauncher</code> (Activityresultlauncher) ተቀበል (Receive) እና በ <code>resultCode</code> (Resultcode) አረጋግጥ (Check)።",
"በመጨረሻም ከፍቃዱ (Permission) በፊት እና በኋላ (Before and After) ያለውን ሥራ (Work) ሞክር (Test)፤ ፍቃዱ ሳይኖር (Without Permission) አፕሊኬሽኑ እንደሚሰራ (App Works) አረጋግጥ (Ensure)።"],
code="// Runtime Permission (የአሂድ ጊዜ ፍቃድ) — Camera (ካሜራ)\nval launcher = registerForActivityResult(\n  ActivityResultContracts.RequestPermission()\n) { granted ->\n  if (granted) openCamera() else showReason()\n}\nif (checkSelfPermission(this, Manifest.permission.CAMERA)\n    == PackageManager.PERMISSION_GRANTED) openCamera()\nelse launcher.launch(Manifest.permission.CAMERA)",
warn="አደገኛ ፍቃዶችን (Dangerous Permissions) <b>አስፈላጊ ከሆነ ብቻ (Only If Needed)</b> ጠይቅ (Request)። ፍቃድ ሳይጠየቅ (Without Asking) ስሜትን የሚመለከቱ (Sensitive) ሥራዎችን (Work) አታስኬድ (Never Run)፤ ተጠቃሚው (User) ካልፈቀደ (If Denied) አፕሊኬሽኑ (App) <b>በጥንቃቄ (Gracefully)</b> መቋረጥ (Fail) አለበት (Should)። <code>exported=\"true\"</code> (Exported=\"True\")ን በጥንቃቄ (Carefully) ተጠቀም።",
symptom="«ካሜራውን (Camera) ስከፍት (When Opening) አፕሊኬሽኑ ይወድቃል (Crashes)፤ ምንም የፍቃድ ጥያቄ (Permission Request) አልታየም (Never Shown)»።"),

dict(am="አውታረ መረብ (Networking) — Retrofit፣ OkHttp እና API", en="Networking — Retrofit, OkHttp & APIs", min=55,
terms=[
["Retrofit","Retrofit","ከREST API (REST API) ጋር ለመዋጋት (Talking) የሚያገለግል <code>OkHttp</code> (Okhttp) ላይ የተገነባ መጽሐፍ ቤት (Library)፦ <code>@GET(\"users\") suspend fun getUsers()</code> (@Get(\"Users\") Suspend Fun Getusers())።"],
["OkHttp","OkHttp (HTTP Client)","የHTTP ጥያቄዎችን (HTTP Requests) የሚያስኬድ (Executes) ደንበኛ (Client)፦ Retrofit (Retrofit) በውስጡ (Underneath) ይጠቀማል፤ <code>Interceptor</code> (Interceptor (መገናኛ))ን ለእውቅና (Auth) ይጠቀም፤"],
["JSON","JSON (Serialization)","ውሂቡን (Data) በጽሑፍ (Text) ቅርጽ (Format) ለመላክ (Sending)፦ <code>@Serializable</code> (@Serializable) በkotlinx.serialization፤ <code>Gson</code> (Gson) ወይም <code>Moshi</code> (Moshi) አማራጮች (Alternatives)።"],
["ምልክት","API Key / Token (Secret)","ለAPI (API) መግቢያ (Access) የሚያገለግል ሚስጥራዊ ቁጥር (Secret Number)፦ <b>በGit (Git) ውስጥ አታስቀምጥ (Never Commit)</b>፤ ይህንን (This) በ <code>local.properties</code> (Local.Properties) ወይም በሰርቨር (Server) አስቀምጥ (Store)።"]],
flow=[
"በመጀመሪያ የAPI (API) መጨረሻ ነጥቦችን (Endpoints) በ <code>interface</code> (Interface) ውስጥ በግልጽ ፍጠር (Define Clearly)፦ <code>@GET(\"posts\") suspend fun posts(): List<Post></code> (@Get(\"Posts\") Suspend Fun Posts(): List<Post>)።",
"ከዚያ <code>OkHttpClient</code> (Okhttpclient) እና <code>Retrofit.Builder()</code> (Retrofit.Builder())ን አዘጋጅ (Configure)፦ <code>baseUrl(\"https://api.example.com/\")</code> (Baseurl(\"Https://Api.Example.Com/\"))።",
"ጥያቄውን (Request) በ <code>suspend</code> (Suspend) ተግባር (Function) አስኬድ (Run)፤ <code>try/catch</code> (Try/Catch) እና <code>HttpException</code> (Httpexception)ን በጥንቃቄ ይዘህ (Handle Carefully)፤ የ401 (401) እና 404 (404)ን ለይ (Distinguish)።",
"ምላሹን (Response) ወደ <code>data class</code> (Data Class) ቀይር (Convert) በ <code>@Serializable</code> (@Serializable)፤ የሌሉ መስኮችን (Missing Fields) በ <code>default</code> (Default) እሴቶች (Values) አካልል (Handle)።",
"የኢንተርኔት ፍቃዱን (INTERNET Permission) በ <code>AndroidManifest.xml</code> (Androidmanifest.Xml) ውስጥ አስታወቅ (Declare) እና በኤሙሌተር (Emulator) እና በእውነተኛ መሣሪያ (Real Device) ሞክር (Test)።",
"የውሂብ ጎጓቴን (Cache) በ <code>Room</code> (Room) ላይ አስቀምጥ (Cache)፤ ኢንተርኔት ሲቋረጥ (Offline) የተቀመጠውን (Cached) አሳይ (Show)፤ የAPI ቁልፉን (API Key) በGit (Git) ውስጥ አለመግባቱን (Never Committed) አረጋግጥ (Verify)።"],
code="// Retrofit (Retrofit) — API (API) Interface (መገናኛ)\n@Serializable data class Post(val id: Int, val title: String)\ninterface Api {\n  @GET(\"posts\") suspend fun posts(): List<Post>\n}\nval retrofit = Retrofit.Builder()\n  .baseUrl(\"https://api.example.com/\")\n  .addConverterFactory(Json.asConverterFactory(\"application/json\".toMediaType()))\n  .build()\nval api = retrofit.create(Api::class.java)",
warn="የAPI ቁልፎችን (API Keys) እና ምልክቶችን (Tokens) <b>በGit (Git) ውስጥ አታስቀምጥ (Never Commit)</b>፤ በ<code>local.properties</code> (Local.Properties) አስቀምጥ እና በ<code>.gitignore</code> (.Gitignore) ውስጥ አስገባ (Add)። የHTTPS (HTTPS)ን ብቻ (Only) ተጠቀም፤ <b>Cleartext (Cleartext)</b> HTTP (HTTP)ን አስወግድ (Avoid)። ስህተትን (Error) በፀጥታ (Silently) አታስወግድ (Never Swallow)፤ ለተጠቃሚው (User) አስብራ (Explain)።",
symptom="«አፕሊኬሽኑ (App) ኢንተርኔት ላይ ሲገናኝ (When Connected) ምንም አያሳይም (Shows Nothing)፤ Logcat (Logcat) ውስጥ ስህተት (Error) ይታያል (Appears)»።"),

dict(am="Gradle፣ ግንባታ እና ማስፊጠር (Signing) — APK እና AAB", en="Gradle, Build & Signing — APK and AAB", min=55,
terms=[
["Gradle","Gradle (Build Tool)","አፕሊኬሽኑን (Application) የሚገነባ (Builds) መሣሪያ (Tool)፦ <code>build.gradle.kts</code> (Build.Gradle.Kts)፤ የጥገኛዎች (Dependencies) አስተዳደር (Management)፤ <code>./gradlew assembleDebug</code> (Gradlew Assembledebug)።"],
["የግንባታ ዓይነት","Build Type (Debug/Release)","የሚገነባበት (Build) ዓይነት (Kind)፦ <code>debug</code> (Debug) ለልማት (Development)፤ <code>release</code> (Release) ለተጠቃሚዎች (Users)፤ <code>debuggable = false</code> (Debuggable = False) ለ <code>release</code> (Release)።"],
["ምስጥር ካታ","Keystore (Signing Key)","አፕሊኬሽኑን (Application) ለማስፊጠር (Signing) የሚያገለግል ሚስጥራዊ ፋይል (Secret File)፦ <code>keytool -genkey</code> (Keytool -Genkey)፤ <b>አታጠፋ (Never Lose It)</b>፤ ካጠፋኸው (If Lost) ማዘመን (Updating) አይቻልም (Impossible)።"],
["APK/AAB","APK vs AAB (Bundle)","<code>APK</code> (Apk) ለቀጥታ መጫን (Direct Install)፤ <code>AAB</code> (Aab) (Android App Bundle (የአንድሮይድ አፕ ጥቅል (Android App Bundle))) ለ <b>Google Play (Google Play)</b>፦ <code>bundleRelease</code> (Bundlerelease)።"]],
flow=[
"በመጀመሪያ <code>build.gradle.kts</code> (Build.Gradle.Kts) ን ክፈት (Open) እና የ <code>namespace</code> (Namespace)፤ <code>compileSdk</code> (Compilesdk)፤ <code>minSdk</code> (Minsdk)፤ <code>targetSdk</code> (Targetsdk)፤ <code>versionCode</code> (Versioncode) እና <code>versionName</code> (Versionname)ን አረጋግጥ (Check)።",
"ከዚያ የጥገኛዎችን (Dependencies) ስሪቶችን (Versions) በ <code>libs.versions.toml</code> (Libs.Versions.Toml) (Version Catalog (የስሪት ካታሎግ (Version Catalog))) ውስጥ አንድ (One Place) አስቀምጥ።",
"ለልማት (Development) <code>./gradlew assembleDebug</code> (Gradlew Assembledebug)ን፤ ለተጠቃሚዎች (Users) <code>./gradlew bundleRelease</code> (Gradlew Bundlerelease)ን አስኬድ (Run)።",
"የ <code>release</code> (Release) ምስጥር ካታን (Keystore) በ <code>signingConfigs</code> (Signingconfigs) ውስጥ አገናኝ (Connect)፤ የይለፍ ቃሎችን (Passwords) በ <code>local.properties</code> (Local.Properties) እና በ <code>.gitignore</code> (.Gitignore) አስቀምጥ (Store)።",
"<code>R8</code> (R8) ማሳነስ (Minification)ን በ <code>release</code> (Release) ላይ አብራ (Enable)፦ <code>isMinifyEnabled = true</code> (Isminifyenabled = True)፤ የ <code>proguard-rules.pro</code> (Proguard-Rules.Pro)ን አረጋግጥ (Check)።",
"የተፈጠረውን <code>.aab</code> (.Aab) ወይም <code>.apk</code> (.Apk) ፋይልን (Generated File) በመፍጠሪያ (Output) ሥፍራ (Location) ውስጥ አግኘው (Find)፤ በማስፊጠር (Signing) እና በ <code>apksigner verify</code> (Apksigner Verify) አረጋግጥ (Verify)።"],
code="// build.gradle.kts (የግንባታ ፋይል (Build File))\nandroid {\n  namespace = \"com.example.myapp\"\n  compileSdk = 34\n  defaultConfig {\n    applicationId = \"com.example.myapp\"\n    minSdk = 24\n    targetSdk = 34\n    versionCode = 1\n    versionName = \"1.0\"\n  }\n  buildTypes {\n    release {\n      isMinifyEnabled = true\n      signingConfig = signingConfigs.getByName(\"release\")\n    }\n  }\n}",
warn="የምስጥር ካታን (Keystore) እና የይለፍ ቃሎቹን (Passwords) <b>በፍጹም አታጠፋ (Never Lose)</b> እና <b>በGit (Git) ውስጥ አታስቀምጥ (Never Commit)</b>። <code>applicationId</code> (Applicationid)ን ከተለጠፈ (After Publishing) በኋላ <b>አይቀይርም (Never Change)</b>፤ <code>versionCode</code> (Versioncode)ን በእያንዳንዱ ልቀት (Every Release) ጨምር (Increment)።",
symptom="«<code>./gradlew bundleRelease</code> (Gradlew Bundlerelease) ሊገነባ (To Build) ሲሞክር (When Trying) ስህተት (Error) ይሰጣል (Gives Error) እና <code>.aab</code> (.Aab) አይፈጠርም (Not Created)»።"),

dict(am="የመውደቅ መዝገቦች (Crash Logs) እና የልቀት ምርመራ (Release Debugging)", en="Crash Logs and Release Debugging", min=55,
terms=[
["Logcat","Logcat (Log Viewer)","በAndroid Studio (Android Studio) ውስጥ ያሉ መዝገቦችን (Logs) የሚያሳይ መሣሪያ (Tool)፦ <code>FATAL EXCEPTION</code> (Fatal Exception)፤ <code>Caused by:</code> (Caused By:)፤ <code>adb logcat</code> (Adb Logcat)።"],
["የክምር መከታተያ","Stack Trace","የወደቀበትን (Crashed) መስመር (Line) እና ምክንያቱን (Cause) የሚያሳይ ዝርዝር (List)፦ <code>NullPointerException</code> (Nullpointerexception)፤ <code>IllegalStateException</code> (Illegalstateexception)።"],
["የዕረፍት ነጥብ","Breakpoint (Debug)","በኮዱ (Code) ውስጥ አፕሊኬሽኑ እንዲቆም (App Pauses) የሚያደርግ ምልክት (Mark)፦ በእውነተኛ መረጃ (Live Data) ጋር ምክንያቱን (Cause) ለመፈለግ (Finding)።"],
["ANR","ANR (App Not Responding)","አፕሊኬሽኑ (Application) ለረጅም ጊዜ (Long Time) ምላሽ (Response) የማይሰጥበት (Not Responding) ሁኔታ (State)፦ በዋና ክር (Main Thread) ላይ ያለ ሥራ (Work on Main Thread) ምክንያት (Cause)።"]],
flow=[
"በመጀመሪያ <code>Logcat</code> (Logcat)ን ክፈት (Open) እና <code>FATAL EXCEPTION</code> (Fatal Exception)ን ፈልግ (Search)፤ <code>Caused by:</code> (Caused By:)ን አንብብ (Read)።",
"ከዚያ የ <code>Stack Trace</code> (Stack Trace) መጀመሪያ መስመር (First Line) የወደቀውን (Crashed) ተግባር (Function) ያሳያል፤ ወደዚያ መስመር (That Line) በ <code>Android Studio</code> (Android Studio) ውስጥ ዝግጁ (Jump)።",
"ወደ ስህተቱ መስመር (Error Line) <code>Breakpoint</code> (Breakpoint) አስቀምጥ (Set) እና እንደገና (Again) አስኬድ (Run)፤ እሴቶቹን (Values) በ <code>Debugger</code> (Debugger) ውስጥ ተመልከት (Inspect)።",
"የ <code>release</code> (Release) ስሪቱን (Version) እንደ <code>debug</code> (Debug) አይደለም (Not Like)፦ <code>debuggable = false</code> (Debuggable = False)፤ <code>R8</code> (R8) ስሞችን (Names) ይለውጣል (Obfuscates)፤ <code>mapping.txt</code> (Mapping.Txt)ን አስቀምጥ (Keep)።",
"በዋና ክር (Main Thread) ላይ ረጅም ሥራ (Long Work) ካለ <code>ANR</code> (Anr) ይፈጠራል (Occurs)፤ ሥራውን (Work) ወደ <code>Dispatchers.IO</code> (Dispatchers.Io) ወይም <code>Dispatchers.Default</code> (Dispatchers.Default) ዝውር (Move)።",
"በመጨረሻም በ <code>Google Play Console</code> (Google Play Console) ውስጥ የ <code>Android vitals</code> (Android Vitals) እና የ <code>Crashlytics</code> (Crashlytics) ሪፖርቶችን (Reports) ተመልከት (Review) እና ጉዳዩን እንደገና (Reproduce) ሞክር (Try)።"],
code="// Logcat (Logcat) ምርመራ (Debugging)\n// FATAL EXCEPTION: main\n// Process: com.example.myapp, PID: 1234\n// java.lang.NullPointerException: ...\n//   at com.example.myapp.MainActivity.onCreate(MainActivity.kt:12)\nprivate val TAG = \"MainActivity\"\nLog.d(TAG, \"onCreate started\")\nLog.e(TAG, \"something failed\", throwable)",
warn="<code>release</code> (Release) ስሪቱ (Version) <b>ደላቅ (Debug)</b> አይደለም (Is Not)፤ <code>R8</code> (R8) የክፍል ስሞችን (Class Names) ይለውጣል (Obfuscates)። <code>mapping.txt</code> (Mapping.Txt)ን አታጠፋ (Never Lose)፤ ካጠፋኸው (If Lost) የወደቀውን መስመር (Crashed Line) ማግኘት (Finding) አይቻልም (Impossible)። <b>Logcat (Logcat)</b>ን ከተጠቃሚው መሣሪያ (User Device) ጋር እንደገና (Again) አስኬድ (Run)።",
symptom="«በ <code>debug</code> (Debug) ስሪቱ (Version) ይሠራል (Works)፤ ነገር ግን በ <code>release</code> (Release) ስሪቱ (Version) ይወድቃል (Crashes)»።"),

dict(am="Google Play ላይ ማተም (Publishing) እና ሲኒየር ምርመራ", en="Publishing to Google Play and Senior Troubleshooting", min=60,
terms=[
["የጨዋታ ኤክስፖርት","Play Console (Publish)","አፕሊኬሽኑን (Application) በ <code>Google Play</code> (Google Play) ላይ ለመጫን (Uploading) የሚያገለግል የድር ጣቢያ (Website)፦ የ <code>AAB</code> (Aab) መጫን፤ የዋጋ አቅርቦት (Pricing)፤ የገጽታ መግለጫ (Listing)።"],
["ዝግጁ ምርመራ","Closed Testing (Internal/Closed)","ለ <code>internal</code> (Internal) እና <code>closed</code> (Closed) ቡድኖች (Groups) ፈጣን ሙከራ (Fast Testing)፦ በ <code>Play Console</code> (Play Console) ውስጥ የ <code>Testing</code> (Testing) ትር (Tab)።"],
["ደረጃ ልቀት","Staged Rollout","አፕሊኬሽኑን (Application) በ <b>ደረጃ (Gradually)</b> ለተጠቃሚዎች (Users) ማሰራጨት (Releasing)፦ 10\% → 50\% → 100\% ከሆነ (If) ስህተት (Error) ሲኖር (If) ቆም (Stop)።"],
["የግልጽነት መመሪያ","Privacy Policy","የተጠቃሚ ውሂብን (User Data) እንዴት እንደሚጠቀምበት (How Used) የሚገልጽ (Declares) ደሴት (Document)፦ <code>Google Play</code> (Google Play) ያስፈልገዋል (Requires)።"]],
flow=[
"በመጀመሪያ በ <code>Google Play Console</code> (Google Play Console) ውስጥ አፕሊኬሽኑን (Application) ፍጠር (Create)፤ <code>applicationId</code> (Applicationid)ን አረጋግጥ (Check)፤ <code>versionCode</code> (Versioncode)ን ጨምር (Increment)።",
"ከዚያ የተፈረመውን <code>AAB</code> (Aab) ፋይልን (Signed File) ጫን (Upload)፤ የ <code>release notes</code> (Release Notes) ጥቃቅን ማሻሻያዎችን (Small Improvements) ጻፍ (Write)።",
"የ <code>store listing</code> (Store Listing) — ስም (Name)፤ ገጽታ (Description)፤ ቅጽበታዊ ገጽታዎች (Screenshots)፤ አዶ (Icon) — ሙሉ (Complete) አድርግ (Fill)፤ የ <code>privacy policy</code> (Privacy Policy)ን አገናኝ (Link)።",
"በ <code>internal testing</code> (Internal Testing) ላይ ለቡድኑ (Team) አስኬድ (Run)፤ <code>Logcat</code> (Logcat)ን ጋር (With) <b>በአካላዊ መሣሪያዎች (Physical Devices)</b> ላይ ሞክር (Test)።",
"በ <code>staged rollout</code> (Staged Rollout) 10\% ጀምር (Start)፤ በ <code>Android vitals</code> (Android Vitals) ውስጥ የ <code>crash rate</code> (Crash Rate)ን ተመልከት (Watch)፤ ስህተት ካለ (If Error) ልቀቱን (Rollout) አቁም (Pause)።",
"ሲኒየር ምርመራ (Senior Troubleshooting)፦ <b>ዳግም-መገንባት (Reproduce)</b> → <b>መዝገብ (Log)</b> → <b>መለየት (Isolate)</b> → <b>ማስተካከል (Fix)</b> → <b>በሙከራ (Test)</b> → እንደገና ማረጋገጥ (Verify Again)፤ ምክንያቱን (Root Cause) በማስታወሻ (Notes) ውስጥ ጻፍ (Write)።"],
code="// Release (ልቀት) Checklist (የማረጋገጫ ዝርዝር)\n// [ ] versionCode incremented (የስሪት ኮድ ጨምሯል)\n// [ ] Signed AAB uploaded (የተፈረመ AAB ተጫኗል)\n// [ ] Release notes written (የልቀት ማስታወሻዎች ተጽፈዋል)\n// [ ] Internal testing passed (የውስጥ ሙከራ አልፏል)\n// [ ] Staged rollout 10% (ደረጃ 10%)\n./gradlew bundleRelease",
warn="የ <code>Play Console</code> (Play Console) <b>የይለፍ ቃልን (Password)</b> እና የክፍያ መረጃን (Payment Info) ከአጋርዎ (Anyone) ጋር <b>አታጋራ (Never Share)</b>። የ <code>keystore</code> (Keystore)ን አታጠፋ (Never Lose)፤ የ <code>privacy policy</code> (Privacy Policy) ሳይኖር <code>Google Play</code> (Google Play) አፕሊኬሽኑን (Application) አይቀበልም (Will Not Accept)፤ ሚስጥራዊ ውሂብን (Sensitive Data) በግልጽ (Plain Text) አታስቀምጥ (Never Store)።",
symptom="«አዲሱን ስሪት (New Version) ስጭን (When Uploading) <code>Google Play</code> (Google Play) ውድቅ አደረገው (Rejected It)»።"),
]

if __name__ == "__main__":
    append_chapters("js/data-android.js", SPECS, 6)
    print("android appended", len(SPECS))

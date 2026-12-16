param(
 [string]$Sdk = "$env:LOCALAPPDATA\Android\Sdk",
 [string]$Jdk = "C:\Program Files\Android\Android Studio\jbr",
 [string]$OutDir = (Join-Path $PSScriptRoot 'build')
)
$ErrorActionPreference='Stop'
$env:JAVA_HOME=$Jdk
$env:Path="$Jdk\bin;$env:Path"
$tools=Join-Path $Sdk 'build-tools\36.0.0'
$jar=Join-Path $Sdk 'platforms\android-36\android.jar'
$work=Join-Path $OutDir ('compile-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path "$work\classes","$work\dex" -Force | Out-Null
function Assert-AndroidCommand {if($LASTEXITCODE -ne 0){throw "Android build command failed with code $LASTEXITCODE"}}
& "$tools\aapt2.exe" compile --dir "$PSScriptRoot\android\res" -o "$work\resources.zip"
Assert-AndroidCommand
& "$tools\aapt2.exe" link -o "$work\raw.apk" -I $jar --manifest "$PSScriptRoot\android\AndroidManifest.xml" -A "$PSScriptRoot\web" "$work\resources.zip"
Assert-AndroidCommand
& "$Jdk\bin\javac.exe" -encoding UTF-8 -source 8 -target 8 -classpath $jar -d "$work\classes" "$PSScriptRoot\android\PondActivity.java"
Assert-AndroidCommand
& "$Jdk\bin\jar.exe" cf "$work\bytecode.jar" -C "$work\classes" .
Assert-AndroidCommand
& "$tools\d8.bat" --lib $jar --min-api 28 --output "$work\dex" "$work\bytecode.jar"
Assert-AndroidCommand
& "$Jdk\bin\jar.exe" uf "$work\raw.apk" -C "$work\dex" classes.dex
Assert-AndroidCommand
& "$tools\zipalign.exe" -f 4 "$work\raw.apk" "$work\aligned.apk"
Assert-AndroidCommand
$key=Join-Path $OutDir 'bubble-debug.jks'
if(!(Test-Path -LiteralPath $key)){
 & "$Jdk\bin\keytool.exe" -genkeypair -keystore $key -alias bubble-debug -keyalg RSA -keysize 2048 -validity 5000 -storepass android -keypass android -dname 'CN=Bubble Isle Local Development'
 Assert-AndroidCommand
}
& "$tools\apksigner.bat" sign --ks $key --ks-key-alias bubble-debug --ks-pass pass:android --key-pass pass:android --out "$OutDir\BubbleIsle.apk" "$work\aligned.apk"
Assert-AndroidCommand
& "$tools\apksigner.bat" verify --verbose "$OutDir\BubbleIsle.apk"
Assert-AndroidCommand
Write-Output "$OutDir\BubbleIsle.apk"

# Android APK Build Guide — DukaanGo

Customer app (`com.dukaango.customer`) aur Delivery app (`com.dukaango.delivery`) dono Expo React Native hain.
APK banane ke **3 tareeke** setup kar diye hain. Sabse easy pehla hai.

> **Sabse important baat — API URL:** APK ke andar server ka address build time par
> `EXPO_PUBLIC_API_URL` se bake hota hai.
> - Emulator + local server: `http://10.0.2.2:5000`
> - Asli phone, same Wi-Fi: `http://<tumhare-PC-ka-LAN-IP>:5000` (jaise `http://192.168.1.10:5000`)
> - Live server: `https://api.tumharadomain.com`
>
> Phone par `localhost` ka matlab phone khud hota hai, tumhara PC nahi — wahi sabse common galti hai.

---

## Tareeka 1: EAS Build (cloud) — sabse easy, Android Studio nahi chahiye

Expo ke server par build hota hai, tumhe sirf ek free Expo account chahiye.

```cmd
npm install
npx eas-cli@latest login
cd apps\customer-mobile
npx eas-cli@latest init
```

`eas init` project ko tumhare Expo account se jod dega (app.json mein projectId add hoga).
Phir `apps/customer-mobile/eas.json` mein `preview` profile ka `EXPO_PUBLIC_API_URL`
apne server se badlo, aur:

```cmd
npm run build:apk:customer
```

Build complete hone par terminal mein APK download link milega. Wahi link phone par kholo, install karo.
Delivery app ke liye: `npm run build:apk:delivery`.

Play Store ke liye AAB: `npm --workspace=apps/customer-mobile run build:aab`
(production profile, signing EAS khud manage karta hai).

## Tareeka 2: GitHub Actions — free, bina kuch install kiye

Repo GitHub par push karo, phir:

1. Repo **Settings → Secrets and variables → Actions → Variables** mein
   `EXPO_PUBLIC_API_URL` = apna API address set karo.
2. **Actions** tab → **Build DukaanGo Android APKs** → **Run workflow** →
   app choose karo (both/customer/delivery) → Run.
3. Build khatm hone par usi run page se **Artifacts** mein APK download karo.

Version tag push karne par (`git tag v1.0.1 && git push --tags`) APKs GitHub Release mein bhi attach ho jayengi.

## Tareeka 3: Local build (Windows/Mac/Linux)

Chahiye: Node 20+, JDK 17, Android Studio (SDK) aur `ANDROID_HOME` set.

```cmd
npm install
set EXPO_PUBLIC_API_URL=http://192.168.1.10:5000
npm run build:apk:local
```

APK milega: `release-apks/dukaango-customer-v1.0.0.apk`
Delivery ke liye: `npm run build:apk:local:delivery`

---

## App icon / splash badalna hai?

Icons `apps/*/assets/` mein hain. Design script se dobara bana sakte ho:

```cmd
pip install pillow
python scripts/generate-app-icons.py
```

## Common problems

| Problem | Fix |
|---|---|
| App khulta hai, data nahi aata | `EXPO_PUBLIC_API_URL` galat hai. Phone aur PC same Wi-Fi par rakho, PC ka LAN IP use karo, server `npm run dev:server` se chalu rakho, Windows Firewall mein Node ko allow karo |
| `ANDROID_HOME is not set` | Android Studio install karke SDK Manager kholo, phir environment variable set karo |
| Install par "App not installed" | Purani app uninstall karke phir install karo (signing key alag hone par hota hai) |
| Play Store reject (cleartext) | Production mein HTTPS API use karo; `usesCleartextTraffic` local testing ke liye on hai |

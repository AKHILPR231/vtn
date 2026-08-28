# Virtual Try-On — ready-to-run app

A working Expo + TypeScript app: pick a photo of yourself and a garment,
generate a try-on image via Vertex AI, and get a recommended size — all with
custom UI (no Google-provided UI). Runs on your phone via Expo Go, no Xcode
or Android Studio required.

## 1. Start the backend

The app needs `server/` running first (it holds your GCP credentials —
never put those in the app).

```bash
cd server
npm install
cp .env.example .env
# edit .env: set GCP_PROJECT_ID, GCP_LOCATION, and GOOGLE_APPLICATION_CREDENTIALS
# to the path of a service-account.json with the "Vertex AI User" role
npm start
```

You should see `Virtual try-on proxy listening on :8080`.

## 2. Point the app at your backend

Open `config.ts` in the project root and set `TRY_ON_PROXY_URL`:

- **Testing on your phone with Expo Go** (most common): use your computer's
  LAN IP, not `localhost` — your phone and computer must be on the same
  Wi-Fi. Find your IP with `ipconfig getifaddr en0` (Mac) or `ipconfig`
  (Windows), e.g.:
  ```ts
  export const TRY_ON_PROXY_URL = 'http://192.168.1.23:8080/virtual-try-on';
  ```
- **iOS Simulator**: `http://localhost:8080/virtual-try-on` works as-is.
- **Android Emulator**: already defaults to `http://10.0.2.2:8080/virtual-try-on`.
- **Deployed backend**: use its `https://` URL.

## 3. Install and run the app

From the project root (not `server/`):

```bash
npm install
npx expo start
```

Then:
- Scan the QR code with the **Expo Go** app (iOS/Android) to run on your
  physical phone, or
- Press `i` in the terminal to open the iOS Simulator, or
- Press `a` to open a connected Android emulator.

## 4. Use it

1. Tap "+ Your photo" and pick a clear, front-facing photo of yourself.
2. Tap "+ Garment photo" and pick a photo of a piece of clothing.
3. Tap "Generate try-on" — the result renders below once Vertex AI responds.
4. Scroll down to "Find your size" and enter height/weight (required) and
   optionally chest/waist for a more precise recommendation.

## Project structure

```
TryOnApp/
├── App.tsx                    ← entry point, registers the base64 reader
├── config.ts                  ← the ONE line you edit: your backend URL
├── screens/TryOnScreen.tsx    ← the actual UI (freely restyle this)
├── src/vertex-tryon/          ← the reusable module (copy to other apps as-is)
└── server/                    ← backend proxy holding GCP credentials
```

To reuse this in another app, copy `src/vertex-tryon/` over, call
`registerBase64Reader(...)` once at startup with that app's file-reading
method, and set your own `TRY_ON_PROXY_URL`. See `src/vertex-tryon`'s own
README (in the original module package) for the full API reference,
error-code table, and size-chart customization details.

## Troubleshooting

- **"Network request failed" from the app**: usually the proxy URL is wrong
  for your setup (see step 2) — Expo Go on a phone can't reach `localhost`
  on your computer.
- **Blank/black result / SAFETY_BLOCKED error**: try a clearer, front-facing
  person photo and a garment photo with a plain background.
- **Backend errors about credentials**: double check
  `GOOGLE_APPLICATION_CREDENTIALS` in `server/.env` points to a valid
  service-account JSON file with Vertex AI access, and that the Vertex AI
  API is enabled on that GCP project.

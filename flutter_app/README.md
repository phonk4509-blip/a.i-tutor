# AI Assistant & Animation Studio — Flutter App

A cross-platform mobile, desktop, and web app built with **Flutter 3** and **Riverpod**, replicating the full capabilities of the Universal AI Assistant:

- 🧠 **Multi-Provider Frontier AI Models**: NVIDIA NIM (Nemotron 3.5 Super), Anthropic Claude 3.7 Sonnet (Thinking), Google Gemini 2.5, OpenAI GPT-4o, Groq Llama 3.3, and local Ollama.
- 🎬 **60fps Interactive Animation Studio**: In-app WebView canvas player for technical process simulations:
  - 🌐 *How the Internet & HTTP Work* (DNS, TLS Handshake, Server, DB, Packets)
  - 🔁 *How Loops Work in Code* (line-by-line active cursor, register dial)
  - 🗄️ *How Databases Work* (INSERT, SELECT scan, B-tree INDEX, JOIN)
  - 🧠 *How Arrays Work in Memory* (Contiguous RAM, O(1) pointer math)
  - 🚂 *Train Moving Along Tracks* (Rotating wheels, side-rods, puffing steam)
  - 🐱 *Cartoon Cat Chasing Red Laser* (Real-time eye tracking, pounce physics)
  - 💻 *Code to Animation* (Custom TypeScript/JavaScript execution stepper)
- ⚡ **Real-Time Streaming Protocol**: Server-Sent Events (SSE) streaming with live reasoning accordions and tool call chips.
- 🎨 **Apex Design Dark Theme**: Modern dark aesthetic (`#0b1020`), responsive layout, and Markdown rendering.

---

## Prerequisites

If you don't have Flutter installed yet:

1. **Download Flutter SDK**:
   - Download the Flutter Windows SDK from [flutter.dev](https://docs.flutter.dev/get-started/install/windows/desktop)
   - Extract the ZIP to `C:\src\flutter` (do NOT extract to `C:\Program Files`)
   - Add `C:\src\flutter\bin` to your Windows user `PATH` environment variable.

2. **Verify Installation**:
   ```powershell
   flutter doctor
   ```

---

## How to Run

### 1. Ensure the Next.js Backend is Running
In the root directory (`c:\Users\siva\Desktop\ai tutor`):
```powershell
npm.cmd run dev
```
*(Runs on `http://localhost:3000`)*

### 2. Launch the Flutter App

Navigate to the `flutter_app` folder:
```powershell
cd flutter_app
```

Get dependencies:
```powershell
flutter pub get
```

#### Run on Windows Desktop:
```powershell
flutter run -d windows
```

#### Run in Chrome (Web):
```powershell
flutter run -d chrome
```

#### Run on Android (Emulator or Phone):
```powershell
flutter run -d android
```
> **Note for Android Emulator**: The app automatically configures `http://10.0.2.2:3000` to connect to your PC's `localhost:3000`. If testing on a physical phone on the same Wi-Fi, open **Settings** inside the app and enter your PC's local IP address (e.g. `http://192.168.1.100:3000`).

---

## Project Structure

```
flutter_app/
├── lib/
│   ├── main.dart                                   # App entry point with ProviderScope
│   ├── core/
│   │   ├── constants/api_constants.dart           # Backend endpoints & default URLs
│   │   ├── models/
│   │   │   ├── ai_model.dart                      # AI Model definition & catalog
│   │   │   └── chat_message.dart                  # Chat message, reasoning & animation metadata
│   │   ├── services/
│   │   │   ├── api_service.dart                   # Streaming SSE client & animation API
│   │   │   └── storage_service.dart               # SharedPreferences local persistence
│   │   └── theme/app_theme.dart                   # Dark Material 3 theme & typography
│   └── features/
│       ├── chat/
│       │   ├── providers/chat_provider.dart       # Riverpod state notifiers
│       │   └── presentation/
│       │       ├── chat_screen.dart               # Main conversational surface
│       │       └── widgets/
│       │           ├── animation_card.dart        # 16:9 embedded WebView player
│       │           ├── composer.dart              # Input bar & quick action chips
│       │           ├── message_bubble.dart        # Markdown bubble with reasoning accordion
│       │           └── model_picker_sheet.dart    # Bottom sheet model selector
│       ├── animations/
│       │   └── presentation/
│       │       ├── animations_screen.dart         # Animation Studio (Catalog & Code-to-Animation)
│       │       └── fullscreen_animation_screen.dart # Fullscreen 60fps landscape/portrait player
│       ├── settings/
│       │   └── presentation/settings_screen.dart  # Backend URL & provider status
│       └── sidebar/
│           └── presentation/app_drawer.dart       # Navigation drawer
└── pubspec.yaml
```


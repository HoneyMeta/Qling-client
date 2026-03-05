# Qling

Qling is an AI-powered desktop platform where anyone can build, share, and use AI mini-apps (Q-Apps). Turn your creative ideas into interactive AI applications and publish them to the Q-App Store for everyone to discover.

## Core Concept

Unlike traditional AI chat tools, Qling lets AI interact with users through rich UI controls — checkboxes, radio buttons, sliders, forms, and buttons — delivering an app-like experience rather than plain text conversations.

## Features

- **Q-App Ecosystem** — Build AI mini-apps with HTML/JS, publish to the Q-App Store, and let others use your creations
- **Multi-Provider AI** — OpenAI, Anthropic, Google Gemini, DeepSeek, Groq, Mistral, xAI, Perplexity, Ollama, and more
- **Interactive AI UI** — AI responds with rich UI controls, not just text
- **Local-First Privacy** — API keys stored locally, never uploaded
- **Multi-Language** — Chinese, English, Japanese, Korean
- **Cross-Platform** — Windows (primary), macOS

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Electron 33 + React 19 + TypeScript |
| Build | Vite 6 + electron-builder |
| AI SDK | Vercel AI SDK (multi-provider) |
| Styling | Tailwind CSS 4 |
| 3D | Three.js + React Three Fiber |

## Getting Started

### Prerequisites

- Node.js >= 18
- npm or pnpm

### Install & Run

```bash
npm install
npm run dev
```

### Build Windows Installer

```bash
npm run pack
```

The installer will be generated in the `release/` directory.

## Q-App Development

Q-Apps are mini-applications that run inside Qling. Each app declares a manifest with permissions and can use either:

- **Default mode** — A JS class with lifecycle hooks (`onInit`, `onActivate`, `onDeactivate`)
- **Custom mode** — An HTML file with an injected `app` object providing AI, storage, and filesystem APIs

### Project Structure

```
src/
├── pages/           # Main UI pages
├── components/      # Shared React components
├── contexts/        # React context providers
├── services/        # Singleton services (AI providers, auth, etc.)
├── qapp/            # Q-App runtime engine
├── qapps/           # Built-in Q-Apps
├── types/           # TypeScript definitions
└── utils/           # Utilities (i18n, helpers)
electron/
├── main.ts          # Electron main process
├── preload.ts       # Secure IPC bridge
├── ai-ipc.ts        # AI streaming handlers
└── ai-service.ts    # Multi-provider AI service
```

## License

[MIT](LICENSE)

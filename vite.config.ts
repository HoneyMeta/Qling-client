import { defineConfig } from 'vite'
import path from 'node:path'
import { builtinModules } from 'node:module'
import electron from 'vite-plugin-electron/simple'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    electron({
      main: {
        // Shortcut of `build.lib.entry`.
        entry: 'electron/main.ts',
        vite: {
          build: {
            rollupOptions: {
              external: [
                'electron',
                // Node.js built-in modules
                ...builtinModules,
                ...builtinModules.map(m => `node:${m}`),
                // AI SDK packages - must be externalized for proper Node.js interop
                'ai',
                '@ai-sdk/openai',
                '@ai-sdk/anthropic',
                '@ai-sdk/google',
                '@ai-sdk/deepseek',
                '@ai-sdk/groq',
                '@ai-sdk/mistral',
                '@ai-sdk/perplexity',
                '@ai-sdk/xai',
                '@ai-sdk/togetherai',
                'ollama-ai-provider-v2',
              ],
            },
          },
        },
      },
      preload: {
        // Shortcut of `build.rollupOptions.input`.
        // Preload scripts may contain Web assets, so use the `build.rollupOptions.input` instead `build.lib.entry`.
        input: path.join(__dirname, 'electron/preload.ts'),
        vite: {
          build: {
            rollupOptions: {
              external: ['electron'],
            },
          },
        },
      },
      // Ployfill the Electron and Node.js API for Renderer process.
      // If you want use Node.js in Renderer process, the `nodeIntegration` needs to be enabled in the Main process.
      // See 👉 https://github.com/electron-vite/vite-plugin-electron-renderer
      // renderer: {},
    }),
  ],
})

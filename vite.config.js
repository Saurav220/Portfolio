import { defineConfig } from 'vite'

// The four design references live alongside this site in the development workspace.
const references = ['Aswin', 'igloo', 'Lando Norris', 'Saailab']

export default defineConfig({
  optimizeDeps: { entries: ['index.html'] },
  server: {
    watch: { ignored: references.map(dir => `**/${dir}/**`) },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', ...references.map(dir => `**/${dir}/**`)] },
  },
})

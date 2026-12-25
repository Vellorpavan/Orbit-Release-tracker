import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    rollupOptions: {
      onwarn(warning, report) {
        // The entire app runs in the browser. RSC directives have no effect here.
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('use client'))
          return
        report(warning)
      },
    },
  },
})

import { defineConfig } from 'vite'
import { version } from './package.json'
export default defineConfig({
  base: './',
  optimizeDeps:{include:['three','lucide','@dimforge/rapier3d-compat']},
  define:{ __VERSION__:JSON.stringify(version) },
  build:{
    target:'es2022', chunkSizeWarningLimit:2400,
    rollupOptions:{output:{manualChunks(id){
      if(id.includes('/node_modules/three/'))return 'three'
      if(id.includes('/@dimforge/'))return 'rapier'
    }}}
  }
})

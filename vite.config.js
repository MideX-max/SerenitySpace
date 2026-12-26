import { defineConfig, loadEnv } from 'vite'
import { cwd, env } from 'node:process'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({command,mode}) => {
  if (command === 'build') {
    const config = loadEnv(mode,cwd(),'VITE_FIREBASE_')
    const missing = ['API_KEY','AUTH_DOMAIN','PROJECT_ID','APP_ID'].filter(key => !config['VITE_FIREBASE_' + key])
    if (missing.length) throw new Error('Missing Firebase build configuration: ' + missing.join(', '))
    if (mode === 'emulators' || config.VITE_FIREBASE_PROJECT_ID.startsWith('demo-')) {
      throw new Error('A release build requires a live Firebase project.')
    }
    if (env.GCLOUD_PROJECT && env.GCLOUD_PROJECT !== config.VITE_FIREBASE_PROJECT_ID) {
      throw new Error('The Hosting project does not match the Firebase app configuration.')
    }
  }
  return { plugins: [react()] }
})

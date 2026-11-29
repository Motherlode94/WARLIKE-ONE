import {defineConfig} from 'vite';
import {resolve} from 'node:path';
// index.html : coquille qui intègre le lecteur WarLike Engine (le jeu = le moteur de l'éditeur).
// classic.html : ancienne version three.js, conservée pour référence (top-level await : cible es2022).
export default defineConfig({build:{target:'es2022',rollupOptions:{input:{index:resolve(import.meta.dirname,'index.html'),classic:resolve(import.meta.dirname,'classic.html')}}}});

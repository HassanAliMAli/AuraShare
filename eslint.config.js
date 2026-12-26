import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

/**
 * Type-aware rules for both runtimes.
 *
 * The parser service is the reason this code is async-heavy (fetch, WebRTC,
 * clipboard) and typed strictly: a promise that is neither awaited nor
 * deliberately voided is a lost error path, a misused promise handler is a
 * silent failure, and `no-unnecessary-condition` / `no-deprecated` catch code
 * that no longer does what it reads as. `recommendedTypeChecked` is the
 * supported preset for this; `no-deprecated` and `no-unnecessary-condition`
 * are enabled on top of it because this tree has no findings that would make
 * the upgrade a large, unrelated diff.
 */
const typeAware = {
  languageOptions: {
    parserOptions: {
      projectService: true,
      tsconfigRootDir: import.meta.dirname,
    },
  },
  rules: {
    '@typescript-eslint/no-deprecated': 'error',
    '@typescript-eslint/no-unnecessary-condition': 'error',
    // Protocol frames and message kinds are discriminated unions; a new
    // variant must be handled in every switch, not fall through silently.
    '@typescript-eslint/switch-exhaustiveness-check': 'error',
  },
}

export default defineConfig([
  globalIgnores(['dist']),

  {
    // The React app runs in a browser environment.
    files: ['frontend/**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
      reactHooks.configs.flat.recommended,
      typeAware,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    // The Worker runs on the Cloudflare runtime, not a browser — no `window`,
    // no `document`. Keep the two runtimes separate so a browser-only global
    // slipping into backend/ is caught by the linter, not by production.
    files: ['backend/**/*.ts', 'shared/**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked, typeAware],
    languageOptions: {
      globals: globals.worker,
    },
  },
  {
    // React Fast Refresh only applies to the React app.
    files: ['frontend/**/*.{ts,tsx}'],
    extends: [reactRefresh.configs.vite],
  },
])

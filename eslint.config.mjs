import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
      'scripts/vendor/**',
      'next-env.d.ts',
    ],
  },
  ...tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  {
    rules: {
      // The typing engine deliberately snapshots state in mount-only and
      // completion effects; those two sites carry explicit suppressions.
      'react-hooks/exhaustive-deps': 'error',
      // Style lint from the React Compiler era. This app's uses are the
      // accepted idioms it cannot distinguish: hydrating persisted settings
      // after mount (SSR safety) and resetting dialog state when `open`
      // flips. Correctness rules (rules-of-hooks, exhaustive-deps) stay on.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
);

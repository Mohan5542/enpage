import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'assets/**/*', 'tests/**/*', 'scripts/**/*', 'server.js', 'api.js', 'payments.js', 'sw.js']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];

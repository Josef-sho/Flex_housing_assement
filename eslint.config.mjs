import nextPlugin from 'eslint-config-next';

export default [
  ...nextPlugin,
  {
    rules: {
      'react/jsx-props-no-spreading': 'off'
    }
  }
];

module.exports = {
  env: {
    es2021: true,
    node: true,
  },
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
  },
  // require 대신 문자열 배열로 플러그인 지정
  plugins: ["unused-imports"],
  extends: ["eslint:recommended"],
  rules: {
    "no-restricted-globals": ["error", "name", "length"],
    "prefer-arrow-callback": "error",
    quotes: [
      "error",
      "double",
      { allowTemplateLiterals: true },
    ],
    // 1. 기본 ESLint no-unused-vars는 끕니다.
    "no-unused-vars": "off",

    // 2. 미사용 import/require 구문 자동 제거 (error 레벨이어야 --fix 시 삭제됨)
    "unused-imports/no-unused-imports": "error",

    // 3. 사용되지 않는 변수/구조분해할당 요소 감지 및 삭제
    "unused-imports/no-unused-vars": [
      "error", // 'warn'에서 'error'로 변경해야 --fix로 자동 삭제됩니다.
      {
        vars: "all",
        varsIgnorePattern: "^_",
        args: "after-used",
        argsIgnorePattern: "^_",
      },
    ],
  },
  overrides: [
    {
      files: ["**/*.spec.*"],
      env: {
        mocha: true,
      },
      rules: {},
    },
  ],
  globals: {},
};

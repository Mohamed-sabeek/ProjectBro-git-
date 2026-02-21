module.exports = {
    root: true,
    env: {
        es6: true,
        node: true,
    },
    extends: [
        "eslint:recommended",
        "google",
    ],
    rules: {
        "quotes": ["error", "double"],
        "max-len": ["off"],
        "indent": ["error", 2],
        "object-curly-spacing": ["error", "always"],
        "comma-dangle": ["off"],
        "require-jsdoc": 0,
    },
    parserOptions: {
        ecmaVersion: 2018,
    },
};

/**
 * Pre-commit checks (husky runs this). ESLint and Prettier get only the staged files; the type check
 * needs the whole project, so it runs once (the function form keeps file names off the command).
 */
const config = {
  "*.{ts,tsx,js,mjs}": ["eslint --fix --max-warnings=0", "prettier --write"],
  "*.{json,md,css,yaml,yml}": "prettier --write",
  "*.{ts,tsx}": () => "tsc --noEmit -p .",
};

export default config;

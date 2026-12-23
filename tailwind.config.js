/** @type {import('tailwindcss').Config} */
module.exports = {
  // Classes aparecem tanto no HTML quanto em strings dos .js (tabelas, modais, gráficos)
  content: ['./*.html', './*.js', '!./tailwind.config.js', '!./sw.js'],
  theme: { extend: {} },
  plugins: [],
};

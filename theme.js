const THEME_KEY = 'warkopkeun_theme_v1';
const themeButton = document.getElementById('themeToggleBtn');

function applyThemeLabel() {
  if (!themeButton) return;
  themeButton.textContent = document.documentElement.classList.contains('dark') ? '☀️ Light' : '🌙 Dark';
}

function toggleTheme() {
  document.documentElement.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  applyThemeLabel();
}

if (themeButton) themeButton.addEventListener('click', toggleTheme);
applyThemeLabel();

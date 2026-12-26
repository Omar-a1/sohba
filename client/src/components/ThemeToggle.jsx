import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

export function ThemeToggle({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`theme-toggle${className ? ` ${className}` : ''}`}
      aria-label={label}
      title={label}
    >
      {isDark ? (
        <Sun size={16} strokeWidth={1.65} aria-hidden="true" />
      ) : (
        <Moon size={16} strokeWidth={1.65} aria-hidden="true" />
      )}
    </button>
  );
}

export default ThemeToggle;

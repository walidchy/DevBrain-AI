"use client";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const dark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : !matchMedia("(prefers-color-scheme: light)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try {
      localStorage.setItem("devbrain-theme", root.dataset.theme);
    } catch {}
  }
  return (
    <button
      className="theme"
      onClick={toggle}
      aria-label="Switch color theme"
      title="Switch color theme"
    >
      <Sun className="sun" size={17} />
      <Moon className="moon" size={17} />
    </button>
  );
}

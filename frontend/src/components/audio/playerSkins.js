import { useSetting } from "@/lib/settings";

/**
 * One player, three looks. Palettes live as `--player-*` tokens in index.css
 * and are switched by the `data-player` attribute; this map only holds the
 * structural differences, so every player surface stays in sync.
 */
export const PLAYER_SKINS = {
  spotify: {
    key: "spotify",
    label: "Spotify",
    description: "Тёмный док с зелёным акцентом и квадратной обложкой",
    dock: "sm:mx-3 sm:mb-3 sm:rounded-2xl sm:border",
    header: "",
    art: "rounded-md",
    progress: "h-1",
    playButton: "bg-player-accent text-player-bg",
  },
  glass: {
    key: "glass",
    label: "Стекло",
    description: "Светлая матовая панель с круглой обложкой",
    dock: "rounded-t-3xl border-t backdrop-blur-xl sm:mx-3 sm:mb-3 sm:rounded-full sm:border",
    header: "border-b border-player-border/20",
    art: "rounded-full",
    progress: "h-1",
    playButton: "bg-player-foreground text-player-bg",
  },
  classic: {
    key: "classic",
    label: "Классика",
    description: "Плотная полоса в цветах библиотеки с золотым акцентом",
    dock: "border-t",
    header: "",
    art: "rounded-md",
    progress: "h-1.5",
    playButton: "bg-player-accent text-player-bg",
  },
};

export const PLAYER_SKIN_OPTIONS = Object.values(PLAYER_SKINS).map(({ key, label, description }) => ({
  value: key,
  label,
  description,
}));

export function usePlayerSkin() {
  const stored = useSetting("player_style");
  return PLAYER_SKINS[stored] || PLAYER_SKINS.spotify;
}
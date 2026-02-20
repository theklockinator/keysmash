export interface Theme {
  name: string;
  id: string;
  colors: {
    bg: string;
    bgSecondary: string;
    text: string;
    textSecondary: string;
    accent: string;
    error: string;
    correct: string;
    caret: string;
    border: string;
  };
}

export const themePresets: Theme[] = [
  {
    id: "carbon",
    name: "Carbon",
    colors: {
      bg: "#1a1a1e",
      bgSecondary: "#232328",
      text: "#e8e8e8",
      textSecondary: "#555560",
      accent: "#e2b714",
      error: "#ca4754",
      correct: "#8a8a8a",
      caret: "#e2b714",
      border: "#2a2a30",
    },
  },
  {
    id: "midnight",
    name: "Midnight",
    colors: {
      bg: "#0f0f17",
      bgSecondary: "#181825",
      text: "#cdd6f4",
      textSecondary: "#45475a",
      accent: "#89b4fa",
      error: "#f38ba8",
      correct: "#6c7086",
      caret: "#89b4fa",
      border: "#313244",
    },
  },
  {
    id: "serika",
    name: "Serika Dark",
    colors: {
      bg: "#323437",
      bgSecondary: "#2c2e31",
      text: "#d1d0c5",
      textSecondary: "#646669",
      accent: "#e2b714",
      error: "#ca4754",
      correct: "#7e7f82",
      caret: "#e2b714",
      border: "#3c3e41",
    },
  },
  {
    id: "botanical",
    name: "Botanical",
    colors: {
      bg: "#1b2b1b",
      bgSecondary: "#233023",
      text: "#c8d8c0",
      textSecondary: "#4a6040",
      accent: "#7ec87e",
      error: "#d45050",
      correct: "#6a886a",
      caret: "#7ec87e",
      border: "#2a3d2a",
    },
  },
  {
    id: "nord",
    name: "Nord",
    colors: {
      bg: "#2e3440",
      bgSecondary: "#3b4252",
      text: "#eceff4",
      textSecondary: "#4c566a",
      accent: "#88c0d0",
      error: "#bf616a",
      correct: "#7b88a1",
      caret: "#88c0d0",
      border: "#434c5e",
    },
  },
  {
    id: "aurora",
    name: "Aurora",
    colors: {
      bg: "#1a1028",
      bgSecondary: "#231538",
      text: "#e0d0f0",
      textSecondary: "#5a4570",
      accent: "#c678dd",
      error: "#e06c75",
      correct: "#7a6a8a",
      caret: "#c678dd",
      border: "#2d1f40",
    },
  },
  {
    id: "rose",
    name: "Rosé Pine",
    colors: {
      bg: "#191724",
      bgSecondary: "#1f1d2e",
      text: "#e0def4",
      textSecondary: "#524f67",
      accent: "#ebbcba",
      error: "#eb6f92",
      correct: "#6e6a86",
      caret: "#ebbcba",
      border: "#26233a",
    },
  },
  {
    id: "paper",
    name: "Paper",
    colors: {
      bg: "#f5f0e8",
      bgSecondary: "#ebe5db",
      text: "#2c2c2c",
      textSecondary: "#a0988a",
      accent: "#d4760a",
      error: "#c44040",
      correct: "#8a8278",
      caret: "#d4760a",
      border: "#ddd8ce",
    },
  },
  {
    id: "frost",
    name: "Frost",
    colors: {
      bg: "#f0f4f8",
      bgSecondary: "#e3e9f0",
      text: "#1a2a3a",
      textSecondary: "#94a3b8",
      accent: "#3b82f6",
      error: "#ef4444",
      correct: "#7a8ea0",
      caret: "#3b82f6",
      border: "#d0d8e4",
    },
  },
  {
    id: "terminal",
    name: "Terminal",
    colors: {
      bg: "#0c0c0c",
      bgSecondary: "#141414",
      text: "#33ff33",
      textSecondary: "#1a801a",
      accent: "#33ff33",
      error: "#ff3333",
      correct: "#1a991a",
      caret: "#33ff33",
      border: "#1a1a1a",
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    colors: {
      bg: "#0d1b2a",
      bgSecondary: "#1b2838",
      text: "#e0e1dd",
      textSecondary: "#415a77",
      accent: "#0096c7",
      error: "#e63946",
      correct: "#5a7a90",
      caret: "#0096c7",
      border: "#1b3048",
    },
  },
  {
    id: "sunset",
    name: "Sunset",
    colors: {
      bg: "#1c1018",
      bgSecondary: "#281520",
      text: "#f0d0c0",
      textSecondary: "#6a4050",
      accent: "#ff6b6b",
      error: "#ff4040",
      correct: "#8a6070",
      caret: "#ff6b6b",
      border: "#3a2030",
    },
  },
];

export const defaultTheme = themePresets[0];

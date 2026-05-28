/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        agave: {
          navy: "#0B1D33",
          "navy-light": "#132A45",
          cream: "#F5F6F8",
          green: "#3DDC84",
          orange: "#F59E0B",
          panel: "#1A2F4A",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        panel: "0 24px 48px rgba(11, 29, 51, 0.35)",
      },
    },
  },
  plugins: [],
};

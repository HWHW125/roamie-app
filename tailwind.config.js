/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F8F4EA",
        mint: "#BFDCCD",
        sky: "#A9D7E8",
        orange: "#F4A64E",
        coral: "#F08B8B",
        ink: "#173D35",
        beige: "#F2E6D0",
        yellow: "#FFE8A3",
        leaf: "#8BC6A0",
        route: "#E76F51",
      },
      fontFamily: {
        display: ["Fredoka", "Nunito", "ui-sans-serif", "system-ui"],
        body: ["Plus Jakarta Sans", "Inter", "ui-sans-serif", "system-ui"],
      },
      borderRadius: {
        soft: "28px",
        cozy: "34px",
        bubble: "999px",
      },
      boxShadow: {
        roamie: "0 18px 45px rgba(23, 61, 53, 0.11)",
        sticker: "0 12px 30px rgba(23, 61, 53, 0.08)",
        nav: "0 -10px 30px rgba(23, 61, 53, 0.08)",
      },
      keyframes: {
        floaty: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        softPop: {
          "0%": { opacity: "0", transform: "scale(0.92)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        slideUp: {
          "0%": { transform: "translateY(100%)" },
          "100%": { transform: "translateY(0)" },
        },
        drawerIn: {
          "0%": { transform: "translate3d(112%, 0, 0)" },
          "78%": { transform: "translate3d(-1.5%, 0, 0)" },
          "100%": { transform: "translate3d(0, 0, 0)" },
        },
        drawerBackdrop: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        stickerFly: {
          "0%": { transform: "translateY(18px) rotate(-4deg)", opacity: "0" },
          "100%": { transform: "translateY(0) rotate(0deg)", opacity: "1" },
        },
      },
      animation: {
        floaty: "floaty 4s ease-in-out infinite",
        softPop: "softPop 420ms ease-out both",
        slideUp: "slideUp 420ms cubic-bezier(.2,.8,.2,1) both",
        drawerIn: "drawerIn 620ms cubic-bezier(.22,1,.36,1) both",
        drawerBackdrop: "drawerBackdrop 420ms ease-out both",
        stickerFly: "stickerFly 480ms ease-out both",
      },
    },
  },
  plugins: [],
};

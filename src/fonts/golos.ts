import localFont from "next/font/local";

/** Golos Text (OFL, see OFL.txt), Latin and Cyrillic. Kept here so that a build never waits for Google. */
export const golos = localFont({ src: "./GolosText.woff2", weight: "400 900", variable: "--font-golos", display: "swap" });

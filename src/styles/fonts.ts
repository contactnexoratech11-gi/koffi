import { Roboto } from "next/font/google";

// Roboto pour les titres ; Arial, présente sur les ordinateurs, pour le texte (Roboto prend le relais ailleurs).
const roboto = Roboto({ subsets: ["latin", "latin-ext"], style: ["normal", "italic"], weight: "variable", variable: "--font-roboto", display: "swap" });

export const fontClass = roboto.variable;

import { createContext, useContext } from "react";

/** colors taken from each form's Word document */
export type FormTheme = {
  /** banners and checked boxes */
  primary: string;
  text: string;
  heading: string;
  headingBand?: string;
  headingRule: string;
  border: string;
  headBg: string;
  headText: string;
  /** table rows (and, for lifestyle, question cards) alternate between these */
  stripes: [string, string];
  totalBg?: string;
  /** tinted title strip on note boxes and signatures */
  labelBg?: string;
  /** thick line closing each PAR-Q+ follow-up condition */
  divider?: string;
  stripeCards?: boolean;
};

const BASE: FormTheme = {
  primary: "#0E8BAA",
  text: "#1e293b",
  heading: "#0f172a",
  headingRule: "#e2e8f0",
  border: "#e2e8f0",
  headBg: "#f8fafc",
  headText: "#64748b",
  stripes: ["#ffffff", "#ffffff"],
};

export const THEMES: Record<string, FormTheme> = {
  ASSESSMENT_PARQ: {
    ...BASE,
    primary: "#28305C",
    text: "#1f2240",
    heading: "#28305C",
    headingRule: "#28305C",
    border: "#3A4270",
    headBg: "#ffffff",
    headText: "#28305C",
    divider: "#A8890F",
  },
  ASSESSMENT_LIFESTYLE: {
    ...BASE,
    primary: "#28305C",
    text: "#111111",
    heading: "#000000",
    headingBand: "#D9E1F3",
    border: "#cfcfcf",
    stripes: ["#D9D9D9", "#F1F1F1"],
    stripeCards: true,
  },
  ASSESSMENT_STATIC_POSTURE_CLINICAL_FOOT: {
    ...BASE,
    primary: "#1B7A8C",
    text: "#112F3B",
    heading: "#112F3B",
    border: "#B7C9CF",
    headBg: "#E2F2F4",
    headText: "#112F3B",
    labelBg: "#E2F2F4",
  },
  ASSESSMENT_CORE_FUNCTION_BALANCE: {
    ...BASE,
    primary: "#0A798E",
    text: "#112F3B",
    heading: "#0A798E",
    border: "#A9C3CB",
    headBg: "#0A798E",
    headText: "#ffffff",
    stripes: ["#ffffff", "#F2F7F9"],
    labelBg: "#E2F2F4",
  },
  ASSESSMENT_BODY_COMPOSITION: {
    ...BASE,
    primary: "#002E86",
    text: "#111111",
    heading: "#1F4E9E",
    border: "#8a8a8a",
    headBg: "#002E86",
    headText: "#ffffff",
    stripes: ["#D9D9D9", "#F1F1F1"],
    totalBg: "#D9E1F3",
    labelBg: "#E2F2F4",
  },
};

export const ThemeContext = createContext<FormTheme>(BASE);
export const useTheme = () => useContext(ThemeContext);
export const themeFor = (group: string) => THEMES[group] ?? BASE;

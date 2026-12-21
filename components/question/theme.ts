import { createContext, useContext } from "react";

/**
 * colors taken from each form's Word document, kept as full class names (not hex)
 * so they go through className and Tailwind can see every class in source
 */
export type FormTheme = {
  /** banners and checked boxes (bg + border) */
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
  primary: "bg-[#0E8BAA] border-[#0E8BAA]",
  text: "text-[#1e293b]",
  heading: "text-[#0f172a]",
  headingRule: "border-[#e2e8f0]",
  border: "border-[#e2e8f0]",
  headBg: "bg-[#f8fafc]",
  headText: "text-[#64748b]",
  stripes: ["bg-[#ffffff]", "bg-[#ffffff]"],
};

export const THEMES: Record<string, FormTheme> = {
  ASSESSMENT_PARQ: {
    ...BASE,
    primary: "bg-[#28305C] border-[#28305C]",
    text: "text-[#1f2240]",
    heading: "text-[#28305C]",
    headingRule: "border-[#28305C]",
    border: "border-[#3A4270]",
    headBg: "bg-[#ffffff]",
    headText: "text-[#28305C]",
    divider: "border-b-[5px] border-b-[#A8890F]",
  },
  ASSESSMENT_LIFESTYLE: {
    ...BASE,
    primary: "bg-[#28305C] border-[#28305C]",
    text: "text-[#111111]",
    heading: "text-[#000000]",
    headingBand: "bg-[#D9E1F3]",
    border: "border-[#cfcfcf]",
    stripes: ["bg-[#D9D9D9]", "bg-[#F1F1F1]"],
    stripeCards: true,
  },
  ASSESSMENT_STATIC_POSTURE_CLINICAL_FOOT: {
    ...BASE,
    primary: "bg-[#1B7A8C] border-[#1B7A8C]",
    text: "text-[#112F3B]",
    heading: "text-[#112F3B]",
    border: "border-[#B7C9CF]",
    headBg: "bg-[#E2F2F4]",
    headText: "text-[#112F3B]",
    labelBg: "bg-[#E2F2F4]",
  },
  ASSESSMENT_CORE_FUNCTION_BALANCE: {
    ...BASE,
    primary: "bg-[#0A798E] border-[#0A798E]",
    text: "text-[#112F3B]",
    heading: "text-[#0A798E]",
    border: "border-[#A9C3CB]",
    headBg: "bg-[#0A798E]",
    headText: "text-[#ffffff]",
    stripes: ["bg-[#ffffff]", "bg-[#F2F7F9]"],
    labelBg: "bg-[#E2F2F4]",
  },
  ASSESSMENT_BODY_COMPOSITION: {
    ...BASE,
    primary: "bg-[#002E86] border-[#002E86]",
    text: "text-[#111111]",
    heading: "text-[#1F4E9E]",
    border: "border-[#8a8a8a]",
    headBg: "bg-[#002E86]",
    headText: "text-[#ffffff]",
    stripes: ["bg-[#D9D9D9]", "bg-[#F1F1F1]"],
    totalBg: "bg-[#D9E1F3]",
    labelBg: "bg-[#E2F2F4]",
  },
};

export const ThemeContext = createContext<FormTheme>(BASE);
export const useTheme = () => useContext(ThemeContext);
export const themeFor = (group: string) => THEMES[group] ?? BASE;

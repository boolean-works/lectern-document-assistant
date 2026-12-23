import { createLightTheme, type BrandVariants, type Theme } from "@fluentui/react-components"

/** An oxblood ramp: library leather rather than software blue. Brand 80 is the primary colour. */
const oxblood: BrandVariants = {
  10: "#1c0507", 20: "#2e080c", 30: "#400b11", 40: "#520e17", 50: "#63121c", 60: "#741722",
  70: "#7f1d2a", 80: "#8a2432", 90: "#9a3442", 100: "#a84553", 110: "#b55765", 120: "#c26a77",
  130: "#ce7f8a", 140: "#da959e", 150: "#e5acb3", 160: "#f0c5ca",
}

export const lecternTheme: Theme = {
  ...createLightTheme(oxblood),
  colorNeutralBackground2: "#f8f5ee",
  colorNeutralBackground3: "#efe9dc",
  colorNeutralStroke2: "#ddd4c4",
}

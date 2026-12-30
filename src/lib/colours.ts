/** The design's own, `--primary` in globals.css. */
export const DEFAULT_COLOUR = "#001e40";

/**
 * Colours to start from. A host can pick any other that is dark enough, which
 * the API decides.
 */
export const COLOUR_CHOICES = [
  { name: "Night blue", value: DEFAULT_COLOUR },
  { name: "Lagoon", value: "#0b5563" },
  { name: "Mangrove", value: "#1f5c3f" },
  { name: "Laterite", value: "#7a2e1d" },
  { name: "Bougainvillea", value: "#5b2245" },
  { name: "Charcoal", value: "#2f3337" },
] as const;

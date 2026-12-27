/**
 * Backing pixels per CSS pixel for every canvas on the site. Displays below 2x are supersampled and denser
 * ones are capped, so edges look the same everywhere and memory use stays predictable.
 */
export const RENDER_RATIO = 2;

export const MAX_ANISOTROPY = 16;

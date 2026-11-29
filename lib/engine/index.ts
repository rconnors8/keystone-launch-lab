/**
 * Simulation engine public API. Pure functions only: state (plus decision) in, new state out.
 * No I/O, no clocks, no Math.random. Callers pass time and randomness in explicitly.
 */
export * from "./types";
export * from "./rng";
export * from "./resources";
export * from "./create";
export * from "./flow";
export * from "./scoring";
export * from "./phase-ops";

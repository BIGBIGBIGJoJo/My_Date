import { brandHkAdapter } from "./brandhk";
import { foodieAdapter } from "./foodie";
import { hktbAdapter } from "./hktb";
import { lcsdAdapter } from "./lcsd";
import { openRiceAdapter } from "./openrice";
import { westKAdapter } from "./westk";
import type { SourceAdapter } from "../types";

export const defaultAdapters: SourceAdapter[] = [
  brandHkAdapter,
  hktbAdapter,
  lcsdAdapter,
  westKAdapter,
  openRiceAdapter,
  foodieAdapter
];

export {
  brandHkAdapter,
  foodieAdapter,
  hktbAdapter,
  lcsdAdapter,
  openRiceAdapter,
  westKAdapter
};

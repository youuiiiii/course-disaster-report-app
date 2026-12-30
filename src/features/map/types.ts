import type { Coordinate } from "../../types/incident";

export type UserMapPosition = Coordinate & {
  accuracy?: number | null;
  heading?: number | null;
};

/**
 * Ported from GLips/Figma-Context-MCP/src/transformers/style.ts
 */

import type {
  Node as FigmaDocumentNode,
  Paint,
  RGBA,
} from "@figma/rest-api-spec";
import { generateCSSShorthand, isVisible } from "../utils/common.js";
import { hasValue, isStrokeWeights } from "../utils/identity.js";

export type CSSRGBAColor = string;
export type CSSHexColor = string;
export interface ColorValue {
  hex: CSSHexColor;
  opacity: number;
}

export type SimplifiedFill =
  | { type: "IMAGE"; imageRef: string; scaleMode: string;[key: string]: any }
  | { type: string; gradient: string }
  | { type: "PATTERN"; patternSource: any; backgroundRepeat: string; backgroundSize: string; backgroundPosition: string }
  | CSSRGBAColor
  | CSSHexColor;

export type SimplifiedStroke = {
  colors: SimplifiedFill[];
  strokeWeight?: string;
  strokeDashes?: number[];
  strokeWeights?: string;
};

export function buildSimplifiedStrokes(
  n: FigmaDocumentNode,
  hasChildren: boolean = false,
): SimplifiedStroke {
  let strokes: SimplifiedStroke = { colors: [] };
  // @ts-ignore
  if (hasValue("strokes", n) && Array.isArray(n.strokes) && n.strokes.length) {
    // @ts-ignore
    strokes.colors = n.strokes.filter(isVisible).map((stroke) => parsePaint(stroke, hasChildren));
  }

  // @ts-ignore
  if (hasValue("strokeWeight", n) && typeof n.strokeWeight === "number" && n.strokeWeight > 0) {
    // @ts-ignore
    strokes.strokeWeight = "" + n.strokeWeight + "px";
  }

  // @ts-ignore
  if (hasValue("strokeDashes", n) && Array.isArray(n.strokeDashes) && n.strokeDashes.length) {
    // @ts-ignore
    strokes.strokeDashes = n.strokeDashes;
  }

  // @ts-ignore
  if (hasValue("individualStrokeWeights", n, isStrokeWeights)) {
    // @ts-ignore
    strokes.strokeWeight = generateCSSShorthand(n.individualStrokeWeights);
  }

  return strokes;
}

export function parsePaint(raw: Paint, hasChildren: boolean = false): SimplifiedFill {
  if (raw.type === "IMAGE") {
    return {
      type: "IMAGE",
      imageRef: raw.imageRef ?? "",
      scaleMode: raw.scaleMode ?? "FILL",
    };
  } else if (raw.type === "SOLID") {
    const { hex, opacity } = convertColor(raw.color!, raw.opacity);
    if (opacity === 1) {
      return hex;
    } else {
      return formatRGBAColor(raw.color!, opacity);
    }
  } else if (
    ["GRADIENT_LINEAR", "GRADIENT_RADIAL", "GRADIENT_ANGULAR", "GRADIENT_DIAMOND"].includes(
      raw.type,
    )
  ) {
    return {
      type: raw.type,
      // @ts-ignore
      gradient: convertGradientToCss(raw),
    };
  }

  return "#000000";
}

export function hexToRgba(hex: string, opacity: number = 1): string {
  hex = hex.replace("#", "");
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  const validOpacity = Math.min(Math.max(opacity, 0), 1);
  return "rgba(" + r + ", " + g + ", " + b + ", " + validOpacity + ")";
}

export function convertColor(color: RGBA, opacity = 1): ColorValue {
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);
  const a = Math.round(opacity * color.a * 100) / 100;
  const hex = ("#" +
    ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase());
  return { hex, opacity: a };
}

export function formatRGBAColor(color: RGBA, opacity = 1): CSSRGBAColor {
  const r = Math.round(color.r * 255);
  const g = Math.round(color.g * 255);
  const b = Math.round(color.b * 255);
  const a = Math.round(opacity * color.a * 100) / 100;
  return "rgba(" + r + ", " + g + ", " + b + ", " + a + ")";
}

function convertGradientToCss(gradient: any): string {
  if (!gradient.gradientStops) return "none";

  const stops = gradient.gradientStops
    // @ts-ignore
    .map(({ position, color }) => {
      const cssColor = formatRGBAColor(color, 1);
      return "" + cssColor + " " + Math.round(position * 100) + "%";
    })
    .join(", ");

  return "linear-gradient(to bottom, " + stops + ")";
}

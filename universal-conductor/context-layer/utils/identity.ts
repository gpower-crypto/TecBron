/**
 * Ported from GLips/Figma-Context-MCP/src/utils/identity.ts
 * Simplified for minimal dependencies.
 */

import type {
    Rectangle,
    HasLayoutTrait,
    StrokeWeights,
    HasFramePropertiesTrait,
} from "@figma/rest-api-spec";

// Minimal replacement for 'remeda' isTruthy
export function isTruthy<T>(value: T | null | undefined | false | "" | 0): value is T {
    return !!value;
}

export function hasValue<K extends PropertyKey, T>(
    key: K,
    obj: unknown,
    typeGuard?: (val: unknown) => val is T,
): obj is Record<K, T> {
    const isObject = typeof obj === "object" && obj !== null;
    if (!isObject || !(key in obj)) return false;
    const val = (obj as Record<K, unknown>)[key];
    return typeGuard ? typeGuard(val) : val !== undefined;
}

export function isFrame(val: unknown): val is HasFramePropertiesTrait {
    return (
        typeof val === "object" &&
        !!val &&
        "clipsContent" in val &&
        typeof val.clipsContent === "boolean"
    );
}

export function isLayout(val: unknown): val is HasLayoutTrait {
    return (
        typeof val === "object" &&
        !!val &&
        "absoluteBoundingBox" in val &&
        typeof val.absoluteBoundingBox === "object" &&
        !!val.absoluteBoundingBox &&
        "x" in val.absoluteBoundingBox &&
        "y" in val.absoluteBoundingBox &&
        "width" in val.absoluteBoundingBox &&
        "height" in val.absoluteBoundingBox
    );
}

export function isInAutoLayoutFlow(node: unknown, parent: unknown): boolean {
    const autoLayoutModes = ["HORIZONTAL", "VERTICAL"];
    // Minimal type check
    const p = parent as { layoutMode?: string };
    const n = node as { layoutPositioning?: string };

    return (
        isFrame(parent) &&
        autoLayoutModes.includes(p.layoutMode ?? "NONE") &&
        isLayout(node) &&
        n.layoutPositioning !== "ABSOLUTE"
    );
}

export function isStrokeWeights(val: unknown): val is StrokeWeights {
    return (
        typeof val === "object" &&
        val !== null &&
        "top" in val &&
        "right" in val &&
        "bottom" in val &&
        "left" in val
    );
}

export function isRectangle(
    key: string,
    obj: unknown,
): obj is { [key: string]: Rectangle } {
    const recordObj = obj as Record<string, unknown>;
    return (
        typeof obj === "object" &&
        !!obj &&
        key in recordObj &&
        typeof recordObj[key] === "object" &&
        !!recordObj[key] &&
        "x" in recordObj[key] &&
        "y" in recordObj[key] &&
        "width" in recordObj[key] &&
        "height" in recordObj[key]
    );
}

/**
 * Ported from GLips/Figma-Context-MCP/src/utils/common.ts
 */

export function pixelRound(num: number): number {
    if (isNaN(num)) {
        return 0; // Safe fallback
    }
    return Number(Number(num).toFixed(2));
}

export function generateCSSShorthand(
    values: {
        top: number;
        right: number;
        bottom: number;
        left: number;
    },
    {
        ignoreZero = true,
        suffix = "px",
    }: {
        ignoreZero?: boolean;
        suffix?: string;
    } = {},
) {
    const { top, right, bottom, left } = values;
    if (ignoreZero && top === 0 && right === 0 && bottom === 0 && left === 0) {
        return undefined;
    }
    if (top === right && right === bottom && bottom === left) {
        return "" + top + suffix;
    }
    if (right === left) {
        if (top === bottom) {
            return "" + top + suffix + " " + right + suffix;
        }
        return "" + top + suffix + " " + right + suffix + " " + bottom + suffix;
    }
    return "" + top + suffix + " " + right + suffix + " " + bottom + suffix + " " + left + suffix;
}

export function isVisible(element: { visible?: boolean }): boolean {
    return element.visible ?? true;
}

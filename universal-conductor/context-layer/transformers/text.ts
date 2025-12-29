/**
 * Ported from GLips/Figma-Context-MCP/src/transformers/text.ts
 */

import type { Node as FigmaDocumentNode } from "@figma/rest-api-spec";
import { hasValue, isTruthy } from "../utils/identity.js";

export type SimplifiedTextStyle = Partial<{
    fontFamily: string;
    fontWeight: number;
    fontSize: number;
    lineHeight: string;
    letterSpacing: string;
    textCase: string;
    textAlignHorizontal: string;
    textAlignVertical: string;
    content: string;
}>;

export function hasTextStyle(
    n: FigmaDocumentNode,
): n is FigmaDocumentNode & { style: any } {
    // @ts-ignore
    return hasValue("style", n) && Object.keys(n.style).length > 0;
}

export function extractNodeText(n: FigmaDocumentNode) {
    if (hasValue("characters", n, isTruthy)) {
        // @ts-ignore
        return n.characters;
    }
}

export function extractTextStyle(n: FigmaDocumentNode) {
    if (hasTextStyle(n)) {
        const style = n.style;
        const textStyle: SimplifiedTextStyle = {
            fontFamily: style.fontFamily,
            fontWeight: style.fontWeight,
            fontSize: style.fontSize,
            textCase: style.textCase,
            textAlignHorizontal: style.textAlignHorizontal,
            textAlignVertical: style.textAlignVertical,
        };

        if (style.lineHeightPx && style.fontSize) {
            textStyle.lineHeight = "" + (style.lineHeightPx / style.fontSize) + "em";
        }

        if (style.letterSpacing && style.letterSpacing !== 0 && style.fontSize) {
            textStyle.letterSpacing = "" + ((style.letterSpacing / style.fontSize) * 100) + "%";
        }

        return textStyle;
    }
}

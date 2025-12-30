/**
 * Design Token Extractor
 * Converts globalVars.styles into a proper design system
 */

interface DesignTokens {
    colors: Record<string, string>;
    typography: Record<string, any>;
    spacing: number[];
    breakpoints: Record<string, number>;
}

/**
 * Extract color tokens from fill styles
 */
export function extractColors(styles: Record<string, any>): Record<string, string> {
    const colors: Record<string, string> = {};

    for (const [key, value] of Object.entries(styles)) {
        // Skip non-fill styles
        if (!key.startsWith('fill_') && !isNamedColor(key)) continue;

        // Handle array of fills (Figma format)
        if (Array.isArray(value)) {
            const firstFill = value[0];
            if (typeof firstFill === 'string' && firstFill.startsWith('#')) {
                // Simple hex color
                colors[key] = firstFill;
            } else if (firstFill?.type === 'GRADIENT_LINEAR') {
                // Gradient - store as CSS gradient
                colors[key] = firstFill.gradient;
            } else if (firstFill?.type === 'IMAGE') {
                // Skip image fills for color tokens
                continue;
            }
        }
    }

    return colors;
}

/**
 * Check if a style key is a named color (not a generated ID)
 */
function isNamedColor(key: string): boolean {
    const namedColors = ['white', 'black', 'Red', 'Blue', 'Green', 'Yellow'];
    // Also match numbered colors like "500", "600"
    return namedColors.includes(key) || /^\d{3}$/.test(key);
}

/**
 * Extract typography tokens from text styles
 */
export function extractTypography(styles: Record<string, any>): Record<string, any> {
    const typography: Record<string, any> = {};

    for (const [key, value] of Object.entries(styles)) {
        // Text styles are named like "Text/200", "Text/300 - demi", etc.
        if (typeof value === 'object' && value.fontFamily) {
            typography[key] = {
                fontFamily: value.fontFamily,
                fontSize: `${value.fontSize}px`,
                fontWeight: value.fontWeight,
                lineHeight: value.lineHeight,
                letterSpacing: value.letterSpacing,
            };
        }
    }

    return typography;
}

/**
 * Extract spacing tokens from layout styles
 */
export function extractSpacing(styles: Record<string, any>): number[] {
    const spacingSet = new Set<number>();

    for (const [key, value] of Object.entries(styles)) {
        if (!key.startsWith('layout_')) continue;

        // Extract gap values
        if (value.gap) {
            const gapValue = parseFloat(value.gap);
            if (!isNaN(gapValue)) spacingSet.add(gapValue);
        }

        // Extract padding values
        if (value.padding) {
            const paddingValues = value.padding.split(' ').map((v: string) => parseFloat(v));
            paddingValues.forEach((v: number) => {
                if (!isNaN(v)) spacingSet.add(v);
            });
        }

        // Extract dimensions
        if (value.dimensions?.width) {
            spacingSet.add(value.dimensions.width);
        }
        if (value.dimensions?.height) {
            spacingSet.add(value.dimensions.height);
        }
    }

    // Sort and return unique spacing values
    return Array.from(spacingSet).sort((a, b) => a - b);
}

/**
 * Infer breakpoints from layout dimensions
 */
export function inferBreakpoints(styles: Record<string, any>): Record<string, number> {
    const widths = new Set<number>();

    for (const [key, value] of Object.entries(styles)) {
        if (!key.startsWith('layout_')) continue;

        if (value.dimensions?.width) {
            widths.add(value.dimensions.width);
        }
    }

    const sortedWidths = Array.from(widths).sort((a, b) => a - b);

    // Common breakpoints
    const breakpoints: Record<string, number> = {};

    // Find values close to standard breakpoints
    const standards = {
        mobile: 375,
        tablet: 768,
        desktop: 1440,
    };

    for (const [name, standard] of Object.entries(standards)) {
        const closest = sortedWidths.find(w => Math.abs(w - standard) < 50) || standard;
        breakpoints[name] = closest;
    }

    return breakpoints;
}

/**
 * Main extraction function
 */
export function extractDesignTokens(globalVars: any): DesignTokens {
    const styles = globalVars?.styles || {};

    return {
        colors: extractColors(styles),
        typography: extractTypography(styles),
        spacing: extractSpacing(styles),
        breakpoints: inferBreakpoints(styles),
    };
}

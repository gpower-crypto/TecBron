/**
 * Skeleton Extractor for Planning Phase
 * 
 * Creates a lean JSON structure with ONLY:
 * - Node names
 * - Node types
 * - Node IDs
 * - Children hierarchy (up to depth N)
 * - Component references (for INSTANCE nodes)
 * 
 * NO layout, fills, strokes, or other metadata
 * 
 * Purpose: Fast, lightweight context for Phase 1 (Flow Mapping)
 * Size: ~10-15% of full-simplified-data.json
 */

export interface SkeletonNode {
    id: string;
    name: string;
    type: string;
    componentId?: string;  // Only for INSTANCE nodes
    children?: SkeletonNode[];
}

export interface SkeletonData {
    name: string;
    nodes: SkeletonNode[];
}

/**
 * Extract skeleton from raw Figma data
 */
export function extractSkeleton(
    rawFigmaData: any,
    maxDepth: number = 3
): SkeletonData {
    const skeleton: SkeletonData = {
        name: rawFigmaData.name,
        nodes: []
    };

    // Process the document node (root canvas)
    if (rawFigmaData.document && rawFigmaData.document.children) {
        for (const canvas of rawFigmaData.document.children) {
            const canvasNode = extractNode(canvas, 0, maxDepth);
            if (canvasNode) {
                skeleton.nodes.push(canvasNode);
            }
        }
    }

    return skeleton;
}

/**
 * Extract a single node (recursive)
 */
function extractNode(
    node: any,
    currentDepth: number,
    maxDepth: number
): SkeletonNode | null {
    if (!node || !node.id || !node.name || !node.type) {
        return null;
    }

    const skeletonNode: SkeletonNode = {
        id: node.id,
        name: node.name,
        type: node.type
    };

    // Add componentId for INSTANCE nodes (important for reuse detection)
    if (node.type === 'INSTANCE' && node.componentId) {
        skeletonNode.componentId = node.componentId;
    }

    // Recurse into children if within depth limit
    if (currentDepth < maxDepth && node.children && Array.isArray(node.children)) {
        const childNodes: SkeletonNode[] = [];

        for (const child of node.children) {
            const childNode = extractNode(child, currentDepth + 1, maxDepth);
            if (childNode) {
                childNodes.push(childNode);
            }
        }

        if (childNodes.length > 0) {
            skeletonNode.children = childNodes;
        }
    }

    return skeletonNode;
}

/**
 * Convert existing full-simplified-data to skeleton
 * (For migrating existing cache)
 */
export function simplifiedToSkeleton(
    simplifiedData: any,
    maxDepth: number = 3
): SkeletonData {
    const skeleton: SkeletonData = {
        name: simplifiedData.name,
        nodes: []
    };

    if (simplifiedData.nodes && Array.isArray(simplifiedData.nodes)) {
        for (const node of simplifiedData.nodes) {
            const skeletonNode = stripToSkeleton(node, 0, maxDepth);
            if (skeletonNode) {
                skeleton.nodes.push(skeletonNode);
            }
        }
    }

    return skeleton;
}

/**
 * Strip a simplified node to skeleton format
 */
function stripToSkeleton(
    node: any,
    currentDepth: number,
    maxDepth: number
): SkeletonNode | null {
    if (!node || !node.id || !node.name || !node.type) {
        return null;
    }

    const skeletonNode: SkeletonNode = {
        id: node.id,
        name: node.name,
        type: node.type
    };

    // Preserve componentId for INSTANCE nodes
    if (node.type === 'INSTANCE' && node.componentId) {
        skeletonNode.componentId = node.componentId;
    }

    // Recurse into children if within depth limit
    if (currentDepth < maxDepth && node.children && Array.isArray(node.children)) {
        const childNodes: SkeletonNode[] = [];

        for (const child of node.children) {
            const childNode = stripToSkeleton(child, currentDepth + 1, maxDepth);
            if (childNode) {
                childNodes.push(childNode);
            }
        }

        if (childNodes.length > 0) {
            skeletonNode.children = childNodes;
        }
    }

    return skeletonNode;
}

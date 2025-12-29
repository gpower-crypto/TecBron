/**
 * Example usage of the Figma extraction modules
 */

import { FigmaService } from './figma-modules/services/figma.js';
import { simplifyRawFigmaObject, allExtractors } from './figma-modules/extractors/index.js';
import fs from 'fs';
import path from 'path';

interface FigmaExtractionResult {
  success: boolean;
  data?: any;
  error?: string;
  stats?: {
    nodes: number;
    styles: number;
    components: number;
  };
}

/**
 * Extract Figma design data using the copied modules
 */
export async function extractFigmaDesign(
  apiKey: string,
  fileKey: string,
  nodeId?: string,
  outputPath?: string
): Promise<FigmaExtractionResult> {
  try {
    // Initialize Figma service
    const figmaService = new FigmaService({
      figmaApiKey: apiKey,
      figmaOAuthToken: '',
      useOAuth: false
    });

    console.log(`Fetching Figma data...`);
    console.log(`File: ${fileKey}`);
    if (nodeId) console.log(`Node: ${nodeId}`);

    // Fetch raw data from Figma API
    const rawData = nodeId
      ? await figmaService.getRawNode(fileKey, nodeId)
      : await figmaService.getRawFile(fileKey);

    console.log('Processing and simplifying data...');

    // Process with extractors
    const simplifiedData = simplifyRawFigmaObject(rawData, allExtractors);

    // Calculate statistics
    const stats = {
      nodes: simplifiedData.nodes.length,
      styles: Object.keys(simplifiedData.globalVars.styles).length,
      components: Object.keys(simplifiedData.components || {}).length
    };

    console.log(`✅ Extraction successful!`);
    console.log(`   - Nodes: ${stats.nodes}`);
    console.log(`   - Styles: ${stats.styles}`);
    console.log(`   - Components: ${stats.components}`);

    // Save to file if path provided
    if (outputPath) {
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(outputPath, JSON.stringify(simplifiedData, null, 2));
      console.log(`📁 Data saved to: ${outputPath}`);
    }

    return {
      success: true,
      data: simplifiedData,
      stats
    };

  } catch (error) {
    console.error('❌ Extraction failed:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Example: Extract from a URL
 */
export function parseF igmaUrl(url: string): { fileKey?: string; nodeId?: string } {
  // Pattern: https://www.figma.com/file/{fileKey}/...?node-id={nodeId}
  const fileKeyMatch = url.match(/\/file\/([a-zA-Z0-9]+)/);
  const nodeIdMatch = url.match(/node-id=([0-9]+-[0-9]+)/);
  
  return {
    fileKey: fileKeyMatch?.[1],
    nodeId: nodeIdMatch?.[1]
  };
}

// Example usage
async function main() {
  // Your Figma API key
  const API_KEY = process.env.FIGMA_API_KEY || 'your-api-key-here';
  
  // Parse a Figma URL
  const figmaUrl = 'https://www.figma.com/file/TbHxR72GbRW3NrMWXMvEcz/Shopping?node-id=3255-3199';
  const { fileKey, nodeId } = parseFigmaUrl(figmaUrl);
  
  if (!fileKey) {
    console.error('Invalid Figma URL');
    return;
  }
  
  // Extract the design
  const result = await extractFigmaDesign(
    API_KEY,
    fileKey,
    nodeId,
    './output/figma-data.json'
  );
  
  if (result.success) {
    // Use the extracted data
    console.log('\n🎨 Design data extracted successfully!');
    // Process result.data as needed
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
#!/usr/bin/env node
/**
 * Universal Conductor CLI
 * The entry point for the Figma-to-Fullstack system
 * 
 * Commands:
 *   setup  - Interview user and create product.md
 *   plan   - Analyze Figma design and create master_plan.json
 *   build  - Execute the build using the Engine
 */

import { Command } from "commander";
import * as dotenv from "dotenv";
import { setupCommand } from "./commands/setup.js";
import { planCommand } from "./commands/plan.js";
import { buildCommand } from "./commands/build.js";

dotenv.config();

const program = new Command();

program
    .name("universal-conductor")
    .description("Figma-to-Fullstack Agentic System")
    .version("1.0.0");

program
    .command("setup")
    .description("Interview user to create product requirements (product.md)")
    .option("-o, --output <path>", "Output path for product.md", "./product.md")
    .action(setupCommand);

program
    .command("plan")
    .description("Analyze Figma design and generate master plan")
    .requiredOption("-f, --figma-url <url>", "Figma file URL or file key")
    .option("-o, --output <path>", "Output path for master_plan.json", "./master_plan.json")
    .action(planCommand);

program
    .command("build")
    .description("Execute the build using the master plan")
    .requiredOption("-p, --plan <path>", "Path to master_plan.json")
    .option("-d, --output-dir <path>", "Output directory for generated code", "./output")
    .action(buildCommand);

program.parse();

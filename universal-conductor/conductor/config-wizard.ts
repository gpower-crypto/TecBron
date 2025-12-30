/**
 * Configuration Wizard (Phase 0.5)
 * Asks user about their project before generating the master plan
 */

import inquirer from 'inquirer';
import { logger } from './utils/logger.js';

export interface ProjectConfig {
    // User intent
    projectDescription: string;
    projectType: 'frontend-only' | 'frontend-mock' | 'fullstack' | 'backend-only';

    // Tech stack  frontend?: {
    framework: 'nextjs-app' | 'nextjs-pages' | 'react-vite';
    styling: 'tailwind' | 'css-modules' | 'styled-components';
    uiLibrary: 'shadcn' | 'chakra' | 'mui' | 'none';
};

backend ?: {
    runtime: 'nextjs-api' | 'node-express';
    database: 'postgresql' | 'mongodb' | 'sqlite' | 'none';
    orm: 'drizzle' | 'prisma' | 'raw-sql';
};

// Features
features: {
    auth: boolean;
    authProvider ?: 'nextauth' | 'supabase-auth' | 'clerk';
    payments: boolean;
    paymentProvider ?: 'stripe' | 'paypal';
    search: boolean;
    fileUploads: boolean;
    emailNotifications: boolean;
};

// Database approach
schemaApproach ?: 'infer' | 'hybrid';

// Frames to build
selectedFrames: string[]; // Frame IDs to build
}

export class ConfigWizard {
    async run(structure: any): Promise<ProjectConfig> {
        logger.action("🤖 Project Configuration Wizard");
        console.log("─".repeat(50));

        logger.info(`I've analyzed your Figma file: "${structure.name}"`);
        logger.info(`Found: ${structure.frames.length} frames\n`);

        // Show what we found
        this.showDiscoveredFrames(structure);

        // Ask questions
        const config = await this.askQuestions(structure);

        return config;
    }

    private showDiscoveredFrames(structure: any) {
        console.log("📋 Discovered Frames:");
        structure.frames.forEach((frame: any, i: number) => {
            const icon = frame.type === 'COMPONENT' ? '🔧' : '📄';
            console.log(`   ${icon} ${i + 1}. ${frame.name} (${frame.type})`);
        });
        console.log();
    }

    private async askQuestions(structure: any): Promise<ProjectConfig> {
        const answers = await inquirer.prompt([
            // Q1: Project description
            {
                type: 'input',
                name: 'projectDescription',
                message: 'What are you building with this design?',
                default: 'An e-commerce website for selling fashion products',
            },

            // Q2: Project scope
            {
                type: 'list',
                name: 'projectType',
                message: 'What scope are you building?',
                choices: [
                    {
                        name: 'Frontend only (React/Next.js components + pages)',
                        value: 'frontend-only',
                    },
                    {
                        name: 'Frontend + Mock Data (no real backend)',
                        value: 'frontend-mock',
                    },
                    {
                        name: 'Full-stack (Frontend + Backend + Database)',
                        value: 'fullstack',
                    },
                    {
                        name: 'Backend API only (no UI)',
                        value: 'backend-only',
                    },
                ],
            },
        ]);

        // Frontend questions (if not backend-only)
        let frontendConfig;
        if (answers.projectType !== 'backend-only') {
            frontendConfig = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'framework',
                    message: 'Frontend framework:',
                    choices: [
                        { name: 'Next.js (App Router) - Recommended', value: 'nextjs-app' },
                        { name: 'Next.js (Pages Router)', value: 'nextjs-pages' },
                        { name: 'React (Vite)', value: 'react-vite' },
                    ],
                    default: 'nextjs-app',
                },
                {
                    type: 'list',
                    name: 'styling',
                    message: 'Styling:',
                    choices: [
                        { name: 'Tailwind CSS - Recommended for Figma', value: 'tailwind' },
                        { name: 'CSS Modules', value: 'css-modules' },
                        { name: 'Styled Components', value: 'styled-components' },
                    ],
                    default: 'tailwind',
                },
                {
                    type: 'list',
                    name: 'uiLibrary',
                    message: 'UI Component Library:',
                    choices: [
                        { name: 'shadcn/ui - Recommended', value: 'shadcn' },
                        { name: 'Chakra UI', value: 'chakra' },
                        { name: 'Material UI', value: 'mui' },
                        { name: 'Build from scratch', value: 'none' },
                    ],
                    default: 'shadcn',
                },
            ]);
        }

        // Backend questions (if fullstack or backend-only)
        let backendConfig;
        if (answers.projectType === 'fullstack' || answers.projectType === 'backend-only') {
            backendConfig = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'runtime',
                    message: 'Backend runtime:',
                    choices: [
                        { name: 'Next.js API Routes (same codebase)', value: 'nextjs-api' },
                        { name: 'Node.js + Express (separate)', value: 'node-express' },
                    ],
                    default: 'nextjs-api',
                },
                {
                    type: 'list',
                    name: 'database',
                    message: 'Database:',
                    choices: [
                        { name: 'PostgreSQL - Recommended for e-commerce', value: 'postgresql' },
                        { name: 'MongoDB', value: 'mongodb' },
                        { name: 'SQLite', value: 'sqlite' },
                        { name: 'None (will add later)', value: 'none' },
                    ],
                    default: 'postgresql',
                },
            ]);

            if (backendConfig.database !== 'none') {
                const ormAnswer = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'orm',
                        message: 'ORM/Query Builder:',
                        choices: [
                            { name: 'Drizzle ORM - Type-safe', value: 'drizzle' },
                            { name: 'Prisma - Feature-rich', value: 'prisma' },
                            { name: 'Raw SQL', value: 'raw-sql' },
                        ],
                        default: 'drizzle',
                    },
                ]);
                backendConfig.orm = ormAnswer.orm;
            }
        }

        // Features (if not backend-only)
        let features;
        if (answers.projectType !== 'backend-only') {
            features = await inquirer.prompt([
                {
                    type: 'confirm',
                    name: 'auth',
                    message: 'Need user authentication (sign up/login)?',
                    default: answers.projectType === 'fullstack',
                },
                {
                    type: 'confirm',
                    name: 'payments',
                    message: 'Need payment processing?',
                    default: false,
                    when: (answers: any) => answers.projectType === 'fullstack',
                },
                {
                    type: 'confirm',
                    name: 'search',
                    message: 'Need search functionality?',
                    default: true,
                },
            ]);

            if (features.auth) {
                const authProvider = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'authProvider',
                        message: 'Authentication provider:',
                        choices: [
                            { name: 'NextAuth.js', value: 'nextauth' },
                            { name: 'Supabase Auth', value: 'supabase-auth' },
                            { name: 'Clerk', value: 'clerk' },
                        ],
                        default: 'nextauth',
                    },
                ]);
                features.authProvider = authProvider.authProvider;
            }

            if (features.payments) {
                const paymentProvider = await inquirer.prompt([
                    {
                        type: 'list',
                        name: 'paymentProvider',
                        message: 'Payment provider:',
                        choices: [
                            { name: 'Stripe', value: 'stripe' },
                            { name: 'PayPal', value: 'paypal' },
                        ],
                        default: 'stripe',
                    },
                ]);
                features.paymentProvider = paymentProvider.paymentProvider;
            }
        }

        // Database schema approach (if fullstack)
        let schemaApproach;
        if (answers.projectType === 'fullstack' && backendConfig?.database !== 'none') {
            const schemaAnswer = await inquirer.prompt([
                {
                    type: 'list',
                    name: 'schemaApproach',
                    message: 'Database schema approach:',
                    choices: [
                        {
                            name: 'Infer from Figma (I\'ll suggest schema based on UI)',
                            value: 'infer'
                        },
                        {
                            name: 'Hybrid (Infer from Figma, then you review/enhance)',
                            value: 'hybrid'
                        },
                    ],
                    default: 'hybrid',
                },
            ]);
            schemaApproach = schemaAnswer.schemaApproach;
        }

        // Frame selection
        const frameSelection = await inquirer.prompt([
            {
                type: 'checkbox',
                name: 'selectedFrames',
                message: 'Which frames should I build? (Use space to select)',
                choices: structure.frames
                    .filter((f: any) => f.type === 'FRAME') // Only actual frames, not components
                    .map((frame: any) => ({
                        name: frame.name,
                        value: frame.id,
                        checked: !['Typography', 'Color Palette', 'Icons', 'License', 'Cover'].includes(frame.name),
                    })),
            },
        ]);

        // Build final config
        const config: ProjectConfig = {
            projectDescription: answers.projectDescription,
            projectType: answers.projectType,
            frontend: frontendConfig,
            backend: backendConfig,
            features: features || {
                auth: false,
                payments: false,
                search: false,
                fileUploads: false,
                emailNotifications: false,
            },
            schemaApproach,
            selectedFrames: frameSelection.selectedFrames,
        };

        // Show summary
        this.showSummary(config, structure);

        return config;
    }

    private showSummary(config: ProjectConfig, structure: any) {
        console.log("\n" + "=".repeat(50));
        logger.success("📋 Configuration Summary");
        console.log("=".repeat(50));

        console.log(`\n🎯 Project: ${config.projectDescription}`);
        console.log(`📦 Type: ${config.projectType}`);

        if (config.frontend) {
            console.log(`\n🎨 Frontend:`);
            console.log(`   Framework: ${config.frontend.framework}`);
            console.log(`   Styling: ${config.frontend.styling}`);
            console.log(`   UI Library: ${config.frontend.uiLibrary}`);
        }

        if (config.backend) {
            console.log(`\n⚙️  Backend:`);
            console.log(`   Runtime: ${config.backend.runtime}`);
            console.log(`   Database: ${config.backend.database}`);
            if (config.backend.orm) {
                console.log(`   ORM: ${config.backend.orm}`);
            }
        }

        console.log(`\n✨ Features:`);
        console.log(`   Authentication: ${config.features.auth ? `✓ (${config.features.authProvider})` : '✗'}`);
        console.log(`   Payments: ${config.features.payments ? `✓ (${config.features.paymentProvider})` : '✗'}`);
        console.log(`   Search: ${config.features.search ? '✓' : '✗'}`);

        if (config.schemaApproach) {
            console.log(`\n🗄️  Database Schema: ${config.schemaApproach}`);
        }

        const selectedFrameNames = config.selectedFrames.map(id =>
            structure.frames.find((f: any) => f.id === id)?.name
        );
        console.log(`\n📄 Building ${config.selectedFrames.length} frames:`);
        selectedFrameNames.forEach((name: string) => console.log(`   • ${name}`));

        console.log("\n" + "=".repeat(50) + "\n");
    }
}

import { Planner } from './conductor/planner.js';

async function main() {
    const planner = new Planner();
    const plan = await planner.analyze('mpUju8jQNgo3YvulsV63mR');

    console.log('\n✅ MASTER PLAN GENERATED');
    console.log('========================\n');
    console.log(`Components: ${plan.component_registry.length}`);
    console.log(`Pages: ${plan.page_routes.length}`);
    console.log(`API Routes: ${plan.api_routes.length}`);
    console.log(`Database Tables: ${plan.database_schema.tables.length}`);
    console.log(`\nSaved to: output/master_plan.json`);
}

main().catch(console.error);

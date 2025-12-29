
import * as dotenv from "dotenv";

dotenv.config();

const API_KEY = process.env.FIGMA_API_KEY;
const FILE_KEY = "mpUju8jQNgo3YvulsV63mR";

async function checkConnection() {
    console.log("🔍 Checking Figma API Connection...");
    console.log(`🔑 Token present: ${!!API_KEY}`);

    if (!API_KEY) {
        console.error("❌ No API Key found");
        return;
    }

    try {
        const url = `https://api.figma.com/v1/files/${FILE_KEY}?depth=1`;
        console.log(`🌐 Fetching: ${url}`);

        const res = await fetch(url, {
            headers: {
                "X-Figma-Token": API_KEY.trim()
            }
        });

        if (res.status === 200) {
            const data = await res.json();
            console.log("✅ API Connection SUCCESS");
            console.log(`📄 File Name: ${data.name}`);
            console.log(`📅 Last Modified: ${data.lastModified}`);
            console.log(`🎨 Editor Type: ${data.editorType}`);
        } else {
            console.error(`❌ API Error: ${res.status} ${res.statusText}`);
            const text = await res.text();
            console.error(`   Body: ${text}`);
        }
    } catch (error) {
        console.error("❌ Network/Fetch Error:", error);
    }
}

checkConnection();

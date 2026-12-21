const express = require("express");
const fs = require("fs").promises;
const path = require("path");
require("dotenv").config();

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

async function getToken() {
    const clientId = process.env.APS_CLIENT_ID;
    const clientSecret = process.env.APS_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new Error("Missing APS_CLIENT_ID or APS_CLIENT_SECRET in .env");
    }

    const response = await fetch("https://developer.api.autodesk.com/authentication/v2/token", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
            grant_type: "client_credentials",
            client_id: clientId,
            client_secret: clientSecret,
            scope: "data:read",
        }),
    });

    if (!response.ok) {
        const details = await response.text();
        throw new Error(`Autodesk auth failed (${response.status}): ${details}`);
    }

    const data = await response.json();
    return data.access_token;
}

app.get("/api/languages", async (req, res) => {
    try {
        const token = await getToken();
        const languages = await fetch("https://developer.api.autodesk.com/languagetranslation/v1/languages", {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        const json = await languages.json();
        res.json(json);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

async function getStrings(filePath) {
    const data = await fs.readFile(filePath, "utf-8");
    
    const regex = /(\w+)\s*=\s*['"](.+)['"]/g;
    const strings = [];
    let match;

    while ((match = regex.exec(data)) !== null) {
        const key = match[1];
        const source = match[2];
        strings.push({
            key,
            source,
        });
    }

    return strings;
}

async function createStringsFile(strings, fileName) {
    const outputPath = path.resolve(__dirname, "add-in", fileName);

    if (await fileExists(outputPath)) {
        return outputPath;
    }

    const content = strings.map(t => `${t.key} = '${t.translatedText}'`).join("\n");
    await fs.writeFile(outputPath, content, "utf-8");

    return outputPath;
}

async function generateZip(languageCode) {
    const addInRoot = path.resolve(__dirname, "add-in");
    const filePath = path.resolve(addInRoot, `MyFusionAddIn_${languageCode}.zip`);

    if (await fileExists(filePath)) {
        return filePath;
    }

    const stringsPath = path.resolve(__dirname, "add-in", "strings_en.py");
    let strings;

    if (languageCode !== "en") {
        strings = await getStrings(stringsPath);

        const translation = await fetch("https://developer.api.autodesk.com/languagetranslation/v1/machine-translate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${await getToken()}`,
            },
            body: JSON.stringify({
                sourceLanguageCode: "en",
                targetLanguageCode: languageCode,
                origin: "Autodesk",
                metadata: {
                project: "my-project",
                businessUnit: "MT-CORE",
                subdomain: "CUSTOMER"
                },
                textToTranslate: strings.map(s => ({ source: s.source })),
            }),
        });

        const translationResult = await translation.json();
        const translatedStrings = translationResult.translations;

        // Combine the translated strings with the original keys and texts
        for (let i = 0; i < translatedStrings.length; i++) {
            strings[i].translatedText = translatedStrings[i].translatedText;
        }
    }

    const stringFileName = `strings_${languageCode}.py`;
    const stringsFilePath = await createStringsFile(strings, stringFileName);

    const { ZipArchive } = await import("archiver");
    const inputDir = path.resolve(__dirname, "add-in", "ParameterIO.bundle");
    const output = require("fs").createWriteStream(filePath);
    const archive = new ZipArchive({});

    await new Promise((resolve, reject) => {
        output.on("close", resolve);
        archive.on("error", reject);
        archive.pipe(output);
        archive.directory(inputDir, "ParameterIO.bundle");
        archive.file(stringsFilePath, { name: "ParameterIO.bundle/Contents/strings.py" });
        archive.finalize();
    });

    return filePath;
}

app.get("/api/zip/:languageCode", async (req, res) => {
    const { languageCode } = req.params;

    const filePath = await generateZip(languageCode);

    res.download(filePath);
});

app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});

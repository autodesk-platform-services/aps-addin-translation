async function loadLanguages() {
    const select = document.getElementById("languageSelect");
    if (!select) {
        return;
    }

    select.innerHTML = "<option value=\"\">Loading languages...</option>";

    try {
        const response = await fetch("/api/languages");
        if (!response.ok) {
            throw new Error(`Failed to load languages (${response.status})`);
        }

        const languages = await response.json();

        if (languages.length === 0) {
            throw new Error("No languages returned by API");
        }

        select.innerHTML = "";
        for (const language of languages) {
            const option = document.createElement("option");
            option.value = language.code;
            option.textContent = language.name;
            select.appendChild(option);
        }
    } catch (error) {
        select.innerHTML = "<option value=\"\">Unable to load languages</option>";
        console.error(error);
    }
}

async function downloadZip() {
    const select = document.getElementById("languageSelect");
    const selectedLanguageCode = select.selectedOptions[0].value;

    if (!selectedLanguageCode) {
        alert("Please select a language");
        return;
    }

    try {
        const response = await fetch(`/api/zip/${selectedLanguageCode}`);
        if (!response.ok) {
            throw new Error(`Failed to download zip (${response.status})`);
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `MyFusionAddIn_${selectedLanguageCode}.zip`;
        a.click();
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error(error);
    }
}

document.getElementById("downloadBtn").addEventListener("click", downloadZip);

loadLanguages();

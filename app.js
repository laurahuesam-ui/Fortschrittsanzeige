const topicInput = document.getElementById("topicInput");
const currentInput = document.getElementById("currentInput");
const totalInput = document.getElementById("totalInput");
const addBtn = document.getElementById("addBtn");
const progressList = document.getElementById("progressList");
const exportBtn = document.getElementById("exportBtn");
const backupExportBtn = document.getElementById("backupExportBtn");
const backupImportInput = document.getElementById("backupImportInput");
const hideCompleteToggle = document.getElementById("hideCompleteToggle");
const listCount = document.getElementById("listCount");
const emptyState = document.getElementById("emptyState");

const STORAGE_KEY = "progressData";
const FILTER_KEY = "progressHideComplete";

let progressData = loadProgressData();
hideCompleteToggle.checked = localStorage.getItem(FILTER_KEY) === "true";

function loadProgressData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        return [];
    }
}

function saveProgressData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progressData));
}

function calculatePercent(item) {
    if (!item.total || item.total <= 0) return 0;
    return Math.min(100, (item.current / item.total) * 100);
}

function updateList() {
    progressList.innerHTML = "";

    const hideComplete = hideCompleteToggle.checked;
    const visibleItems = [...progressData]
        .reverse()
        .filter(item => !hideComplete || calculatePercent(item) < 100);

    visibleItems.forEach((item) => {
        const li = document.createElement("li");
        li.className = "progress-item";

        const percent = calculatePercent(item);
        const percentText = percent.toFixed(1).replace(".0", "");

        const itemTop = document.createElement("div");
        itemTop.className = "item-top";

        const title = document.createElement("strong");
        title.textContent = item.topic;

        const badge = document.createElement("span");
        badge.className = percent >= 100 ? "percent-badge complete" : "percent-badge";
        badge.textContent = `${percentText}%`;

        itemTop.appendChild(title);
        itemTop.appendChild(badge);

        const meta = document.createElement("p");
        meta.className = "item-meta";
        meta.textContent = `${item.current} von ${item.total}`;

        const barContainer = document.createElement("div");
        barContainer.className = "progress-bar-container";

        const bar = document.createElement("div");
        bar.className = "progress-bar";
        bar.style.width = `${percent}%`;

        barContainer.appendChild(bar);
        li.appendChild(itemTop);
        li.appendChild(meta);
        li.appendChild(barContainer);

        progressList.appendChild(li);
    });

    const countText = visibleItems.length === 1 ? "1 Eintrag" : `${visibleItems.length} Einträge`;
    listCount.textContent = countText;
    emptyState.style.display = visibleItems.length === 0 ? "block" : "none";
}

addBtn.addEventListener("click", () => {
    const topic = topicInput.value.trim();
    const current = Number(currentInput.value);
    const total = Number(totalInput.value);

    if (topic && Number.isFinite(current) && Number.isFinite(total) && total > 0 && current >= 0 && current <= total) {
        const existingIndex = progressData.findIndex(item => item.topic.toLowerCase() === topic.toLowerCase());

        if (existingIndex >= 0) {
            const [existing] = progressData.splice(existingIndex, 1);
            existing.current = current;
            existing.total = total;
            existing.updatedAt = new Date().toISOString();
            progressData.push(existing);
        } else {
            progressData.push({
                topic,
                current,
                total,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        }

        saveProgressData();
        updateList();
        topicInput.value = "";
        currentInput.value = "";
        totalInput.value = "";
        topicInput.focus();
    } else {
        alert("Bitte Thema, aktuellen Stand und Gesamt korrekt eingeben. Aktuell darf nicht größer als Gesamt sein.");
    }
});

[topicInput, currentInput, totalInput].forEach(input => {
    input.addEventListener("keydown", event => {
        if (event.key === "Enter") addBtn.click();
    });
});

exportBtn.addEventListener("click", () => {
    const header = "Thema,Aktuell,Gesamt,Prozent\n";
    const rows = progressData.map(item => {
        const percent = calculatePercent(item).toFixed(1);
        return [item.topic, item.current, item.total, percent]
            .map(value => `"${String(value).replaceAll('"', '""')}"`)
            .join(",");
    });

    downloadFile(header + rows.join("\n"), "fortschritt.csv", "text/csv;charset=utf-8");
});

backupExportBtn.addEventListener("click", () => {
    const backup = {
        app: "fortschrittsanzeige",
        version: 2,
        exportedAt: new Date().toISOString(),
        progressData
    };

    const date = new Date().toISOString().slice(0, 10);
    downloadFile(JSON.stringify(backup, null, 2), `fortschrittsanzeige-backup-${date}.json`, "application/json");
});

backupImportInput.addEventListener("change", event => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
        try {
            const imported = JSON.parse(reader.result);
            const importedData = Array.isArray(imported) ? imported : imported.progressData;

            if (!Array.isArray(importedData)) {
                throw new Error("Ungültiges Backup");
            }

            const cleanedData = importedData
                .filter(item => item && item.topic && Number(item.total) > 0)
                .map(item => ({
                    topic: String(item.topic).trim(),
                    current: Math.max(0, Math.min(Number(item.current) || 0, Number(item.total))),
                    total: Number(item.total),
                    createdAt: item.createdAt || new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                }));

            if (cleanedData.length === 0) {
                throw new Error("Backup enthält keine gültigen Einträge");
            }

            const shouldReplace = confirm("Backup importieren? OK = aktuelle Liste ersetzen, Abbrechen = Backup zur aktuellen Liste hinzufügen.");
            progressData = shouldReplace ? cleanedData : mergeProgressData(progressData, cleanedData);
            saveProgressData();
            updateList();
            alert("Backup wurde importiert.");
        } catch (error) {
            alert("Backup konnte nicht importiert werden. Bitte prüfe die Datei.");
        } finally {
            backupImportInput.value = "";
        }
    };
    reader.readAsText(file);
});

hideCompleteToggle.addEventListener("change", () => {
    localStorage.setItem(FILTER_KEY, String(hideCompleteToggle.checked));
    updateList();
});

function mergeProgressData(existingData, importedData) {
    const merged = [...existingData];

    importedData.forEach(importedItem => {
        const existingIndex = merged.findIndex(item => item.topic.toLowerCase() === importedItem.topic.toLowerCase());
        if (existingIndex >= 0) {
            merged[existingIndex] = importedItem;
        } else {
            merged.push(importedItem);
        }
    });

    return merged;
}

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

updateList();

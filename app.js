const topicInput = document.getElementById("topicInput");
const currentInput = document.getElementById("currentInput");
const totalInput = document.getElementById("totalInput");
const addBtn = document.getElementById("addBtn");
const progressList = document.getElementById("progressList");
const exportBtn = document.getElementById("exportBtn");

// Liste laden oder erstellen
let progressData = JSON.parse(localStorage.getItem("progressData")) || [];

// Fortschrittsliste aktualisieren (neueste Einträge oben)
function updateList() {
    progressList.innerHTML = "";
    [...progressData].reverse().forEach((item) => {
        const li = document.createElement("li");
        const percent = ((item.current / item.total) * 100).toFixed(1);
        li.textContent = `${item.topic}: ${item.current} von ${item.total} (${percent}%)`;

        const barContainer = document.createElement("div");
        barContainer.classList.add("progress-bar-container");

        const bar = document.createElement("div");
        bar.classList.add("progress-bar");
        bar.style.width = percent + "%";

        barContainer.appendChild(bar);
        li.appendChild(barContainer);

        progressList.appendChild(li);
    });
}

// Hinzufügen oder Aktualisieren eines Eintrags
addBtn.addEventListener("click", () => {
    const topic = topicInput.value.trim();
    const current = parseInt(currentInput.value);
    const total = parseInt(totalInput.value);

    if(topic && !isNaN(current) && !isNaN(total) && total > 0 && current >= 0 && current <= total){
        // Prüfen, ob das Thema schon existiert
        const existingIndex = progressData.findIndex(item => item.topic.toLowerCase() === topic.toLowerCase());
        if(existingIndex >= 0){
            // Entfernen aus alter Position
            const [existing] = progressData.splice(existingIndex, 1);
            // Aktualisieren
            existing.current = current;
            existing.total = total;
            // Ganz ans Ende verschieben (neueste)
            progressData.push(existing);
        } else {
            // Neu hinzufügen
            progressData.push({topic, current, total});
        }

        localStorage.setItem("progressData", JSON.stringify(progressData));
        updateList();
        topicInput.value = "";
        currentInput.value = "";
        totalInput.value = "";
    } else {
        alert("Bitte Thema, aktuellen Stand und Gesamt korrekt eingeben!");
    }
});

// Exportieren als CSV
exportBtn.addEventListener("click", () => {
    let csvContent = "Thema,Aktuell,Gesamt\n";
    csvContent += progressData.map(item => `${item.topic},${item.current},${item.total}`).join("\n");
    const blob = new Blob([csvContent], {type: "text/csv"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "fortschritt.csv";
    a.click();
    URL.revokeObjectURL(url);
});

// Initial
updateList();

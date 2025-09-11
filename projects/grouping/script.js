let groupedData = [];

function processFile() {
    const file = document.getElementById('fileInput').files[0];
    const reader = new FileReader();
    const groupCount = parseInt(document.getElementById('groupCount').value);

    if (!file || isNaN(groupCount) || groupCount < 1) {
        alert("Please select a file and enter a valid number of groups.");
        return;
    }

    const fileName = file.name.toLowerCase();
    if (fileName.endsWith(".csv")) {
        reader.onload = (e) => {
            const data = Papa.parse(e.target.result, { header: true }).data;
            generateGroups(data, groupCount);
        };
        reader.readAsText(file);
    } else if (fileName.endsWith(".xls") || fileName.endsWith(".xlsx")) {
        reader.onload = (e) => {
            const workbook = XLSX.read(e.target.result, { type: "binary" });
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            const data = XLSX.utils.sheet_to_json(sheet);
            generateGroups(data, groupCount);
        };
        reader.readAsBinaryString(file);
    } else {
        alert("Unsupported file type.");
    }
}

function generateGroups(data, groupCount) {
    const NAME_COLUMNS = ['Full name'];
    const NATIONALITY_COLUMN = 'Nationality';

    // extra columns we want to preserve if available
    const EXTRA_COLUMNS = [
        "Phone number (with country code prefix)",
        "Gender",
        "Your faculty",
        "Email"
    ];

    const entries = data.map(row => {
        const person = {
            name: NAME_COLUMNS.map(col => row[col]).filter(Boolean).join(' '),
            nationality: row[NATIONALITY_COLUMN] || 'Unknown'
        };

        // attach extra fields if present
        EXTRA_COLUMNS.forEach(col => {
            person[col] = row[col] || "";
        });

        return person;
    }).filter(e => e.name && e.nationality);

    entries.sort(() => 0.5 - Math.random());

    const byNationality = {};
    for (const e of entries) {
        if (!byNationality[e.nationality]) byNationality[e.nationality] = [];
        byNationality[e.nationality].push(e);
    }

    let groups = Array.from({ length: groupCount }, () => []);
    let index = 0;

    while (Object.keys(byNationality).length > 0) {
        for (let nationality in byNationality) {
            const person = byNationality[nationality].shift();
            if (person) {
                groups[index % groupCount].push(person);
                index++;
            }
        }
        for (let nat in byNationality) {
            if (byNationality[nat].length === 0) delete byNationality[nat];
        }
    }

    groupedData = groups;
    displayGroups(groups);
}

function displayGroups(groups) {
    const output = document.getElementById("output");
    output.innerHTML = "";

    const EXTRA_COLUMNS = [
        "Phone number (with country code prefix)",
        "Gender",
        "Your faculty",
        "Email"
    ];

    groups.forEach((group, i) => {
        const div = document.createElement("div");
        div.className = "group";

        let html = `<strong>Group ${i + 1}</strong>`;
        html += `<table border="1" cellspacing="0" cellpadding="5" style="border-collapse: collapse; width: 100%; margin-top: 5px;">`;

        // table header
        html += `<thead><tr>`;
        html += `<th>Name</th><th>Nationality</th>`;
        EXTRA_COLUMNS.forEach(col => {
            html += `<th>${col}</th>`;
        });
        html += `</tr></thead>`;

        // table body
        html += `<tbody>`;
        group.forEach(p => {
            html += `<tr>`;
            html += `<td>${p.name}</td>`;
            html += `<td>${p.nationality}</td>`;
            EXTRA_COLUMNS.forEach(col => {
                html += `<td>${p[col] || ""}</td>`;
            });
            html += `</tr>`;
        });
        html += `</tbody></table>`;

        div.innerHTML = html;
        output.appendChild(div);
    });
}


function downloadCSV() {
    if (!groupedData.length) return alert("Generate groups first.");

    const EXTRA_COLUMNS = [
        "Phone number (with country code prefix)",
        "Gender",
        "Your faculty",
        "Email"
    ];

    const headers = ["Name", "Nationality", "Group", ...EXTRA_COLUMNS];
    const rows = [headers];

    groupedData.forEach((group, i) => {
        group.forEach(p => {
            rows.push([
                p.name,
                p.nationality,
                `Group ${i + 1}`,
                ...EXTRA_COLUMNS.map(col => p[col] || "")
            ]);
        });
    });

    const csv = Papa.unparse(rows);

    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csv], { type: "text/csv;charset=utf-8;" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "group_division.csv";
    link.click();
}

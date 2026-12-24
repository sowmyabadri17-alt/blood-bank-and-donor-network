
// Blood Bank & Donor Network

const bloodGroups = [
    "A+", "A-", "B+", "B-",
    "AB+", "AB-", "O+", "O-"
];

// Sample blood bank stock
const bloodStock = {
    "A+": 12,
    "A-": 5,
    "B+": 10,
    "B-": 4,
    "AB+": 8,
    "AB-": 3,
    "O+": 15,
    "O-": 6
};

// Load saved data
let donors = JSON.parse(localStorage.getItem("donors")) || [];
let requests = JSON.parse(localStorage.getItem("requests")) || [];

function saveData() {
    localStorage.setItem("donors", JSON.stringify(donors));
    localStorage.setItem("requests", JSON.stringify(requests));
}

// Calculate donor eligibility
function checkEligibility(lastDonation) {
    const lastDate = new Date(lastDonation + "T00:00:00");
    const today = new Date();

    if (isNaN(lastDate.getTime()) || lastDate > today) {
        return {
            eligible: false,
            daysLeft: null
        };
    }

    const days = Math.floor(
        (new Date(today.getFullYear(), today.getMonth(), today.getDate())
        - lastDate) / (1000 * 60 * 60 * 24)
    );

    return {
        eligible: days >= 90,
        daysLeft: Math.max(0, 90 - days)
    };
}

// Display blood stock
function displayStock() {
    const container = document.getElementById("stockContainer");

    container.innerHTML = "";

    bloodGroups.forEach(group => {
        container.innerHTML += `
            <div class="blood-card">
                <h3>${group}</h3>
                <p>Available Units</p>
                <h2>${bloodStock[group]}</h2>
            </div>
        `;
    });
}

// Update dashboard
function updateDashboard() {
    document.getElementById("totalDonors").textContent =
        donors.length;

    document.getElementById("totalUnits").textContent =
        Object.values(bloodStock).reduce((a, b) => a + b, 0);

    document.getElementById("totalRequests").textContent =
        requests.filter(r => r.status === "Active").length;
}

// Register donor
document.getElementById("donorForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const name = document.getElementById("donorName").value.trim();
    const age = Number(document.getElementById("donorAge").value);
    const phone = document.getElementById("donorPhone").value.trim();
    const email = document.getElementById("donorEmail").value.trim();
    const blood = document.getElementById("donorBlood").value;
    const city = document.getElementById("donorCity").value.trim();
    const lastDonation = document.getElementById("lastDonation").value;

    if (age < 18 || age > 120) {
        alert("Please enter a valid age (at least 18).");
        return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
        alert("Enter a valid 10-digit mobile number.");
        return;
    }

    if (new Date(lastDonation + "T00:00:00") > new Date()) {
        alert("Last donation date cannot be in the future.");
        return;
    }

    const donor = {
        id: Date.now(),
        name,
        age,
        phone,
        email,
        blood,
        city,
        lastDonation
    };

    donors.push(donor);
    saveData();

    const eligibility = checkEligibility(lastDonation);

    document.getElementById("donorMessage").textContent =
        eligibility.eligible
        ? "Registration successful! You meet the 90-day demo rule."
        : "Registration successful! You are not yet eligible under the 90-day demo rule.";

    this.reset();
    updateDashboard();
});

// Emergency blood request
document.getElementById("requestForm")
.addEventListener("submit", function(event) {

    event.preventDefault();

    const patient = document.getElementById("patientName").value.trim();
    const blood = document.getElementById("requestBlood").value;
    const units = Number(document.getElementById("units").value);
    const hospital = document.getElementById("hospital").value.trim();
    const city = document.getElementById("requestCity").value.trim();
    const contact = document.getElementById("contact").value.trim();

    if (!/^[0-9]{10}$/.test(contact)) {
        alert("Enter a valid 10-digit contact number.");
        return;
    }

    const request = {
        id: Date.now(),
        patient,
        blood,
        units,
        hospital,
        city,
        contact,
        status: "Active",
        responses: []
    };

    requests.unshift(request);
    saveData();

    document.getElementById("requestMessage").textContent =
        "Emergency request created successfully! Matching donors have been notified in this demo.";

    this.reset();

    displayRequests();
    updateDashboard();

});

// Display requests and matching donors
function displayRequests() {
    const container = document.getElementById("requestContainer");

    container.innerHTML = "";

    if (requests.length === 0) {
        container.textContent = "No emergency requests yet.";
        return;
    }

    requests.forEach(request => {

        const matchingDonors = donors.filter(donor => {
            const eligible = checkEligibility(donor.lastDonation).eligible;

            return donor.blood === request.blood &&
                donor.city.trim().toLowerCase() ===
                request.city.trim().toLowerCase() &&
                eligible;
        });

        const card = document.createElement("div");
        card.className = "request-card";

        const heading = document.createElement("h3");
        heading.textContent = "🩸 " + request.blood + " Emergency Request";

        const details = document.createElement("p");
        details.textContent =
            `Patient: ${request.patient} | Units: ${request.units} | Hospital: ${request.hospital} | Location: ${request.city} | Status: ${request.status}`;

        const donorHeading = document.createElement("h4");
        donorHeading.textContent =
            `Eligible matching donors (${matchingDonors.length})`;

        card.append(heading, details, donorHeading);

        if (matchingDonors.length === 0) {
            const noDonors = document.createElement("p");
            noDonors.textContent = "No eligible matching donors found.";
            card.appendChild(noDonors);
        }

        matchingDonors.forEach(donor => {

            const donorBox = document.createElement("p");
            donorBox.textContent =
                `${donor.name} - ${donor.phone}`;

            const response = request.responses.find(
                r => r.donorId === donor.id
            );

            if (response) {
                const status = document.createElement("strong");
                status.textContent = " | " + response.status;
                donorBox.appendChild(status);
            } else if (request.status === "Active") {

                const comingButton = document.createElement("button");
                comingButton.textContent = "I am coming";

                comingButton.addEventListener("click", () => {
                    respondToRequest(request.id, donor.id, "I am coming");
                });

                const unavailableButton = document.createElement("button");
                unavailableButton.textContent = "Not available";
                unavailableButton.className = "secondary";

                unavailableButton.addEventListener("click", () => {
                    respondToRequest(request.id, donor.id, "Not available");
                });

                const actions = document.createElement("div");
                actions.append(comingButton, unavailableButton);

                card.append(donorBox, actions);
            }

            if (response) {
                card.appendChild(donorBox);
            }
        });

        const responseHeading = document.createElement("h4");
        responseHeading.textContent = "Donor Responses";
        card.appendChild(responseHeading);

        if (request.responses.length === 0) {
            const empty = document.createElement("p");
            empty.textContent = "Waiting for donor responses...";
            card.appendChild(empty);
        } else {
            request.responses.forEach(response => {
                const line = document.createElement("p");
                line.textContent =
                    `${response.donorName}: ${response.status}`;
                card.appendChild(line);
            });
        }

        container.appendChild(card);
    });
}

// Donor response
function respondToRequest(requestId, donorId, status) {

    const request = requests.find(r => r.id === requestId);
    const donor = donors.find(d => d.id === donorId);

    if (!request || !donor || request.status !== "Active") return;

    if (!checkEligibility(donor.lastDonation).eligible) {
        alert("You are not eligible under the 90-day demo rule.");
        return;
    }

    const existing = request.responses.find(
        r => r.donorId === donorId
    );

    if (existing) {
        existing.status = status;
    } else {
        request.responses.push({
            donorId: donor.id,
            donorName: donor.name,
            status
        });
    }

    saveData();
    displayRequests();

    alert("Your response has been recorded!");
}

// Initial page loading
displayStock();
displayRequests();
updateDashboard();

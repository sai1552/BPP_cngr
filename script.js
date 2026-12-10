
document.addEventListener("DOMContentLoaded", function () {

    const STORAGE_KEY = "railway_07180_food_management";

    const rows = Array.from(
        document.querySelectorAll("#passengers tr")
    );

    const searchInput = document.getElementById("searchInput");

    const filterButtons =
        document.querySelectorAll(".filter-btn");

    const foodFilterButtons =
        document.querySelectorAll(".food-filter-btn");

    const themeToggle =
        document.getElementById("themeToggle");

    const saveStatus =
        document.getElementById("saveStatus");

    let currentFilter = "all";
    let currentFoodFilter = "all";

    let foodData = {};

    /* =====================================
       LOAD SAVED FOOD DATA
    ===================================== */

    try {

        const savedData = JSON.parse(
            localStorage.getItem(STORAGE_KEY) || "{}"
        );

        if (
            savedData &&
            typeof savedData === "object" &&
            !Array.isArray(savedData)
        ) {
            foodData = savedData;
        }

    } catch (error) {

        console.error("Unable to load saved data:", error);

        saveStatus.textContent =
            "Unable to load saved food information";

        saveStatus.classList.add("save-error");
    }

    /* =====================================
       TICKET STATISTICS
    ===================================== */

    const counts = {
        total: rows.length,
        confirmed: 0,
        tatkal: 0,
        waiting: 0,
        cancelled: 0,
        rac: 0,
        unknown: 0
    };

    function getStatus(value) {

        const status = value.trim().toUpperCase();

        if (status.includes("CANCEL")) {
            return "cancelled";
        }

        if (
            status.includes("WL") ||
            status.includes("WAITING")
        ) {
            return "waiting";
        }

        if (status.includes("RAC")) {
            return "rac";
        }

        if (status.includes("TATKAL")) {
            return "tatkal";
        }

        if (
            status.includes("CONFIRMED") ||
            status.includes("CNF") ||
            /^[A-Z]+\d+\/\d+/.test(status)
        ) {
            return "confirmed";
        }

        return "unknown";
    }

    function setText(id, value) {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = value;
        }
    }

    function formatAmount(amount) {

        return amount.toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        });
    }

    function validAmount(value) {

        const amount = Number(value);

        return Number.isFinite(amount)
            ? Math.max(0, amount)
            : 0;
    }

    /* =====================================
       FOOD STATISTICS
    ===================================== */

    function updateFoodStatistics() {

        let required = 0;
        let notRequired = 0;
        let totalAmount = 0;
        let received = 0;
        let pending = 0;

        rows.forEach(function (row) {

            const data = foodData[row.dataset.foodId];

            if (!data || !data.required) {

                notRequired++;

                return;
            }

            required++;

            const amount = validAmount(data.amount);

            totalAmount += amount;

            if (data.received) {

                received += amount;

            } else {

                pending += amount;
            }
        });

        setText("foodRequiredCount", required);

        setText("foodNotRequiredCount", notRequired);

        setText(
            "totalFoodAmount",
            formatAmount(totalAmount)
        );

        setText(
            "foodReceivedAmount",
            formatAmount(received)
        );

        setText(
            "foodPendingAmount",
            formatAmount(pending)
        );
    }

    /* =====================================
       AUTO SAVE FOOD DATA
    ===================================== */

    function saveFoodData() {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(foodData)
            );

            saveStatus.classList.remove("save-error");

            saveStatus.textContent =
                "✓ Auto saved locally at " +
                new Date().toLocaleTimeString("en-IN");

        } catch (error) {

            console.error("Unable to save food data:", error);

            saveStatus.classList.add("save-error");

            saveStatus.textContent =
                "⚠ Unable to save changes. Do not close the page.";
        }

        updateFoodStatistics();
        filterPassengers();
    }

    /* =====================================
       CREATE PASSENGER FOOD CONTROLS
    ===================================== */

    rows.forEach(function (row) {

        const serialNumber =
            row.cells[0].textContent.trim();

        const passengerName =
            row.cells[1].textContent.trim();

        const originalStatus =
            row.cells[2].textContent.trim();

        const pnrNumber =
            row.cells[4].textContent.trim();

        const status = getStatus(originalStatus);

        row.dataset.status = status;

        counts[status]++;

        /* Ticket Status Badge */

        const badge = document.createElement("span");

        badge.className =
            "status-badge status-" + status;

        badge.textContent = originalStatus;

        row.cells[2].replaceChildren(badge);

        /* Ticket Download */

        const ticketLink = row.querySelector("a");

        if (ticketLink) {

            ticketLink.target = "_blank";

            ticketLink.rel = "noopener noreferrer";
        }

        /* Unique Passenger ID */

        const passengerId =
            serialNumber + "_" + pnrNumber;

        row.dataset.foodId = passengerId;

        /* Default Food Data */

        const saved = foodData[passengerId] || {};

        const data = {
            required: saved.required === true,
            items: typeof saved.items === "string"
                ? saved.items
                : "",
            amount: saved.amount === "" ||
                    saved.amount == null
                ? ""
                : validAmount(saved.amount),
            received: saved.received === true
        };

        if (
            !data.required ||
            validAmount(data.amount) <= 0
        ) {
            data.received = false;
        }

        foodData[passengerId] = data;

        /* =====================================
           FOOD REQUIRED CHECKBOX
        ===================================== */

        const foodCell = document.createElement("td");

        foodCell.className = "food-cell";

        const foodCheckbox =
            document.createElement("input");

        foodCheckbox.type = "checkbox";

        foodCheckbox.className = "food-checkbox";

        foodCheckbox.checked = data.required;

        foodCheckbox.setAttribute(
            "aria-label",
            "Food required for " + passengerName
        );

        foodCell.appendChild(foodCheckbox);

        row.appendChild(foodCell);

        /* =====================================
           FOOD ITEMS TEXT BOX
        ===================================== */

        const itemCell = document.createElement("td");

        const itemInput =
            document.createElement("input");

        itemInput.type = "text";

        itemInput.className = "food-input";

        itemInput.placeholder = "Idli, Meals, etc.";

        itemInput.value = data.items;

        itemInput.setAttribute(
            "aria-label",
            "Food items for " + passengerName
        );

        itemCell.appendChild(itemInput);

        row.appendChild(itemCell);

        /* =====================================
           FOOD AMOUNT TEXT BOX
        ===================================== */

        const amountCell =
            document.createElement("td");

        const amountInput =
            document.createElement("input");

        amountInput.type = "number";

        amountInput.min = "0";

        amountInput.step = "0.01";

        amountInput.className = "amount-input";

        amountInput.placeholder = "₹ Amount";

        amountInput.value = data.amount;

        amountInput.setAttribute(
            "aria-label",
            "Food amount for " + passengerName
        );

        amountCell.appendChild(amountInput);

        row.appendChild(amountCell);

        /* =====================================
           AMOUNT RECEIVED CHECKBOX
        ===================================== */

        const paymentCell =
            document.createElement("td");

        paymentCell.className = "payment-cell";

        const paymentCheckbox =
            document.createElement("input");

        paymentCheckbox.type = "checkbox";

        paymentCheckbox.className =
            "payment-checkbox";

        paymentCheckbox.checked = data.received;

        paymentCheckbox.setAttribute(
            "aria-label",
            "Amount received for " + passengerName
        );

        const paymentLabel =
            document.createElement("span");

        paymentLabel.className = "payment-label";

        paymentCell.appendChild(paymentCheckbox);

        paymentCell.appendChild(paymentLabel);

        row.appendChild(paymentCell);

        /* =====================================
           UPDATE FOOD ROW UI
        ===================================== */

        function updateRowUI() {

            itemInput.disabled = !data.required;

            amountInput.disabled = !data.required;

            paymentCheckbox.disabled =
                !data.required ||
                validAmount(data.amount) <= 0;

            paymentCheckbox.checked =
                data.required && data.received;

            row.classList.toggle(
                "food-selected",
                data.required
            );

            row.classList.toggle(
                "food-paid",
                data.required && data.received
            );

            if (!data.required) {

                paymentLabel.textContent =
                    "Not Required";

                paymentLabel.className =
                    "payment-label payment-not-required";

            } else if (data.received) {

                paymentLabel.textContent =
                    "✓ Received";

                paymentLabel.className =
                    "payment-label payment-received";

            } else {

                paymentLabel.textContent =
                    "Pending";

                paymentLabel.className =
                    "payment-label payment-pending";
            }
        }

        /* =====================================
           FOOD REQUIRED CHANGE
        ===================================== */

        foodCheckbox.addEventListener(
            "change",
            function () {

                data.required = this.checked;

                if (!data.required) {

                    data.received = false;
                }

                updateRowUI();

                saveFoodData();
            }
        );

        /* =====================================
           AUTO SAVE FOOD ITEMS
        ===================================== */

        itemInput.addEventListener(
            "input",
            function () {

                data.items = this.value;

                saveFoodData();
            }
        );

        /* =====================================
           AUTO SAVE FOOD AMOUNT
        ===================================== */

        amountInput.addEventListener(
            "input",
            function () {

                const newAmount =
                    this.value === ""
                        ? ""
                        : validAmount(this.value);

                if (data.amount !== newAmount) {

                    data.received = false;
                }

                data.amount = newAmount;

                updateRowUI();

                saveFoodData();
            }
        );

        amountInput.addEventListener(
            "blur",
            function () {

                this.value = data.amount;
            }
        );

        /* =====================================
           AUTO SAVE PAYMENT STATUS
        ===================================== */

        paymentCheckbox.addEventListener(
            "change",
            function () {

                data.received =
                    data.required &&
                    validAmount(data.amount) > 0 &&
                    this.checked;

                updateRowUI();

                saveFoodData();
            }
        );

        /* Restore Saved UI */

        updateRowUI();
    });

    /* =====================================
       DISPLAY TICKET STATISTICS
    ===================================== */

    setText("totalCount", counts.total);

    setText("confirmedCount", counts.confirmed);

    setText("tatkalCount", counts.tatkal);

    setText("waitingCount", counts.waiting);

    setText("cancelledCount", counts.cancelled);

    setText("racCount", counts.rac);

    /* =====================================
       SEARCH AND FILTER PASSENGERS
    ===================================== */

    function filterPassengers() {

        const searchValue = searchInput.value
            .trim()
            .toLowerCase();

        let visibleCount = 0;

        rows.forEach(function (row) {

            const passengerName =
                row.cells[1].textContent.toLowerCase();

            const pnrNumber =
                row.cells[4].textContent.toLowerCase();

            const seatNumber =
                row.cells[2].textContent.toLowerCase();

            const data =
                foodData[row.dataset.foodId] || {};

            const matchesSearch =
                passengerName.includes(searchValue) ||
                pnrNumber.includes(searchValue) ||
                seatNumber.includes(searchValue);

            const matchesTicketFilter =
                currentFilter === "all" ||
                row.dataset.status === currentFilter;

            let matchesFoodFilter = true;

            switch (currentFoodFilter) {

                case "required":

                    matchesFoodFilter =
                        data.required === true;

                    break;

                case "not-required":

                    matchesFoodFilter =
                        !data.required;

                    break;

                case "paid":

                    matchesFoodFilter =
                        data.required &&
                        data.received;

                    break;

                case "pending":

                    matchesFoodFilter =
                        data.required &&
                        !data.received;

                    break;
            }

            const visible =
                matchesSearch &&
                matchesTicketFilter &&
                matchesFoodFilter;

            row.hidden = !visible;

            if (visible) {

                visibleCount++;
            }
        });

        setText(
            "resultCount",
            `Showing ${visibleCount} of ${rows.length} passengers`
        );

        document.getElementById("noResults").hidden =
            visibleCount !== 0;
    }

    /* Search Event */

    searchInput.addEventListener(
        "input",
        filterPassengers
    );

    /* =====================================
       TICKET FILTER BUTTONS
    ===================================== */

    filterButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            filterButtons.forEach(function (btn) {

                btn.classList.remove("active");
            });

            this.classList.add("active");

            currentFilter = this.dataset.filter;

            filterPassengers();
        });
    });

    /* =====================================
       FOOD FILTER BUTTONS
    ===================================== */

    foodFilterButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            foodFilterButtons.forEach(function (btn) {

                btn.classList.remove("active");
            });

            this.classList.add("active");

            currentFoodFilter =
                this.dataset.foodFilter;

            filterPassengers();
        });
    });

    /* =====================================
       DARK AND LIGHT MODE
    ===================================== */

    function updateThemeButton() {

        const isLight =
            document.body.classList.contains("light");

        themeToggle.textContent = isLight
            ? "🌙 Dark Mode"
            : "☀️ Light Mode";
    }

    try {

        const savedTheme =
            localStorage.getItem("railwayTheme");

        if (savedTheme === "light") {

            document.body.classList.add("light");
        }

    } catch (error) {

        console.error("Unable to load theme:", error);
    }

    updateThemeButton();

    themeToggle.addEventListener("click", function () {

        document.body.classList.toggle("light");

        const isLight =
            document.body.classList.contains("light");

        try {

            localStorage.setItem(
                "railwayTheme",
                isLight ? "light" : "dark"
            );

        } catch (error) {

            console.error("Unable to save theme:", error);
        }

        updateThemeButton();
    });

    /* =====================================
       INITIAL LOAD
    ===================================== */

    updateFoodStatistics();

    filterPassengers();
});

(function () {
    "use strict";

    var targetInputs = [
        document.getElementById("target-octet-1"),
        document.getElementById("target-octet-2"),
        document.getElementById("target-octet-3"),
        document.getElementById("target-octet-4")
    ];
    var prefixInput = document.getElementById("target-prefix");
    var tableBody = document.getElementById("quiz-table-body");
    var rows = [];
    var nextButton = document.getElementById("next-problem");
    var showAllButton = document.getElementById("show-all");
    var checkAllButton = document.getElementById("check-all");
    var autoFillCheckbox = document.getElementById("auto-fill");
    var autoCheckCheckbox = document.getElementById("auto-check");
    var error = document.getElementById("quiz-error");
    var answers = {};
    var prefix = 24;
    var enterPhase = 0;
    var rowDefinitions = [
        ["network", "Network"],
        ["firstHost", "First Host"],
        ["lastHost", "Last Host"],
        ["broadcast", "Broadcast"],
        ["nextSubnet", "Next Subnet"]
    ];

    function randomInt(max) {
        return Math.floor(Math.random() * max);
    }

    function parseIPv4(value) {
        var parts = value.trim().split(".");
        if (parts.length !== 4) {
            return null;
        }

        var octets = parts.map(function (part) {
            if (!/^\d{1,3}$/.test(part)) {
                return null;
            }
            var octet = Number(part);
            return octet >= 0 && octet <= 255 ? octet : null;
        });

        if (octets.some(function (octet) { return octet === null; })) {
            return null;
        }

        return (((octets[0] << 24) >>> 0) +
            (octets[1] << 16) +
            (octets[2] << 8) +
            octets[3]) >>> 0;
    }

    function toIPv4(value) {
        return [
            (value >>> 24) & 255,
            (value >>> 16) & 255,
            (value >>> 8) & 255,
            value & 255
        ].join(".");
    }

    function maskFromPrefix(maskLength) {
        if (maskLength === 0) {
            return 0;
        }
        return (0xffffffff << (32 - maskLength)) >>> 0;
    }

    function createOctetInputs(container, label) {
        for (var index = 0; index < 4; index += 1) {
            if (index > 0) {
                var dot = document.createElement("span");
                dot.textContent = ".";
                dot.setAttribute("aria-hidden", "true");
                container.appendChild(dot);
            }

            var input = document.createElement("input");
            input.className = "quiz-octet";
            input.type = "tel";
            input.maxLength = 3;
            input.inputMode = "numeric";
            input.autocomplete = "off";
            input.spellcheck = false;
            input.setAttribute("aria-label", label + " octet " + (index + 1));
            container.appendChild(input);
        }
    }

    function createRows() {
        rowDefinitions.forEach(function (definition) {
            var row = document.createElement("div");
            row.className = "quiz-table-row";
            row.setAttribute("role", "row");
            row.dataset.answer = definition[0];

            var label = document.createElement("span");
            label.className = "quiz-row-label";
            label.textContent = definition[1];

            var inputs = document.createElement("div");
            inputs.className = "quiz-answer-inputs quiz-ip-pill";

            var status = document.createElement("span");
            status.className = "quiz-status";
            status.setAttribute("aria-live", "polite");

            var answer = document.createElement("span");
            answer.className = "quiz-answer";
            answer.setAttribute("aria-live", "polite");

            var show = document.createElement("button");
            show.className = "quiz-row-show";
            show.type = "button";
            show.dataset.row = definition[0];
            show.textContent = "Show";

            row.append(label, inputs, status, answer, show);
            tableBody.appendChild(row);
            rows.push(row);
        });
    }

    function rowInputs(row) {
        return Array.from(row.querySelectorAll(".quiz-answer-inputs .quiz-octet"));
    }

    function answerFor(row) {
        return answers[row.dataset.answer];
    }

    function clearStatus(row) {
        var status = row.querySelector(".quiz-status");
        status.textContent = "";
        status.className = "quiz-status";
        rowInputs(row).forEach(function (input) {
            input.removeAttribute("aria-invalid");
        });
    }

    function calculateAnswers(octets, maskLength) {
        var ip = (((octets[0] << 24) >>> 0) +
            (octets[1] << 16) +
            (octets[2] << 8) +
            octets[3]) >>> 0;
        var mask = maskFromPrefix(maskLength);
        var network = (ip & mask) >>> 0;
        var broadcast = (network | (~mask >>> 0)) >>> 0;
        var blockSize = Math.pow(2, 32 - maskLength);
        var nextSubnet = network + blockSize;

        answers = {
            network: toIPv4(network),
            firstHost: toIPv4(network + 1),
            lastHost: toIPv4(broadcast - 1),
            broadcast: toIPv4(broadcast),
            nextSubnet: nextSubnet < 4294967296 ? toIPv4(nextSubnet) : null
        };
    }

    function applyAutoFill() {
        var fixedOctets = Math.floor(prefix / 8);

        rows.forEach(function (row) {
            rowInputs(row).forEach(function (input, index) {
                var shouldFill = autoFillCheckbox.checked && index < fixedOctets;
                input.disabled = shouldFill;
                var answer = answerFor(row);
                input.value = shouldFill && answer !== null ? answer.split(".")[index] : "";
                input.removeAttribute("aria-invalid");
            });
            clearStatus(row);
        });
        error.textContent = "";
    }

    function loadProblem(octets, maskLength) {
        prefix = maskLength;
        calculateAnswers(octets, prefix);
        targetInputs.forEach(function (input, index) {
            input.value = octets[index];
            input.removeAttribute("aria-invalid");
        });
        prefixInput.value = prefix;
        prefixInput.removeAttribute("aria-invalid");
        rows.forEach(function (row) {
            row.querySelector(".quiz-answer").textContent = "";
            clearStatus(row);
        });
        enterPhase = 0;
        applyAutoFill();
    }

    function newProblem() {
        var classIndex = randomInt(3);
        var octets;
        var maskLength;

        if (classIndex === 0) {
            maskLength = 8 + randomInt(22);
            octets = [1 + randomInt(126), randomInt(256), randomInt(256), randomInt(256)];
        } else if (classIndex === 1) {
            maskLength = 16 + randomInt(14);
            octets = [128 + randomInt(64), randomInt(256), randomInt(256), randomInt(256)];
        } else {
            maskLength = 24 + randomInt(6);
            octets = [192 + randomInt(32), randomInt(256), randomInt(256), randomInt(256)];
        }

        loadProblem(octets, maskLength);
        var firstEditable = rows[0].querySelector(".quiz-answer-inputs .quiz-octet:not(:disabled)");
        if (firstEditable) {
            firstEditable.focus();
        }
    }

    function updateFromTarget() {
        var octets = targetInputs.map(function (input) {
            return Number(input.value);
        });
        var maskLength = Number(prefixInput.value);
        var validOctets = targetInputs.map(function (input) {
            return /^\d{1,3}$/.test(input.value) &&
                Number(input.value) >= 0 &&
                Number(input.value) <= 255;
        });
        var validPrefix = Number.isInteger(maskLength) && maskLength >= 1 && maskLength <= 30;

        targetInputs.forEach(function (input, index) {
            if (validOctets[index]) {
                input.removeAttribute("aria-invalid");
            } else {
                input.setAttribute("aria-invalid", "true");
            }
        });

        if (validPrefix) {
            prefixInput.removeAttribute("aria-invalid");
        } else {
            prefixInput.setAttribute("aria-invalid", "true");
        }

        if (validOctets.some(function (valid) { return !valid; }) || !validPrefix) {
            error.textContent = "Enter four octets from 0 to 255 and a prefix from 1 to 30.";
            return;
        }

        error.textContent = "";
        loadProblem(octets, maskLength);
    }

    function checkRow(row) {
        var inputs = rowInputs(row);
        var parsed = parseIPv4(inputs.map(function (input) {
            return input.value.trim();
        }).join("."));
        var status = row.querySelector(".quiz-status");
        var invalid = parsed === null;

        inputs.forEach(function (input) {
            if (invalid) {
                input.setAttribute("aria-invalid", "true");
            } else {
                input.removeAttribute("aria-invalid");
            }
        });

        if (invalid) {
            status.textContent = "Invalid";
            status.className = "quiz-status quiz-status-invalid";
            return false;
        }

        var expected = answerFor(row);
        var correct = expected !== null && toIPv4(parsed) === expected;
        status.textContent = correct ? "YES" : "NO";
        status.className = correct ?
            "quiz-status quiz-status-correct" :
            "quiz-status quiz-status-incorrect";
        return correct;
    }

    function checkAnswers() {
        var allCorrect = true;
        var invalid = false;

        rows.forEach(function (row) {
            if (!checkRow(row)) {
                allCorrect = false;
            }
            if (row.querySelector('[aria-invalid="true"]')) {
                invalid = true;
            }
        });

        if (invalid) {
            error.textContent = "Enter a valid octet from 0 to 255 in every answer.";
        } else if (allCorrect) {
            error.textContent = "All five answers are correct.";
        } else {
            error.textContent = "Review the incorrect answers.";
        }
        enterPhase = 1;
    }

    function showRowAnswer(row) {
        var answer = answerFor(row);
        row.querySelector(".quiz-answer").textContent = answer === null ? "Out of range" : answer;
    }

    function showAnswers() {
        rows.forEach(showRowAnswer);
        error.textContent = "";
        enterPhase = 2;
    }

    function focusNextOctet(input) {
        var inputs = Array.from(document.querySelectorAll(".quiz-octet:not(:disabled)"));
        var current = inputs.indexOf(input);
        if (current >= 0 && current < inputs.length - 1) {
            inputs[current + 1].focus();
        }
    }

    function handleShortcut(event, input) {
        if (event.key === "." || event.key === "/") {
            event.preventDefault();
            focusNextOctet(input);
        } else if (event.key === "Enter") {
            event.preventDefault();
            if (enterPhase === 0) {
                checkAnswers();
            } else if (enterPhase === 1) {
                showAnswers();
            } else {
                newProblem();
            }
        }
    }

    createRows();

    rows.forEach(function (row) {
        var label = row.querySelector(".quiz-row-label").textContent;
        createOctetInputs(row.querySelector(".quiz-answer-inputs"), label);

        rowInputs(row).forEach(function (input) {
            input.addEventListener("input", function () {
                clearStatus(row);
                error.textContent = "";
                if (autoCheckCheckbox.checked &&
                    rowInputs(row).every(function (item) { return item.value.trim() !== ""; })) {
                    checkRow(row);
                }
            });

            input.addEventListener("keydown", function (event) {
                handleShortcut(event, input);
            });
        });
    });

    targetInputs.concat(prefixInput).forEach(function (input) {
        input.addEventListener("input", updateFromTarget);
        input.addEventListener("keydown", function (event) {
            handleShortcut(event, input);
        });
    });

    document.querySelectorAll(".quiz-row-show").forEach(function (button) {
        button.addEventListener("click", function () {
            var row = rows.find(function (item) {
                return item.dataset.answer === button.dataset.row;
            });
            showRowAnswer(row);
        });
    });

    nextButton.addEventListener("click", newProblem);
    showAllButton.addEventListener("click", showAnswers);
    checkAllButton.addEventListener("click", checkAnswers);
    autoFillCheckbox.addEventListener("change", applyAutoFill);
    newProblem();
})();

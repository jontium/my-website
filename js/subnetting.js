(function () {
    "use strict";

    var form = document.getElementById("subnet-form");
    var ipInput = document.getElementById("ip-address");
    var prefixInput = document.getElementById("prefix-length");
    var hostsInput = document.getElementById("desired-hosts");
    var error = document.getElementById("form-error");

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

    function maskFromPrefix(prefix) {
        if (prefix === 0) {
            return 0;
        }
        return (0xffffffff << (32 - prefix)) >>> 0;
    }

    function usableHosts(prefix) {
        var total = Math.pow(2, 32 - prefix);
        if (prefix <= 30) {
            return total - 2;
        }
        if (prefix === 31) {
            return 2;
        }
        return 1;
    }

    function recommendedPrefix(desired) {
        if (desired <= 1) {
            return 32;
        }
        if (desired <= 2) {
            return 31;
        }
        for (var prefix = 30; prefix >= 0; prefix -= 1) {
            if (usableHosts(prefix) >= desired) {
                return prefix;
            }
        }
        return null;
    }

    function setText(id, value) {
        document.getElementById(id).textContent = value;
    }

    function renderBinary(prefix) {
        var container = document.getElementById("binary-visual");
        container.replaceChildren();

        for (var octet = 0; octet < 4; octet += 1) {
            var group = document.createElement("div");
            group.className = "binary-octet";

            for (var bit = 0; bit < 8; bit += 1) {
                var position = octet * 8 + bit;
                var cell = document.createElement("span");
                cell.className = position < prefix ? "network-bit" : "host-bit";
                cell.textContent = position < prefix ? "1" : "0";
                cell.title = position < prefix ? "Network bit" : "Host bit";
                group.appendChild(cell);
            }

            container.appendChild(group);
        }
    }

    function renderSplit(network, prefix) {
        var container = document.getElementById("split-visual");
        container.replaceChildren();

        if (prefix > 30) {
            setText("split-summary", "This prefix has no room to borrow 2 bits for four subnets.");
            container.innerHTML = '<p class="split-note">Use a prefix of /30 or shorter to split into four subnets.</p>';
            return;
        }

        var splitPrefix = prefix + 2;
        var blockSize = Math.pow(2, 32 - splitPrefix);

        setText("split-summary", "Borrow 2 host bits to create 4 equal /" + splitPrefix + " subnets.");

        for (var index = 0; index < 4; index += 1) {
            var subnet = network + (index * blockSize);
            var card = document.createElement("div");
            card.className = "split-card";
            card.innerHTML =
                '<span class="split-number">Subnet ' + (index + 1) + '</span>' +
                '<strong>' + toIPv4(subnet) + "/" + splitPrefix + "</strong>" +
                '<span>' + blockSize + " addresses</span>";
            container.appendChild(card);
        }
    }

    function render() {
        var ip = parseIPv4(ipInput.value);
        var prefix = Number(prefixInput.value);
        var desired = Number(hostsInput.value);

        if (ip === null) {
            error.textContent = "Enter a valid IPv4 address with four octets from 0 to 255.";
            ipInput.setAttribute("aria-invalid", "true");
            return;
        }
        if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
            error.textContent = "Prefix length must be a whole number from 0 to 32.";
            prefixInput.setAttribute("aria-invalid", "true");
            return;
        }
        if (!Number.isInteger(desired) || desired < 1 || desired > 4294967295) {
            error.textContent = "Desired hosts must be a whole number from 1 to 4294967295.";
            hostsInput.setAttribute("aria-invalid", "true");
            return;
        }

        error.textContent = "";
        [ipInput, prefixInput, hostsInput].forEach(function (input) {
            input.removeAttribute("aria-invalid");
        });

        var mask = maskFromPrefix(prefix);
        var network = (ip & mask) >>> 0;
        var broadcast = (network | (~mask >>> 0)) >>> 0;
        var total = Math.pow(2, 32 - prefix);
        var hosts = usableHosts(prefix);
        var first = prefix <= 30 ? network + 1 : network;
        var last = prefix <= 30 ? broadcast - 1 : broadcast;
        var recommended = recommendedPrefix(desired);
        var recommendationText;
        if (recommended === null) {
            recommendationText = "No IPv4 prefix has enough usable hosts for this request.";
        } else if (recommended === prefix) {
            recommendationText = "This prefix already fits " + desired.toLocaleString() + " requested hosts.";
        } else {
            recommendationText = "For " + desired.toLocaleString() + " hosts, use /" + recommended + " (minimum recommended prefix).";
        }

        setText("cidr-result", toIPv4(network) + "/" + prefix);
        setText("subnet-mask", toIPv4(mask));
        setText("wildcard-mask", toIPv4((~mask) >>> 0));
        setText("network-address", toIPv4(network));
        setText("broadcast-address", toIPv4(broadcast));
        setText("first-host", toIPv4(first));
        setText("last-host", toIPv4(last));
        setText("total-addresses", total.toLocaleString());
        setText("usable-hosts", hosts.toLocaleString());
        setText("host-recommendation", recommendationText);
        setText("binary-summary", prefix + " network bits followed by " + (32 - prefix) + " host bits.");

        var rangeVisual = document.getElementById("range-visual");
        var networkWidth = prefix === 32 ? 100 : (total <= 2 ? 50 : (1 / total) * 100);
        var broadcastWidth = prefix === 32 ? 0 : (total <= 2 ? 50 : (1 / total) * 100);
        var hostWidth = Math.max(0, 100 - networkWidth - broadcastWidth);
        rangeVisual.children[0].style.width = networkWidth + "%";
        rangeVisual.children[1].style.width = hostWidth + "%";
        rangeVisual.children[2].style.width = broadcastWidth + "%";

        if (prefix === 32) {
            setText("range-summary", "A /32 identifies a single host address.");
        } else if (prefix === 31) {
            setText("range-summary", "Point-to-point prefixes reserve no separate network or broadcast address.");
        } else {
            setText("range-summary", "The network address is reserved, followed by " +
                hosts.toLocaleString() + " usable hosts and the broadcast address.");
        }

        renderBinary(prefix);
        renderSplit(network, prefix);
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        render();
    });

    [ipInput, prefixInput, hostsInput].forEach(function (input) {
        input.addEventListener("input", render);
    });

    document.getElementById("reset-button").addEventListener("click", function () {
        ipInput.value = "192.168.10.42";
        prefixInput.value = "24";
        hostsInput.value = "50";
        render();
    });

    var calculatorTab = document.getElementById("calculator-tab");
    var quizTab = document.getElementById("quiz-tab");
    var calculatorPanel = document.getElementById("calculator-panel");
    var results = document.getElementById("results");
    var quizPanel = document.getElementById("quiz-panel");

    function selectTool(tool, updateHash) {
        var showCalculator = tool === "calculator";
        calculatorTab.setAttribute("aria-selected", showCalculator ? "true" : "false");
        quizTab.setAttribute("aria-selected", showCalculator ? "false" : "true");
        calculatorTab.tabIndex = showCalculator ? 0 : -1;
        quizTab.tabIndex = showCalculator ? -1 : 0;
        calculatorPanel.hidden = !showCalculator;
        results.hidden = !showCalculator;
        quizPanel.hidden = showCalculator;

        if (updateHash) {
            history.replaceState(null, "", showCalculator ? "#calculator" : "#quiz");
        }
    }

    calculatorTab.addEventListener("click", function () {
        selectTool("calculator", true);
    });

    quizTab.addEventListener("click", function () {
        selectTool("quiz", true);
    });

    calculatorTab.addEventListener("keydown", function (event) {
        if (event.key === "ArrowRight") {
            event.preventDefault();
            quizTab.focus();
            selectTool("quiz", true);
        }
    });

    quizTab.addEventListener("keydown", function (event) {
        if (event.key === "ArrowLeft") {
            event.preventDefault();
            calculatorTab.focus();
            selectTool("calculator", true);
        }
    });

    window.addEventListener("hashchange", function () {
        selectTool(window.location.hash === "#quiz" ? "quiz" : "calculator", false);
    });

    selectTool(window.location.hash === "#quiz" ? "quiz" : "calculator", false);
    render();
})();

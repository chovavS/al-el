/*
 * Client-side help for the forms.
 *
 * The server validates everything again (see InputValidator and the services):
 * this script only gives fast feedback so a player does not lose a full form
 * because of a duplicated driver.
 */
(function () {
    "use strict";

    function selectedDrivers(selects) {
        return selects
            .map(function (select) { return select.value; })
            .filter(function (value) { return value !== ""; });
    }

    function hasDuplicates(values) {
        return new Set(values).size !== values.length;
    }

    function validatePredictionForm(form) {
        var selects = Array.prototype.slice.call(form.querySelectorAll(".driver-select"));
        var errorBox = document.getElementById("prediction-error");
        var values = selectedDrivers(selects);
        var isDuplicate = hasDuplicates(values);
        var isEmpty = values.length === 0;

        selects.forEach(function (select) {
            select.setCustomValidity(isDuplicate ? "This driver is already chosen." : "");
        });
        if (errorBox) {
            errorBox.hidden = !(isDuplicate || isEmpty);
        }
        return !isDuplicate && !isEmpty;
    }

    document.addEventListener("submit", function (event) {
        var form = event.target;
        if (!(form instanceof HTMLFormElement) || form.dataset.validation !== "prediction") {
            return;
        }
        if (!validatePredictionForm(form)) {
            event.preventDefault();
            form.reportValidity();
        }
    });
})();

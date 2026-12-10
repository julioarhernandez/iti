(function () {
    'use strict';

    function formatPhone(input) {
        var raw = input.value;
        var digits = raw.replace(/\D/g, '');
        var hasPrefix = /^\s*\+1/.test(raw) || (digits.length === 11 && digits.startsWith('1'));
        var beforeCaret = raw.slice(0, input.selectionStart).replace(/\D/g, '').length;
        if (hasPrefix) {
            digits = digits.slice(1);
            beforeCaret--;
        }
        digits = digits.slice(0, 10);
        var formatted = digits ? '+1 (' + digits.slice(0, 3) : '';
        if (digits.length > 3) formatted += ') ' + digits.slice(3, 6);
        if (digits.length > 6) formatted += '-' + digits.slice(6);
        if (input.value !== formatted) {
            input.value = formatted;
            var caret = 4;
            for (var count = 0; caret < formatted.length && count < beforeCaret; caret++) {
                if (/\d/.test(formatted[caret])) count++;
            }
            input.setSelectionRange(caret, caret);
        }
        input.setCustomValidity(digits && digits.length < 10 ? 'Enter all 10 digits of your phone number.' : '');
    }

    document.querySelectorAll('form input[name="phone"]').forEach(function (input) {
        input.addEventListener('beforeinput', function (event) {
            if (event.inputType === 'insertText' && input.selectionStart === input.selectionEnd &&
                /^\+1 \(\d{3}\) \d{3}-\d{4}$/.test(input.value)) event.preventDefault();
        });
        input.addEventListener('input', function () { formatPhone(input); });
        input.addEventListener('blur', function () { formatPhone(input); });
        input.form.addEventListener('submit', function (event) {
            formatPhone(input);
            if (!input.reportValidity()) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
        }, true);
    });
}());

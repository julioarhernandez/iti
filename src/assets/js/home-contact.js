(function () {
    'use strict';

    var admissionForm = document.getElementById('admission-contact-form');
    var form = admissionForm || document.getElementById('home-contact-form');
    if (!form) return;

    var button = form.querySelector('[type="submit"]');
    var status = document.getElementById(admissionForm ? 'admission-contact-status' : 'home-contact-status');
    var pending = false;

    function showStatus(message) {
        status.textContent = message;
        status.hidden = false;
    }

    form.addEventListener('submit', async function (event) {
        event.preventDefault();
        if (pending || !form.reportValidity()) return;

        var data = new FormData(form);
        if (data.get('_honey')) return;

        var name = data.get('name').trim();
        if (!name) {
            showStatus('Please enter your name.');
            return;
        }

        // Keep the existing single name input: first word + remaining name.
        var names = name.split(/\s+/);
        var values = {
            firstname: admissionForm ? name : names.shift(),
            lastname: admissionForm ? data.get('last-name').trim() : names.join(' '),
            email: data.get('email').trim(),
            phone: data.get('phone').trim(),
            message: (data.get('Message') || '').trim()
        };
        if (admissionForm) {
            values.meta_program = form.elements.programs.selectedOptions[0].dataset.hubspot;
        }
        var payload = {
            fields: Object.keys(values).filter(function (key) {
                return values[key] !== '';
            }).map(function (key) {
                return { objectTypeId: '0-1', name: key, value: values[key] };
            }),
            context: {
                pageUri: window.location.origin + window.location.pathname,
                pageName: document.title
            }
        };

        pending = true;
        button.disabled = true;
        button.value = 'Sending...';
        form.setAttribute('aria-busy', 'true');
        showStatus('Sending your message...');
        var controller = new AbortController();
        var timeout = setTimeout(function () { controller.abort(); }, 20000);

        try {
            var response = await fetch(form.action, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });
            if (!response.ok) {
                showStatus(response.status === 429
                    ? 'Too many requests. Please wait a moment and try again.'
                    : 'Your message could not be sent. Please check your details and try again, or email mirialis.barrios@iti.edu.');
                return;
            }
            form.reset();
            if (admissionForm) {
                var redirect = function () { window.location.replace('/thank-you/'); };
                if (typeof window.gtag === 'function') {
                    var fallback = setTimeout(redirect, 2000);
                    window.gtag('event', 'conversion', {
                        send_to: 'AW-974837632/xdevCP3R1c0cEICv69AD',
                        event_callback: function () {
                            clearTimeout(fallback);
                            redirect();
                        },
                        event_timeout: 2000
                    });
                } else {
                    redirect();
                }
            }
            showStatus('Thank you! Your message has been sent. We will be in touch soon.');
        } catch (error) {
            showStatus('We could not confirm your submission. Please check your connection and try again, or email mirialis.barrios@iti.edu.');
        } finally {
            clearTimeout(timeout);
            pending = false;
            button.disabled = false;
            button.value = 'Contact us';
            form.removeAttribute('aria-busy');
        }
    });

    button.disabled = false;
}());

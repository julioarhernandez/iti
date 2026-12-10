const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const script = fs.readFileSync('src/assets/js/home-contact.js', 'utf8');

function setup(fetch, overrides = {}) {
    const values = Object.assign({ name: 'Ana Maria Lopez', email: 'ana@example.com', phone: '+1 (555) 123-4567', Message: 'Course information', _honey: '' }, overrides);
    const button = { disabled: true, value: 'Contact us' };
    const status = { hidden: true };
    const form = {
        action: 'https://api.hsforms.com/submissions/v3/integration/submit/6723647/2dae048c-df86-4f0c-a4d5-f051b5d9bd66',
        querySelector: () => button,
        reportValidity: () => true,
        setAttribute() {}, removeAttribute() {},
        reset() { this.wasReset = true; },
        addEventListener(event, handler) { this.submit = handler; }
    };
    vm.runInNewContext(script, {
        document: { getElementById: id => id === 'home-contact-form' ? form : status, title: 'ITI' },
        window: { location: { origin: 'http://localhost:8080', pathname: '/' } },
        FormData: class { get(key) { return values[key]; } },
        AbortController, setTimeout, clearTimeout, fetch
    });
    return { form, button, status, submit: () => form.submit({ preventDefault() {} }) };
}

(async () => {
    let requests = [];
    const success = setup(async (url, options) => {
        requests.push({ url, payload: JSON.parse(options.body) });
        return { ok: true };
    });
    assert.strictEqual(success.button.disabled, false);
    await success.submit();
    assert.strictEqual(requests.length, 1);
    assert(requests[0].url.endsWith('/6723647/2dae048c-df86-4f0c-a4d5-f051b5d9bd66'));
    assert.deepStrictEqual(Object.fromEntries(requests[0].payload.fields.map(f => [f.name, f.value])), {
        firstname: 'Ana', lastname: 'Maria Lopez', email: 'ana@example.com', phone: '+1 (555) 123-4567', message: 'Course information'
    });
    assert(success.form.wasReset);
    assert(success.status.textContent.includes('Thank you'));

    for (const statusCode of [400, 429, 500]) {
        const failure = setup(async () => ({ ok: false, status: statusCode }));
        await failure.submit();
        assert(!failure.form.wasReset);
        assert.strictEqual(failure.button.disabled, false);
        assert(!failure.status.hidden);
    }
    const offline = setup(async () => { throw new Error('Network error'); });
    await offline.submit();
    assert(!offline.form.wasReset);
    assert(offline.status.textContent.includes('could not confirm'));

    const trapped = setup(() => { throw new Error('Must not submit'); }, { _honey: 'bot' });
    await trapped.submit();
    assert(!trapped.form.wasReset);

    let resolve, count = 0;
    const duplicate = setup(() => { count++; return new Promise(done => { resolve = done; }); });
    const pending = duplicate.submit();
    await duplicate.submit();
    assert.strictEqual(count, 1);
    resolve({ ok: true });
    await pending;
    console.log('Passed: field mapping, success, API errors, network failure, honeypot, duplicate prevention. No live submissions sent.');
})().catch(error => { console.error(error); process.exitCode = 1; });

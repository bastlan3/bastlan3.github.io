'use strict';

/* ---------------------------------------------------------------------------
 * Seal Day
 *
 * One page, one global number of phoques. Pick a count and the matching
 * picture shows up straight away; "Generate a new one" then asks an image
 * generator for a fresh take on it.
 *
 * The count and the generator seed live in a single Firebase Realtime Database
 * node, so everybody looking at the page sees the same phoques at the same
 * time. If the database is unreachable the page keeps working on its own and
 * remembers your choice in localStorage instead.
 * ------------------------------------------------------------------------- */

// A Firebase web config is public by design — it is an address, not a secret.
// What protects the data is database.rules.json, deployed on the project.
const firebaseConfig = {
    apiKey: "AIzaSyCeevx3F38lmkPUBU-tqcNG44O3jbvkoGo",
    authDomain: "sealday-37c48.firebaseapp.com",
    databaseURL: "https://sealday-37c48-default-rtdb.firebaseio.com",
    projectId: "sealday-37c48",
    storageBucket: "sealday-37c48.firebasestorage.app",
    messagingSenderId: "662454805975",
    appId: "1:662454805975:web:65b7f55d1364f9e7f09792",
    measurementId: "G-4506BQFMW8"
};

const STATE_PATH = 'sealday/state';
const LOCAL_KEY = 'sealday:state';
const MAX_COUNT = 99;
const IMAGE_TIMEOUT_MS = 60000;
const WRITE_DEBOUNCE_MS = 400;

const DEFAULT_STATE = { count: 1, seed: null, mode: 'local' };

/* --- seal lore ----------------------------------------------------------- */

const FRENCH_NUMBERS = [
    'zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six',
    'sept', 'huit', 'neuf', 'dix', 'onze', 'douze'
];

function phoques(count) {
    const number = FRENCH_NUMBERS[count] || String(count);
    // zéro takes the singular in French, same as un.
    return count <= 1 ? `${number} phoque` : `${number} phoques`;
}

// The five pictures that ship with the site. Anything above three is kaos.
function localImageFor(count) {
    if (count <= 0) return 'images/cry.jpeg';
    if (count === 1) return 'images/oneseal.jpeg';
    if (count === 2) return 'images/twoseal.jpeg';
    if (count === 3) return 'images/threeseal.jpeg';
    return 'images/kaos.jpeg';
}

function captionFor(count) {
    const head = phoques(count);
    if (count <= 0) return `${capitalise(head)}. Not a single one given.`;
    if (count >= 4) return `${capitalise(head)}. C'est le kaos.`;
    return `${capitalise(head)}.`;
}

function capitalise(text) {
    return text.charAt(0).toUpperCase() + text.slice(1);
}

// What we ask the generator for. Kept close to the mood of the originals:
// bold poster illustrations with the French word printed on them.
function promptFor(count) {
    const style = 'bold retro poster illustration, thick black outlines, flat vibrant colours,'
        + ' high contrast, centered composition';
    const caption = phoques(count).toUpperCase();

    if (count <= 0) {
        return `a single lonely seal alone in a calm sea at sunset, one tear rolling down its cheek,`
            + ` melancholic, cinematic lighting, the words "${caption}" written underneath`;
    }
    if (count === 1) {
        return `one proud seal facing the viewer on a bright orange background, sunburst rays behind it,`
            + ` the words "${caption}" written underneath, ${style}`;
    }
    if (count <= 3) {
        return `${count} cheerful seals side by side at a party, party hats, confetti and bunting,`
            + ` holding a banner reading "${caption}", ${style}`;
    }
    if (count <= 12) {
        return `${count} seals piled on top of each other in joyful chaos, barking and laughing,`
            + ` the word "KAOS" in huge letters across the middle, ${style}`;
    }
    return `an enormous colony of ${count} seals, seals stretching to the horizon, absolute chaos,`
        + ` the word "KAOS" in huge letters across the middle, ${style}`;
}

/* --- the image generator -------------------------------------------------
 * The only provider-specific code in the file. Pollinations needs no API key,
 * which is what makes this work from a plain static page: the same prompt and
 * seed always give back the same picture, so sharing the seed is enough for
 * everyone to see the same seals. Swap this one function to change generator.
 * ----------------------------------------------------------------------- */
function imageUrlFor(prompt, seed) {
    const params = new URLSearchParams({
        width: '768',
        height: '768',
        seed: String(seed),
        nologo: 'true'
    });
    return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${params}`;
}

function randomSeed() {
    return Math.floor(Math.random() * 1000000000);
}

/* --- state --------------------------------------------------------------- */

function clampCount(value) {
    const count = Math.floor(Number(value));
    if (!Number.isFinite(count)) return DEFAULT_STATE.count;
    return Math.min(MAX_COUNT, Math.max(0, count));
}

// Anything that reaches us from the database or from localStorage gets pushed
// through here before it is allowed anywhere near the rest of the page.
function sanitise(raw) {
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_STATE };
    const mode = raw.mode === 'generated' ? 'generated' : 'local';
    const seed = Number.isFinite(Number(raw.seed)) && raw.seed !== null
        ? Math.floor(Number(raw.seed))
        : null;
    return {
        count: clampCount(raw.count),
        seed: mode === 'generated' ? seed : null,
        mode: mode === 'generated' && seed === null ? 'local' : mode
    };
}

function imageForState(state) {
    if (state.mode === 'generated' && state.seed !== null) {
        return imageUrlFor(promptFor(state.count), state.seed);
    }
    return localImageFor(state.count);
}

function readLocalState() {
    try {
        return sanitise(JSON.parse(localStorage.getItem(LOCAL_KEY)));
    } catch (error) {
        return { ...DEFAULT_STATE };
    }
}

function writeLocalState(state) {
    try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
    } catch (error) {
        /* private browsing, full quota — not worth bothering anyone about */
    }
}

/* --- the page ------------------------------------------------------------ */

document.addEventListener('DOMContentLoaded', function () {
    const presetRow = document.getElementById('presetRow');
    const presets = Array.from(presetRow.querySelectorAll('.preset'));
    const customForm = document.getElementById('customForm');
    const customInput = document.getElementById('customCount');
    const sealImage = document.getElementById('sealImage');
    const stageSpinner = document.getElementById('stageSpinner');
    const spinnerLabel = document.getElementById('spinnerLabel');
    const captionEl = document.getElementById('caption');
    const seedNote = document.getElementById('seedNote');
    const generateBtn = document.getElementById('generateBtn');
    const restoreBtn = document.getElementById('restoreBtn');
    const statusLine = document.getElementById('statusLine');
    const syncBadge = document.getElementById('syncBadge');

    let state = { ...DEFAULT_STATE };
    let shownUrl = null;      // what is actually on screen right now
    let request = 0;          // cancels an in-flight load when a newer one starts
    let db = null;            // set once the database is talking to us
    let stateRef = null;
    let writeTimer = null;

    /* --- image loading --- */

    function setSpinner(visible, label) {
        if (label) spinnerLabel.textContent = label;
        stageSpinner.classList.toggle('hidden', !visible);
        generateBtn.disabled = visible;
    }

    function setStatus(message) {
        statusLine.textContent = message || '';
        statusLine.classList.toggle('hidden', !message);
    }

    // Preloads off-screen and only swaps the visible image once it has decoded,
    // so the current picture stays up behind the spinner instead of blanking.
    function displayImage(url, altText, options) {
        const token = ++request;
        const settings = options || {};
        setSpinner(true, settings.label || 'Loading…');

        const probe = new Image();
        let settled = false;

        const timer = setTimeout(function () {
            if (settled) return;
            settled = true;
            probe.src = '';
            handleFailure();
        }, IMAGE_TIMEOUT_MS);

        function handleFailure() {
            clearTimeout(timer);
            if (token !== request) return;
            setSpinner(false);
            if (settings.onError) settings.onError();
        }

        probe.onload = function () {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (token !== request) return;
            swapIn(url, altText, token, settings);
        };

        probe.onerror = function () {
            if (settled) return;
            settled = true;
            handleFailure();
        };

        probe.src = url;
    }

    // Puts the preloaded picture on screen. The spinner comes down on the
    // visible image's own load event rather than on the preload's, so a
    // response the browser refuses to cache still shows a spinner while it is
    // fetched a second time instead of an empty frame.
    function swapIn(url, altText, token, settings) {
        function done() {
            sealImage.onload = null;
            sealImage.onerror = null;
            if (token !== request) return;
            shownUrl = url;
            setSpinner(false);
            if (settings.onLoad) settings.onLoad();
        }

        sealImage.onload = done;
        sealImage.onerror = done;   // the preload already proved the URL works
        sealImage.alt = altText;
        sealImage.src = url;
        if (sealImage.complete) done();
    }

    /* --- rendering --- */

    function render() {
        presets.forEach(function (button) {
            button.classList.toggle('selected', Number(button.dataset.count) === state.count);
            button.setAttribute('aria-pressed', String(Number(button.dataset.count) === state.count));
        });
        if (document.activeElement !== customInput) {
            customInput.value = String(state.count);
        }

        const caption = captionFor(state.count);
        captionEl.textContent = caption;
        restoreBtn.classList.toggle('hidden', state.mode !== 'generated');
        seedNote.textContent = state.mode === 'generated' ? `freshly generated · seed ${state.seed}` : '';

        const url = imageForState(state);
        if (url === shownUrl) return;

        if (state.mode === 'generated') {
            displayImage(url, `Generated image of ${phoques(state.count)}`, {
                label: 'Summoning phoques…',
                onLoad: function () { setStatus(''); },
                onError: function () {
                    setStatus('The generator did not answer — showing the original picture instead.');
                    const fallback = localImageFor(state.count);
                    displayImage(fallback, caption, { label: 'Loading…' });
                }
            });
        } else {
            displayImage(url, caption, {
                label: 'Loading…',
                onLoad: function () { setStatus(''); }
            });
        }
    }

    /* --- writing --- */

    function publish(patch) {
        state = sanitise({ ...state, ...patch });
        render();

        if (writeTimer) clearTimeout(writeTimer);
        const snapshot = { ...state };

        writeTimer = setTimeout(function () {
            writeTimer = null;
            writeLocalState(snapshot);
            if (!stateRef) return;

            stateRef.set({
                count: snapshot.count,
                seed: snapshot.seed,
                mode: snapshot.mode,
                updatedAt: firebase.database.ServerValue.TIMESTAMP
            }).catch(function (error) {
                console.error('Could not save the shared state:', error);
                setStatus('Could not share that with everyone else — it is only on this device.');
            });
        }, WRITE_DEBOUNCE_MS);
    }

    /* --- events --- */

    presets.forEach(function (button) {
        button.addEventListener('click', function () {
            publish({ count: clampCount(button.dataset.count), mode: 'local', seed: null });
        });
    });

    customForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const count = clampCount(customInput.value);
        customInput.value = String(count);
        customInput.blur();
        publish({ count: count, mode: 'local', seed: null });
    });

    generateBtn.addEventListener('click', function () {
        publish({ mode: 'generated', seed: randomSeed() });
    });

    restoreBtn.addEventListener('click', function () {
        publish({ mode: 'local', seed: null });
    });

    /* --- start up --- */

    function setBadge(connected) {
        syncBadge.textContent = connected ? 'shared · live' : 'local only';
        syncBadge.classList.toggle('badge-live', connected);
        syncBadge.title = connected
            ? 'Everyone looking at this page sees the same phoques.'
            : 'No connection to the shared state — your choice stays on this device.';
    }

    state = readLocalState();
    setBadge(false);
    render();

    try {
        firebase.initializeApp(firebaseConfig);
        db = firebase.database();
        stateRef = db.ref(STATE_PATH);

        db.ref('.info/connected').on('value', function (snapshot) {
            setBadge(snapshot.val() === true);
        });

        // Every tab renders from this one listener, so a change made anywhere
        // shows up everywhere. Writes never happen from here — that would turn
        // the echo of our own change into an endless write loop.
        stateRef.on('value', function (snapshot) {
            if (snapshot.val() === null) return;   // nobody has set it yet
            if (writeTimer) return;                 // our own change is still settling
            state = sanitise(snapshot.val());
            writeLocalState(state);
            render();
        }, function (error) {
            console.error('Could not read the shared state:', error);
            stateRef = null;
            setBadge(false);
            setStatus('Running on this device only — the shared seal count is unreachable.');
        });
    } catch (error) {
        console.error('Firebase is unavailable, staying local:', error);
        stateRef = null;
        setBadge(false);
    }
});

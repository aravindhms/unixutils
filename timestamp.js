document.addEventListener('DOMContentLoaded', () => {
    // Inputs
    const tsInput = document.getElementById('ts-input');
    const datetimeInput = document.getElementById('datetime-input');
    const btnNow = document.getElementById('btn-now');

    // Outputs
    const tsLocalOut = document.getElementById('ts-local-out');
    const tsUtcOut = document.getElementById('ts-utc-out');
    const tsIsoOut = document.getElementById('ts-iso-out');
    const dateSecOut = document.getElementById('date-sec-out');
    const dateMsOut = document.getElementById('date-ms-out');

    // Live Ticking Clock
    const liveEpochClock = document.getElementById('live-epoch-clock');
    if (liveEpochClock) {
        liveEpochClock.textContent = Math.floor(Date.now() / 1000);
        setInterval(() => {
            liveEpochClock.textContent = Math.floor(Date.now() / 1000);
        }, 1000);
    }

    // Timezone Outputs
    const tzEstOut = document.getElementById('tz-est-out');
    const tzPstOut = document.getElementById('tz-pst-out');
    const tzGmtOut = document.getElementById('tz-gmt-out');
    const tzJstOut = document.getElementById('tz-jst-out');

    function updateFromTimestamp(val) {
        if (!val) {
            tsLocalOut.textContent = '-';
            tsUtcOut.textContent = '-';
            tsIsoOut.textContent = '-';
            if (tzEstOut) tzEstOut.textContent = '-';
            if (tzPstOut) tzPstOut.textContent = '-';
            if (tzGmtOut) tzGmtOut.textContent = '-';
            if (tzJstOut) tzJstOut.textContent = '-';
            return;
        }

        let ms = parseInt(val, 10);
        
        // Auto-detect if it's seconds or milliseconds
        if (val.length <= 11) {
            ms = ms * 1000;
        }

        const date = new Date(ms);
        if (isNaN(date.getTime())) {
            tsLocalOut.textContent = 'Invalid date';
            tsUtcOut.textContent = '-';
            tsIsoOut.textContent = '-';
            if (tzEstOut) tzEstOut.textContent = '-';
            if (tzPstOut) tzPstOut.textContent = '-';
            if (tzGmtOut) tzGmtOut.textContent = '-';
            if (tzJstOut) tzJstOut.textContent = '-';
            return;
        }

        tsLocalOut.textContent = date.toLocaleString();
        tsUtcOut.textContent = date.toUTCString();
        tsIsoOut.textContent = date.toISOString();

        // Comparative Timezones Formatting
        const tzOptions = {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        };

        try {
            if (tzEstOut) tzEstOut.textContent = new Intl.DateTimeFormat('en-US', { ...tzOptions, timeZone: 'America/New_York' }).format(date);
            if (tzPstOut) tzPstOut.textContent = new Intl.DateTimeFormat('en-US', { ...tzOptions, timeZone: 'America/Los_Angeles' }).format(date);
            if (tzGmtOut) tzGmtOut.textContent = new Intl.DateTimeFormat('en-US', { ...tzOptions, timeZone: 'Europe/London' }).format(date);
            if (tzJstOut) tzJstOut.textContent = new Intl.DateTimeFormat('en-US', { ...tzOptions, timeZone: 'Asia/Tokyo' }).format(date);
        } catch (e) {
            console.error('Timezone format error:', e);
        }
    }

    function updateFromDatetime(val) {
        if (!val) {
            dateSecOut.textContent = '-';
            dateMsOut.textContent = '-';
            return;
        }

        const date = new Date(val);
        const ms = date.getTime();
        
        dateMsOut.textContent = ms;
        dateSecOut.textContent = Math.floor(ms / 1000);
    }

    // Event Listeners
    tsInput.addEventListener('input', (e) => {
        updateFromTimestamp(e.target.value);
    });

    datetimeInput.addEventListener('input', (e) => {
        updateFromDatetime(e.target.value);
    });

    btnNow.addEventListener('click', () => {
        const now = Date.now();
        tsInput.value = Math.floor(now / 1000); // Set as seconds for typical use case
        updateFromTimestamp(tsInput.value);
    });

    // Handle Copy Icons
    const copyIcons = document.querySelectorAll('.copy-icon');
    copyIcons.forEach(icon => {
        icon.addEventListener('click', () => {
            const targetId = icon.getAttribute('data-copy-target');
            const targetEl = document.getElementById(targetId);
            if (targetEl && targetEl.textContent !== '-') {
                navigator.clipboard.writeText(targetEl.textContent).then(() => {
                    const originalIcon = icon.getAttribute('data-lucide');
                    icon.setAttribute('data-lucide', 'check');
                    icon.style.color = 'var(--accent-success)';
                    lucide.createIcons();
                    
                    setTimeout(() => {
                        icon.setAttribute('data-lucide', originalIcon);
                        icon.style.color = '';
                        lucide.createIcons();
                    }, 2000);
                });
            }
        });
    });

    // Initialize with current time for datetime input
    const now = new Date();
    // Format to YYYY-MM-DDThh:mm for datetime-local input
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    datetimeInput.value = now.toISOString().slice(0, 16);
    updateFromDatetime(datetimeInput.value);
});

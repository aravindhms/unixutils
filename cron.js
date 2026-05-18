document.addEventListener('DOMContentLoaded', () => {
    const inputs = {
        min: document.getElementById('cron-min'),
        hour: document.getElementById('cron-hour'),
        dom: document.getElementById('cron-dom'),
        mon: document.getElementById('cron-mon'),
        dow: document.getElementById('cron-dow')
    };

    const output = document.getElementById('cron-output');
    const description = document.getElementById('cron-description');
    const presets = document.querySelectorAll('.badge');

    // Visual Helpers
    const helperMin = document.getElementById('helper-min');
    const helperHour = document.getElementById('helper-hour');
    const helperDow = document.getElementById('helper-dow');

    // Next Execution List
    const nextRunsList = document.getElementById('cron-next-runs-list');

    // Simple Field Matches Helper
    function matchesField(value, cronToken, maxVal) {
        if (cronToken === '*') return true;
        
        // Check list (e.g. 0,12)
        if (cronToken.includes(',')) {
            return cronToken.split(',').some(t => matchesField(value, t, maxVal));
        }
        
        // Check step/interval (e.g. */5)
        if (cronToken.includes('/')) {
            const parts = cronToken.split('/');
            const range = parts[0];
            const step = parseInt(parts[1], 10);
            
            let start = 0;
            let end = maxVal;
            
            if (range !== '*') {
                if (range.includes('-')) {
                    const rangeParts = range.split('-');
                    start = parseInt(rangeParts[0], 10);
                    end = parseInt(rangeParts[1], 10);
                } else {
                    start = parseInt(range, 10);
                }
            }
            
            return value >= start && value <= end && (value - start) % step === 0;
        }
        
        // Check range (e.g. 9-17)
        if (cronToken.includes('-')) {
            const parts = cronToken.split('-');
            const start = parseInt(parts[0], 10);
            const end = parseInt(parts[1], 10);
            return value >= start && value <= end;
        }
        
        // Exact match
        return value === parseInt(cronToken, 10);
    }

    // Dow Matches Helper
    function matchesDow(jsDow, dowToken) {
        if (dowToken === '*') return true;
        if (dowToken.includes(',')) {
            return dowToken.split(',').some(t => matchesDow(jsDow, t));
        }
        if (dowToken.includes('-')) {
            const parts = dowToken.split('-');
            let start = parseInt(parts[0], 10);
            let end = parseInt(parts[1], 10);
            if (start === 7) start = 0;
            if (end === 7) end = 0;
            if (start <= end) {
                return jsDow >= start && jsDow <= end;
            } else {
                return jsDow >= start || jsDow <= end;
            }
        }
        let tokenVal = parseInt(dowToken, 10);
        if (tokenVal === 7) tokenVal = 0;
        return jsDow === tokenVal;
    }

    // Cron solver for next 5 runs
    function updateNextExecutionTimes(expression) {
        if (!nextRunsList) return;
        nextRunsList.innerHTML = '';

        const parts = expression.trim().split(/\s+/);
        if (parts.length !== 5) {
            for (let i = 0; i < 5; i++) {
                const li = document.createElement('li');
                li.textContent = '-';
                nextRunsList.appendChild(li);
            }
            return;
        }

        const [minT, hourT, domT, monT, dowT] = parts;
        const runs = [];
        let current = new Date();
        
        // Align to the start of the next minute
        current.setSeconds(0);
        current.setMilliseconds(0);
        current.setMinutes(current.getMinutes() + 1);

        let iterations = 0;
        // Search limit to prevent page freeze (max ~2 years lookup)
        while (runs.length < 5 && iterations < 150000) {
            iterations++;
            const minVal = current.getMinutes();
            const hourVal = current.getHours();
            const domVal = current.getDate();
            const monVal = current.getMonth() + 1; // 1-12
            const dowVal = current.getDay();       // 0-6

            const minMatch = matchesField(minVal, minT, 59);
            const hourMatch = matchesField(hourVal, hourT, 23);
            const domMatch = matchesField(domVal, domT, 31);
            const monMatch = matchesField(monVal, monT, 12);
            const dowMatch = matchesDow(dowVal, dowT);

            let dateMatch = false;
            const domRestricted = domT !== '*';
            const dowRestricted = dowT !== '*';
            if (domRestricted && dowRestricted) {
                dateMatch = domMatch || dowMatch;
            } else {
                dateMatch = domMatch && dowMatch;
            }

            if (minMatch && hourMatch && dateMatch && monMatch) {
                runs.push(new Date(current));
            }

            // Increment minute
            current.setMinutes(current.getMinutes() + 1);
        }

        if (runs.length === 0) {
            const li = document.createElement('li');
            li.textContent = 'No matching execution times found in near future';
            nextRunsList.appendChild(li);
        } else {
            runs.forEach(date => {
                const li = document.createElement('li');
                li.textContent = date.toLocaleString('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false
                });
                nextRunsList.appendChild(li);
            });
        }
    }

    function updateCron() {
        const expression = `${inputs.min.value} ${inputs.hour.value} ${inputs.dom.value} ${inputs.mon.value} ${inputs.dow.value}`;
        output.textContent = expression;
        
        try {
            if (window.cronstrue) {
                const desc = window.cronstrue.toString(expression, { throwExceptionOnParseError: true });
                description.textContent = desc;
                description.style.color = "var(--text-main)";
            } else {
                description.textContent = "Cron parser loaded.";
            }
        } catch (error) {
            description.textContent = "Invalid cron expression";
            description.style.color = "var(--accent-secondary)";
        }

        // Sync Visual Helpers to current raw inputs if matching precisely
        if (helperMin) helperMin.value = ['*', '0', '*/5', '*/15', '*/30'].includes(inputs.min.value) ? inputs.min.value : '*';
        if (helperHour) helperHour.value = ['*', '0', '12', '*/2', '*/6', '9-17'].includes(inputs.hour.value) ? inputs.hour.value : '*';
        if (helperDow) helperDow.value = ['*', '1-5', '0,6', '0', '1'].includes(inputs.dow.value) ? inputs.dow.value : '*';

        // Update the next execution times
        updateNextExecutionTimes(expression);
    }

    // Attach event listeners to inputs
    Object.values(inputs).forEach(input => {
        input.addEventListener('input', updateCron);
    });

    // Helper Selects listeners
    if (helperMin) {
        helperMin.addEventListener('change', (e) => {
            inputs.min.value = e.target.value;
            updateCron();
        });
    }
    if (helperHour) {
        helperHour.addEventListener('change', (e) => {
            inputs.hour.value = e.target.value;
            updateCron();
        });
    }
    if (helperDow) {
        helperDow.addEventListener('change', (e) => {
            inputs.dow.value = e.target.value;
            updateCron();
        });
    }

    // Preset Badges listeners
    presets.forEach(preset => {
        preset.addEventListener('click', () => {
            const cronStr = preset.getAttribute('data-cron');
            const parts = cronStr.split(' ');
            if (parts.length === 5) {
                inputs.min.value = parts[0];
                inputs.hour.value = parts[1];
                inputs.dom.value = parts[2];
                inputs.mon.value = parts[3];
                inputs.dow.value = parts[4];
                updateCron();
            }
        });
    });

    // Initial update
    updateCron();
});

document.addEventListener('DOMContentLoaded', () => {
    const checkboxes = {
        u: { r: document.getElementById('perm-u-r'), w: document.getElementById('perm-u-w'), x: document.getElementById('perm-u-x') },
        g: { r: document.getElementById('perm-g-r'), w: document.getElementById('perm-g-w'), x: document.getElementById('perm-g-x') },
        o: { r: document.getElementById('perm-o-r'), w: document.getElementById('perm-o-w'), x: document.getElementById('perm-o-x') }
    };

    const octalOutput = document.getElementById('perm-octal-output');
    const symbolicOutput = document.getElementById('perm-symbolic-output');
    const copyBtn = document.getElementById('copy-chmod');

    // Inputs & Compiled Helpers
    const octalInput = document.getElementById('perm-octal-input');
    const symbolicInput = document.getElementById('perm-symbolic-input');
    const compiledCmd = document.getElementById('chmod-compiled-command');

    let isUpdating = false;

    function calculatePermissions() {
        if (isUpdating) return;
        isUpdating = true;

        let uVal = 0, gVal = 0, oVal = 0;
        let uSym = '', gSym = '', oSym = '';

        // Owner (User)
        if (checkboxes.u.r.checked) { uVal += 4; uSym += 'r'; } else { uSym += '-'; }
        if (checkboxes.u.w.checked) { uVal += 2; uSym += 'w'; } else { uSym += '-'; }
        if (checkboxes.u.x.checked) { uVal += 1; uSym += 'x'; } else { uSym += '-'; }

        // Group
        if (checkboxes.g.r.checked) { gVal += 4; gSym += 'r'; } else { gSym += '-'; }
        if (checkboxes.g.w.checked) { gVal += 2; gSym += 'w'; } else { gSym += '-'; }
        if (checkboxes.g.x.checked) { gVal += 1; gSym += 'x'; } else { gSym += '-'; }

        // Public (Other)
        if (checkboxes.o.r.checked) { oVal += 4; oSym += 'r'; } else { oSym += '-'; }
        if (checkboxes.o.w.checked) { oVal += 2; oSym += 'w'; } else { oSym += '-'; }
        if (checkboxes.o.x.checked) { oVal += 1; oSym += 'x'; } else { oSym += '-'; }

        const fileType = '-';
        const octalStr = `0${uVal}${gVal}${oVal}`;
        const symStr = `${fileType}${uSym}${gSym}${oSym}`;

        octalOutput.textContent = octalStr;
        symbolicOutput.textContent = symStr;

        if (octalInput) octalInput.value = `${uVal}${gVal}${oVal}`;
        if (symbolicInput) symbolicInput.value = `${uSym}${gSym}${oSym}`;
        if (compiledCmd) compiledCmd.textContent = `chmod ${octalStr} file.txt`;

        isUpdating = false;
    }

    // Attach checkbox event listeners
    Object.values(checkboxes).forEach(group => {
        Object.values(group).forEach(cb => {
            cb.addEventListener('change', calculatePermissions);
        });
    });

    // Bidirectional Octal Input listener
    if (octalInput) {
        octalInput.addEventListener('input', (e) => {
            if (isUpdating) return;
            let val = e.target.value;
            val = val.replace(/[^0-7]/g, '').slice(0, 3);
            e.target.value = val;

            if (val.length === 3) {
                isUpdating = true;
                const u = parseInt(val[0], 10);
                const g = parseInt(val[1], 10);
                const o = parseInt(val[2], 10);

                checkboxes.u.r.checked = (u & 4) !== 0;
                checkboxes.u.w.checked = (u & 2) !== 0;
                checkboxes.u.x.checked = (u & 1) !== 0;

                checkboxes.g.r.checked = (g & 4) !== 0;
                checkboxes.g.w.checked = (g & 2) !== 0;
                checkboxes.g.x.checked = (g & 1) !== 0;

                checkboxes.o.checked = (o & 4) !== 0; // Wait, o.r.checked, o.w.checked, o.x.checked
                checkboxes.o.r.checked = (o & 4) !== 0;
                checkboxes.o.w.checked = (o & 2) !== 0;
                checkboxes.o.x.checked = (o & 1) !== 0;

                let uSym = '', gSym = '', oSym = '';
                uSym += checkboxes.u.r.checked ? 'r' : '-';
                uSym += checkboxes.u.w.checked ? 'w' : '-';
                uSym += checkboxes.u.x.checked ? 'x' : '-';

                gSym += checkboxes.g.r.checked ? 'r' : '-';
                gSym += checkboxes.g.w.checked ? 'w' : '-';
                gSym += checkboxes.g.x.checked ? 'x' : '-';

                oSym += checkboxes.o.r.checked ? 'r' : '-';
                oSym += checkboxes.o.w.checked ? 'w' : '-';
                oSym += checkboxes.o.x.checked ? 'x' : '-';

                octalOutput.textContent = `0${val}`;
                symbolicOutput.textContent = `-${uSym}${gSym}${oSym}`;
                if (symbolicInput) symbolicInput.value = `${uSym}${gSym}${oSym}`;
                if (compiledCmd) compiledCmd.textContent = `chmod 0${val} file.txt`;

                isUpdating = false;
            }
        });
    }

    // Bidirectional Symbolic Input listener
    if (symbolicInput) {
        symbolicInput.addEventListener('input', (e) => {
            if (isUpdating) return;
            let val = e.target.value.toLowerCase();
            val = val.replace(/[^rwx\-]/g, '').slice(0, 9);
            e.target.value = val;

            if (val.length === 9) {
                isUpdating = true;

                checkboxes.u.r.checked = val[0] === 'r';
                checkboxes.u.w.checked = val[1] === 'w';
                checkboxes.u.x.checked = val[2] === 'x';

                checkboxes.g.r.checked = val[3] === 'r';
                checkboxes.g.w.checked = val[4] === 'w';
                checkboxes.g.x.checked = val[5] === 'x';

                checkboxes.o.r.checked = val[6] === 'r';
                checkboxes.o.w.checked = val[7] === 'w';
                checkboxes.o.x.checked = val[8] === 'x';

                let u = 0, g = 0, o = 0;
                if (checkboxes.u.r.checked) u += 4;
                if (checkboxes.u.w.checked) u += 2;
                if (checkboxes.u.x.checked) u += 1;

                if (checkboxes.g.r.checked) g += 4;
                if (checkboxes.g.w.checked) g += 2;
                if (checkboxes.g.x.checked) g += 1;

                if (checkboxes.o.r.checked) o += 4;
                if (checkboxes.o.w.checked) o += 2;
                if (checkboxes.o.x.checked) o += 1;

                octalOutput.textContent = `0${u}${g}${o}`;
                symbolicOutput.textContent = `-${val}`;
                if (octalInput) octalInput.value = `${u}${g}${o}`;
                if (compiledCmd) compiledCmd.textContent = `chmod 0${u}${g}${o} file.txt`;

                isUpdating = false;
            }
        });
    }

    // Copy to clipboard
    copyBtn.addEventListener('click', () => {
        const chmodStr = `chmod ${octalOutput.textContent} file.txt`;
        navigator.clipboard.writeText(chmodStr).then(() => {
            const originalText = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i data-lucide="check"></i> Copied!';
            lucide.createIcons();
            setTimeout(() => {
                copyBtn.innerHTML = originalText;
                lucide.createIcons();
            }, 2000);
        });
    });

    // Initial calculation
    calculatePermissions();
});

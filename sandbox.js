document.addEventListener('DOMContentLoaded', () => {
    // Load VFS from localStorage or fallback to default
    let fs = null;
    const storedVfs = localStorage.getItem('unix_sandbox_vfs');
    if (storedVfs) {
        try {
            fs = JSON.parse(storedVfs);
        } catch (e) {
            console.error('Failed to parse VFS from localStorage:', e);
        }
    }

    if (!fs) {
        fs = {
            type: 'dir',
            children: {
                'home': {
                    type: 'dir',
                    children: {
                        'user': {
                            type: 'dir',
                            children: {
                                'readme.txt': {
                                    type: 'file',
                                    content: '=== Unix Sandbox v1.0 ===\nWelcome! This is a completely isolated simulated Unix terminal.\nYou can practice command-line basics safely here.\n\nTry running:\n- "ls" to list files\n- "mkdir projects" to make a folder\n- "cowsay hello" for fun\n- "man pwd" to learn about commands'
                                },
                                'notes.txt': {
                                    type: 'file',
                                    content: 'Todo list:\n1. Learn command redirection (e.g. echo "hi" > file.txt)\n2. Practice navigating directories (cd, pwd)\n3. Check sysinfo with uname and hostname'
                                },
                                'secret': {
                                    type: 'dir',
                                    children: {
                                        'flag.txt': {
                                            type: 'file',
                                            content: 'CONGRATULATIONS! You found the hidden directory and read this flag.\nYou are becoming a Linux terminal wizard!'
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        };
    }

    // Helper to serialize VFS and save to localStorage
    function saveVFS() {
        localStorage.setItem('unix_sandbox_vfs', JSON.stringify(fs));
    }

    let currentPath = ['home', 'user']; // Starts in /home/user
    
    let commandHistory = [];
    const storedHistory = localStorage.getItem('unix_sandbox_history');
    if (storedHistory) {
        try {
            commandHistory = JSON.parse(storedHistory);
        } catch (e) {
            console.error('Failed to parse history from localStorage:', e);
        }
    }
    let historyIndex = commandHistory.length;

    // Recursively initialize metadata for VFS
    function initVFSMeta(node, timeOffset = 0) {
        if (!node.mtime) {
            node.mtime = new Date('2026-05-18T10:00:00Z').getTime() - timeOffset;
        }
        if (!node.dateStr) {
            const date = new Date(node.mtime);
            node.dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + 
                           String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
        }
        if (node.type === 'dir' && node.children) {
            let offset = 0;
            for (let name in node.children) {
                initVFSMeta(node.children[name], offset);
                offset += 60000; // 1 minute difference to make sorting visible
            }
        }
    }
    initVFSMeta(fs);

    // DOM Elements
    const terminalOutput = document.getElementById('terminal-output');
    const terminalInput = document.getElementById('terminal-input');
    const terminalPrompt = document.getElementById('terminal-prompt-prefix');
    const terminalTitle = document.getElementById('terminal-title');
    const terminalBody = document.getElementById('terminal-body');
    const terminalContainer = document.getElementById('terminal-container');

    // Click anywhere in terminal body to focus input
    terminalBody.addEventListener('click', () => {
        terminalInput.focus();
    });

    // Helper: Escape HTML
    function escapeHtml(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // Helper: Get directory representation
    function getPathString(pathArr) {
        return '/' + pathArr.join('/');
    }

    function getDisplayPath(pathArr) {
        // Replace /home/user with ~
        const pathStr = getPathString(pathArr);
        if (pathStr === '/home/user') return '~';
        if (pathStr.startsWith('/home/user/')) {
            return '~' + pathStr.substring(10);
        }
        return pathStr;
    }

    // Helper: Update prompts
    function updatePrompts() {
        const displayPath = getDisplayPath(currentPath);
        terminalPrompt.textContent = `user@unix-sandbox:${displayPath}$ `;
        terminalTitle.textContent = `user@unix-sandbox: ${displayPath}`;
    }

    // Helper: Parse path string to node
    // Returns { node, parentNode, name, error }
    function resolvePath(pathStr) {
        let parts = pathStr.split('/').filter(p => p !== '');
        let startNode = fs;
        let workingPath = [];

        // If absolute path
        if (pathStr.startsWith('/')) {
            startNode = fs;
            workingPath = [];
        } else {
            // Relative path
            startNode = fs;
            workingPath = [...currentPath];
            // Get to current path node
            for (let dir of currentPath) {
                startNode = startNode.children[dir];
            }
        }

        // Traverse pathStr parts
        let currentNode = startNode;
        let parentNode = null;
        let targetName = '';

        const traversalParts = pathStr.startsWith('/') ? parts : [...parts];
        
        // Handle "." and ".."
        let resolvedParts = [...workingPath];
        if (!pathStr.startsWith('/')) {
            for (let part of parts) {
                if (part === '.') {
                    continue;
                } else if (part === '..') {
                    if (resolvedParts.length > 0) resolvedParts.pop();
                } else {
                    resolvedParts.push(part);
                }
            }
        } else {
            resolvedParts = [];
            for (let part of parts) {
                if (part === '.') {
                    continue;
                } else if (part === '..') {
                    if (resolvedParts.length > 0) resolvedParts.pop();
                } else {
                    resolvedParts.push(part);
                }
            }
        }

        // Re-traverse from root to verify and collect nodes
        currentNode = fs;
        for (let i = 0; i < resolvedParts.length; i++) {
            const part = resolvedParts[i];
            parentNode = currentNode;
            targetName = part;
            if (!currentNode.children || !currentNode.children[part]) {
                return { node: null, parentNode: null, name: part, error: 'No such file or directory' };
            }
            currentNode = currentNode.children[part];
        }

        // If path resolved to root
        if (resolvedParts.length === 0) {
            return { node: fs, parentNode: null, name: '/', error: null };
        }

        return { node: currentNode, parentNode, name: targetName, error: null };
    }

    // Output writer helper
    function printLine(text, type = 'system-line') {
        const line = document.createElement('div');
        line.className = `terminal-line ${type}`;
        line.innerHTML = text; // Pre-escaped where necessary, or safe markup
        terminalOutput.appendChild(line);
        terminalBody.scrollTop = terminalBody.scrollHeight;
    }

    // Command implementations
    const commands = {
        help: {
            description: 'List all available simulated commands.',
            usage: 'help',
            exec: () => {
                let output = 'Available commands:\n';
                const keys = Object.keys(commands).sort();
                for (let k of keys) {
                    output += `  ${k.padEnd(12)} - ${commands[k].description}\n`;
                }
                return output;
            }
        },
        clear: {
            description: 'Clear the terminal screen.',
            usage: 'clear',
            exec: () => {
                terminalOutput.innerHTML = '';
                return null;
            }
        },
        pwd: {
            description: 'Print current working directory path.',
            usage: 'pwd',
            exec: () => {
                return getPathString(currentPath);
            }
        },
        ls: {
            description: 'List directory contents.',
            usage: 'ls [-latr] [path]',
            exec: (args) => {
                let flags = '';
                let paths = [];
                for (let arg of args) {
                    if (arg.startsWith('-')) {
                        flags += arg.substring(1);
                    } else {
                        paths.push(arg);
                    }
                }
                const hasFlag = (f) => flags.includes(f);

                const target = paths[0] || '.';
                const res = resolvePath(target);
                if (res.error || !res.node) return `ls: cannot access '${target}': ${res.error || 'No such file or directory'}`;
                if (res.node.type !== 'dir') return res.name;

                let files = Object.keys(res.node.children);

                // Filter hidden files unless -a is specified
                if (!hasFlag('a')) {
                    files = files.filter(f => !f.startsWith('.'));
                }

                // Default sort: alphabetical
                files.sort();

                // Sort by time: -t
                if (hasFlag('t')) {
                    files.sort((a, b) => {
                        const timeA = res.node.children[a].mtime || 0;
                        const timeB = res.node.children[b].mtime || 0;
                        return timeB - timeA; // Newest first
                    });
                }

                // Reverse sort: -r
                if (hasFlag('r')) {
                    files.reverse();
                }

                if (files.length === 0) return '';

                if (hasFlag('l')) {
                    return files.map(name => {
                        const child = res.node.children[name];
                        const isDir = child.type === 'dir';
                        const typeChar = isDir ? 'd' : '-';
                        const perms = isDir ? 'rwxr-xr-x' : 'rw-r--r--';
                        const size = isDir ? 4096 : (child.content ? child.content.length : 0);
                        const dateStr = child.dateStr || 'May 18 10:00';
                        
                        const colorClass = isDir ? 'success-line' : '';
                        const nameSpan = colorClass ? `<span class="${colorClass}">${name}</span>` : name;
                        
                        return `${typeChar}${perms}  1 user  group  ${String(size).padStart(5)} ${dateStr} ${nameSpan}`;
                    }).join('\n');
                }

                return files.map(name => {
                    const child = res.node.children[name];
                    if (child.type === 'dir') {
                        return `<span class="success-line">${name}/</span>`;
                    }
                    return name;
                }).join('  ');
            }
        },
        cd: {
            description: 'Change the working directory.',
            usage: 'cd [path]',
            exec: (args) => {
                const target = args[0];
                if (!target || target === '~') {
                    currentPath = ['home', 'user'];
                    updatePrompts();
                    return null;
                }
                const res = resolvePath(target);
                if (res.error || !res.node) return `cd: ${target}: ${res.error || 'Not found'}`;
                if (res.node.type !== 'dir') return `cd: not a directory: ${target}`;

                // Calculate resolved path array
                const newPath = [];
                let curr = fs;
                let parts = target.startsWith('/') ? target.split('/') : [...currentPath, ...target.split('/')];
                parts = parts.filter(p => p !== '' && p !== '.');
                
                // Simple stack resolution for cd
                for (let p of parts) {
                    if (p === '..') {
                        if (newPath.length > 0) newPath.pop();
                    } else {
                        newPath.push(p);
                    }
                }
                currentPath = newPath;
                updatePrompts();
                return null;
            }
        },
        mkdir: {
            description: 'Create a new directory.',
            usage: 'mkdir <dir_name>',
            exec: (args) => {
                const target = args[0];
                if (!target) return 'mkdir: missing operand';
                
                const lastSlash = target.lastIndexOf('/');
                let parentPath = '.';
                let newDirName = target;
                if (lastSlash !== -1) {
                    parentPath = target.substring(0, lastSlash) || '/';
                    newDirName = target.substring(lastSlash + 1);
                }

                const res = resolvePath(parentPath);
                if (res.error || !res.node) return `mkdir: cannot create directory '${target}': Parent directory not found`;
                if (res.node.type !== 'dir') return `mkdir: cannot create directory '${target}': Not a directory`;
                if (res.node.children[newDirName]) return `mkdir: cannot create directory '${target}': File or folder exists`;

                const now = new Date();
                const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + 
                                String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

                res.node.children[newDirName] = {
                    type: 'dir',
                    children: {},
                    mtime: Date.now(),
                    dateStr: dateStr
                };
                return null;
            }
        },
        rmdir: {
            description: 'Remove an empty directory.',
            usage: 'rmdir <dir_name>',
            exec: (args) => {
                const target = args[0];
                if (!target) return 'rmdir: missing operand';

                const res = resolvePath(target);
                if (res.error || !res.node) return `rmdir: failed to remove '${target}': ${res.error || 'Not found'}`;
                if (res.node.type !== 'dir') return `rmdir: failed to remove '${target}': Not a directory`;
                if (Object.keys(res.node.children).length > 0) return `rmdir: failed to remove '${target}': Directory not empty`;

                delete res.parentNode.children[res.name];
                return null;
            }
        },
        touch: {
            description: 'Create an empty file.',
            usage: 'touch <file_name>',
            exec: (args) => {
                const target = args[0];
                if (!target) return 'touch: missing file operand';

                const lastSlash = target.lastIndexOf('/');
                let parentPath = '.';
                let newFileName = target;
                if (lastSlash !== -1) {
                    parentPath = target.substring(0, lastSlash) || '/';
                    newFileName = target.substring(lastSlash + 1);
                }

                const res = resolvePath(parentPath);
                if (res.error || !res.node) return `touch: cannot touch '${target}': Parent directory not found`;
                if (res.node.type !== 'dir') return `touch: cannot touch '${target}': Not a directory`;

                const now = new Date();
                const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + 
                                String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');

                // If file exists, update its modification time
                if (res.node.children[newFileName]) {
                    res.node.children[newFileName].mtime = Date.now();
                    res.node.children[newFileName].dateStr = dateStr;
                    return null;
                }

                res.node.children[newFileName] = {
                    type: 'file',
                    content: '',
                    mtime: Date.now(),
                    dateStr: dateStr
                };
                return null;
            }
        },
        rm: {
            description: 'Remove files or directories (-r).',
            usage: 'rm [-r] <file/dir>',
            exec: (args) => {
                let isRecursive = false;
                let target = args[0];

                if (args[0] === '-r') {
                    isRecursive = true;
                    target = args[1];
                }

                if (!target) return 'rm: missing operand';

                const res = resolvePath(target);
                if (res.error || !res.node) return `rm: cannot remove '${target}': ${res.error || 'Not found'}`;

                if (res.node.type === 'dir' && !isRecursive) {
                    return `rm: cannot remove '${target}': Is a directory (use -r to delete recursively)`;
                }

                delete res.parentNode.children[res.name];
                return null;
            }
        },
        cat: {
            description: 'Concatenate and display file content.',
            usage: 'cat <file_name>',
            exec: (args) => {
                const target = args[0];
                if (!target) return 'cat: missing file operand';

                const res = resolvePath(target);
                if (res.error || !res.node) return `cat: ${target}: ${res.error || 'Not found'}`;
                if (res.node.type !== 'file') return `cat: ${target}: Is a directory`;

                return escapeHtml(res.node.content);
            }
        },
        echo: {
            description: 'Display a line of text.',
            usage: 'echo [text] [> / >> file]',
            exec: (args, rawText) => {
                // If the parseCommand redirected output, we just echo whatever is left
                return escapeHtml(rawText);
            }
        },
        cp: {
            description: 'Copy files and directories (-r).',
            usage: 'cp [-r] <source> <destination>',
            exec: (args) => {
                let isRecursive = false;
                let src = args[0];
                let dest = args[1];

                if (args[0] === '-r') {
                    isRecursive = true;
                    src = args[1];
                    dest = args[2];
                }

                if (!src || !dest) return 'cp: missing file operand';

                const srcRes = resolvePath(src);
                if (srcRes.error || !srcRes.node) return `cp: cannot stat '${src}': ${srcRes.error || 'Not found'}`;
                if (srcRes.node.type === 'dir' && !isRecursive) return `cp: -r not specified; omitting directory '${src}'`;

                const destRes = resolvePath(dest);
                
                // Deep copy helper for directories/files
                function deepCopy(node) {
                    if (node.type === 'file') {
                        return { type: 'file', content: node.content };
                    }
                    const newChildren = {};
                    for (let key in node.children) {
                        newChildren[key] = deepCopy(node.children[key]);
                    }
                    return { type: 'dir', children: newChildren };
                }

                // If destination exists and is a directory, copy source into it
                if (destRes.node && destRes.node.type === 'dir') {
                    destRes.node.children[srcRes.name] = deepCopy(srcRes.node);
                    return null;
                }

                // Otherwise, copy to target name in parent directory
                const lastSlash = dest.lastIndexOf('/');
                let parentPath = '.';
                let newDestName = dest;
                if (lastSlash !== -1) {
                    parentPath = dest.substring(0, lastSlash) || '/';
                    newDestName = dest.substring(lastSlash + 1);
                }

                const parentRes = resolvePath(parentPath);
                if (parentRes.error || !parentRes.node) return `cp: cannot create regular file '${dest}': Parent directory not found`;
                
                parentRes.node.children[newDestName] = deepCopy(srcRes.node);
                return null;
            }
        },
        mv: {
            description: 'Move or rename files and directories.',
            usage: 'mv <source> <destination>',
            exec: (args) => {
                const src = args[0];
                const dest = args[1];

                if (!src || !dest) return 'mv: missing file operand';

                const srcRes = resolvePath(src);
                if (srcRes.error || !srcRes.node) return `mv: cannot stat '${src}': ${srcRes.error || 'Not found'}`;

                const destRes = resolvePath(dest);

                // Move target into destination if destination is a directory
                if (destRes.node && destRes.node.type === 'dir') {
                    destRes.node.children[srcRes.name] = srcRes.node;
                    delete srcRes.parentNode.children[srcRes.name];
                    return null;
                }

                // Otherwise, rename
                const lastSlash = dest.lastIndexOf('/');
                let parentPath = '.';
                let newDestName = dest;
                if (lastSlash !== -1) {
                    parentPath = dest.substring(0, lastSlash) || '/';
                    newDestName = dest.substring(lastSlash + 1);
                }

                const parentRes = resolvePath(parentPath);
                if (parentRes.error || !parentRes.node) return `mv: cannot rename to '${dest}': Parent directory not found`;

                parentRes.node.children[newDestName] = srcRes.node;
                delete srcRes.parentNode.children[srcRes.name];
                return null;
            }
        },
        whoami: {
            description: 'Print the current user name.',
            usage: 'whoami',
            exec: () => 'user'
        },
        hostname: {
            description: 'Print the system hostname.',
            usage: 'hostname',
            exec: () => 'unix-sandbox'
        },
        uname: {
            description: 'Print operating system name and kernel info.',
            usage: 'uname [-a]',
            exec: (args) => {
                if (args[0] === '-a') {
                    return 'SimulatedUnix unix-sandbox 1.0.0-browser-wasm #1 SMP Mon May 18 20:00:00 UTC 2026 x86_64 Javascript WebEngine GNU/Linux';
                }
                return 'SimulatedUnix';
            }
        },
        date: {
            description: 'Display the current date and time.',
            usage: 'date',
            exec: () => new Date().toString()
        },
        history: {
            description: 'Display command history.',
            usage: 'history',
            exec: () => {
                return commandHistory.map((cmd, i) => `  ${String(i + 1).padStart(4)}  ${escapeHtml(cmd)}`).join('\n');
            }
        },
        fortune: {
            description: 'Print a random quote or fortune.',
            usage: 'fortune',
            exec: () => {
                const fortunes = [
                    "You are destined to become a terminal expert.",
                    "An empty terminal contains infinite possibilities.",
                    "Talk is cheap. Show me the code. — Linus Torvalds",
                    "Do not fear command lines, they fear you.",
                    "Simplicity is the soul of efficiency.",
                    "Your VFS has zero fragmentation. A pristine setup!",
                    "You will soon write a shell script that saves you 5 seconds of work after spending 4 hours writing it."
                ];
                return fortunes[Math.floor(Math.random() * fortunes.length)];
            }
        },
        cowsay: {
            description: 'Print a cute cow saying something.',
            usage: 'cowsay <message>',
            exec: (args, rawText, pipedInput) => {
                const msg = pipedInput || rawText || 'Moo!';
                const len = msg.length;
                const dashes = '-'.repeat(len + 2);
                return ` ${dashes}
&lt; ${escapeHtml(msg)} &gt;
 ${dashes}
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||`;
            }
        },
        man: {
            description: 'Display manual page of a command.',
            usage: 'man <command>',
            exec: (args) => {
                const cmdName = args[0];
                if (!cmdName) return 'What manual page do you want?';
                const cmdObj = commands[cmdName];
                if (!cmdObj) return `No manual entry for ${cmdName}`;

                return `MANUAL PAGE FOR: ${cmdName}
=======================================
DESCRIPTION:
  ${cmdObj.description}

USAGE:
  ${cmdObj.usage}

* This is a simulated environment command.`;
            }
        },
        nano: {
            description: 'Simulated visual file text editor.',
            usage: 'nano <file>',
            exec: (args) => {
                const target = args[0];
                if (!target) return 'nano: missing file operand';
                
                const res = resolvePath(target);
                let fileNode = null;
                let fileName = '';
                
                if (res.error || !res.node) {
                    const lastSlash = target.lastIndexOf('/');
                    let parentPath = '.';
                    fileName = target;
                    if (lastSlash !== -1) {
                        parentPath = target.substring(0, lastSlash) || '/';
                        fileName = target.substring(lastSlash + 1);
                    }
                    const parentRes = resolvePath(parentPath);
                    if (parentRes.error || !parentRes.node) return `nano: cannot create file '${target}': Parent directory not found`;
                    
                    const date = new Date();
                    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + 
                                   String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
                    
                    parentRes.node.children[fileName] = {
                        type: 'file',
                        content: '',
                        mtime: Date.now(),
                        dateStr: dateStr
                    };
                    fileNode = parentRes.node.children[fileName];
                } else {
                    if (res.node.type === 'dir') return `nano: '${target}' is a directory`;
                    fileNode = res.node;
                    fileName = res.name;
                }

                const nanoBody = document.getElementById('nano-body');
                const terminalBody = document.getElementById('terminal-body');
                const nanoTextarea = document.getElementById('nano-textarea');
                const nanoFilename = document.getElementById('nano-filename');

                if (nanoBody && terminalBody && nanoTextarea && nanoFilename) {
                    terminalBody.style.display = 'none';
                    nanoBody.style.display = 'flex';
                    nanoFilename.textContent = fileName;
                    nanoTextarea.value = fileNode.content;
                    setTimeout(() => {
                        nanoTextarea.focus();
                    }, 50);
                    
                    window.activeEditingNode = fileNode;
                    window.activeEditingName = fileName;
                }
                return null;
            }
        },
        grep: {
            description: 'Filter lines matching a pattern.',
            usage: 'grep <pattern> [file]',
            exec: (args, rawText, pipedInput) => {
                const pattern = args[0];
                if (!pattern) return 'grep: missing pattern';

                let sourceText = '';
                const file = args[1];

                if (pipedInput) {
                    sourceText = pipedInput;
                } else if (file) {
                    const res = resolvePath(file);
                    if (res.error || !res.node) return `grep: ${file}: ${res.error || 'Not found'}`;
                    if (res.node.type !== 'file') return `grep: ${file}: Is a directory`;
                    sourceText = res.node.content;
                } else {
                    return '';
                }

                const lines = sourceText.split('\n');
                // Case-insensitive regex match
                const regex = new RegExp(pattern, 'i');
                const matched = lines.filter(line => regex.test(line));
                return matched.map(line => escapeHtml(line).replace(new RegExp(escapeHtml(pattern), 'gi'), match => `<span class="highlight-token">${match}</span>`)).join('\n');
            }
        },
        wc: {
            description: 'Word, line, and character count (-l).',
            usage: 'wc [-l] [file]',
            exec: (args, rawText, pipedInput) => {
                let showLinesOnly = false;
                let file = args[0];
                if (args[0] === '-l') {
                    showLinesOnly = true;
                    file = args[1];
                }

                let sourceText = '';
                if (pipedInput) {
                    sourceText = pipedInput;
                } else if (file) {
                    const res = resolvePath(file);
                    if (res.error || !res.node) return `wc: ${file}: ${res.error || 'Not found'}`;
                    if (res.node.type !== 'file') return `wc: ${file}: Is a directory`;
                    sourceText = res.node.content;
                } else {
                    return '';
                }

                const lines = sourceText === '' ? 0 : sourceText.split('\n').length;
                const words = sourceText.trim() === '' ? 0 : sourceText.trim().split(/\s+/).filter(w => w !== '').length;
                const chars = sourceText.length;

                if (showLinesOnly) {
                    return `      ${lines}`;
                }
                return `      ${lines}      ${words}     ${chars}`;
            }
        }
    };

    // Redirection Helper
    function applyRedirection(result, redirectType, redirectTarget) {
        if (!redirectTarget) {
            printLine('bash: syntax error near unexpected token `newline`', 'error-line');
            return;
        }

        const lastSlash = redirectTarget.lastIndexOf('/');
        let parentPath = '.';
        let fileName = redirectTarget;
        if (lastSlash !== -1) {
            parentPath = redirectTarget.substring(0, lastSlash) || '/';
            fileName = redirectTarget.substring(lastSlash + 1);
        }

        const res = resolvePath(parentPath);
        if (res.error || !res.node) {
            printLine(`bash: ${redirectTarget}: Parent directory not found`, 'error-line');
            return;
        }
        if (res.node.type !== 'dir') {
            printLine(`bash: ${redirectTarget}: Not a directory`, 'error-line');
            return;
        }

        const cleanText = result.replace(/<[^>]*>/g, '');

        if (!res.node.children[fileName]) {
            const date = new Date();
            const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + 
                           String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
            res.node.children[fileName] = { type: 'file', content: '', mtime: Date.now(), dateStr: dateStr };
        }

        const fileNode = res.node.children[fileName];
        if (fileNode.type !== 'file') {
            printLine(`bash: ${redirectTarget}: Is a directory`, 'error-line');
            return;
        }

        if (redirectType === '>') {
            fileNode.content = cleanText;
        } else {
            fileNode.content += (fileNode.content ? '\n' : '') + cleanText;
        }
        fileNode.mtime = Date.now();
        const date = new Date();
        fileNode.dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + 
                       String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
    }

    // Redirection Parser & Execution
    function parseAndExecute(inputStr) {
        const rawTrimmed = inputStr.trim();
        if (rawTrimmed === '') return;

        // Add to history
        commandHistory.push(inputStr);
        localStorage.setItem('unix_sandbox_history', JSON.stringify(commandHistory));
        historyIndex = commandHistory.length;

        // Check for pipes first
        if (inputStr.includes('|')) {
            printLine(`user@unix-sandbox:${getDisplayPath(currentPath)}$ ${escapeHtml(inputStr)}`, 'input-line');
            const pipeParts = inputStr.split('|').map(p => p.trim());
            let currentInput = '';
            let failed = false;

            for (let i = 0; i < pipeParts.length; i++) {
                const part = pipeParts[i];
                let redirectMatch = part.match(/(>>|>)(.*)$/);
                let redirectType = null;
                let redirectTarget = null;
                let cmdPart = part;

                if (redirectMatch) {
                    redirectType = redirectMatch[1];
                    redirectTarget = redirectMatch[2].trim();
                    cmdPart = part.substring(0, redirectMatch.index).trim();
                }

                const tokens = cmdPart.split(/\s+/).filter(t => t !== '');
                if (tokens.length === 0) continue;

                const cmdName = tokens[0];
                const cmdArgs = tokens.slice(1);
                const rawArgsText = cmdPart.substring(cmdName.length).trim();

                const cmdObj = commands[cmdName];
                if (!cmdObj) {
                    printLine(`bash: ${escapeHtml(cmdName)}: command not found`, 'error-line');
                    failed = true;
                    break;
                }

                let result = null;
                try {
                    result = cmdObj.exec(cmdArgs, rawArgsText, currentInput);
                } catch (e) {
                    printLine(`bash: execution error: ${escapeHtml(e.message)}`, 'error-line');
                    failed = true;
                    break;
                }

                if (result === null) {
                    currentInput = '';
                    continue;
                }

                if (i < pipeParts.length - 1) {
                    // Pass unescaped plain content to next pipe
                    currentInput = result.replace(/<[^>]*>/g, '');
                } else {
                    if (redirectType) {
                        applyRedirection(result, redirectType, redirectTarget);
                    } else {
                        printLine(result, 'system-line');
                    }
                }
            }
            saveVFS();
            return;
        }

        // Print input line for single command
        printLine(`user@unix-sandbox:${getDisplayPath(currentPath)}$ ${escapeHtml(inputStr)}`, 'input-line');

        // Check for redirection: > or >>
        let redirectMatch = inputStr.match(/(>>|>)(.*)$/);
        let redirectType = null;
        let redirectTarget = null;
        let finalInput = inputStr;

        if (redirectMatch) {
            redirectType = redirectMatch[1]; // ">" or ">>"
            redirectTarget = redirectMatch[2].trim();
            finalInput = inputStr.substring(0, redirectMatch.index).trim();
        }

        const tokens = finalInput.split(/\s+/).filter(t => t !== '');
        if (tokens.length === 0) return;

        const cmdName = tokens[0];
        const cmdArgs = tokens.slice(1);
        const rawArgsText = finalInput.substring(cmdName.length).trim();

        const cmdObj = commands[cmdName];
        if (!cmdObj) {
            printLine(`bash: ${escapeHtml(cmdName)}: command not found`, 'error-line');
            return;
        }

        // Execute command
        let result = null;
        try {
            result = cmdObj.exec(cmdArgs, rawArgsText);
        } catch (e) {
            printLine(`bash: execution error: ${escapeHtml(e.message)}`, 'error-line');
            return;
        }

        // Handle return null (like clear, cd)
        if (result === null) {
            saveVFS();
            return;
        }

        // If command resulted in output and there is redirection
        if (redirectType) {
            applyRedirection(result, redirectType, redirectTarget);
        } else {
            // Standard printing of result
            printLine(result, 'system-line');
        }
        saveVFS();
    }

    // Input handlers
    terminalInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const val = terminalInput.value;
            parseAndExecute(val);
            terminalInput.value = '';
        } else if (e.key === 'ArrowUp') {
            // History Up
            if (historyIndex > 0) {
                historyIndex--;
                terminalInput.value = commandHistory[historyIndex];
            }
            e.preventDefault();
        } else if (e.key === 'ArrowDown') {
            // History Down
            if (historyIndex < commandHistory.length - 1) {
                historyIndex++;
                terminalInput.value = commandHistory[historyIndex];
            } else {
                historyIndex = commandHistory.length;
                terminalInput.value = '';
            }
            e.preventDefault();
        } else if (e.key === 'Tab') {
            // Tab autocompletion
            e.preventDefault();
            const val = terminalInput.value.trim();
            const tokens = val.split(/\s+/);
            const lastToken = tokens[tokens.length - 1] || '';

            // Get matching children of current directory
            let parentNode = fs;
            for (let dir of currentPath) {
                parentNode = parentNode.children[dir];
            }

            const options = Object.keys(parentNode.children).filter(name => name.startsWith(lastToken));
            if (options.length === 1) {
                // Auto-complete
                tokens[tokens.length - 1] = options[0];
                terminalInput.value = tokens.join(' ') + (parentNode.children[options[0]].type === 'dir' ? '/' : ' ');
            } else if (options.length > 1) {
                // Show possibilities
                printLine(`user@unix-sandbox:${getDisplayPath(currentPath)}$ ${escapeHtml(val)}`, 'input-line');
                printLine(options.join('  '), 'system-line');
            }
        }
    });

    // Cheat Sheet Modal Toggles
    const openCheatBtn = document.getElementById('open-cheatsheet');
    const closeCheatBtn = document.getElementById('close-cheatsheet');
    const cheatModal = document.getElementById('cheatsheet-modal');

    if (openCheatBtn && closeCheatBtn && cheatModal) {
        openCheatBtn.addEventListener('click', () => {
            cheatModal.classList.add('active');
        });

        closeCheatBtn.addEventListener('click', () => {
            cheatModal.classList.remove('active');
        });

        // Close when clicking outside of modal content
        cheatModal.addEventListener('click', (e) => {
            if (e.target === cheatModal) {
                cheatModal.classList.remove('active');
            }
        });
    }

    // Nano Textarea Key Handler
    const nanoBody = document.getElementById('nano-body');
    const nanoTextarea = document.getElementById('nano-textarea');

    if (nanoTextarea) {
        nanoTextarea.addEventListener('keydown', (e) => {
            // Ctrl + X: Save & Exit
            if (e.ctrlKey && e.key === 'x') {
                e.preventDefault();
                if (window.activeEditingNode) {
                    window.activeEditingNode.content = nanoTextarea.value;
                    window.activeEditingNode.mtime = Date.now();
                    const date = new Date();
                    window.activeEditingNode.dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + 
                                   String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
                    saveVFS();
                }
                if (nanoBody && terminalBody) {
                    nanoBody.style.display = 'none';
                    terminalBody.style.display = 'flex';
                    printLine(`[ Saved ${window.activeEditingName || 'file'} ]`, 'system-line');
                    terminalInput.focus();
                }
            }
            // Ctrl + C: Discard & Exit
            else if (e.ctrlKey && e.key === 'c') {
                e.preventDefault();
                if (nanoBody && terminalBody) {
                    nanoBody.style.display = 'none';
                    terminalBody.style.display = 'flex';
                    printLine('[ Cancelled ]', 'system-line');
                    terminalInput.focus();
                }
            }
        });
    }

    // Initialize display prompt
    updatePrompts();
});

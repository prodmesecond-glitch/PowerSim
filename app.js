/* ============================================================
   Circuit Lab — app.js
   Drag-and-drop AC circuit builder + mini simulator for kids.
   ============================================================ */

(() => {
    'use strict';

    const SVG_NS = 'http://www.w3.org/2000/svg';

    /* ---------------------------------------------------------
       Component definitions
       --------------------------------------------------------- */

    const COMPONENT_DEFS = {
        'ac-source': {
            label: 'AC Outlet',
            width: 90, height: 110,
            terminals: [
                { id: 'L',  dx: 90, dy: 25, type: 'L',  name: 'Live' },
                { id: 'N',  dx: 90, dy: 55, type: 'N',  name: 'Neutral' },
                { id: 'PE', dx: 90, dy: 85, type: 'PE', name: 'Earth' },
            ],
            initialState: { voltage: 230 },
            describe: () => "A wall outlet. Live (brown) carries the energy, Neutral (blue) takes it back, Earth (green/yellow) keeps you safe.",
            stateText: () => '230 V • 50 Hz',
        },
        'breaker': {
            label: 'Breaker',
            width: 80, height: 70,
            terminals: [
                { id: 'in',  dx: 0,  dy: 35, type: 'generic', name: 'In' },
                { id: 'out', dx: 80, dy: 35, type: 'generic', name: 'Out' },
            ],
            initialState: { tripped: false, rating: 10 },
            describe: () => "Cuts power when too much current flows — like in a short circuit or overload. Saves wires from melting.",
            stateText: (s) => s.tripped ? 'TRIPPED ✕' : 'Closed ✓',
            interactive: true,
            toggle: (s) => { s.tripped = !s.tripped; },
            toggleLabel: (s) => s.tripped ? 'Reset' : 'Trip',
        },
        'rcd': {
            label: 'RCD',
            width: 90, height: 70,
            terminals: [
                { id: 'in',  dx: 0,  dy: 35, type: 'generic', name: 'In' },
                { id: 'out', dx: 90, dy: 35, type: 'generic', name: 'Out' },
            ],
            initialState: { tripped: false, threshold: 0.03 },
            describe: () => "Detects when electricity leaks to earth and switches off fast — protecting people from electric shock.",
            stateText: (s) => s.tripped ? 'TRIPPED ✕' : 'Closed ✓',
            interactive: true,
            toggle: (s) => { s.tripped = !s.tripped; },
            toggleLabel: (s) => s.tripped ? 'Reset' : 'Trip',
        },
        'switch': {
            label: 'Switch',
            width: 70, height: 50,
            terminals: [
                { id: 'in',  dx: 0,  dy: 25, type: 'generic', name: 'A' },
                { id: 'out', dx: 70, dy: 25, type: 'generic', name: 'B' },
            ],
            initialState: { closed: false },
            describe: () => "A simple switch. Closed = current flows. Open = no current.",
            stateText: (s) => s.closed ? 'Closed ✓' : 'Open ✕',
            interactive: true,
            toggle: (s) => { s.closed = !s.closed; },
            toggleLabel: (s) => s.closed ? 'Open' : 'Close',
        },
        'spdt': {
            label: '2-Way Switch',
            width: 80, height: 70,
            terminals: [
                { id: 'c', dx: 0,  dy: 35, type: 'generic', name: 'Common (C)' },
                { id: 'a', dx: 80, dy: 12, type: 'generic', name: 'Output A' },
                { id: 'b', dx: 80, dy: 58, type: 'generic', name: 'Output B' },
            ],
            // position: 0 → C connected to A; 1 → C connected to B
            initialState: { position: 0 },
            describe: () => "A 2-way (pass-through) switch. Current always flows from Common to one of two outputs — flipping picks which. Two of these wired in series let you control one lamp from two places (the classic stair-light).",
            stateText: (s) => s.position === 0 ? 'C → A' : 'C → B',
            interactive: true,
            toggle: (s) => { s.position = s.position === 0 ? 1 : 0; },
            toggleLabel: (s) => s.position === 0 ? 'Flip to B' : 'Flip to A',
        },
        'selector': {
            label: 'Selector',
            width: 90, height: 90,
            terminals: [
                { id: 'c',  dx: 0,  dy: 45, type: 'generic', name: 'Common (C)' },
                { id: 'o1', dx: 90, dy: 15, type: 'generic', name: 'Output 1' },
                { id: 'o2', dx: 90, dy: 45, type: 'generic', name: 'Output 2' },
                { id: 'o3', dx: 90, dy: 75, type: 'generic', name: 'Output 3' },
            ],
            // position: 0..2 → C connected to o1 / o2 / o3
            initialState: { position: 0 },
            describe: () => "A rotary selector with one input and three outputs. The knob picks which output gets the current — only one is connected at a time. Useful for choosing between different appliances or speeds.",
            stateText: (s) => `C → ${s.position + 1}`,
            interactive: true,
            toggle: (s) => { s.position = (s.position + 1) % 3; },
            toggleLabel: (s) => `Next (→ ${((s.position + 1) % 3) + 1})`,
        },
        'lamp': {
            label: 'Lamp',
            width: 60, height: 90,
            terminals: [
                { id: 'in',  dx: 10, dy: 90, type: 'generic', name: 'A' },
                { id: 'out', dx: 50, dy: 90, type: 'generic', name: 'B' },
            ],
            initialState: { power: 60 },
            describe: () => "A light bulb. Glows when current flows through it.",
            stateText: () => '60 W',
        },
        'tool': {
            label: 'Power Tool',
            width: 100, height: 70,
            terminals: [
                { id: 'in',  dx: 0,   dy: 25, type: 'generic', name: 'L-side' },
                { id: 'out', dx: 100, dy: 25, type: 'generic', name: 'N-side' },
                { id: 'pe',  dx: 50,  dy: 70, type: 'PE',      name: 'Frame (Earth)' },
            ],
            initialState: { power: 500, fault: false },
            describe: () => "A drill or any plug-in tool. The frame should be grounded via Earth. Toggle 'Broken insulation' to see what happens when the live wire touches the metal frame!",
            stateText: (s) => s.fault ? '⚠️ Insulation broken' : '500 W',
            interactive: true,
            toggle: (s) => { s.fault = !s.fault; },
            toggleLabel: (s) => s.fault ? 'Repair' : 'Break insulation',
        },
        'heater': {
            label: 'Heater',
            width: 110, height: 85,
            terminals: [
                { id: 'in',  dx: 0,   dy: 35, type: 'generic', name: 'A' },
                { id: 'out', dx: 110, dy: 35, type: 'generic', name: 'B' },
                { id: 'pe',  dx: 55,  dy: 85, type: 'PE',      name: 'Casing (Earth)' },
            ],
            initialState: { power: 2000, fault: false },
            describe: () => "A boiler or water heater. Heats up when current flows — about 9 A on its own. If the heating element shorts to the metal tank ('broken insulation'), the whole casing goes live. Without an RCD that's deadly. Toggle 'Break insulation' to test it.",
            stateText: (s) => s.fault ? '⚠️ Insulation broken' : `${s.power} W`,
            interactive: true,
            toggle: (s) => { s.fault = !s.fault; },
            toggleLabel: (s) => s.fault ? 'Repair' : 'Break insulation',
        },
    };

    /* ---------------------------------------------------------
       State
       --------------------------------------------------------- */

    const state = {
        components: new Map(),  // id -> {id, type, x, y, state}
        wires: new Map(),       // id -> {id, from:{compId,terminalId}, to:{...}, color}
        nextId: 1,
        selected: null,         // {kind, id} | null
        pendingWire: null,      // {from:{compId,terminalId}, mouse:{x,y}}
        dragCandidate: null,    // {compId, offsetX, offsetY, startMouse:{x,y}}
        dragging: null,         // {compId, offsetX, offsetY}
        simulating: false,
        lastResult: null,
        orthogonal: false,      // Right-angle wiring mode
        sparkTimer: null,       // setInterval handle for spark loop during unprotected short
        wireDrag: null,         // {fromCompId, fromTerminalId, startMouse, hasMoved} — in-progress drag-to-connect
        snapTarget: null,       // {compId, terminalId} — terminal we'd snap to right now
    };

    /* ---------------------------------------------------------
       DOM refs
       --------------------------------------------------------- */

    const $ = (sel) => document.querySelector(sel);
    const canvas = $('#canvas');
    const layerWires = $('#layer-wires');
    const layerComponents = $('#layer-components');
    const layerPending = $('#layer-pending');
    const layerSparks = $('#layer-sparks');
    const canvasHint = $('#canvas-hint');
    const alertsEl = $('#alerts');
    const statusEl = $('#status');
    const selectionCard = $('#selection-card');
    const selectionInfo = $('#selection-info');
    const simulateBtn = $('#simulate-btn');
    const stopBtn = $('#stop-btn');
    const resetBtn = $('#reset-btn');
    const exampleSelect = $('#example-select');

    /* ---------------------------------------------------------
       Utilities
       --------------------------------------------------------- */

    function nextId(prefix) {
        return `${prefix}_${state.nextId++}`;
    }

    function svgPoint(evt) {
        const rect = canvas.getBoundingClientRect();
        return { x: evt.clientX - rect.left, y: evt.clientY - rect.top };
    }

    function getTerminalAbs(comp, terminalId) {
        const def = COMPONENT_DEFS[comp.type];
        const t = def.terminals.find(t => t.id === terminalId);
        return { x: comp.x + t.dx, y: comp.y + t.dy };
    }

    function elem(tag, attrs = {}, parent = null) {
        const el = document.createElementNS(SVG_NS, tag);
        for (const [k, v] of Object.entries(attrs)) {
            if (v === undefined || v === null) continue;
            el.setAttribute(k, v);
        }
        if (parent) parent.appendChild(el);
        return el;
    }

    function updateHint() {
        if (state.components.size === 0) canvasHint.classList.remove('hidden');
        else canvasHint.classList.add('hidden');
    }

    /* ---------------------------------------------------------
       Union-Find
       --------------------------------------------------------- */

    class UnionFind {
        constructor() { this.parent = new Map(); }
        add(x) { if (!this.parent.has(x)) this.parent.set(x, x); }
        find(x) {
            if (!this.parent.has(x)) return null;
            let r = x;
            while (this.parent.get(r) !== r) r = this.parent.get(r);
            let cur = x;
            while (this.parent.get(cur) !== r) {
                const nxt = this.parent.get(cur);
                this.parent.set(cur, r);
                cur = nxt;
            }
            return r;
        }
        union(a, b) {
            const ra = this.find(a); const rb = this.find(b);
            if (ra == null || rb == null || ra === rb) return;
            this.parent.set(ra, rb);
        }
    }

    /* ---------------------------------------------------------
       Create / delete
       --------------------------------------------------------- */

    function createComponent(type, x, y, initialOverride = null) {
        const def = COMPONENT_DEFS[type];
        if (!def) return null;
        const id = nextId('c');
        const comp = {
            id, type,
            x: Math.round(x), y: Math.round(y),
            state: { ...def.initialState, ...(initialOverride || {}) },
            energized: false,
            shorted: false,
        };
        state.components.set(id, comp);
        renderComponent(comp);
        updateHint();
        if (state.simulating) runSimulationStep();
        else traceAndColorWires();
        return comp;
    }

    function deleteComponent(id) {
        const wireIds = [...state.wires.values()]
            .filter(w => w.from.compId === id || w.to.compId === id)
            .map(w => w.id);
        wireIds.forEach(deleteWire);
        state.components.delete(id);
        const node = document.getElementById(id);
        if (node) node.remove();
        if (state.selected?.kind === 'component' && state.selected.id === id) {
            clearSelection();
        }
        updateHint();
        if (state.simulating) runSimulationStep();
        else traceAndColorWires();
    }

    function createWire(from, to) {
        if (from.compId === to.compId && from.terminalId === to.terminalId) return null;
        // Prevent duplicate wires between same pair
        for (const w of state.wires.values()) {
            const a = (w.from.compId === from.compId && w.from.terminalId === from.terminalId
                && w.to.compId === to.compId && w.to.terminalId === to.terminalId);
            const b = (w.from.compId === to.compId && w.from.terminalId === to.terminalId
                && w.to.compId === from.compId && w.to.terminalId === from.terminalId);
            if (a || b) return null;
        }
        const id = nextId('w');
        const wire = { id, from, to, color: 'generic' };
        state.wires.set(id, wire);
        renderWire(wire);
        if (state.simulating) runSimulationStep();
        else traceAndColorWires();
        return wire;
    }

    function deleteWire(id) {
        state.wires.delete(id);
        const node = document.getElementById(id);
        if (node) node.remove();
        if (state.selected?.kind === 'wire' && state.selected.id === id) {
            clearSelection();
        }
        if (state.simulating) runSimulationStep();
        else traceAndColorWires();
    }

    function toggleComponent(comp) {
        const def = COMPONENT_DEFS[comp.type];
        if (!def || !def.interactive) return;
        def.toggle(comp.state);
        // Components whose body drawing depends on state (fault icons, switch
        // lever direction, selector arrow, …) need a full re-render — class
        // changes alone don't move the SVG primitives.
        if (['tool', 'heater', 'spdt', 'selector'].includes(comp.type)) {
            renderComponent(comp);
            // updateWire reads terminals from state, not DOM, so existing
            // wires don't need to be rebuilt.
        } else {
            applyComponentClasses(comp);
        }
        updateSelectionPanel();
        if (state.simulating) runSimulationStep();
        else traceAndColorWires();
    }

    function clearAll() {
        [...state.components.keys()].forEach(deleteComponent);
        state.components.clear();
        state.wires.clear();
        state.selected = null;
        state.pendingWire = null;
        state.lastResult = null;
        layerComponents.innerHTML = '';
        layerWires.innerHTML = '';
        layerPending.innerHTML = '';
        layerSparks.innerHTML = '';
        clearSelection();
        setStatus('idle', 'Idle — press ▶ Simulate to run');
        setAlerts([{
            type: 'info',
            title: 'Welcome!',
            msg: 'Build a circuit and press ▶ Simulate to see what happens.'
        }]);
        updateHint();
    }

    /* ---------------------------------------------------------
       Rendering — components
       --------------------------------------------------------- */

    function renderComponent(comp) {
        // Remove existing
        const existing = document.getElementById(comp.id);
        if (existing) existing.remove();

        const def = COMPONENT_DEFS[comp.type];
        const g = elem('g', {
            id: comp.id,
            class: `component component-${comp.type}`,
            transform: `translate(${comp.x}, ${comp.y})`,
        }, layerComponents);
        g.dataset.compId = comp.id;
        g.dataset.kind = 'component';

        // Body
        const body = elem('g', { class: 'component-body' }, g);
        renderComponentBody(comp, body, def);

        // Terminals — each is a group containing a large invisible hit circle
        // (so the user can click anywhere near the pin) plus the visible pin.
        for (const t of def.terminals) {
            const tg = elem('g', { class: `terminal-group terminal-group-${t.type}` }, g);
            const hit = elem('circle', {
                cx: t.dx, cy: t.dy, r: 16,
                class: 'terminal-hit',
                fill: 'transparent',
            }, tg);
            hit.dataset.compId = comp.id;
            hit.dataset.terminalId = t.id;
            hit.dataset.kind = 'terminal';
            const dot = elem('circle', {
                cx: t.dx, cy: t.dy, r: 6,
                class: `terminal terminal-${t.type}`,
            }, tg);
            dot.dataset.compId = comp.id;
            dot.dataset.terminalId = t.id;
            dot.dataset.kind = 'terminal';
            // Tooltip
            const title = elem('title', {}, dot);
            title.textContent = t.name;
        }

        // Label below
        elem('text', {
            x: def.width / 2,
            y: def.height + 16,
            class: 'component-label',
        }, g).textContent = def.label;

        elem('text', {
            x: def.width / 2,
            y: def.height + 30,
            class: 'component-state',
        }, g).textContent = def.stateText ? def.stateText(comp.state) : '';

        applyComponentClasses(comp, g);
    }

    function renderComponentBody(comp, parent, def) {
        const W = def.width, H = def.height, s = comp.state;
        switch (comp.type) {
            case 'ac-source': {
                elem('rect', { x: 0, y: 0, width: W, height: H, rx: 8, fill: '#1e293b', stroke: '#0f172a', 'stroke-width': 2 }, parent);
                elem('rect', { x: 8, y: 8, width: W - 16, height: H - 16, rx: 4, fill: '#334155' }, parent);
                // Live and neutral pins (round holes)
                elem('circle', { cx: W / 2 - 10, cy: 35, r: 4, fill: '#0f172a' }, parent);
                elem('circle', { cx: W / 2 + 10, cy: 35, r: 4, fill: '#0f172a' }, parent);
                // Earth pin (rectangular)
                elem('rect', { x: W / 2 - 3, y: 60, width: 6, height: 14, fill: '#0f172a' }, parent);
                elem('text', { x: W / 2, y: H - 6, 'text-anchor': 'middle', 'font-size': 10, fill: '#fef9c3' }, parent).textContent = '230V~';
                break;
            }
            case 'breaker': {
                elem('rect', { x: 0, y: 0, width: W, height: H, rx: 4, fill: '#64748b', stroke: '#0f172a', 'stroke-width': 2 }, parent);
                elem('rect', { x: 8, y: 8, width: W - 16, height: H - 24, rx: 2, fill: '#cbd5e1' }, parent);
                // Lever
                const lever = elem('g', { class: 'breaker-lever' }, parent);
                elem('rect', { x: W / 2 - 6, y: 12, width: 12, height: 22, rx: 2, fill: '#f1f5f9', stroke: '#334155' }, lever);
                // Indicator LED
                elem('circle', { cx: W / 2, cy: H - 12, r: 4, class: 'breaker-indicator', fill: '#22c55e' }, parent);
                elem('text', { x: W / 2, y: H - 30, 'text-anchor': 'middle', 'font-size': 9, fill: '#1e293b', 'font-weight': 'bold' }, parent).textContent = 'MCB';
                break;
            }
            case 'rcd': {
                elem('rect', { x: 0, y: 0, width: W, height: H, rx: 4, fill: '#0ea5e9', stroke: '#0c4a6e', 'stroke-width': 2 }, parent);
                elem('rect', { x: 8, y: 8, width: W - 16, height: H - 24, rx: 2, fill: '#bae6fd' }, parent);
                // Lightning bolt icon
                const lever = elem('g', { class: 'rcd-lever' }, parent);
                elem('path', {
                    d: `M ${W / 2 - 4} 12 L ${W / 2 + 4} 12 L ${W / 2 - 2} 22 L ${W / 2 + 4} 22 L ${W / 2 - 6} 34 L ${W / 2 - 1} 24 L ${W / 2 - 6} 24 Z`,
                    fill: '#fef08a', stroke: '#1e293b', 'stroke-width': 1,
                }, lever);
                elem('circle', { cx: W / 2, cy: H - 12, r: 4, class: 'rcd-indicator', fill: '#22c55e' }, parent);
                elem('text', { x: W / 2, y: H - 30, 'text-anchor': 'middle', 'font-size': 9, fill: '#0c4a6e', 'font-weight': 'bold' }, parent).textContent = 'RCD';
                break;
            }
            case 'switch': {
                elem('rect', { x: 0, y: 0, width: W, height: H, rx: 4, fill: '#f1f5f9', stroke: '#0f172a', 'stroke-width': 2 }, parent);
                elem('circle', { cx: 12, cy: 25, r: 3.5, fill: '#0f172a' }, parent);
                elem('circle', { cx: W - 12, cy: 25, r: 3.5, fill: '#0f172a' }, parent);
                elem('line', {
                    x1: 12, y1: 25, x2: W - 12, y2: 25,
                    stroke: '#0f172a', 'stroke-width': 3, 'stroke-linecap': 'round',
                    class: 'switch-lever',
                }, parent);
                break;
            }
            case 'spdt': {
                elem('rect', { x: 0, y: 0, width: W, height: H, rx: 4, fill: '#f1f5f9', stroke: '#0f172a', 'stroke-width': 2 }, parent);
                // Pins
                elem('circle', { cx: 12, cy: 35, r: 3.5, fill: '#0f172a' }, parent);          // C
                elem('circle', { cx: W - 12, cy: 12, r: 3.5, fill: '#0f172a' }, parent);     // A
                elem('circle', { cx: W - 12, cy: 58, r: 3.5, fill: '#0f172a' }, parent);     // B
                // Lever connecting C → A or C → B
                const targetY = s.position === 0 ? 12 : 58;
                elem('line', {
                    x1: 12, y1: 35, x2: W - 12, y2: targetY,
                    stroke: '#0f172a', 'stroke-width': 3, 'stroke-linecap': 'round',
                    class: 'spdt-lever',
                }, parent);
                // Pin labels
                elem('text', { x: W - 18, y: 16, 'font-size': 9, fill: '#475569', 'text-anchor': 'end' }, parent).textContent = 'A';
                elem('text', { x: W - 18, y: 62, 'font-size': 9, fill: '#475569', 'text-anchor': 'end' }, parent).textContent = 'B';
                elem('text', { x: 18, y: 39, 'font-size': 9, fill: '#475569' }, parent).textContent = 'C';
                break;
            }
            case 'selector': {
                elem('rect', { x: 0, y: 0, width: W, height: H, rx: 6, fill: '#f1f5f9', stroke: '#0f172a', 'stroke-width': 2 }, parent);
                // Common pin on the left
                elem('circle', { cx: 12, cy: H/2, r: 3.5, fill: '#0f172a' }, parent);
                elem('text', { x: 18, y: H/2 + 3, 'font-size': 9, fill: '#475569' }, parent).textContent = 'C';
                // Three output pins on the right
                const outYs = [15, 45, 75];
                outYs.forEach((y, i) => {
                    elem('circle', { cx: W - 12, cy: y, r: 3.5, fill: '#0f172a' }, parent);
                    elem('text', { x: W - 18, y: y + 3, 'font-size': 9, fill: '#475569', 'text-anchor': 'end' }, parent).textContent = `${i + 1}`;
                });
                // Knob in the middle with an arrow to the picked output.
                const kx = W / 2 + 4, ky = H / 2;
                elem('circle', { cx: kx, cy: ky, r: 14, fill: '#cbd5e1', stroke: '#0f172a', 'stroke-width': 2 }, parent);
                const idx = ((s.position % 3) + 3) % 3;
                const targetY = outYs[idx];
                elem('line', {
                    x1: kx, y1: ky, x2: W - 18, y2: targetY,
                    stroke: '#0f172a', 'stroke-width': 3, 'stroke-linecap': 'round',
                    class: 'selector-pointer',
                }, parent);
                elem('circle', { cx: kx, cy: ky, r: 3, fill: '#0f172a' }, parent);
                break;
            }
            case 'lamp': {
                // Bulb
                elem('path', {
                    d: `M ${W/2} 6 C ${W/2 - 16} 6 ${W/2 - 20} 22 ${W/2 - 14} 36 C ${W/2 - 10} 44 ${W/2 - 8} 50 ${W/2 - 8} 58 L ${W/2 + 8} 58 C ${W/2 + 8} 50 ${W/2 + 10} 44 ${W/2 + 14} 36 C ${W/2 + 20} 22 ${W/2 + 16} 6 ${W/2} 6 Z`,
                    class: 'lamp-bulb',
                    fill: '#e5e7eb', stroke: '#0f172a', 'stroke-width': 2,
                }, parent);
                // Glow (behind bulb visually but we'll add after to be on top, alpha controlled by class)
                elem('circle', {
                    cx: W / 2, cy: 30, r: 30,
                    fill: 'url(#glow-on)',
                    class: 'lamp-glow',
                }, parent);
                // Filament hint
                elem('path', {
                    d: `M ${W/2 - 6} 30 Q ${W/2} 24 ${W/2 + 6} 30`,
                    fill: 'none', stroke: '#92400e', 'stroke-width': 1.5,
                }, parent);
                // Base
                elem('rect', { x: W/2 - 8, y: 58, width: 16, height: 6, fill: '#94a3b8' }, parent);
                elem('rect', { x: W/2 - 7, y: 64, width: 14, height: 4, fill: '#64748b' }, parent);
                elem('rect', { x: W/2 - 6, y: 68, width: 12, height: 4, fill: '#475569' }, parent);
                // Pins go to terminals
                elem('line', { x1: 10, y1: 72, x2: 10, y2: 90, stroke: '#0f172a', 'stroke-width': 2 }, parent);
                elem('line', { x1: W - 10, y1: 72, x2: W - 10, y2: 90, stroke: '#0f172a', 'stroke-width': 2 }, parent);
                break;
            }
            case 'heater': {
                // Tank — sized so there's room at the bottom for the label
                // and the PE pin sticking out.
                const tankTop = 8;
                const tankBottom = H - 24;
                const tankH = tankBottom - tankTop;
                elem('rect', { x: 0, y: tankTop, width: W, height: tankH, rx: 5, fill: '#cbd5e1', stroke: '#0f172a', 'stroke-width': 2 }, parent);
                elem('rect', { x: 6, y: tankTop + 6, width: W - 12, height: tankH - 12, rx: 2, fill: '#e2e8f0' }, parent);
                // Heating coil — zigzag spanning the inside
                const coilY = (tankTop + tankBottom) / 2;
                let d = `M 10 ${coilY}`;
                const peaks = 7;
                const span = W - 20;
                for (let i = 0; i < peaks; i++) {
                    const x1 = 10 + (i + 0.5) * (span / peaks);
                    const yPeak = (i % 2 === 0) ? coilY - 12 : coilY + 12;
                    d += ` L ${x1} ${yPeak}`;
                }
                d += ` L ${W - 10} ${coilY}`;
                elem('path', { d, class: 'heater-coil', fill: 'none', stroke: '#475569', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
                // Heat wiggle lines on top of the tank (visible only when on, via CSS)
                for (let i = 0; i < 3; i++) {
                    const x = (W / 4) * (i + 1);
                    elem('path', {
                        d: `M ${x} 8 q -3 -4 0 -8 q 3 -4 0 -8`,
                        class: 'heater-heat-line',
                        fill: 'none', stroke: '#f87171', 'stroke-width': 1.8, 'stroke-linecap': 'round',
                        style: `animation-delay: ${i * 0.35}s`,
                    }, parent);
                }
                // PE bond — dashed green wire from inside the tank to the
                // chassis pin. Real boilers tie the metal tank to Earth.
                elem('line', { x1: W/2, y1: tankBottom - 4, x2: W/2, y2: H, stroke: '#22c55e', 'stroke-width': 2, 'stroke-dasharray': '3 2' }, parent);
                // Fault zap inside the coil when insulation is broken.
                if (s.fault) {
                    elem('path', {
                        d: `M ${W/2 - 6} ${coilY - 6} L ${W/2 + 4} ${coilY - 6} L ${W/2 - 2} ${coilY + 2} L ${W/2 + 4} ${coilY + 2} L ${W/2 - 8} ${coilY + 16} L ${W/2 - 2} ${coilY + 4} L ${W/2 - 6} ${coilY + 4} Z`,
                        fill: '#fde047', stroke: '#dc2626', 'stroke-width': 1,
                    }, parent);
                }
                // Label
                elem('text', { x: W / 2, y: tankBottom + 14, 'text-anchor': 'middle', 'font-size': 11, fill: '#0f172a', 'font-weight': 'bold' }, parent).textContent = s.fault ? '⚠️ 2 kW' : '🔥 2 kW';
                break;
            }
            case 'tool': {
                // Body
                elem('rect', { x: 0, y: 15, width: 60, height: 30, rx: 4, fill: '#f97316', stroke: '#0f172a', 'stroke-width': 2 }, parent);
                // Motor housing
                elem('rect', { x: 60, y: 20, width: 35, height: 20, rx: 3, fill: '#475569', stroke: '#0f172a', 'stroke-width': 2 }, parent);
                // Drill bit
                elem('polygon', { points: '95,30 100,28 100,32', fill: '#94a3b8' }, parent);
                // Handle
                elem('rect', { x: 10, y: 45, width: 14, height: 20, fill: '#1e293b' }, parent);
                // Trigger
                elem('rect', { x: 24, y: 47, width: 5, height: 8, fill: '#dc2626' }, parent);
                // Fault indicator
                if (s.fault) {
                    elem('path', {
                        d: `M 35 22 L 45 22 L 40 30 L 45 30 L 32 42 L 38 33 L 33 33 Z`,
                        fill: '#fde047', stroke: '#0f172a', 'stroke-width': 1,
                    }, parent);
                }
                // Wires to terminals
                elem('line', { x1: 0, y1: 25, x2: 0, y2: 25, stroke: '#0f172a', 'stroke-width': 2 }, parent);
                elem('line', { x1: 100, y1: 25, x2: 100, y2: 25, stroke: '#0f172a', 'stroke-width': 2 }, parent);
                elem('line', { x1: 50, y1: 45, x2: 50, y2: 70, stroke: '#22c55e', 'stroke-width': 2, 'stroke-dasharray': '3 2' }, parent);
                break;
            }
        }
    }

    function applyComponentClasses(comp, g = null) {
        g = g || document.getElementById(comp.id);
        if (!g) return;
        const def = COMPONENT_DEFS[comp.type];
        // Remove dynamic classes
        g.classList.remove('on', 'off', 'closed', 'open', 'tripped', 'flickering', 'shorted', 'selected');

        // Re-add static type class
        if (!g.classList.contains(`component-${comp.type}`)) {
            g.classList.add(`component-${comp.type}`);
        }

        if (comp.type === 'switch') {
            g.classList.add(comp.state.closed ? 'closed' : 'open');
        } else if (comp.type === 'spdt') {
            g.classList.add(comp.state.position === 0 ? 'pos-a' : 'pos-b');
        } else if (comp.type === 'selector') {
            g.classList.add(`pos-${((comp.state.position % 3) + 3) % 3}`);
        } else if (comp.type === 'breaker' || comp.type === 'rcd') {
            g.classList.add(comp.state.tripped ? 'tripped' : 'closed');
        } else if (comp.type === 'lamp') {
            if (comp.flickering) g.classList.add('flickering');
            else if (comp.energized) g.classList.add('on');
            else g.classList.add('off');
        } else if (comp.type === 'tool') {
            if (comp.flickering) g.classList.add('flickering');
            else if (comp.energized) g.classList.add('on');
        } else if (comp.type === 'heater') {
            if (comp.flickering) g.classList.add('flickering');
            else if (comp.energized) g.classList.add('on');
        }

        if (state.selected?.kind === 'component' && state.selected.id === comp.id) {
            g.classList.add('selected');
        }

        // Update state text
        const stateText = g.querySelector('.component-state');
        if (stateText && def.stateText) stateText.textContent = def.stateText(comp.state);
    }

    /* ---------------------------------------------------------
       Rendering — wires
       --------------------------------------------------------- */

    // Deterministic small offset per wire so parallel paths don't perfectly overlap.
    function wireLane(id) {
        if (!id) return 0;
        let h = 0;
        for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
        // Lane in [-3, 3] → ~6.5px spread either side of the "true" midline.
        return ((h % 7) + 7) % 7 - 3;
    }

    function wirePath(wire) {
        const c1 = state.components.get(wire.from.compId);
        const c2 = state.components.get(wire.to.compId);
        if (!c1 || !c2) return '';
        const a = getTerminalAbs(c1, wire.from.terminalId);
        const b = getTerminalAbs(c2, wire.to.terminalId);
        const lane = wireLane(wire.id);

        if (state.orthogonal) {
            // Manhattan routing: small horizontal stub off each terminal,
            // then meet at a midpoint with right-angle turns.
            const stub = 14;
            const sideA = terminalSide(c1, wire.from.terminalId);
            const sideB = terminalSide(c2, wire.to.terminalId);
            const ax2 = a.x + sideA * stub;
            const bx2 = b.x + sideB * stub;
            // Shift the vertical leg sideways per-wire so parallel wires fan
            // out instead of stacking on top of each other.
            const midX = (ax2 + bx2) / 2 + lane * 7;
            return `M ${a.x} ${a.y}
                    L ${ax2} ${a.y}
                    L ${midX} ${a.y}
                    L ${midX} ${b.y}
                    L ${bx2} ${b.y}
                    L ${b.x} ${b.y}`;
        }
        // Bezier — vary the control-point pull per wire so curves don't overlap.
        const dx = (b.x - a.x);
        const offX = Math.max(40, Math.abs(dx) * 0.4) + lane * 6;
        const offY = lane * 5;
        return `M ${a.x} ${a.y} C ${a.x + offX} ${a.y + offY}, ${b.x - offX} ${b.y - offY}, ${b.x} ${b.y}`;
    }

    // -1 = leaves to the left, +1 = right, 0 = top/bottom (rare)
    function terminalSide(comp, terminalId) {
        const def = COMPONENT_DEFS[comp.type];
        const t = def.terminals.find(x => x.id === terminalId);
        if (!t) return 0;
        if (t.dx <= 1) return -1;
        if (t.dx >= def.width - 1) return 1;
        // Top/bottom terminal — pick the side closer to the other half
        if (t.dy <= 1) return 0;
        return 0;
    }

    function renderWire(wire) {
        const existing = document.getElementById(wire.id);
        if (existing) existing.remove();
        const g = elem('g', { id: wire.id, class: 'wire-group' }, layerWires);
        g.dataset.kind = 'wire';
        g.dataset.wireId = wire.id;
        const d = wirePath(wire);
        // White halo behind the wire — makes crossings legible.
        elem('path', { class: 'wire-halo', d }, g);
        // Visible colored wire on top.
        const path = elem('path', {
            class: `wire wire-${wire.color || 'generic'}`,
            d,
        }, g);
        path.dataset.kind = 'wire';
        path.dataset.wireId = wire.id;
        applyWireClasses(wire);
    }

    function updateWire(wire) {
        const g = document.getElementById(wire.id);
        if (!g) return;
        const d = wirePath(wire);
        g.querySelectorAll('path').forEach(p => p.setAttribute('d', d));
        applyWireClasses(wire);
    }

    function applyWireClasses(wire) {
        const g = document.getElementById(wire.id);
        if (!g) return;
        const path = g.querySelector('.wire');
        if (path) {
            path.setAttribute('class', `wire wire-${wire.color || 'generic'}`);
            if (wire.energized) path.classList.add('energized');
            if (wire.shorted)   path.classList.add('short-circuit');
        }
        const selected = state.selected?.kind === 'wire' && state.selected.id === wire.id;
        g.classList.toggle('selected', selected);
        if (path) path.classList.toggle('selected', selected);
    }

    function refreshAllWires() {
        state.wires.forEach(w => updateWire(w));
    }

    function refreshAllComponents() {
        state.components.forEach(c => applyComponentClasses(c));
    }

    // Lightweight pass: classify wires into L / N / PE nets so the colors
    // appear live as the user builds, without running the full simulation
    // (no trips, no energising). Skipped when a real simulation is active —
    // simulate() does its own (richer) coloring including trip state.
    function traceAndColorWires() {
        if (state.simulating) return;
        if (state.wires.size === 0) { refreshAllWires(); return; }

        const uf = buildNets();
        const ac = [...state.components.values()].find(c => c.type === 'ac-source');
        if (!ac) {
            state.wires.forEach(w => { w.color = 'generic'; w.energized = false; w.shorted = false; });
            refreshAllWires();
            return;
        }
        const lRoot  = uf.find(`${ac.id}/L`);
        const nRoot  = uf.find(`${ac.id}/N`);
        const peRoot = uf.find(`${ac.id}/PE`);

        state.wires.forEach(w => {
            w.energized = false;
            w.shorted = false;
            const an = uf.find(`${w.from.compId}/${w.from.terminalId}`);
            const bn = uf.find(`${w.to.compId}/${w.to.terminalId}`);
            const net = (an === bn) ? an : null;
            if      (net === lRoot)  w.color = 'live';
            else if (net === nRoot)  w.color = 'neutral';
            else if (net === peRoot) w.color = 'earth';
            else                     w.color = 'generic';
        });
        refreshAllWires();
    }

    /* ---------------------------------------------------------
       Selection
       --------------------------------------------------------- */

    function selectComponent(id) {
        state.selected = { kind: 'component', id };
        refreshAllComponents();
        refreshAllWires();
        updateSelectionPanel();
    }

    function selectWire(id) {
        state.selected = { kind: 'wire', id };
        // Lift the selected wire above its siblings so it's never hidden under
        // a crossing wire.
        const g = document.getElementById(id);
        if (g && g.parentNode) g.parentNode.appendChild(g);
        refreshAllComponents();
        refreshAllWires();
        updateSelectionPanel();
    }

    function clearSelection() {
        state.selected = null;
        selectionCard.classList.add('hidden');
        refreshAllComponents();
        refreshAllWires();
    }

    function updateSelectionPanel() {
        if (!state.selected) {
            selectionCard.classList.add('hidden');
            return;
        }
        selectionCard.classList.remove('hidden');
        selectionInfo.innerHTML = '';

        if (state.selected.kind === 'component') {
            const comp = state.components.get(state.selected.id);
            if (!comp) return;
            const def = COMPONENT_DEFS[comp.type];
            addRow('Type', def.label);
            if (def.stateText) addRow('State', def.stateText(comp.state));
            const desc = document.createElement('p');
            desc.style.cssText = 'font-size:12px;color:var(--ink-soft);margin:10px 0 0;line-height:1.4;';
            desc.textContent = def.describe();
            selectionInfo.appendChild(desc);

            const actions = document.createElement('div');
            actions.className = 'sel-actions';

            if (def.interactive) {
                const toggleBtn = document.createElement('button');
                toggleBtn.className = 'btn btn-toggle';
                toggleBtn.textContent = def.toggleLabel(comp.state);
                toggleBtn.onclick = () => toggleComponent(comp);
                actions.appendChild(toggleBtn);
            }
            const delBtn = document.createElement('button');
            delBtn.className = 'btn btn-danger';
            delBtn.textContent = 'Delete';
            delBtn.onclick = () => deleteComponent(comp.id);
            actions.appendChild(delBtn);
            selectionInfo.appendChild(actions);
        } else if (state.selected.kind === 'wire') {
            const wire = state.wires.get(state.selected.id);
            if (!wire) return;
            const c1 = state.components.get(wire.from.compId);
            const c2 = state.components.get(wire.to.compId);
            addRow('Type', 'Wire');
            addRow('From', c1 ? COMPONENT_DEFS[c1.type].label : '?');
            addRow('To',   c2 ? COMPONENT_DEFS[c2.type].label : '?');
            const colorMap = {
                generic: 'Not assigned (run a simulation)',
                live: 'Live (Brown)',
                neutral: 'Neutral (Blue)',
                earth: 'Earth (Green/Yellow)',
            };
            addRow('Color', colorMap[wire.color || 'generic']);

            const actions = document.createElement('div');
            actions.className = 'sel-actions';
            const delBtn = document.createElement('button');
            delBtn.className = 'btn btn-danger';
            delBtn.textContent = 'Delete';
            delBtn.onclick = () => deleteWire(wire.id);
            actions.appendChild(delBtn);
            selectionInfo.appendChild(actions);
        }

        function addRow(label, value) {
            const row = document.createElement('div');
            row.className = 'sel-row';
            const l = document.createElement('span');
            l.className = 'sel-label';
            l.textContent = label;
            const v = document.createElement('span');
            v.textContent = value;
            row.appendChild(l); row.appendChild(v);
            selectionInfo.appendChild(row);
        }
    }

    /* ---------------------------------------------------------
       Alerts / status
       --------------------------------------------------------- */

    function setAlerts(alerts) {
        alertsEl.innerHTML = '';
        alerts.forEach(a => {
            const el = document.createElement('div');
            el.className = `alert alert-${a.type || 'info'}`;
            const strong = document.createElement('strong');
            strong.textContent = a.title || '';
            const span = document.createElement('span');
            span.textContent = a.msg || '';
            el.appendChild(strong);
            el.appendChild(span);
            alertsEl.appendChild(el);
        });
    }

    function setStatus(kind, text) {
        statusEl.className = `status status-${kind}`;
        statusEl.innerHTML = `<span class="status-dot"></span><span class="status-text">${text}</span>`;
    }

    /* ---------------------------------------------------------
       Drag from toolbox (HTML5 DnD)
       --------------------------------------------------------- */

    function bindToolbox() {
        document.querySelectorAll('.tool[draggable="true"]').forEach(tool => {
            tool.addEventListener('dragstart', e => {
                e.dataTransfer.setData('text/plain', tool.dataset.type);
                e.dataTransfer.effectAllowed = 'copy';
            });
        });

        canvas.addEventListener('dragover', e => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
        });

        canvas.addEventListener('drop', e => {
            e.preventDefault();
            const type = e.dataTransfer.getData('text/plain');
            if (!type || !COMPONENT_DEFS[type]) return;
            const def = COMPONENT_DEFS[type];
            const p = svgPoint(e);
            createComponent(type, p.x - def.width / 2, p.y - def.height / 2);
        });
    }

    /* ---------------------------------------------------------
       Canvas mouse handling
       --------------------------------------------------------- */

    function bindCanvas() {
        canvas.addEventListener('mousedown', onMouseDown);
        // Move/up bound to window so drag survives the cursor leaving the SVG.
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
        canvas.addEventListener('dblclick', onDoubleClick);
        document.addEventListener('keydown', onKeyDown);
    }

    function findEventTarget(evt) {
        // Walk up to find the meaningful element
        let el = evt.target;
        while (el && el !== canvas) {
            if (el.dataset?.kind === 'terminal') {
                return { kind: 'terminal', compId: el.dataset.compId, terminalId: el.dataset.terminalId };
            }
            if (el.dataset?.kind === 'component') {
                return { kind: 'component', compId: el.dataset.compId };
            }
            if (el.dataset?.kind === 'wire') {
                return { kind: 'wire', wireId: el.dataset.wireId };
            }
            el = el.parentNode;
        }
        return { kind: 'canvas' };
    }

    function onMouseDown(evt) {
        const tgt = findEventTarget(evt);
        if (tgt.kind === 'terminal') {
            evt.preventDefault();
            const p = svgPoint(evt);
            if (state.pendingWire) {
                const from = state.pendingWire.from;
                if (from.compId === tgt.compId && from.terminalId === tgt.terminalId) {
                    // Click source again → cancel.
                    cancelPendingWire();
                    return;
                }
                // Click on a different terminal → complete via click-click flow.
                markPendingTerminal(from, false);
                state.pendingWire = null;
                canvas.classList.remove('wire-mode');
                layerPending.innerHTML = '';
                setSnapTarget(null);
                createWire(from, { compId: tgt.compId, terminalId: tgt.terminalId });
                return;
            }
            // Fresh press on a terminal — start a wire and prep for drag-to-connect.
            state.pendingWire = {
                from: { compId: tgt.compId, terminalId: tgt.terminalId },
                mouse: p,
            };
            state.wireDrag = {
                fromCompId: tgt.compId,
                fromTerminalId: tgt.terminalId,
                startMouse: p,
                hasMoved: false,
            };
            markPendingTerminal(state.pendingWire.from, true);
            canvas.classList.add('wire-mode');
            renderPendingWire();
            return;
        }
        if (tgt.kind === 'component') {
            // Start drag candidate
            const comp = state.components.get(tgt.compId);
            if (!comp) return;
            const p = svgPoint(evt);
            state.dragCandidate = {
                compId: tgt.compId,
                offsetX: p.x - comp.x,
                offsetY: p.y - comp.y,
                startMouse: p,
            };
            evt.preventDefault();
        }
    }

    function onMouseMove(evt) {
        const p = svgPoint(evt);

        // Update pending wire (and snap preview)
        if (state.pendingWire) {
            state.pendingWire.mouse = p;

            // Track whether the user has actually dragged (vs. just clicked).
            if (state.wireDrag) {
                const ddx = p.x - state.wireDrag.startMouse.x;
                const ddy = p.y - state.wireDrag.startMouse.y;
                if (Math.hypot(ddx, ddy) > 4) state.wireDrag.hasMoved = true;
            }

            // Snap the wire's loose end to a nearby terminal when one is in range.
            const snap = findNearestTerminal(p, 22, {
                compId: state.pendingWire.from.compId,
                terminalId: state.pendingWire.from.terminalId,
            });
            setSnapTarget(snap);
            if (snap) state.pendingWire.mouse = { x: snap.x, y: snap.y };

            renderPendingWire();
        }

        // Promote dragCandidate → dragging if moved past threshold
        if (state.dragCandidate && !state.dragging) {
            const dx = p.x - state.dragCandidate.startMouse.x;
            const dy = p.y - state.dragCandidate.startMouse.y;
            if (Math.hypot(dx, dy) > 4) {
                state.dragging = state.dragCandidate;
                state.dragCandidate = null;
            }
        }

        if (state.dragging) {
            const comp = state.components.get(state.dragging.compId);
            if (comp) {
                comp.x = Math.round(p.x - state.dragging.offsetX);
                comp.y = Math.round(p.y - state.dragging.offsetY);
                const node = document.getElementById(comp.id);
                if (node) node.setAttribute('transform', `translate(${comp.x}, ${comp.y})`);
                // Update connected wires
                state.wires.forEach(w => {
                    if (w.from.compId === comp.id || w.to.compId === comp.id) updateWire(w);
                });
            }
        }
    }

    function onMouseUp(evt) {
        if (state.dragging) {
            state.dragging = null;
            return;
        }
        if (state.dragCandidate) {
            // Treat as click. During a live simulation, clicking an
            // interactive part (switch / breaker / RCD / tool) flips it
            // immediately — that's the "operate the controls" mode.
            const id = state.dragCandidate.compId;
            state.dragCandidate = null;
            const comp = state.components.get(id);
            const def = comp && COMPONENT_DEFS[comp.type];
            selectComponent(id);
            if (state.simulating && def && def.interactive) {
                toggleComponent(comp);
            }
            return;
        }

        // Drag-to-connect resolution.
        if (state.wireDrag) {
            const wd = state.wireDrag;
            state.wireDrag = null;
            const tgt = findEventTarget(evt);
            let target = null;
            if (tgt.kind === 'terminal' &&
                !(tgt.compId === wd.fromCompId && tgt.terminalId === wd.fromTerminalId)) {
                target = { compId: tgt.compId, terminalId: tgt.terminalId };
            } else if (state.snapTarget &&
                       !(state.snapTarget.compId === wd.fromCompId &&
                         state.snapTarget.terminalId === wd.fromTerminalId)) {
                target = { compId: state.snapTarget.compId, terminalId: state.snapTarget.terminalId };
            }
            if (wd.hasMoved) {
                // Released after a real drag — must land on (or snap to) a terminal.
                if (target && state.pendingWire) {
                    const from = state.pendingWire.from;
                    markPendingTerminal(from, false);
                    state.pendingWire = null;
                    canvas.classList.remove('wire-mode');
                    layerPending.innerHTML = '';
                    setSnapTarget(null);
                    createWire(from, target);
                } else {
                    cancelPendingWire();
                }
            } else {
                // No drag — preserve pending wire for click-click flow.
                setSnapTarget(null);
            }
            return;
        }

        // Click on something else?
        const tgt = findEventTarget(evt);
        if (tgt.kind === 'wire') {
            selectWire(tgt.wireId);
            return;
        }
        if (tgt.kind === 'canvas') {
            // Empty canvas click
            if (state.pendingWire) {
                cancelPendingWire();
            } else {
                clearSelection();
            }
        }
    }

    function onDoubleClick(evt) {
        // During a live sim, single-click already toggles — don't double-fire.
        if (state.simulating) return;
        const tgt = findEventTarget(evt);
        if (tgt.kind === 'component') {
            const comp = state.components.get(tgt.compId);
            if (comp) toggleComponent(comp);
        }
    }

    function onKeyDown(evt) {
        if (evt.key === 'Escape') {
            cancelPendingWire();
            clearSelection();
            return;
        }
        if (evt.key === 'Delete' || evt.key === 'Backspace') {
            // Don't interfere with form inputs
            const tag = (evt.target.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
            if (state.selected?.kind === 'component') deleteComponent(state.selected.id);
            else if (state.selected?.kind === 'wire') deleteWire(state.selected.id);
        }
    }

    /* ---------------------------------------------------------
       Wire interaction
       --------------------------------------------------------- */

    function cancelPendingWire() {
        state.wireDrag = null;
        setSnapTarget(null);
        if (!state.pendingWire) return;
        markPendingTerminal(state.pendingWire.from, false);
        state.pendingWire = null;
        canvas.classList.remove('wire-mode');
        layerPending.innerHTML = '';
    }

    function markPendingTerminal({ compId, terminalId }, on) {
        const nodes = document.querySelectorAll(
            `[data-comp-id="${compId}"][data-terminal-id="${terminalId}"]`);
        nodes.forEach(n => {
            if (on) n.classList.add('pending');
            else n.classList.remove('pending');
        });
    }

    function setSnapTarget(target) {
        if (state.snapTarget) {
            const old = state.snapTarget;
            document
                .querySelectorAll(`[data-comp-id="${old.compId}"][data-terminal-id="${old.terminalId}"]`)
                .forEach(n => n.classList.remove('snap-target'));
        }
        state.snapTarget = target
            ? { compId: target.compId, terminalId: target.terminalId }
            : null;
        if (target) {
            document
                .querySelectorAll(`[data-comp-id="${target.compId}"][data-terminal-id="${target.terminalId}"]`)
                .forEach(n => n.classList.add('snap-target'));
        }
    }

    function findNearestTerminal(p, maxDist, exclude) {
        let best = null;
        let bestDist = maxDist;
        state.components.forEach(c => {
            COMPONENT_DEFS[c.type].terminals.forEach(t => {
                if (exclude && exclude.compId === c.id && exclude.terminalId === t.id) return;
                const tx = c.x + t.dx, ty = c.y + t.dy;
                const d = Math.hypot(p.x - tx, p.y - ty);
                if (d < bestDist) {
                    bestDist = d;
                    best = { compId: c.id, terminalId: t.id, x: tx, y: ty, dist: d };
                }
            });
        });
        return best;
    }

    function renderPendingWire() {
        layerPending.innerHTML = '';
        if (!state.pendingWire) return;
        const comp = state.components.get(state.pendingWire.from.compId);
        if (!comp) return;
        const a = getTerminalAbs(comp, state.pendingWire.from.terminalId);
        const b = state.pendingWire.mouse || a;
        let d;
        if (state.orthogonal) {
            const stub = 14;
            const sideA = terminalSide(comp, state.pendingWire.from.terminalId);
            const ax2 = a.x + sideA * stub;
            const midX = (ax2 + b.x) / 2;
            d = `M ${a.x} ${a.y} L ${ax2} ${a.y} L ${midX} ${a.y} L ${midX} ${b.y} L ${b.x} ${b.y}`;
        } else {
            const offX = Math.max(30, Math.abs(b.x - a.x) * 0.4);
            d = `M ${a.x} ${a.y} C ${a.x + offX} ${a.y}, ${b.x - offX} ${b.y}, ${b.x} ${b.y}`;
        }
        elem('path', { d, class: 'wire-pending' }, layerPending);
    }

    /* ---------------------------------------------------------
       Simulation
       --------------------------------------------------------- */

    function buildNets() {
        const uf = new UnionFind();
        // Add every terminal as its own node
        state.components.forEach(c => {
            COMPONENT_DEFS[c.type].terminals.forEach(t => {
                uf.add(`${c.id}/${t.id}`);
            });
        });
        // Wires
        state.wires.forEach(w => {
            uf.union(`${w.from.compId}/${w.from.terminalId}`, `${w.to.compId}/${w.to.terminalId}`);
        });
        // Conducting components
        state.components.forEach(c => {
            const s = c.state;
            if (c.type === 'switch' && s.closed) uf.union(`${c.id}/in`, `${c.id}/out`);
            if (c.type === 'breaker' && !s.tripped) uf.union(`${c.id}/in`, `${c.id}/out`);
            if (c.type === 'rcd' && !s.tripped) uf.union(`${c.id}/in`, `${c.id}/out`);
            // 2-way switch: common always tied to A or B (never open).
            if (c.type === 'spdt') {
                const out = s.position === 0 ? 'a' : 'b';
                uf.union(`${c.id}/c`, `${c.id}/${out}`);
            }
            // Selector: common tied to whichever output is currently picked.
            if (c.type === 'selector') {
                const out = `o${(s.position % 3) + 1}`;
                uf.union(`${c.id}/c`, `${c.id}/${out}`);
            }
            // Tool/heater with broken insulation shorts the live-side terminal
            // to the metal chassis (PE pin). For a heater that's the heating
            // element touching the tank; for a tool, live touching the frame.
            if ((c.type === 'tool' || c.type === 'heater') && s.fault) {
                uf.union(`${c.id}/in`, `${c.id}/pe`);
            }
        });
        return uf;
    }

    function simulate() {
        // Reset transient state
        state.components.forEach(c => {
            c.energized = false;
            c.shorted = false;
            c.flickering = false;
        });
        state.wires.forEach(w => {
            w.color = 'generic';
            w.energized = false;
            w.shorted = false;
        });

        const ac = [...state.components.values()].find(c => c.type === 'ac-source');
        if (!ac) {
            return {
                ok: false,
                alerts: [{ type: 'warning', title: '🔌 No power source', msg: 'Drag an AC Outlet onto the board to start.' }],
                statusKind: 'warning',
                statusText: 'No power source connected',
            };
        }
        if (state.components.size === 1) {
            return {
                ok: false,
                alerts: [{ type: 'info', title: 'Add more parts', msg: 'Drag a lamp or a tool, then connect them with wires.' }],
                statusKind: 'idle',
                statusText: 'Waiting — circuit empty',
            };
        }

        // ---------- Pass 1: nets with all protection devices closed ----------
        let uf = buildNets();
        let lRoot = uf.find(`${ac.id}/L`);
        let nRoot = uf.find(`${ac.id}/N`);
        let peRoot = uf.find(`${ac.id}/PE`);

        const alerts = [];
        let shortCircuit = (lRoot === nRoot);
        let groundFault = false;
        let groundFaultTool = null;

        // Detect ground fault: any energised appliance (tool or heater) whose
        // insulation is broken. In real life the leak path is either the PE
        // wire (if connected) or through the user's body — either way the RCD
        // sees the imbalance.
        let groundFaultEarthed = false;
        state.components.forEach(c => {
            if (c.type !== 'tool' && c.type !== 'heater') return;
            if (!c.state.fault) return;
            const inN = uf.find(`${c.id}/in`);
            const outN = uf.find(`${c.id}/out`);
            const peN = uf.find(`${c.id}/pe`);
            const live = (inN === lRoot || outN === lRoot);
            if (live) {
                groundFault = true;
                groundFaultTool = c;
                if (peN === peRoot) groundFaultEarthed = true;
            }
        });

        // ---------- Pass 2: apply protection device trips ----------
        let trippedBreaker = null;
        let trippedRCD = null;

        // The protection device must be electrically in the live path.
        // We'll consider a breaker/RCD "in path" if both its terminals are in
        // a net that touches L (one in L-net, the other not — i.e. it's between
        // the AC source and the rest of the circuit), OR more leniently, if
        // one of its terminals shares a net with the AC's L terminal.
        function findInLivePath(type) {
            return [...state.components.values()].filter(c => {
                if (c.type !== type) return false;
                const a = uf.find(`${c.id}/in`);
                const b = uf.find(`${c.id}/out`);
                return a === lRoot || b === lRoot;
            });
        }

        if (shortCircuit) {
            const breakers = findInLivePath('breaker');
            if (breakers.length > 0) {
                trippedBreaker = breakers[0];
                trippedBreaker.state.tripped = true;
                alerts.push({
                    type: 'danger',
                    title: '⚡ Short circuit!',
                    msg: 'Way too much current tried to flow. The breaker tripped to keep wires from melting. Reset it from the side panel when you fix the circuit.',
                });
            } else {
                alerts.push({
                    type: 'danger',
                    title: '🔥 Short circuit — no breaker!',
                    msg: 'Without a circuit breaker, the wires would overheat and could start a fire. Always include a breaker!',
                });
            }
        }

        if (groundFault) {
            const partLabel = groundFaultTool && groundFaultTool.type === 'heater'
                ? "heater's metal tank"
                : "tool's metal frame";
            const rcds = findInLivePath('rcd');
            if (rcds.length > 0) {
                trippedRCD = rcds[0];
                trippedRCD.state.tripped = true;
                const pathNote = groundFaultEarthed
                    ? 'Because the casing is wired to Earth, the leak finds an easy path and the RCD trips in milliseconds.'
                    : 'Even without an Earth wire, the RCD trips the moment someone touches the live casing — that tiny current through a person is the leak it detects.';
                alerts.push({
                    type: 'danger',
                    title: '⚡ Leak to earth!',
                    msg: `The ${partLabel} went live because its insulation broke. ${pathNote} That's what protects people from electric shock.`,
                });
            } else {
                alerts.push({
                    type: 'danger',
                    title: '⚠️ Leak detected — no RCD!',
                    msg: `The ${partLabel} is live and would shock anyone touching it. RCDs save lives by cutting power the moment they detect a leak. Always include one!`,
                });
            }
        }

        // ---------- Pass 3: rebuild nets with trip state and decide currents ----------
        uf = buildNets();
        lRoot = uf.find(`${ac.id}/L`);
        nRoot = uf.find(`${ac.id}/N`);
        peRoot = uf.find(`${ac.id}/PE`);

        // Energise loads now that trips are applied
        const energizedLoads = [];
        state.components.forEach(c => {
            if (c.type !== 'lamp' && c.type !== 'tool' && c.type !== 'heater') return;
            const t1 = uf.find(`${c.id}/in`);
            const t2 = uf.find(`${c.id}/out`);
            const live = (t1 === lRoot && t2 === nRoot) || (t1 === nRoot && t2 === lRoot);
            if (live) {
                c.energized = true;
                energizedLoads.push(c);
            }
        });

        // Sum approximate current to detect overload (very rough)
        let totalCurrent = 0;
        energizedLoads.forEach(c => {
            const power = c.state.power || 100;
            totalCurrent += power / 230; // I = P/V
        });

        // Overload trip (breaker rating)
        if (!shortCircuit && !groundFault && totalCurrent > 0) {
            const breakers = [...state.components.values()].filter(c => c.type === 'breaker');
            const overloaded = breakers.find(b => totalCurrent > (b.state.rating || 10));
            if (overloaded) {
                overloaded.state.tripped = true;
                alerts.push({
                    type: 'danger',
                    title: '⚡ Overload!',
                    msg: `Total current ≈ ${totalCurrent.toFixed(1)} A is more than the breaker can handle (${overloaded.state.rating} A). It tripped to protect the wires.`,
                });
                // Re-evaluate energisation
                uf = buildNets();
                lRoot = uf.find(`${ac.id}/L`);
                nRoot = uf.find(`${ac.id}/N`);
                peRoot = uf.find(`${ac.id}/PE`);
                state.components.forEach(c => { c.energized = false; });
                energizedLoads.length = 0;
                state.components.forEach(c => {
                    if (c.type !== 'lamp' && c.type !== 'tool' && c.type !== 'heater') return;
                    const t1 = uf.find(`${c.id}/in`);
                    const t2 = uf.find(`${c.id}/out`);
                    const live = (t1 === lRoot && t2 === nRoot) || (t1 === nRoot && t2 === lRoot);
                    if (live) { c.energized = true; energizedLoads.push(c); }
                });
            }
        }

        // Color wires by net
        state.wires.forEach(w => {
            const an = uf.find(`${w.from.compId}/${w.from.terminalId}`);
            const bn = uf.find(`${w.to.compId}/${w.to.terminalId}`);
            // The wire belongs to the net that both endpoints share
            const net = (an === bn) ? an : null;
            if (net === lRoot)      w.color = 'live';
            else if (net === nRoot) w.color = 'neutral';
            else if (net === peRoot) w.color = 'earth';
            else w.color = 'generic';
            // Energise wires in L or N net that carry actual current
            if (energizedLoads.length > 0 && (net === lRoot || net === nRoot)) {
                w.energized = true;
            }
        });

        // Unprotected short: clear "energised" steady state (current bypasses
        // loads through the short) and use flicker animation instead.
        if (shortCircuit && !trippedBreaker) {
            // Every wire in the L or N net is part of the arc — make them
            // sparkle (fast electric-arc flicker + spark bursts along them).
            state.wires.forEach(w => {
                const an = uf.find(`${w.from.compId}/${w.from.terminalId}`);
                const bn = uf.find(`${w.to.compId}/${w.to.terminalId}`);
                if (an === lRoot || bn === lRoot || an === nRoot || bn === nRoot) {
                    w.shorted = true;
                }
            });
            state.components.forEach(c => {
                if (c.type === 'lamp') { c.flickering = true; c.energized = false; }
                if (c.type === 'tool') c.energized = false;
                if (c.type === 'heater') c.energized = false;
            });
            energizedLoads.length = 0;
        }
        // Unprotected ground fault: dangerous chassis, but loads still operate.
        // Mark fault tool with subtle flicker; clear energised state for it.
        if (groundFault && !trippedRCD) {
            if (groundFaultTool) groundFaultTool.flickering = true;
        }

        // ---------- Status messaging ----------
        let statusKind = 'running';
        let statusText = 'Simulation running';

        if (shortCircuit) {
            statusKind = 'danger';
            statusText = trippedBreaker ? 'Short circuit — breaker tripped' : 'SHORT CIRCUIT — no protection!';
        } else if (groundFault) {
            statusKind = 'danger';
            statusText = trippedRCD ? 'Ground fault — RCD tripped' : 'GROUND FAULT — no protection!';
        } else if (energizedLoads.length > 0) {
            statusKind = 'running';
            statusText = `Current flowing through ${energizedLoads.length} load${energizedLoads.length>1?'s':''}`;
            alerts.push({
                type: 'success',
                title: '💡 It works!',
                msg: `Electricity flows from Live, through ${energizedLoads.length === 1 ? 'your load' : 'your loads'}, and back through Neutral. Great circuit!`,
            });
        } else {
            statusKind = 'warning';
            statusText = 'Circuit is open — no current';
            alerts.push({
                type: 'info',
                title: 'No current is flowing',
                msg: 'The circuit isn\'t a complete loop. Check switches (must be closed), breakers (must not be tripped), and that wires reach from Live to Neutral through a load.',
            });
        }

        // Safety tips when the circuit is healthy
        if (!shortCircuit && !groundFault && energizedLoads.length > 0) {
            const hasBreaker = [...state.components.values()].some(c => c.type === 'breaker');
            const hasRcd = [...state.components.values()].some(c => c.type === 'rcd');
            if (!hasBreaker) {
                alerts.push({ type: 'warning', title: '⚠️ No breaker in this circuit', msg: 'Real circuits always need a breaker for protection from overcurrent.' });
            }
            if (!hasRcd) {
                alerts.push({ type: 'warning', title: '⚠️ No RCD in this circuit', msg: 'Real circuits need an RCD to protect people from electric shock.' });
            }
        }

        return { ok: true, uf, lRoot, nRoot, peRoot, alerts, statusKind, statusText, shortCircuit, groundFault, energizedLoads, trippedBreaker, trippedRCD };
    }

    function runSimulationStep() {
        const result = simulate();
        state.lastResult = result;
        refreshAllWires();
        refreshAllComponents();
        setAlerts(result.alerts);
        setStatus(result.statusKind, result.statusText);

        // Sparks for unprotected short
        layerSparks.innerHTML = '';
        if (result.shortCircuit && !result.trippedBreaker) {
            // place sparks at a midpoint of one of the shorted wires
            for (const w of state.wires.values()) {
                if (w.shorted) {
                    const c1 = state.components.get(w.from.compId);
                    const c2 = state.components.get(w.to.compId);
                    if (!c1 || !c2) continue;
                    const a = getTerminalAbs(c1, w.from.terminalId);
                    const b = getTerminalAbs(c2, w.to.terminalId);
                    spawnSpark((a.x + b.x) / 2, (a.y + b.y) / 2);
                    break;
                }
            }
        }
        if (result.groundFault && !result.trippedRCD) {
            // spark at the faulty appliance's chassis (center of body)
            for (const c of state.components.values()) {
                if ((c.type === 'tool' || c.type === 'heater') && c.state.fault) {
                    const def = COMPONENT_DEFS[c.type];
                    spawnSpark(c.x + def.width / 2, c.y + def.height / 2);
                    break;
                }
            }
        }

        // Bright spark bursts along every wire that's part of the arc.
        const hasShort = [...state.wires.values()].some(w => w.shorted);
        if (hasShort) startSparkLoop();
        else stopSparkLoop();
    }

    function spawnSpark(x, y) {
        const g = elem('g', { class: 'spark', transform: `translate(${x}, ${y})` }, layerSparks);
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            elem('circle', {
                cx: Math.cos(angle) * 8,
                cy: Math.sin(angle) * 8,
                r: 3,
            }, g);
        }
        setTimeout(() => g.remove(), 380);
        // Repeat a few times
        setTimeout(() => { if (state.simulating) spawnSpark(x, y); }, 400);
    }

    // Welding-style sparks: short bright streaks flying out from the arc
    // point, pulled down by gravity, cooling white → yellow → orange → red.
    function spawnSparkBurst(x, y) {
        const burst = elem('g', { transform: `translate(${x}, ${y})` }, layerSparks);
        const num = 7 + Math.floor(Math.random() * 6); // 7–12 sparks
        for (let i = 0; i < num; i++) {
            // Random direction, biased a bit upward (sparks fly up before falling)
            const angle = Math.random() * Math.PI * 2 - Math.PI * 0.15;
            // Initial speed
            const speed = 80 + Math.random() * 140;
            // Lifetime
            const dur = 0.55 + Math.random() * 0.55;
            // Ballistic end position: integrated position over the lifetime,
            // with gravity pulling sparks downward (positive y in SVG).
            const G = 320;                                  // px/s²
            const dx = Math.cos(angle) * speed * dur;
            const dy = Math.sin(angle) * speed * dur + 0.5 * G * dur * dur;
            // Streak length aligned with initial velocity
            const len = 5 + Math.random() * 7;
            const stx = -Math.cos(angle) * len;
            const sty = -Math.sin(angle) * len;

            const spark = elem('g', { class: 'weld-spark' }, burst);
            spark.style.setProperty('--dx',        `${dx.toFixed(1)}px`);
            spark.style.setProperty('--dy',        `${dy.toFixed(1)}px`);
            spark.style.setProperty('--spark-dur', `${dur.toFixed(2)}s`);

            elem('line', {
                x1: stx.toFixed(1), y1: sty.toFixed(1),
                x2: 0, y2: 0,
                'stroke-width': (1.2 + Math.random() * 1.0).toFixed(2),
                'stroke-linecap': 'round',
            }, spark);
        }
        setTimeout(() => burst.remove(), 1300);
    }

    function startSparkLoop() {
        if (state.sparkTimer) return;
        state.sparkTimer = setInterval(() => {
            if (!state.simulating) { stopSparkLoop(); return; }
            const sparking = [...state.wires.values()].filter(w => w.shorted);
            if (sparking.length === 0) { stopSparkLoop(); return; }
            for (const w of sparking) {
                // The wire's id is on the wrapping <g>; the actual SVG path
                // (the one with getTotalLength/getPointAtLength) is inside it.
                const wireGroup = document.getElementById(w.id);
                if (!wireGroup) continue;
                const path = wireGroup.querySelector('.wire');
                if (!path) continue;
                try {
                    const len = path.getTotalLength();
                    if (len <= 0) continue;
                    // One burst per wire per tick — welding sparks are big.
                    const pt = path.getPointAtLength(Math.random() * len);
                    spawnSparkBurst(pt.x, pt.y);
                } catch { /* path not yet in DOM */ }
            }
        }, 130);
    }

    function stopSparkLoop() {
        if (state.sparkTimer) {
            clearInterval(state.sparkTimer);
            state.sparkTimer = null;
        }
    }

    function startSimulation() {
        state.simulating = true;
        simulateBtn.disabled = true;
        stopBtn.disabled = false;
        runSimulationStep();
    }

    function stopSimulation() {
        state.simulating = false;
        simulateBtn.disabled = false;
        stopBtn.disabled = true;
        stopSparkLoop();
        // Reset transient visual state but keep components in place.
        state.components.forEach(c => {
            c.energized = false;
            c.flickering = false;
        });
        state.wires.forEach(w => {
            w.energized = false;
            w.shorted = false;
        });
        layerSparks.innerHTML = '';
        refreshAllComponents();
        traceAndColorWires();  // keep L/N/PE colors live in the editor
        setStatus('idle', 'Idle — press ▶ Simulate to run');
        setAlerts([{
            type: 'info',
            title: 'Stopped',
            msg: 'Simulation stopped. Edit the circuit and press ▶ Simulate again.',
        }]);
    }

    /* ---------------------------------------------------------
       Example circuits
       --------------------------------------------------------- */

    function ex(type, x, y, st = {}) { return createComponent(type, x, y, st); }
    function wire(a, b) { return createWire({compId: a[0].id, terminalId: a[1]}, {compId: b[0].id, terminalId: b[1]}); }

    const EXAMPLES = {
        'working': () => {
            const ac = ex('ac-source', 60, 80);
            const br = ex('breaker',   220, 100);
            const rd = ex('rcd',       360, 100);
            const sw = ex('switch',    510, 115, { closed: true });
            const lm = ex('lamp',      640, 90);
            // Live path: AC.L → breaker.in → breaker.out → rcd.in → rcd.out → switch.in → switch.out → lamp.in
            wire([ac, 'L'],   [br, 'in']);
            wire([br, 'out'], [rd, 'in']);
            wire([rd, 'out'], [sw, 'in']);
            wire([sw, 'out'], [lm, 'in']);
            // Neutral return: lamp.out → AC.N (we'll route long via PE-less back wire)
            wire([lm, 'out'], [ac, 'N']);
        },
        'open-switch': () => {
            const ac = ex('ac-source', 60, 80);
            const br = ex('breaker',   220, 100);
            const rd = ex('rcd',       360, 100);
            const sw = ex('switch',    510, 115, { closed: false });
            const lm = ex('lamp',      640, 90);
            wire([ac, 'L'],   [br, 'in']);
            wire([br, 'out'], [rd, 'in']);
            wire([rd, 'out'], [sw, 'in']);
            wire([sw, 'out'], [lm, 'in']);
            wire([lm, 'out'], [ac, 'N']);
        },
        'short': () => {
            const ac = ex('ac-source', 60, 80);
            const br = ex('breaker',   220, 100);
            const rd = ex('rcd',       360, 100);
            // Uh oh — someone wired Live straight back to Neutral. No lamp,
            // no tool, no resistance. That's a SHORT CIRCUIT.
            wire([ac, 'L'],   [br, 'in']);
            wire([br, 'out'], [rd, 'in']);
            wire([rd, 'out'], [ac, 'N']);
        },
        'ground-fault': () => {
            const ac = ex('ac-source', 60, 80);
            const br = ex('breaker',   220, 100);
            const rd = ex('rcd',       360, 100);
            const tl = ex('tool',      540, 110, { fault: true });
            wire([ac, 'L'],   [br, 'in']);
            wire([br, 'out'], [rd, 'in']);
            wire([rd, 'out'], [tl, 'in']);
            wire([tl, 'out'], [ac, 'N']);
            wire([tl, 'pe'],  [ac, 'PE']);
        },
        'burning-short': () => {
            const ac = ex('ac-source', 60, 80);
            const sw = ex('switch',    300, 105, { closed: true });
            // No breaker, no RCD — closing the switch directly shorts L to N.
            wire([ac, 'L'],   [sw, 'in']);
            wire([sw, 'out'], [ac, 'N']);
        },
        'heater': () => {
            const ac = ex('ac-source', 60, 80);
            const br = ex('breaker',   220, 100);
            const rd = ex('rcd',       360, 100);
            const sw = ex('switch',    510, 115, { closed: true });
            const ht = ex('heater',    640, 100);
            wire([ac, 'L'],   [br, 'in']);
            wire([br, 'out'], [rd, 'in']);
            wire([rd, 'out'], [sw, 'in']);
            wire([sw, 'out'], [ht, 'in']);
            wire([ht, 'out'], [ac, 'N']);
            wire([ht, 'pe'],  [ac, 'PE']);
        },
        'broken-heater': () => {
            const ac = ex('ac-source', 60, 80);
            const br = ex('breaker',   220, 100);
            const rd = ex('rcd',       360, 100);
            const sw = ex('switch',    510, 115, { closed: true });
            const ht = ex('heater',    640, 100, { fault: true });
            wire([ac, 'L'],   [br, 'in']);
            wire([br, 'out'], [rd, 'in']);
            wire([rd, 'out'], [sw, 'in']);
            wire([sw, 'out'], [ht, 'in']);
            wire([ht, 'out'], [ac, 'N']);
            wire([ht, 'pe'],  [ac, 'PE']);
        },
        'unprotected': () => {
            const ac = ex('ac-source', 60, 80);
            const sw = ex('switch',    260, 105, { closed: true });
            const lm = ex('lamp',      430, 80);
            wire([ac, 'L'],   [sw, 'in']);
            wire([sw, 'out'], [lm, 'in']);
            wire([lm, 'out'], [ac, 'N']);
        },
        'stair-light': () => {
            // Classic two-way (stair) switching: a lamp controlled from two
            // places. Both switches at A or both at B → lamp on. Mismatched
            // positions → lamp off. Flip either switch to invert.
            const ac = ex('ac-source', 50, 80);
            const br = ex('breaker',   200, 100);
            const rd = ex('rcd',       340, 100);
            const s1 = ex('spdt',      490, 95, { position: 0 });
            const s2 = ex('spdt',      640, 95, { position: 0 });
            const lm = ex('lamp',      790, 80);
            wire([ac, 'L'],   [br, 'in']);
            wire([br, 'out'], [rd, 'in']);
            wire([rd, 'out'], [s1, 'c']);
            wire([s1, 'a'],   [s2, 'a']);
            wire([s1, 'b'],   [s2, 'b']);
            wire([s2, 'c'],   [lm, 'in']);
            wire([lm, 'out'], [ac, 'N']);
        },
        'selector-demo': () => {
            // Selector switch picks which of three appliances gets power.
            // Cycle the knob in the side panel to swap between them.
            const ac  = ex('ac-source', 50, 110);
            const br  = ex('breaker',   200, 130);
            const rd  = ex('rcd',       340, 130);
            const sel = ex('selector',  490, 110, { position: 0 });
            const lm  = ex('lamp',      660, 30);
            const tl  = ex('tool',      660, 130);
            const ht  = ex('heater',    660, 220);
            wire([ac, 'L'],   [br, 'in']);
            wire([br, 'out'], [rd, 'in']);
            wire([rd, 'out'], [sel, 'c']);
            wire([sel, 'o1'], [lm, 'in']);
            wire([sel, 'o2'], [tl, 'in']);
            wire([sel, 'o3'], [ht, 'in']);
            wire([lm, 'out'], [ac, 'N']);
            wire([tl, 'out'], [ac, 'N']);
            wire([ht, 'out'], [ac, 'N']);
        },
    };

    function loadExample(name) {
        const fn = EXAMPLES[name];
        if (!fn) return;
        clearAll();
        fn();
        setAlerts([{
            type: 'tip',
            title: 'Example loaded',
            msg: 'Press ▶ Simulate to see what happens.',
        }]);
    }

    /* ---------------------------------------------------------
       Save / load / share — scene serialization
       --------------------------------------------------------- */

    const SCENE_VERSION = 1;

    // Compact JSON: short keys to keep shareable URLs short.
    //   v: version, o: orthogonal flag,
    //   c: components [{i,t,x,y,s}], w: wires [{f:[id,term], t:[id,term]}]
    function serializeScene() {
        return {
            v: SCENE_VERSION,
            o: state.orthogonal ? 1 : 0,
            c: [...state.components.values()].map(c => ({
                i: c.id, t: c.type, x: c.x, y: c.y, s: c.state,
            })),
            w: [...state.wires.values()].map(w => ({
                f: [w.from.compId, w.from.terminalId],
                t: [w.to.compId,   w.to.terminalId],
            })),
        };
    }

    function loadScene(data) {
        if (!data || data.v !== SCENE_VERSION || !Array.isArray(data.c)) return false;
        if (state.simulating) stopSimulation();
        clearAll();

        state.orthogonal = !!data.o;
        const orthoToggle = $('#orthogonal-toggle');
        if (orthoToggle) orthoToggle.checked = state.orthogonal;

        let maxN = 0;
        const bumpId = (id) => {
            const m = /(\d+)$/.exec(id || '');
            if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
        };

        data.c.forEach(rec => {
            const def = COMPONENT_DEFS[rec.t];
            if (!def) return;
            const id = rec.i || nextId('c');
            bumpId(id);
            const comp = {
                id, type: rec.t,
                x: Math.round(rec.x || 0),
                y: Math.round(rec.y || 0),
                state: { ...def.initialState, ...(rec.s || {}) },
                energized: false, shorted: false,
            };
            state.components.set(id, comp);
            renderComponent(comp);
        });

        (data.w || []).forEach(rec => {
            if (!rec || !rec.f || !rec.t) return;
            const fromCompId = rec.f[0];
            const toCompId   = rec.t[0];
            if (!state.components.has(fromCompId) || !state.components.has(toCompId)) return;
            const id = nextId('w');
            bumpId(id);
            const wire = {
                id,
                from: { compId: fromCompId, terminalId: rec.f[1] },
                to:   { compId: toCompId,   terminalId: rec.t[1] },
                color: 'generic',
            };
            state.wires.set(id, wire);
            renderWire(wire);
        });

        state.nextId = Math.max(state.nextId, maxN + 1);
        updateHint();
        traceAndColorWires();
        setStatus('idle', 'Idle — press ▶ Simulate to run');
        return true;
    }

    // URL-safe base64 of UTF-8 JSON, no padding.
    function sceneToHash() {
        const json = JSON.stringify(serializeScene());
        const bytes = new TextEncoder().encode(json);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function hashToScene(hash) {
        try {
            let s = String(hash).replace(/-/g, '+').replace(/_/g, '/');
            while (s.length % 4) s += '=';
            const bin = atob(s);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const json = new TextDecoder().decode(bytes);
            return JSON.parse(json);
        } catch {
            return null;
        }
    }

    function downloadScene() {
        if (state.components.size === 0) {
            setAlerts([{ type: 'info', title: 'Empty circuit',
                         msg: 'Add some parts first, then save.' }]);
            return;
        }
        const data = serializeScene();
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `circuit-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setAlerts([{ type: 'info', title: 'Saved!',
                     msg: `Downloaded ${a.download}. Load it back any time with 📂 Load.` }]);
    }

    function openLoadDialog() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.style.display = 'none';
        input.addEventListener('change', () => {
            const file = input.files && input.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = ev => {
                let data = null;
                try { data = JSON.parse(ev.target.result); } catch { /* fallthrough */ }
                if (data && loadScene(data)) {
                    setAlerts([{ type: 'info', title: 'Loaded',
                                 msg: `Circuit loaded from ${file.name}.` }]);
                } else {
                    setAlerts([{ type: 'warning', title: "Couldn't load",
                                 msg: "That file doesn't look like a saved circuit." }]);
                }
            };
            reader.readAsText(file);
        });
        document.body.appendChild(input);
        input.click();
        setTimeout(() => input.remove(), 0);
    }

    function shareLink() {
        if (state.components.size === 0) {
            setAlerts([{ type: 'info', title: 'Empty circuit',
                         msg: 'Add some parts first, then share.' }]);
            return;
        }
        const hash = sceneToHash();
        const url = `${location.origin}${location.pathname}?scene=${hash}`;
        const onCopied = () => setAlerts([{
            type: 'info', title: 'Link copied!',
            msg: 'Paste it anywhere to share your circuit. Anyone with the link can open it.',
        }]);
        const onFallback = () => {
            // No clipboard available (e.g. plain HTTP) — show a copyable prompt.
            window.prompt('Copy this link to share your circuit:', url);
        };
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(url).then(onCopied, onFallback);
        } else {
            onFallback();
        }
    }

    /* ---------------------------------------------------------
       Wiring up
       --------------------------------------------------------- */

    function init() {
        bindToolbox();
        bindCanvas();

        simulateBtn.addEventListener('click', startSimulation);
        stopBtn.addEventListener('click', stopSimulation);
        resetBtn.addEventListener('click', () => {
            if (state.simulating) stopSimulation();
            clearAll();
        });
        exampleSelect.addEventListener('change', e => {
            if (e.target.value) {
                loadExample(e.target.value);
                e.target.value = '';
            }
        });

        const orthoToggle = $('#orthogonal-toggle');
        if (orthoToggle) {
            orthoToggle.addEventListener('change', e => {
                state.orthogonal = e.target.checked;
                refreshAllWires();
            });
        }

        const saveBtn = $('#save-btn');
        if (saveBtn) saveBtn.addEventListener('click', downloadScene);
        const loadBtn = $('#load-btn');
        if (loadBtn) loadBtn.addEventListener('click', openLoadDialog);
        const shareBtn = $('#share-btn');
        if (shareBtn) shareBtn.addEventListener('click', shareLink);

        // Click on empty SVG area cancels pending wire / deselects
        canvas.addEventListener('click', e => {
            const tgt = findEventTarget(e);
            if (tgt.kind === 'canvas') {
                if (state.pendingWire) cancelPendingWire();
            }
        });

        // URL params:
        //   ?scene=<base64>         shared circuit
        //   ?example=<name>         built-in example
        //   ?simulate=1&ortho=1     auto-run / right-angle wires
        const params = new URLSearchParams(window.location.search);
        if (params.get('ortho') === '1') {
            state.orthogonal = true;
            const t = document.getElementById('orthogonal-toggle');
            if (t) t.checked = true;
        }
        const sceneHash = params.get('scene');
        if (sceneHash) {
            const data = hashToScene(sceneHash);
            if (data && loadScene(data)) {
                setAlerts([{
                    type: 'tip', title: 'Shared circuit loaded',
                    msg: 'This circuit came from a shared link. Tweak it and re-share!',
                }]);
                if (params.get('simulate') === '1') {
                    requestAnimationFrame(() => startSimulation());
                }
            } else {
                setAlerts([{
                    type: 'warning', title: "Couldn't load link",
                    msg: 'The shared link looks broken or is from an older version.',
                }]);
            }
        } else {
            const exName = params.get('example');
            if (exName && EXAMPLES[exName]) {
                loadExample(exName);
                if (params.get('simulate') === '1') {
                    // Delay one frame so paint flushes before the sim runs
                    requestAnimationFrame(() => startSimulation());
                }
            }
        }

        updateHint();
    }

    init();
})();

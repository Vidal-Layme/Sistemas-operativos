let currentAlgo = 'FCFS';
let requests = [];
let currentSequence = [];
let animTimer = null;

const algoMeta = {
  FCFS: {
    label: 'FCFS',
    desc: '<strong>FCFS (First-Come, First-Served):</strong> Atiende las peticiones en el orden exacto en que llegan a la cola, sin reordenarlas.',
    bigO: 'O(n)',
    bigODesc: 'Recorre la lista de n peticiones exactamente una vez en orden de llegada; cada cálculo de distancia absoluta toma tiempo constante O(1).'
  },
  SSTF: {
    label: 'SSTF',
    desc: '<strong>SSTF (Shortest Seek Time First):</strong> En cada paso elige la petición pendiente más cercana a la posición actual del cabezal.',
    bigO: 'O(n²)',
    bigODesc: 'En cada una de las n iteraciones busca linealmente entre las peticiones pendientes cuál tiene menor distancia al cabezal: n + (n-1) + ... + 1.'
  },
  SCAN: {
    label: 'SCAN',
    desc: '<strong>SCAN (Algoritmo del Ascensor):</strong> Avanza en una dirección atendiendo solicitudes hasta el extremo del disco y regresa atendiendo en sentido contrario.',
    bigO: 'O(n log n)',
    bigODesc: 'Divide las n peticiones en dos subgrupos respecto al cabezal y los ordena antes de recorrerlos en una pasada de ida y vuelta.'
  },
  CSCAN: {
    label: 'C-SCAN',
    desc: '<strong>C-SCAN (SCAN Circular):</strong> Avanza en un solo sentido atendiendo peticiones; al llegar al extremo vuelve al inicio sin atender en el retorno.',
    bigO: 'O(n log n)',
    bigODesc: 'Ordena las peticiones en dos listas ascendentes según su posición respecto al cabezal para atenderlas de forma circular unidireccional.'
  },
  NSCAN: {
    label: 'SCAN DE N PASOS',
    desc: '<strong>SCAN de N Pasos:</strong> Divide la cola en grupos consecutivos de tamaño N y aplica SCAN dentro de cada bloque.',
    bigO: 'O(n log N)',
    bigODesc: 'Segmenta las n peticiones en (n/N) bloques de tamaño fijo N y ordena cada bloque aplicando SCAN localmente: (n/N) × O(N log N) = O(n log N).'
  }
};

function generateRandomRequests() {
  stopAnimation();
  const count = Math.max(10, parseInt(document.getElementById('reqCount').value, 10) || 1000);
  const maxTrack = Math.max(50, parseInt(document.getElementById('maxTrack').value, 10) || 199);
  const headInput = document.getElementById('headStart');

  if (parseInt(headInput.value, 10) > maxTrack) {
    headInput.value = Math.floor(maxTrack / 2);
  }

  requests = Array.from({ length: count }, () => Math.floor(Math.random() * (maxTrack + 1)));
  runSimulation();

  if (document.getElementById('compareSection').classList.contains('visible')) {
    renderComparisonTable();
  }
}

function simulateAlgorithm(algo, reqList, headStart, maxTrack, direction, nSteps) {
  const sequence = [headStart];
  const moves = [];
  let current = headStart;

  const addStep = (nextPos) => {
    const dist = Math.abs(nextPos - current);
    moves.push({ from: current, to: nextPos, dist });
    sequence.push(nextPos);
    current = nextPos;
  };

  if (algo === 'FCFS') {
    for (const r of reqList) addStep(r);
  } else if (algo === 'SSTF') {
    const pending = [...reqList];
    while (pending.length > 0) {
      let bestIdx = 0;
      let minDist = Math.abs(pending[0] - current);
      for (let i = 1; i < pending.length; i++) {
        const d = Math.abs(pending[i] - current);
        if (d < minDist) {
          minDist = d;
          bestIdx = i;
        }
      }
      const next = pending.splice(bestIdx, 1)[0];
      addStep(next);
    }
  } else if (algo === 'SCAN') {
    const left = reqList.filter(r => r < current).sort((a, b) => b - a);
    const right = reqList.filter(r => r >= current).sort((a, b) => a - b);

    if (direction === 'up') {
      for (const r of right) addStep(r);
      if (left.length > 0) {
        if (current !== maxTrack) addStep(maxTrack);
        for (const r of left) addStep(r);
      }
    } else {
      for (const r of left) addStep(r);
      if (right.length > 0) {
        if (current !== 0) addStep(0);
        for (const r of right) addStep(r);
      }
    }
  } else if (algo === 'CSCAN') {
    const left = reqList.filter(r => r < current).sort((a, b) => a - b);
    const right = reqList.filter(r => r >= current).sort((a, b) => a - b);

    if (direction === 'up') {
      for (const r of right) addStep(r);
      if (left.length > 0) {
        if (current !== maxTrack) addStep(maxTrack);
        addStep(0);
        for (const r of left) addStep(r);
      }
    } else {
      const leftDesc = [...left].reverse();
      const rightDesc = [...right].reverse();
      for (const r of leftDesc) addStep(r);
      if (rightDesc.length > 0) {
        if (current !== 0) addStep(0);
        addStep(maxTrack);
        for (const r of rightDesc) addStep(r);
      }
    }
  } else if (algo === 'NSCAN') {
    const stepSize = Math.max(2, nSteps);
    let dir = direction;
    for (let i = 0; i < reqList.length; i += stepSize) {
      const chunk = reqList.slice(i, i + stepSize);
      const left = chunk.filter(r => r < current).sort((a, b) => b - a);
      const right = chunk.filter(r => r >= current).sort((a, b) => a - b);

      if (dir === 'up') {
        for (const r of right) addStep(r);
        if (left.length > 0) {
          if (current !== maxTrack) addStep(maxTrack);
          for (const r of left) addStep(r);
          dir = 'down';
        }
      } else {
        for (const r of left) addStep(r);
        if (right.length > 0) {
          if (current !== 0) addStep(0);
          for (const r of right) addStep(r);
          dir = 'up';
        }
      }
    }
  }

  const cost = moves.reduce((acc, m) => acc + m.dist, 0);
  const avgLen = cost / reqList.length;
  const distances = moves.map(m => m.dist);
  const meanDist = distances.length > 0 ? distances.reduce((a, b) => a + b, 0) / distances.length : 0;
  const variance = distances.length > 0
    ? distances.reduce((acc, d) => acc + Math.pow(d - meanDist, 2), 0) / distances.length
    : 0;
  const stdDev = Math.sqrt(variance);

  return { sequence, moves, cost, avgLen, stdDev };
}

function runSimulation() {
  stopAnimation();
  const trackTime = parseFloat(document.getElementById('trackTime').value) || 2;
  const maxTrack = Math.max(50, parseInt(document.getElementById('maxTrack').value, 10) || 199);
  const headStart = Math.min(maxTrack, Math.max(0, parseInt(document.getElementById('headStart').value, 10) || 50));
  const direction = document.getElementById('direction').value;
  const nSteps = parseInt(document.getElementById('nSteps').value, 10) || 20;

  const result = simulateAlgorithm(currentAlgo, requests, headStart, maxTrack, direction, nSteps);
  currentSequence = result.sequence;

  // Actualizar textos e información
  const meta = algoMeta[currentAlgo];
  document.getElementById('activeAlgoBadge').textContent = `Activo: ${meta.label}`;
  document.getElementById('chartAlgoLabel').textContent = meta.label;
  document.getElementById('algoDescription').innerHTML = meta.desc;
  document.getElementById('metricsSummaryBadge').textContent = `Base: ${requests.length.toLocaleString('es-BO')} peticiones`;
  document.getElementById('movesCountHint').textContent = `${result.moves.length.toLocaleString('es-BO')} movimientos registrados`;

  // Lista de peticiones y saltos
  document.getElementById('requestsList').innerHTML =
    `<strong>Cola aleatoria (${requests.length}):</strong> ${requests.join(', ')}`;

  document.getElementById('stepsList').innerHTML = result.moves
    .map((m, idx) => `<div class="move-pill"><span>#${idx + 1}: ${m.from}→${m.to}</span><strong>+${m.dist}</strong></div>`)
    .join('');

  // KPIs
  const totalTime = result.cost * trackTime;
  document.getElementById('mCost').textContent = result.cost.toLocaleString('es-BO');
  document.getElementById('mAvgLen').textContent = result.avgLen.toFixed(2);
  document.getElementById('mAvgFormula').textContent = `${result.cost.toLocaleString('es-BO')} / ${requests.length} peticiones`;
  document.getElementById('mTotalTime').textContent = `${totalTime.toLocaleString('es-BO')} ms`;
  document.getElementById('mTimeFormula').textContent = `${result.cost.toLocaleString('es-BO')} × ${trackTime} ms`;
  document.getElementById('mStdDev').textContent = result.stdDev.toFixed(2);

  document.getElementById('mBigO').innerHTML =
    `<strong>Complejidad Temporal (Notación Big O): ${meta.bigO}</strong> — ${meta.bigODesc}`;

  drawChart(currentSequence, maxTrack);
}

function getZoomedData(seq) {
  const zoomVal = document.getElementById('chartZoom').value;
  return zoomVal === 'all' ? seq : seq.slice(0, parseInt(zoomVal, 10) + 1);
}

function drawChart(sequence, maxTrack, limitCount = null) {
  const canvas = document.getElementById('diskCanvas');
  const ctx = canvas.getContext('2d');
  const baseData = getZoomedData(sequence);
  const data = limitCount !== null ? baseData.slice(0, limitCount) : baseData;

  const w = canvas.width;
  const h = canvas.height;
  const padL = 56;
  const padR = 26;
  const padT = 26;
  const padB = 40;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);

  // Cuadrícula Y
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  ctx.fillStyle = '#475569';
  ctx.font = '11px Segoe UI, sans-serif';
  ctx.textAlign = 'right';

  const yTicks = 5;
  for (let i = 0; i <= yTicks; i++) {
    const trackVal = Math.round((maxTrack / yTicks) * i);
    const y = padT + plotH - (trackVal / maxTrack) * plotH;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(w - padR, y);
    ctx.stroke();
    ctx.fillText(trackVal.toString(), padL - 8, y + 4);
  }

  // Cuadrícula X
  ctx.textAlign = 'center';
  const totalSlots = Math.max(1, baseData.length - 1);
  const xTicks = Math.min(10, totalSlots);
  for (let i = 0; i <= xTicks; i++) {
    const idx = Math.round((totalSlots / xTicks) * i);
    const x = padL + (idx / totalSlots) * plotW;
    ctx.beginPath();
    ctx.moveTo(x, padT);
    ctx.lineTo(x, padT + plotH);
    ctx.stroke();
    ctx.fillText(idx.toString(), x, padT + plotH + 18);
  }

  // Títulos de ejes
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 12px Segoe UI, sans-serif';
  ctx.fillText('Orden de atención (pasos)', padL + plotW / 2, h - 6);

  ctx.save();
  ctx.translate(16, padT + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('Pista del disco', 0, 0);
  ctx.restore();

  if (data.length === 0) return;

  // Línea de trayectoria
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = baseData.length > 300 ? 1.2 : 2.2;
  ctx.beginPath();

  data.forEach((track, idx) => {
    const x = padL + (idx / totalSlots) * plotW;
    const y = padT + plotH - (track / maxTrack) * plotH;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  // Puntos intermedios si el tramo es detallado
  if (baseData.length <= 120) {
    ctx.fillStyle = '#1d4ed8';
    data.forEach((track, idx) => {
      const x = padL + (idx / totalSlots) * plotW;
      const y = padT + plotH - (track / maxTrack) * plotH;
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Punto inicial (verde)
  const startX = padL;
  const startY = padT + plotH - (data[0] / maxTrack) * plotH;
  ctx.fillStyle = '#16a34a';
  ctx.beginPath();
  ctx.arc(startX, startY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Punto actual/final (rojo)
  const lastIdx = data.length - 1;
  const endX = padL + (lastIdx / totalSlots) * plotW;
  const endY = padT + plotH - (data[lastIdx] / maxTrack) * plotH;
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(endX, endY, 5, 0, Math.PI * 2);
  ctx.fill();
}

function stopAnimation() {
  if (animTimer) {
    clearInterval(animTimer);
    animTimer = null;
  }
}

function startAnimation() {
  stopAnimation();
  const maxTrack = Math.max(50, parseInt(document.getElementById('maxTrack').value, 10) || 199);
  const baseData = getZoomedData(currentSequence);
  let step = 1;
  const increment = Math.max(1, Math.floor(baseData.length / 80));

  animTimer = setInterval(() => {
    drawChart(currentSequence, maxTrack, step);
    if (step >= baseData.length) {
      stopAnimation();
    } else {
      step = Math.min(baseData.length, step + increment);
    }
  }, 35);
}

function renderComparisonTable() {
  const trackTime = parseFloat(document.getElementById('trackTime').value) || 2;
  const maxTrack = Math.max(50, parseInt(document.getElementById('maxTrack').value, 10) || 199);
  const headStart = Math.min(maxTrack, Math.max(0, parseInt(document.getElementById('headStart').value, 10) || 50));
  const direction = document.getElementById('direction').value;
  const nSteps = parseInt(document.getElementById('nSteps').value, 10) || 20;

  const algos = [
    { id: 'FCFS', name: 'FCFS' },
    { id: 'SSTF', name: 'SSTF' },
    { id: 'SCAN', name: 'SCAN' },
    { id: 'CSCAN', name: 'C-SCAN' },
    { id: 'NSCAN', name: `SCAN de N pasos (N=${nSteps})` }
  ];

  const results = algos.map(a => ({
    ...a,
    res: simulateAlgorithm(a.id, requests, headStart, maxTrack, direction, nSteps)
  }));

  const minCost = Math.min(...results.map(r => r.res.cost));

  const tbody = document.getElementById('compareBody');
  tbody.innerHTML = results.map(item => {
    const isBest = item.res.cost === minCost;
    const totalTime = (item.res.cost * trackTime).toLocaleString('es-BO');
    return `
      <tr class="${isBest ? 'best-row' : ''}">
        <td><strong>${item.name}</strong> ${isBest ? '★ Menor costo' : ''}</td>
        <td>${item.res.cost.toLocaleString('es-BO')}</td>
        <td>${item.res.avgLen.toFixed(2)}</td>
        <td>${totalTime} ms</td>
        <td>${item.res.stdDev.toFixed(2)}</td>
        <td><code>${algoMeta[item.id].bigO}</code></td>
      </tr>
    `;
  }).join('');
}

// Eventos de pestañas de algoritmo
document.querySelectorAll('.algo-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.algo-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentAlgo = btn.dataset.algo;

    document.getElementById('nSteps').disabled = currentAlgo !== 'NSCAN';
    document.getElementById('direction').disabled = !['SCAN', 'CSCAN', 'NSCAN'].includes(currentAlgo);

    runSimulation();
  });
});

// Eventos de inputs
['trackTime', 'headStart', 'nSteps', 'direction', 'chartZoom'].forEach(id => {
  document.getElementById(id).addEventListener('change', () => {
    runSimulation();
    if (document.getElementById('compareSection').classList.contains('visible')) {
      renderComparisonTable();
    }
  });
});

['maxTrack', 'reqCount'].forEach(id => {
  document.getElementById(id).addEventListener('change', generateRandomRequests);
});

document.getElementById('btnGenerate').addEventListener('click', generateRandomRequests);

document.getElementById('btnCompare').addEventListener('click', () => {
  const sec = document.getElementById('compareSection');
  sec.classList.toggle('visible');
  if (sec.classList.contains('visible')) {
    renderComparisonTable();
    sec.scrollIntoView({ behavior: 'smooth' });
  }
});

document.getElementById('btnDownload').addEventListener('click', () => {
  const canvas = document.getElementById('diskCanvas');
  const link = document.createElement('a');
  link.download = `grafica_${currentAlgo.toLowerCase()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

document.getElementById('btnAnimate').addEventListener('click', startAnimation);
document.getElementById('btnResetAnim').addEventListener('click', () => {
  stopAnimation();
  const maxTrack = Math.max(50, parseInt(document.getElementById('maxTrack').value, 10) || 199);
  drawChart(currentSequence, maxTrack);
});

// Inicialización
generateRandomRequests();
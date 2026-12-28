const menu = document.querySelector('#toggle');
const nav = document.querySelector('#nav');
menu.hidden = false;
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    menu.focus();
    setMenu(false);
  }
});
nav.addEventListener('focusout', event => {
  if (event.relatedTarget && !nav.contains(event.relatedTarget) && event.relatedTarget !== menu) setMenu(false);
});

// The examples below only use local sample data.
const examples = {
  forecast: {
    title: 'eBay Treasury Forecasting',
    label: 'Forecast horizon',
    options: ['40 days', '20 days', '10 days'],
    render: cashFlow
  },
  cypher: {
    title: 'NL to Cypher',
    label: 'Example question',
    options: ['Which claims were denied?', 'Who filed claim 102?', 'Which visits led to claims?'],
    render: query
  },
  claims: {
    title: 'Healthcare Claims Denial Predictor',
    label: 'Sample claim',
    options: ['Claim 104', 'Claim 221', 'Claim 305'],
    render: claims
  },
  harp: {
    title: 'HARP Assistive Robot',
    label: 'Simulate a gesture',
    options: ['Raise hand', 'Reach out', 'Rest'],
    render: robot
  }
};

// Reuse the demo graphics for motion. Static screenshots remain the fallback.
if (CSS.supports('width: 1cqw') && 'IntersectionObserver' in window) {
  const threshold = 0.45;
  const once = new IntersectionObserver(entries => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio < threshold) continue;
      once.unobserve(target);
      target.classList.add('in-view');
    }
  }, { threshold });

  for (const shot of document.querySelectorAll('.shot')) {
    const key = shot.hash.slice(1);
    const panel = document.createElement('div');
    panel.className = 'display mini ' + key;
    panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML = examples[key].render(0, 'preview-grid');
    shot.append(panel);
    shot.classList.add('has-preview');
    once.observe(shot);
  }
  once.observe(document.querySelector('.credential'));
}

const dialog = document.querySelector('dialog');
const preview = document.querySelector('#preview');
function openDemo(key) {
  const demo = examples[key];
  document.querySelector('#demo-title').textContent = demo.title;
  preview.className = key;
  preview.innerHTML = '<div class="controls"><label for="example">' + demo.label +
    '</label><select id="example">' + demo.options.map(v => '<option>' + v + '</option>').join('') +
    '</select></div><div class="display" aria-live="polite"></div>';
  const select = preview.querySelector('select');
  const show = () => {
    preview.querySelector('.display').innerHTML = demo.render(select.selectedIndex);
  };
  select.addEventListener('change', show);
  show();
  dialog.showModal();
}

document.querySelectorAll('.projects a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, '', link.hash);
    openDemo(link.hash.slice(1));
  });
});
function syncDemo() {
  const key = location.hash.slice(1);
  if (Object.hasOwn(examples, key)) openDemo(key);
  else if (dialog.open) dialog.close();
}
dialog.addEventListener('close', () => {
  if (Object.hasOwn(examples, location.hash.slice(1))) {
    history.replaceState(null, '', '#projects');
    if (!document.querySelector('#projects').contains(document.activeElement)) {
      document.querySelector('.shot').focus();
    }
  }
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
});
window.addEventListener('hashchange', syncDemo);
syncDemo();

function cashFlow(index) {
  const days = [40, 20, 10][index];
  const actual = [41,47,44,54,61,49,47,52,57,51,55,67,64,77,75,71,80,82,74,68,71];
  const future = [71,76,83,79,75,81,88,90,85,89,94,89,92,98,103,96,100,109,105,112,116].slice(0, days / 2 + 1);
  const end = future.at(-1);
  const path = (list, start, width, offset = 0) => list.map((v,i) =>
    (start + width*i/(list.length-1)) + ',' + (235 - v*1.8 + offset*i/(list.length-1))).join(' ');
  const band = path(future,300,255,-24) + ' ' + path(future,300,255,24).split(' ').reverse().join(' ');
  return `<p>Projected cash flow</p><strong>$${end.toLocaleString('en-US')},000</strong>
    <svg aria-hidden="true" viewBox="0 0 570 232">
      ${[30,60,90,120].map(n=>`<text x="0" y="${240-n*1.8}">${n}k</text><path d="M48 ${235-n*1.8}h507" stroke="#dae2f0"/>`).join('')}
      <polygon class="band" points="${band}" fill="#dbe7ff"/>
      <path d="M300 12V193" stroke="#67758e" stroke-dasharray="4 6"/>
      <polyline points="${path(actual,48,252)}" stroke="#101c35" stroke-width="4"/>
      <polyline class="prediction" pathLength="1" points="${path(future,300,255)}" stroke="#174fe0" stroke-width="4"/>
      <circle class="endpoint" cx="555" cy="${235-end*1.8}" r="6" fill="#174fe0"/>
      <text x="48" y="220">Actual</text><text x="300" y="220" text-anchor="middle">Today</text>
      <text x="555" y="220" text-anchor="end">Day ${days}</text>
    </svg>`;
}

function query(i) {
  const samples = [
    ['(c:Claim {status: "Denied"})', 'c.id', ['Claim 102','Claim 105','Denied']],
    ['(p:Person)-[:FILED]->(c:Claim {id: 102})', 'p.name', ['Avery','Claim 102','Filed']],
    ['(v:Visit)-[:HAS_CLAIM]->(c:Claim)', 'v.id, c.id', ['Visit 21','Visit 39','Claims']]
  ];
  const [match, result, labels] = samples[i];
  return `<code><b>MATCH</b> ${match}<br><b>RETURN</b> ${result}</code>
    <svg viewBox="0 0 560 190" role="img" aria-label="Example graph: ${labels.join(', ')}">
      <path class="edges" d="M280 65 95 128M280 65 465 128" pathLength="2" stroke="#90b7ff" stroke-width="3"/>
      ${labels.map((label,k)=>`<g transform="translate(${[95,465,280][k]} ${k===2?65:128})">
        <g class="${k===2?'hub':'node'}">
          <circle r="59" fill="#ffffff0d" stroke="#9fbfff" stroke-width="1"/>
          <circle r="51" fill="${k===2?'#174fe0':'#ffffff'}"/>
          <text text-anchor="middle" y="6" fill="${k===2?'white':'#101c35'}">${label}</text>
        </g>
      </g>`).join('')}
    </svg>`;
}

function robot(i, gridId = 'grid') {
  const arm = [[[198,92],[210,32]], [[205,130],[248,130]], [[185,174],[198,224]]][i];
  const points = [[136,89],[94,105],[84,166],[97,219],[178,105],...arm,[136,202],[111,270],[164,270]];
  const response = ['I see your hand. How can I help?', 'What would you like me to pick up?', 'I’m here when you need me.'][i];
  return `<div class="pose">
    <svg viewBox="0 0 272 306" aria-hidden="true">
      <pattern id="${gridId}" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#bdd3ff"/></pattern>
      <rect width="272" height="306" fill="url(#${gridId})"/>
      <path d="M12 42V12h30M230 12h30v30M12 264v30h30M230 294h30v-30" stroke="#174fe0" stroke-width="3"/>
      <circle cx="136" cy="55" r="23" fill="#b2cdff" stroke="#174fe0" stroke-width="4"/>
      <polyline points="${[3,2,1,0,4,5].map(n=>points[n]).join(' ')}" stroke="#174fe0" stroke-width="9"/>
      <g class="${i === 0 ? 'wave' : ''}">
        <line x1="${arm[0][0]}" y1="${arm[0][1]}" x2="${arm[1][0]}" y2="${arm[1][1]}" stroke="#174fe0" stroke-width="9"/>
        <circle cx="${arm[1][0]}" cy="${arm[1][1]}" r="7" fill="white" stroke="#174fe0" stroke-width="4"/>
      </g>
      <path d="M136 89V202L111 270M136 202 164 270" stroke="#174fe0" stroke-width="9"/>
      ${points.filter((_, n) => n !== 6).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7" fill="white" stroke="#174fe0" stroke-width="4"/>`).join('')}
    </svg>
    <div><p>Action detected</p><strong>${['Hand raised','Reaching','At rest'][i]}</strong>
    <p>Robot response</p><q>${response}</q></div></div>`;
}


// Illustrative contributions in percentage points relative to a 30% baseline.
function claims(index) {
  const factors = [
    [['Missing authorization', 32], ['Late filing', 16], ['Coverage verified', -6]],
    [['Authorization on file', -14], ['Timely filing', -7], ['Code mismatch', 5]],
    [['Incomplete records', 18], ['Code mismatch', 11], ['Timely filing', -7]]
  ][index];
  const risk = factors.reduce((total, [, value]) => total + value, 30);
  return `<p>Estimated denial risk</p><strong>${risk}%</strong>
    <p>Change from 30% baseline in percentage points</p>
    ${factors.map(([name, value]) => `<div class="factor">
      <span>${name}</span><b>${value > 0 ? '+' : ''}${value}</b>
      <div aria-hidden="true"><i style="width:${Math.abs(value)*2.5}%;background:${value>0?'var(--blue)':'var(--ink)'}"></i></div>
    </div>`).join('')}`;
}

let events = JSON.parse(document.getElementById('events-data').textContent);
if (typeof events === 'string') {
  events = JSON.parse(events);
}

const calendarEl = document.getElementById('calendar');

let academic = [];
const academicEl = document.getElementById('academic-data');
if (academicEl) {
  try {
    academic = JSON.parse(academicEl.textContent) || [];
    if (typeof academic === 'string') academic = JSON.parse(academic) || [];
  } catch (err) {
    academic = [];
  }
}

function getEventStyle(title, e) {
  if (e && e.academic) {
    return { label: e.label || e.title, kind: 'academic' };
  }
  if (title === 'General Club Meeting') {
    return { label: 'GA Meeting', kind: 'hollow' };
  }
  if (title === 'Weekly Study Group') {
    return { label: 'Study Group', kind: 'solid' };
  }
  if (title === 'First Weekly Study Group') {
    return { label: 'First Study Group', kind: 'diamond' };
  }
  if (title === 'Final Weekly Study Group') {
    return { label: 'Final Study Group', kind: 'diamond' };
  }
  return { label: title, kind: 'dot' };
}

const eventsByDate = {};
events.forEach(e => {
  if (!eventsByDate[e.date]) {
    eventsByDate[e.date] = [];
  }
  eventsByDate[e.date].push(e);
});

// spread multi-day college calendar entries across each date they cover
academic.forEach(a => {
  const [y, m, d] = a.date.split('-').map(Number);
  const cur = new Date(y, m - 1, d);
  const endStr = a.end || a.date;
  while (true) {
    const ds = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
    if (ds > endStr) break;
    if (!eventsByDate[ds]) eventsByDate[ds] = [];
    eventsByDate[ds].push(Object.assign({}, a, { academic: true }));
    cur.setDate(cur.getDate() + 1);
  }
});

const today = new Date();
let currentMonth = today.getMonth();
let currentYear = today.getFullYear();

let tooltipEl = null;

function showTooltip(cell, dayEvents) {
  hideTooltip();
  tooltipEl = document.createElement('div');
  tooltipEl.className = 'calendar-tooltip';
  tooltipEl.innerHTML = dayEvents.map(e => {
    if (e.academic) {
      return `<div class="tooltip-event tooltip-academic"><strong>${e.title}</strong><br>CCSF academic calendar</div>`;
    }
    return `<div class="tooltip-event"><strong>${e.title}</strong><br>${e.time} &mdash; ${e.location}</div>`;
  }).join('');
  document.body.appendChild(tooltipEl);

  const rect = cell.getBoundingClientRect();
  tooltipEl.style.left = `${rect.left + window.scrollX}px`;
  tooltipEl.style.top = `${rect.bottom + window.scrollY + 6}px`;
}

function hideTooltip() {
  if (tooltipEl) {
    tooltipEl.remove();
    tooltipEl = null;
  }
}

function renderCalendar(month, year) {
  calendarEl.innerHTML = '';

  const monthNames = ["January","February","March","April","May","June",
    "July","August","September","October","November","December"];

  const header = document.createElement('div');
  header.className = 'calendar-header';
  header.innerHTML = `
    <button id="prevMonth">&#8592;</button>
    <span>${monthNames[month]} ${year}</span>
    <button id="nextMonth">&#8594;</button>
  `;
  calendarEl.appendChild(header);

  const grid = document.createElement('div');
  grid.className = 'calendar-grid';

  ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].forEach(d => {
    const dayLabel = document.createElement('div');
    dayLabel.className = 'calendar-day-label';
    dayLabel.textContent = d;
    grid.appendChild(dayLabel);
  });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'calendar-cell calendar-cell-empty';
    grid.appendChild(empty);
  }

  const isCurrentMonth = (month === today.getMonth() && year === today.getFullYear());
  const todayDate = today.getDate();

  for (let day = 1; day <= daysInMonth; day++) {
    const cell = document.createElement('div');
    cell.className = 'calendar-cell';
    if (isCurrentMonth && day === todayDate) {
      cell.classList.add('is-today');
    }
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const dayNum = document.createElement('div');
    dayNum.className = 'calendar-day-num';
    if (isCurrentMonth && day === todayDate) {
      dayNum.innerHTML = day + ' <span class="today-label">Today</span>';
    } else {
      dayNum.textContent = day;
    }
    cell.appendChild(dayNum);

    const dayEvents = eventsByDate[dateStr];
    if (dayEvents) {
      cell.classList.add('has-event');
      if (dayEvents.some(e => e.noClasses)) cell.classList.add('no-classes');
      if (dayEvents.every(e => e.academic)) cell.classList.add('academic-only');
      const chips = document.createElement('div');
      chips.className = 'calendar-chips';
      dayEvents.forEach(e => {
        const style = getEventStyle(e.title, e);
        const chip = document.createElement('div');
        chip.className = 'calendar-chip' + (e.academic ? ' chip-academic' : '');
        const mark = document.createElement('span');
        mark.className = 'mk mk-' + style.kind;
        const text = document.createElement('span');
        text.textContent = style.label;
        chip.appendChild(mark);
        chip.appendChild(text);
        chips.appendChild(chip);
      });
      cell.appendChild(chips);

      cell.addEventListener('mouseenter', () => showTooltip(cell, dayEvents));
      cell.addEventListener('mouseleave', hideTooltip);
    }
    grid.appendChild(cell);
  }

  const totalCells = firstDay + daysInMonth;
  const trailingEmpty = (7 - (totalCells % 7)) % 7;
  for (let i = 0; i < trailingEmpty; i++) {
    const empty = document.createElement('div');
    empty.className = 'calendar-cell calendar-cell-empty';
    grid.appendChild(empty);
  }

  calendarEl.appendChild(grid);

  document.getElementById('prevMonth').addEventListener('click', () => {
    hideTooltip();
    currentMonth--;
    if (currentMonth < 0) { currentMonth = 11; currentYear--; }
    renderCalendar(currentMonth, currentYear);
  });
  document.getElementById('nextMonth').addEventListener('click', () => {
    hideTooltip();
    currentMonth++;
    if (currentMonth > 11) { currentMonth = 0; currentYear++; }
    renderCalendar(currentMonth, currentYear);
  });
}

renderCalendar(currentMonth, currentYear);

'use strict';

const byId = id => document.getElementById(id);

// Home page: draw the three layers of the application stack.
function drawStack() {
  const canvas = byId('stack');
  const context = canvas.getContext('2d');

  function drawPolygon(points, fill) {
    context.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    });
    context.closePath();
    context.fillStyle = fill;
    context.fill();
    context.strokeStyle = '#254436';
    context.lineWidth = 3;
    context.stroke();
  }

  function surface(x, y, z) {
    return [385 + 1.03 * x - 0.92 * y, 160 + 0.45 * x + 0.48 * y + z];
  }

  const layers = [
    [184, '#aac29f', '#708a71', 'DATA'],
    [65, '#c4e78d', '#8baa61', 'APPLICATION'],
    [-54, '#f8fae9', '#b5c6a4', 'INTERFACE']
  ];

  for (const [z, top, edge, label] of layers) {
    const point = (x, y) => surface(x, y, z);
    const [a, b, c, d] = [
      point(-138, -110),
      point(138, -110),
      point(138, 110),
      point(-138, 110)
    ];
    const below = ([x, y]) => [x, y + 15];

    drawPolygon([d, c, below(c), below(d)], edge);
    drawPolygon([b, c, below(c), below(b)], edge);
    drawPolygon([a, b, c, d], top);

    if (label === 'INTERFACE') {
      drawPolygon(
        [point(-105, -69), point(103, -69), point(103, 69), point(-105, 69)],
        '#ebf2de'
      );
      drawPolygon(
        [point(-105, -69), point(103, -69), point(103, -44), point(-105, -44)],
        '#64826a'
      );
      drawPolygon(
        [point(-87, -28), point(-25, -28), point(-25, 49), point(-87, 49)],
        '#a5c885'
      );

      for (const y of [-21, 1, 23]) {
        drawPolygon(
          [point(-8, y), point(82, y), point(82, y + 4), point(-8, y + 4)],
          '#536e5a'
        );
      }
    } else if (label === 'APPLICATION') {
      for (const x of [-90, -20, 50]) {
        drawPolygon(
          [point(x, 30), point(x + 34, 30), point(x + 34, 68), point(x, 68)],
          '#64875e'
        );
      }
    } else {
      for (let index = 0; index < 4; index += 1) {
        const x = -68 + index * 34;
        drawPolygon(
          [point(x, 62), point(x + 21, 62), point(x + 21, 78), point(x, 78)],
          '#526e58'
        );
      }
    }

    context.beginPath();
    context.moveTo(b[0] + 4, b[1]);
    context.lineTo(659, b[1] - 23);
    context.lineTo(692, b[1] - 23);
    context.strokeStyle = '#587160';
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = '#244335';
    context.font = 'bold 20px monospace';
    context.fillText(label, 700, b[1] - 16);
  }
}

// HTML lab: preview a valid registration without sending personal details.
function initSignupForm() {
  const form = byId('signup');
  if (!form) return;

  form.addEventListener('submit', event => {
    event.preventDefault();
    byId('receipt').textContent =
      'Registration preview for ' +
      byId('attendee').value.trim() +
      ' · ' +
      byId('session').value +
      ' · ' +
      byId('email').value;
  });
}

// CSS lab: update the grid controls and show their current values.
function initLayoutWorkbench() {
  const width = byId('width');
  if (!width) return;

  const gap = byId('gap');
  const sample = byId('sample');

  function updateLayout() {
    sample.style.width = byId('wval').value = `${width.value}%`;
    const gapValue = `${gap.value}px`;
    byId('gval').value = gapValue;
    sample.style.setProperty('--gap', gapValue);
  }

  width.addEventListener('input', updateLayout);
  gap.addEventListener('input', updateLayout);
  updateLayout();
}

// Bootstrap lab: resize the embedded component preview.
function initBootstrapBench() {
  const bench = byId('bench');
  if (!bench) return;

  for (const id of ['compact', 'wide']) {
    byId(id).addEventListener('click', () => {
      bench.style.maxWidth = id === 'compact' ? '340px' : '100%';

      for (const choice of ['compact', 'wide']) {
        byId(choice).setAttribute('aria-pressed', String(id === choice));
      }
    });
  }
}

// Full-stack lab: filter the bundled catalogue and show its response shape.
function initLessonExplorer() {
  const requestButton = byId('request');
  if (!requestButton) return;

  byId('mode').textContent = 'Local demo · bundled catalogue';

  function loadLessons() {
    const topic = byId('topic').value;

    requestButton.disabled = true;
    byId('results').replaceChildren();
    byId('json').textContent = '';
    byId('trace').textContent = 'Loading lessons…';

    const lessons = globalThis.modulesCatalog.filter(
      lesson => topic === 'All' || lesson.topic === topic
    );
    const data = { topic, count: lessons.length, lessons };

    byId('trace').textContent = `Local lookup · ${data.count} lessons`;
    byId('json').textContent = JSON.stringify(data, null, 2);

    for (const lesson of data.lessons) {
      const item = document.createElement('li');
      item.textContent = `${lesson.title} · ${lesson.minutes} min`;
      byId('results').append(item);
    }

    requestButton.disabled = false;
  }

  requestButton.addEventListener('click', loadLessons);
  loadLessons();
}

// JavaScript lab: keep tasks in local storage and render the selected view.
function initStudyQueue() {
  const form = byId('queue');
  if (!form) return;

  const storageKey = 'nk.stacknotes.queue.v1';
  let tasks = [];
  let saved = true;

  try {
    const storedTasks = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(storedTasks)) {
      tasks = storedTasks.filter(
        task =>
          task &&
          typeof task.id === 'string' &&
          typeof task.title === 'string' &&
          typeof task.done === 'boolean'
      );
    }
  } catch (error) {
    console.error('Could not read the saved study queue:', error);
    saved = false;
  }

  function renderTasks() {
    const filter = byId('filter').value;
    const visibleTasks = tasks.filter(
      task => filter === 'All' || task.done === (filter === 'Completed')
    );
    const completedCount = tasks.filter(task => task.done).length;

    byId('count').textContent =
      `${completedCount} of ${tasks.length} completed · ${visibleTasks.length} shown` +
      (saved ? '' : ' · Storage unavailable for this session');
    byId('tasks').replaceChildren();

    for (const task of visibleTasks) {
      const row = document.createElement('li');
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      const removeButton = document.createElement('button');

      checkbox.type = 'checkbox';
      checkbox.checked = task.done;
      checkbox.addEventListener('change', () => {
        task.done = checkbox.checked;
        saveTasks();
        byId('filter').focus();
      });

      label.append(checkbox, task.title);
      removeButton.textContent = 'Remove';
      removeButton.setAttribute('aria-label', `Remove ${task.title}`);
      removeButton.addEventListener('click', () => {
        tasks = tasks.filter(item => item.id !== task.id);
        saveTasks();
        byId('task').focus();
      });

      row.append(label, removeButton);
      byId('tasks').append(row);
    }
  }

  function saveTasks() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(tasks));
      saved = true;
    } catch (error) {
      console.error('Could not save the study queue:', error);
      saved = false;
    }
    renderTasks();
  }

  form.addEventListener('submit', event => {
    event.preventDefault();

    const input = byId('task');
    const title = input.value.trim();
    if (!title) {
      input.setCustomValidity('Enter a study task.');
      input.reportValidity();
      return;
    }

    tasks.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2),
      title,
      done: false
    });
    input.value = '';
    byId('filter').value = 'All';
    saveTasks();
    input.focus();
  });

  byId('task').addEventListener('input', () => {
    byId('task').setCustomValidity('');
  });
  byId('filter').addEventListener('change', renderTasks);
  renderTasks();
}

// Initialize only the demos present on the current page.
if (byId('stack')) drawStack();
initSignupForm();
initLayoutWorkbench();
initBootstrapBench();
initLessonExplorer();
initStudyQueue();

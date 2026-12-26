const $ = selector => document.querySelector(selector);
const icons = {
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  open: 'M14 4h6v6m0-6L10 14m0-10H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5',
  copy: 'M9 9h11v12H9zM5 15H3V3h12v2',
  moon: 'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
};
function icon(name) {
  return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + icons[name] + '"/></svg>';
}
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);

function setTheme(dark) {
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  $('#theme').innerHTML = icon(dark ? 'sun' : 'moon');
}
setTheme(matchMedia('(prefers-color-scheme: dark)').matches);
$('#theme').onclick = () => setTheme(document.documentElement.style.colorScheme !== 'dark');

function highlight(source) {
  const code = $('code');
  code.replaceChildren();
  const tokens = /"[^"\n]*"|\b(?:const|export|import|from|return|function|typeof|if|type)\b|\b[A-Z]\w*|\b\d+\b/g;
  let start = 0;
  for (const match of source.matchAll(tokens)) {
    code.append(source.slice(start, match.index));
    const span = document.createElement('span');
    const word = match[0];
    span.className = word.startsWith('"') ? 'literal' : /^[A-Z]/.test(word) ? 'type' : 'keyword';
    span.textContent = word;
    code.append(span);
    start = match.index + word.length;
  }
  code.append(source.slice(start));
}

function showSource(visible) {
  $('#source').setAttribute('aria-pressed', visible);
  $('#props').setAttribute('aria-pressed', !visible);
  $('pre').hidden = $('#copy').hidden = !visible;
  $('#reference').hidden = visible;
}
$('#source').onclick = () => showSource(true);
$('#props').onclick = () => showSource(false);
$('#reset').onclick = () => $('iframe').contentWindow.location.reload();
let copyTimer;
$('#copy').onclick = async () => {
  const label = $('#copy span:last-child');
  try {
    await navigator.clipboard.writeText($('code').textContent);
    label.textContent = '已复制';
  } catch {
    window.getSelection().selectAllChildren($('code'));
    label.textContent = '已选中，请手动复制';
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { label.textContent = '复制代码'; }, 2200);
};

function navigate(demos) {
  const demo = demos.find(item => '#' + item.name === location.hash) ?? demos[0];
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + demo.name) {
      link.setAttribute('aria-current', 'page');
      link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else link.removeAttribute('aria-current');
  }
  document.title = demo.title + ' ' + demo.name + ' · Maomi UI';
  $('#title').textContent = demo.title;
  $('#name').textContent = demo.name;
  $('#description').textContent = demo.description;
  const frame = document.createElement('iframe');
  frame.title = demo.title + '交互演示';
  frame.height = demo.height;
  frame.src = $('#open').href = 'runtime/' + demo.name + '.html';
  $('iframe').replaceWith(frame);
  highlight(demo.source);
  $('tbody').replaceChildren();
  for (const row of demo.props) {
    const tr = $('tbody').insertRow();
    for (const value of row) tr.insertCell().textContent = value;
  }
  window.scrollTo(0, 0);
}

try {
  const response = await fetch('examples.json');
  if (!response.ok) throw new Error(response.statusText);
  const demos = await response.json();
  let group;
  for (const demo of demos) {
    if (group !== demo.group) {
      group = demo.group;
      const heading = document.createElement('h2');
      heading.textContent = group;
      $('nav').append(heading);
    }
    const link = document.createElement('a');
    link.href = '#' + demo.name;
    const name = document.createElement('span');
    name.textContent = demo.name;
    link.append(demo.title, name);
    $('nav').append(link);
  }
  window.addEventListener('hashchange', () => navigate(demos));
  navigate(demos);
} catch (error) {
  $('#description').textContent = '示例加载失败，请通过 HTTP 服务访问完整的 web-docs 目录。';
  console.error(error);
}

'use strict';

const byId = id => document.getElementById(id);
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu, '');
const {products, categories} = window.catalog;
const zones = Object.entries(window.floorPlans).flatMap(([level, plan]) =>
  plan.zones.map(([code, x, y, width, height, label, terms]) => ({
    level: Number(level), code, x, y, width, height, label,
    keywords: terms.split(','),
    rules: terms.split(',').map(term => term.split('+').map(normalize))
  }))
);
// Shelf letters follow the 1F research frame in Figma's 공간 정보 section.
const palette = {
  cyan: '#a0e0e8',
  pink: '#eca7ad',
  green: '#dbeac2',
  yellow: '#f8e2a6',
  gray: '#cbd0d3'
};

const visualCategories = {
  1: [
    {label:'아크릴', prefix:'02', codes:'A B E F G H L M X ㅂ', color:palette.cyan},
    {label:'유화', prefix:'01', codes:'B C E H I M ㅂ', color:palette.pink},
    {label:'붓', prefix:'32', codes:'J O Q R n', color:palette.green},
    {label:'판화', prefix:'11', codes:'K L Z a d', color:palette.green},
    {label:'동양화', prefix:'04', codes:'N O', color:palette.green},
    {label:'패브릭', terms:'패브릭,섬유,가죽,레더,염료,다이론', codes:'L M R v', color:palette.pink},
    {label:'공구', prefix:'18', codes:'S Y Z d', color:palette.yellow},
    {label:'조소', prefix:'12', codes:'m n ㅂ', color:palette.yellow},
    {label:'공예', prefix:'15', codes:'e f h j n o s t u', color:palette.yellow},
    {label:'문구', prefix:'19', codes:'v w x y z ㄱ ㄴ', color:palette.gray},
    {label:'스케치북', prefix:'09', terms:'스케치북,드로잉북,크로키', codes:'o p q r', color:palette.yellow}
  ],
  2: [{label:'지류', prefix:'09'}, {label:'캔버스·판넬', prefix:'29'}, {label:'보드', prefix:'10'}]
};

const params = new URLSearchParams(location.search);
let floor = params.get('floor') === '2' ? 2 : 1;
let activeCategory = null;
let selected = null;
let keyword = '';
let visible = 0;
let results = [];
const search = byId('search');
search.value = params.get('q') ?? '';

const spelling = value => value
  .replace(/아크릭/gu, '아크릴')
  .replace(/뻬베오|페베오|pebeo/gu, '페베오')
  .replace(/golden|골든|골덴/gu, '골덴')
  .replace(/윈져|윈저/gu, '윈저')
  .replace(/백붓|빽붓|바탕붓|배경붓/gu, '바탕붓')
  .replace(/뺀찌|뺀치|슬립조인트|펜치/gu, '펜치')
  .replace(/콤프레샤|컴프레셔|컴프레서/gu, '컴프레서')
  .replace(/에어브러쉬|에어브러시/gu, '에어브러시')
  .replace(/트레싱지|트레이싱지/gu, '트레이싱지')
  .replace(/캔손|캔숀|canson/gu, '캔숀')
  .replace(/판넬|패널/gu, '판넬')
  .replace(/mayco|마이코/gu, '마이코')
  .replace(/마루맨|마루망/gu, '마루망')
  .replace(/미스터하비|mrhobby/gu, '미스터하비')
  .replace(/페인트스트리퍼|페인트제거제/gu, '페인트제거제');

const rulesMatch = (name, rules) => rules.some(rule => rule.every(token => name.includes(spelling(token))));
const index = products.map(row => ({
  row,
  name: spelling(normalize(row[1])),
  text: spelling(normalize(row[1] + row[3].map(code => categories[code]).join(' ')))
}));

function matchesCategory(item, category) {
  if (!category) return true;
  const {prefix, terms} = category;
  return (!prefix || item.row[3].some(code => code.startsWith(prefix))) &&
    (!terms || terms.split(',').some(term => item.name.includes(spelling(normalize(term)))));
}

const placements = {
  1: [220, 210, 1061, 897, '185b5'],
  2: [385, 370, 1360, 1710, '51e82']
};

// The poster shows these scanners on 1F. Positions are aligned to the nearby
// shelves and aisles on the site's floor plan, which uses a top-down view.
const scannerLocations = [
  [52,84], [68,73], [56,75], [72,67], [43,76], [59,64],
  [68,60], [56,53], [48,61], [40,56], [34,51], [32,32],
  [44,25], [33,18], [52,11], [22,49], [16,32], [8,32]
];
const scannerSwitch = byId('show-scanners');
scannerSwitch.addEventListener('change', () => {
  const layer = byId('scanner-layer');
  if (layer) layer.hidden = !scannerSwitch.checked;
});

function renderMap(highlightedZones, focusCode) {
  const [left, top, width, height, defaultAsset] = placements[floor];
  const map = byId('map');
  map.classList.toggle('floor-two', floor === 2);
  const img = new Image();
  img.src = 'asset-' + defaultAsset + '.svg';
  img.alt = floor + '층 호미화방 공간 그래픽';
  map.replaceChildren(img);
  for (const zone of zones.filter(item => item.level === floor)) {
    const hotspot = document.createElement('button');
    hotspot.type = 'button';
    hotspot.className = 'hotspot';
    hotspot.dataset.code = zone.code;
    const code = document.createElement('span');
    code.className = 'zone-code';
    code.setAttribute('aria-hidden', 'true');
    code.textContent = zone.code;
    hotspot.append(code);
    hotspot.setAttribute('aria-label', zone.code + ' 구역 ' + zone.label);
    hotspot.setAttribute('aria-pressed', String(selected === zone));
    hotspot.title = zone.code + ' · ' + zone.label;
    if (selected === zone || highlightedZones.has(zone)) {
      const zoneCategory = visualCategories[floor].find(category => category.codes?.split(' ').includes(zone.code));
      const color = activeCategory?.color ?? zoneCategory?.color ?? palette.cyan;
      hotspot.style.setProperty('--zone-color', color);
      hotspot.classList.add(selected === zone ? 'selected-zone' : 'tinted');
    }
    hotspot.style.left = (zone.x - left) / width * 100 + '%';
    hotspot.style.top = (zone.y - top) / height * 100 + '%';
    hotspot.style.width = zone.width / width * 100 + '%';
    hotspot.style.height = zone.height / height * 100 + '%';
    hotspot.addEventListener('click', () => chooseZone(selected === zone ? null : zone, zone.code));
    map.append(hotspot);
    if (focusCode === zone.code) hotspot.focus({preventScroll:true});
  }

  byId('scanner-control').hidden = floor !== 1;
  if (floor === 1) {
    const layer = document.createElement('div');
    layer.id = 'scanner-layer';
    layer.setAttribute('role', 'img');
    layer.setAttribute('aria-label', '1층 바코드 스캐너 위치 ' + scannerLocations.length + '곳');
    layer.hidden = !scannerSwitch.checked;
    for (const [x, y] of scannerLocations) {
      const marker = document.createElement('span');
      marker.className = 'scanner-marker';
      marker.style.left = x + '%';
      marker.style.top = y + '%';
      marker.innerHTML = '<span class="scanner-corners"></span><span class="scanner-bars"><i></i><i></i><i></i><i></i><i></i><i></i></span>';
      layer.append(marker);
    }
    map.append(layer);
  }
}

function chooseZone(zone, focusCode) {
  if (zone && activeCategory?.codes && !activeCategory.codes.split(' ').includes(zone.code)) activeCategory = null;
  selected = zone;
  keyword = '';
  render(focusCode);
}

function renderControls() {
  for (const button of byId('floors').children) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.floor) === floor));
  }
  for (const button of byId('categories').children) {
    button.setAttribute('aria-pressed', String(button.textContent === (activeCategory?.label ?? '전체')));
  }
  const local = zones.filter(zone => zone.level === floor);
  const select = byId('zone');
  if (select.dataset.floor !== String(floor)) {
    select.dataset.floor = floor;
    select.replaceChildren(new Option('전체 구역', ''), ...local.map(zone => new Option(zone.code + ' ' + zone.label, zone.code)));
  }
  select.value = selected?.code ?? '';
  byId('keywords').replaceChildren(...(selected?.keywords ?? []).map(term => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = term.replaceAll('+',' ');
    button.setAttribute('aria-pressed', String(keyword === term));
    button.addEventListener('click', () => {
      keyword = keyword === term ? '' : term;
      render();
      [...byId('keywords').children].find(item => item.textContent === button.textContent)?.focus();
    });
    return button;
  }));
}

function productCard([, name, image, codes]) {
  const card = document.createElement('article');
  card.className = 'product';
  card.tabIndex = -1;
  const photo = document.createElement('div');
  photo.className = 'photo';
  if (image.startsWith('https://image.bmit.co.kr/')) {
    const img = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.src = image;
    img.addEventListener('error', () => img.remove(), {once:true});
    photo.append(img);
  }
  const info = document.createElement('div');
  info.className = 'info';
  const label = document.createElement('small');
  label.textContent = codes.map(code => categories[code]).filter(Boolean).join(' · ');
  const title = document.createElement('strong');
  title.textContent = name.replace(/\s+\/\s+(?:개|병|자루|팩|권|장|통|롤|세트|박스)$/, '');
  info.append(label, title);
  card.append(photo, info);
  return card;
}

function appendResults() {
  const batch = results.slice(visible, visible + 15).map(item => productCard(item.row));
  byId('products').append(...batch);
  visible += batch.length;
  byId('more').hidden = visible === results.length;
  return batch;
}

function render(focusCode) {
  const query = search.value.trim().split(/\s+/).map(normalize).filter(Boolean);
  const queryMatches = index.filter(item => query.every(term => item.text.includes(spelling(term))));
  const filtered = selected ? queryMatches : queryMatches.filter(item => matchesCategory(item, activeCategory));
  const floorZones = zones.filter(zone => zone.level === floor);
  const categoryCodes = activeCategory?.codes?.split(' ');
  const categoryZones = categoryCodes ? floorZones.filter(zone => categoryCodes.includes(zone.code)) : floorZones;
  const highlightedZones = new Set();
  if (activeCategory && !selected) {
    for (const zone of categoryZones) {
      if (categoryCodes || filtered.some(item => rulesMatch(item.name, zone.rules))) highlightedZones.add(zone);
    }
  }
  const keywordRules = keyword ? [keyword.split('+').map(normalize)] : null;
  results = filtered.filter(item =>
    (!selected ? (floor === 1 && !categoryCodes) || categoryZones.some(zone => rulesMatch(item.name, zone.rules)) : rulesMatch(item.name, selected.rules)) &&
    (!keywordRules || rulesMatch(item.name, keywordRules)));
  renderControls();
  renderMap(highlightedZones, focusCode);
  visible = 0;
  byId('products').replaceChildren();
  byId('products').parentElement.scrollTop = 0;
  byId('count').textContent = '상품 ' + results.length.toLocaleString('ko-KR') + '개';
  if (!results.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    const message = document.createElement('p');
    message.textContent = keyword
      ? '‘' + keyword.replaceAll('+', ' ') + '’에 해당하는 상품을 온라인 목록에서 찾지 못했어요. 매장 진열과 재고는 현장에서 확인해 주세요.'
      : '조건에 맞는 상품이 없습니다.';
    empty.append(message);
    if (keyword || query.length) {
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.textContent = selected ? '이 구역 전체 상품 보기' : '검색어 지우기';
      reset.addEventListener('click', () => {
        search.value = '';
        if (selected) chooseZone(selected);
        else render();
        (selected ? byId('zone') : search).focus();
      });
      empty.append(reset);
    }
    byId('products').append(empty);
  }
  appendResults();
}

function populateCategories() {
  const container = byId('categories');
  container.replaceChildren(...[...visualCategories[floor], null].map(item => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = item?.label ?? '전체';
    button.addEventListener('click', () => {
      activeCategory = item;
      chooseZone(null);
    });
    return button;
  }));
}
for (const [level, label] of [[2,'2F 지류'], [1,'1F 화구']]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.floor = level;
  button.textContent = label;
  button.addEventListener('click', () => {
    floor = level;
    activeCategory = null;
    populateCategories();
    chooseZone(null);
    const next = new URL(location.href);
    next.searchParams.set('floor', String(level));
    history.replaceState(null, '', next);
  });
  byId('floors').append(button);
}
byId('zone').addEventListener('change', event => chooseZone(zones.find(zone => zone.level === floor && zone.code === event.target.value) ?? null));
byId('more').addEventListener('click', () => appendResults()[0]?.focus());
search.addEventListener('input', () => render());
byId('search-form').addEventListener('submit', event => event.preventDefault());
populateCategories();
render();

const layout = document.querySelector('.product-layout');
const splitter = byId('panel-splitter');
const mapColumn = byId('map-column');

function currentRatio() {
  return Math.round(mapColumn.getBoundingClientRect().width / layout.clientWidth * 100);
}

function setRatio(ratio) {
  const bounded = Math.max(30, Math.min(65, Math.round(ratio)));
  layout.style.setProperty('--map-width', bounded + '%');
  splitter.setAttribute('aria-valuenow', bounded);
  splitter.setAttribute('aria-valuetext', '지도 ' + bounded + '%');
}

splitter.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !event.isPrimary) return;
  splitter.focus();
  splitter.setPointerCapture(event.pointerId);
});
splitter.addEventListener('pointermove', event => {
  if (!splitter.hasPointerCapture(event.pointerId)) return;
  const bounds = layout.getBoundingClientRect();
  setRatio((event.clientX - bounds.left - splitter.clientWidth / 2) / bounds.width * 100);
});
splitter.addEventListener('keydown', event => {
  const changes = {ArrowLeft: currentRatio() - 2, ArrowRight: currentRatio() + 2, Home: 30, End: 65};
  if (!(event.key in changes)) return;
  event.preventDefault();
  setRatio(changes[event.key]);
});
function resetRatio() {
  layout.style.removeProperty('--map-width');
  if (splitter.offsetWidth) splitter.setAttribute('aria-valuenow', currentRatio());
  splitter.removeAttribute('aria-valuetext');
}
splitter.addEventListener('dblclick', resetRatio);
new ResizeObserver(() => {
  if (!layout.style.getPropertyValue('--map-width') && splitter.offsetWidth) resetRatio();
}).observe(layout);

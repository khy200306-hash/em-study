{
  const $ = (q, e = document) => e.querySelector(q), KEY = 'em-start-v1';
  let ST = { done: {}, wrong: [], num: {}, last: '' };
  try { ST = { ...ST, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch { } };
  const tex = el => { try { renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false, strict: false }); } catch { } };
  const QB = {}; CH.forEach(c => c.quiz.forEach((q, i) => QB[`${c.id}.${i}`] = { ...q, ch: c }));
  const wrongSet = (id, bad) => { ST.wrong = ST.wrong.filter(x => x !== id); if (bad) ST.wrong.push(id); save(); };

  // 객관식 한 문제. instant면 누르는 즉시 채점
  function quiz(id, no, { instant = true, onAns } = {}) {
    const q = QB[id], el = document.createElement('div'); el.className = 'qz'; let pick = null;
    const ord = shuffle(q.o.map((_, i) => i));
    el.innerHTML = `<p>${no}. ${q.q}</p><div class="op">${ord.map(i => `<button type="button" data-i="${i}" aria-pressed="false"><span>${q.o[i]}</span></button>`).join('')}</div><div class="ex" aria-live="polite"></div>`;
    const grade = () => {
      const good = pick === 0; el.querySelectorAll('button').forEach(b => { b.disabled = true; if (b.dataset.i === '0') b.classList.add('r'); else if (+b.dataset.i === pick) b.classList.add('x'); });
      $('.ex', el).innerHTML = `<b class="${good ? 'g' : 'b'}">${good ? '맞았어요.' : pick === null ? '답하지 않았어요.' : '아쉬워요.'}</b> ${q.e}${instant ? '' : ` <a href="#${q.ch.id}">${q.ch.title} 다시 보기</a>`}`; tex($('.ex', el)); return good;
    };
    el.onclick = e => { const b = e.target.closest('.op button'); if (!b || b.disabled) return; pick = +b.dataset.i; el.querySelectorAll('.op button').forEach(x => x.setAttribute('aria-pressed', x === b)); if (instant) onAns?.(grade()); };
    tex(el); el.grade = grade; el.pick = () => pick; return el;
  }

  // 숫자가 바뀌는 계산 문제
  const parse = s => { let t = s.trim().replace(/[,\s]/g, '').replace(/−/g, '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => '^' + [...m].map(ch => ch === '⁻' ? '-' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(ch)).join('')).replace(/[×x*]10\^?\(?([+-]?\d+)\)?/i, 'e$1'); const f = t.match(/^(-?[\d.]+)\/([\d.]+)$/); return f ? f[1] / f[2] : t === '' ? NaN : Number(t); };
  function numeric(c) {
    const el = document.createElement('div'); el.className = 'num';
    const roll = () => { const p = {}; do for (const [k, [a, b, s]] of Object.entries(c.num.p)) p[k] = +(a + s * Math.floor(Math.random() * ((b - a) / s + 1))).toFixed(6); while (c.num.ok && !c.num.ok(p)); ST.num[c.id] = { p, v: '' }; save(); };
    if (!ST.num[c.id]) roll();
    const draw = () => {
      const st = ST.num[c.id], q = c.num.f(st.p);
      el.innerHTML = `<p>${q.q}</p><form><input type="text" id="n-${c.id}" aria-label="답" placeholder="예: 0.6, 3.6e3" autocomplete="off"><span>${q.unit}</span><button class="main">확인</button><button type="button" class="sol">풀이 보기</button><button type="button" class="new">숫자 바꾸기</button></form><div class="ex" aria-live="polite"></div>`;
      const inp = $('input', el), ex = $('.ex', el); inp.value = st.v; inp.oninput = () => { st.v = inp.value; save(); };
      const show = h => { ex.innerHTML = h; tex(ex); };
      $('form', el).onsubmit = e => { e.preventDefault(); const v = parse(inp.value); if (isNaN(v)) return show('숫자로 적어 주세요. 3.6×10³은 3.6e3으로 쓰면 됩니다.'); const ok = Math.abs(v - q.ans) <= Math.max(Math.abs(q.ans) * .03, 1e-12); show(ok ? `<b class="g">맞았어요.</b> ${q.sol}` : `<b class="b">다시 해 볼까요?</b> ${q.ans && Math.abs(v + q.ans) <= Math.abs(q.ans) * .03 ? '크기는 맞았어요. 부호를 확인해 보세요.' : v && q.ans && Math.abs(Math.log10(Math.abs(v / q.ans)) - Math.round(Math.log10(Math.abs(v / q.ans)))) < .013 ? '숫자는 맞는데 10의 거듭제곱이 달라요. 단위 변환을 확인해 보세요.' : '식에 넣은 값과 단위를 하나씩 확인해 보세요.'}`); };
      $('.sol', el).onclick = () => show(q.sol); $('.new', el).onclick = () => { roll(); draw(); };
      tex($('p', el));
    };
    draw(); return el;
  }

  const fcard = (f, cover, ch) => `<div class="fx"><h3>${f.n}</h3>${cover ? `<button class="cover">눌러서 식 보기</button>` : ''}<div class="t"${cover ? ' hidden' : ''}>$$${f.t}$$</div><p>${f.r}. <b>쓸 때:</b> ${f.w}</p>${f.s ? `<div class="sy">${f.s.map(([a, b, u]) => `<span>$${a}$ ${b}${u === '없음' ? '' : ` [${u}]`}</span>`).join('')}</div>` : ''}${ch ? `<a href="#${ch.id}">${ch.title}</a>` : ''}</div>`;

  function home() {
    const n = CH.filter(c => ST.done[c.id]).length, parts = [...new Set(CH.map(c => c.part))], next = CH.find(c => c.id === ST.last && !ST.done[c.id]) || CH.find(c => !ST.done[c.id]) || CH[0];
    $('#prog').innerHTML = `<b>${n} / ${CH.length} 단원 완료</b><div><i style="width:${n / CH.length * 100}%"></i></div>`;
    $('#go').href = '#' + next.id; $('#go').textContent = !n && !ST.last ? '첫 단원 시작' : n === CH.length ? '처음부터 다시 보기' : `이어서: ${next.title.split(':')[0]}`;
    $('#parts').innerHTML = parts.map(p => `<div class="part"><h2>${p}</h2><div>${CH.map((c, i) => c.part === p ? `<a href="#${c.id}"><i>${i}</i><strong>${c.title}</strong><em>${ST.done[c.id] ? '완료 ✓' : ''}</em><span>${c.key}</span></a>` : '').join('')}</div></div>`).join('');
  }

  function chapter(c) {
    const i = CH.indexOf(c); ST.last = c.id; save();
    $('#chh .wrap').innerHTML = `<small>${c.part} · ${i}단원</small><h1>${c.title}</h1><p>${c.key}</p>`;
    $('#side').innerHTML = CH.map((k, j) => `<a href="#${k.id}" class="${ST.done[k.id] ? 'd' : ''}" ${k === c ? 'aria-current="page"' : ''}>${j}. ${k.title.split(':')[0]}</a>`).join('');
    const m = $('#chm');
    m.innerHTML = `<section><h2>왜 배우나요?</h2><p>${c.why}</p></section><section><h2>개념</h2>${c.sec.map(([h, b]) => `<h3>${h}</h3>${b}`).join('')}</section>
<section><h2>직접 해 보기</h2><div class="sim"></div><ul style="margin-top:16px">${c.tryit.map(t => `<li>${t}</li>`).join('')}</ul></section>
<section><h2>공식 읽기</h2>${c.f.map(f => fcard(f)).join('')}</section>
<section><h2>함께 풀기</h2><p>${c.ex.q}</p><div class="steps"></div><button class="st">첫 단계 보기</button></section>
<section><h2>자주 하는 실수</h2><ul>${c.trap.map(t => `<li>${t}</li>`).join('')}</ul></section>
<section class="ns"><h2>숫자 바꿔 풀기</h2></section><section class="qs"><h2>확인 문제</h2></section>
<div class="foot">${i ? `<a class="btn" href="#${CH[i - 1].id}">이전: ${CH[i - 1].title.split(':')[0]}</a>` : '<span></span>'}<button class="dn"></button>${i < CH.length - 1 ? `<a class="btn main" href="#${CH[i + 1].id}">다음: ${CH[i + 1].title.split(':')[0]}</a>` : '<a class="btn main" href="#exam">모의시험 보러 가기</a>'}</div>`;
    let k = 0; const sb = $('.st', m); sb.onclick = () => { const d = document.createElement('div'); d.className = 'step'; d.innerHTML = c.ex.s[k++]; $('.steps', m).append(d); tex(d); sb.textContent = '다음 단계 보기'; sb.hidden = k >= c.ex.s.length; };
    const dn = $('.dn', m), lab = () => dn.textContent = ST.done[c.id] ? '완료했어요 ✓ (취소)' : '이 단원 완료로 표시'; lab(); dn.onclick = () => { ST.done[c.id] = !ST.done[c.id]; save(); lab(); $('#side a[aria-current]').classList.toggle('d', ST.done[c.id]); };
    tex(m); $('.ns', m).append(numeric(c)); c.quiz.forEach((_, j) => $('.qs', m).append(quiz(`${c.id}.${j}`, j + 1, { onAns: g => wrongSet(`${c.id}.${j}`, !g) })));
    mount($('.sim', m), SIM[c.sim]);
  }

  let cover = false;
  function formulas() {
    const q = $('#fs').value.trim().toLowerCase(), L = CH.flatMap(c => c.f.map(f => [f, c])).filter(([f, c]) => !q || `${f.n} ${f.r} ${f.w} ${c.title} ${(f.s || []).map(x => x[1])}`.toLowerCase().includes(q));
    $('#fl').innerHTML = L.map(([f, c]) => fcard(f, cover, c)).join('') || '<p>찾는 공식이 없어요. 다른 말로 찾아보세요.</p>'; tex($('#fl'));
    $('#fh').textContent = cover ? '식 모두 보이기' : '식 모두 가리기'; $('#fh').setAttribute('aria-pressed', cover);
  }
  $('#fs').oninput = formulas; $('#fh').onclick = () => { cover = !cover; formulas(); };
  $('#fl').onclick = e => { const b = e.target.closest('.cover'); if (b) { b.nextElementSibling.hidden = false; b.remove(); } };
  $('#ct').innerHTML = `<thead><tr><th>기호</th><th>이름</th><th>값</th></tr></thead><tbody>${CONST.map(([a, b, v]) => `<tr><td>$${a}$</td><td>${b}</td><td>${v}</td></tr>`).join('')}</tbody>`; tex($('#ct'));

  $('#er').innerHTML = `<option value="all">전체 단원</option>${[...new Set(CH.map(c => c.part))].map(p => `<option value="p:${p}">${p}</option>`).join('')}${CH.map((c, i) => `<option value="${c.id}">${i}. ${c.title.split(':')[0]}</option>`).join('')}`;
  function exam() {
    const r = $('#er').value, ids = shuffle(Object.keys(QB).filter(id => r === 'all' || r === 'p:' + QB[id].ch.part || QB[id].ch.id === r)).slice(0, +$('#en').value);
    $('#score').hidden = true; const box = $('#exq'); box.innerHTML = ''; const E = ids.map((id, i) => quiz(id, i + 1, { instant: false })); box.append(...E);
    const b = document.createElement('button'); b.className = 'main'; b.textContent = '채점하기'; box.append(b); let warned = false;
    b.onclick = () => {
      const left = E.filter(e => e.pick() === null).length; if (left && !warned) { warned = true; b.textContent = `${left}문제가 비어 있어요. 그대로 채점하기`; return; }
      let n = 0; const miss = {}; E.forEach((e, i) => { const g = e.grade(); wrongSet(ids[i], !g); g ? n++ : miss[QB[ids[i]].ch.title.split(':')[0]] = 1; }); b.remove();
      const s = $('#score'); s.hidden = false; s.innerHTML = `<b>${E.length}문제 중 ${n}문제 정답</b>${n === E.length ? '모두 맞았어요.' : `다시 볼 단원: ${Object.keys(miss).join(', ')}`}`; s.scrollIntoView({ block: 'center' });
    };
  }
  $('#eb').onclick = exam;

  function wrong() {
    ST.wrong = ST.wrong.filter(id => QB[id]); const n = ST.wrong.length, box = $('#wq'); box.innerHTML = '';
    const info = k => $('#wi').textContent = k ? `다시 풀 문제가 ${k}개 있어요. 맞히면 목록에서 빠집니다.` : '비어 있어요. 확인 문제나 모의시험에서 틀린 문제가 여기에 모입니다.'; info(n);
    ST.wrong.slice().forEach((id, i) => box.append(quiz(id, i + 1, { onAns: g => { if (g) wrongSet(id, false); info(ST.wrong.length); } })));
    if (!n) box.innerHTML = '<a class="btn main" href="#exam">모의시험 보러 가기</a>';
  }

  let heroOn = false, started = false;
  function route() {
    const h = location.hash.slice(1) || 'home', c = CH.find(k => k.id === h), v = c ? 'ch' : ['formulas', 'exam', 'wrong'].includes(h) ? h : 'home';
    live = live.filter(m => m.hero || (m.stop(), false));
    for (const k of ['home', 'ch', 'formulas', 'exam', 'wrong']) $('#v-' + k).hidden = k !== v;
    document.querySelectorAll('#top nav a').forEach(a => a.getAttribute('href') === '#' + (c ? 'home' : v) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    if (c) chapter(c); else if (v === 'home') { home(); if (!heroOn) { heroOn = true; mount(null, HERO, $('#heroc')).hero = true; } } else if (v === 'formulas') formulas(); else if (v === 'exam') { if (!$('#exq').children.length) exam(); } else wrong();
    if (started) scrollTo(0, 0); started = true;
  }
  addEventListener('hashchange', route); route();
}

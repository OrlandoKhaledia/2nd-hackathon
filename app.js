document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('notesForm');
  const notesInput = document.getElementById('notes');
  const qtySelect = document.getElementById('qty');
  const status = document.getElementById('status');
  const cardsArea = document.getElementById('cardsArea');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const notes = notesInput.value.trim();
    if(!notes){ status.textContent = 'Please paste some notes first.'; return; }
    status.textContent = 'Generating cards...'; cardsArea.innerHTML = '';

    try{
      const response = await fetch('/generate',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({notes, qty:Number(qtySelect.value)}) });
      if(!response.ok) throw new Error('Server error');
      const payload = await response.json();
      renderCards(payload.cards || []);
      status.textContent = `Generated ${payload.cards.length} cards.`;
    }catch(err){ console.error(err); status.textContent = 'Error generating cards. See console for details.'; }
  });

  function renderCards(cards){
    if(!cards.length){ cardsArea.innerHTML = '<p class="muted">No cards generated.</p>'; return; }
    cards.forEach(c => {
      const wrapper = document.createElement('div'); wrapper.className='flip-card';
      wrapper.innerHTML = `<div class="flip-card-inner" tabindex="0" role="button" aria-pressed="false">
        <div class="card-face card-front">
          <div class="card-question">${escapeHtml(c.question)}</div>
          <div class="card-controls">
            <button class="icon-btn reveal">Show</button>
            <button class="icon-btn save" data-q="${escapeHtml(c.question)}" data-a="${escapeHtml(c.answer)}">Save</button>
          </div>
        </div>
        <div class="card-face card-back">
          <div class="card-answer">${escapeHtml(c.answer)}</div>
          <div class="card-controls"><button class="icon-btn flip-back">Back</button></div>
        </div>
      </div>`;
      const inner = wrapper.querySelector('.flip-card-inner');
      const reveal = wrapper.querySelector('.reveal');
      const flipBack = wrapper.querySelector('.flip-back');
      const saveBtn = wrapper.querySelector('.save');
      reveal.addEventListener('click', ()=>inner.classList.toggle('is-flipped'));
      inner.addEventListener('keydown', ev=>{ if(ev.key==='Enter'||ev.key===' ') inner.classList.toggle('is-flipped'); });
      flipBack.addEventListener('click', ()=>inner.classList.toggle('is-flipped'));
      saveBtn.addEventListener('click', async ()=>{
        saveBtn.textContent='Saving...';
        try{
          const res = await fetch('/save_card',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({question:saveBtn.dataset.q, answer:saveBtn.dataset.a}) });
          if(!res.ok) throw new Error('Save failed'); saveBtn.textContent='Saved'; saveBtn.disabled=true;
        }catch(e){ console.error(e); saveBtn.textContent='Save failed'; }
      });
      cardsArea.appendChild(wrapper);
    });
  }
  function escapeHtml(s){ return s ? s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;') : ''; }
});
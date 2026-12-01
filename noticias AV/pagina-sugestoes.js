import { supabase } from './supabase-config.js';

  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const { data: { session } } = await supabase.auth.getSession();
  if(!session){ location.href = 'login.html?next=sugestoes.html'; throw new Error('sem sessão'); }

  document.getElementById('form-sugestao').addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = document.getElementById('aviso');
    const { error } = await supabase.from('sugestoes').insert({
      autor_id: session.user.id,
      texto: document.getElementById('texto').value.trim()
    });
    if(error){
      aviso.innerHTML = `<p class="aviso erro">${error.message}</p>`;
      return;
    }
    aviso.innerHTML = `<p class="aviso ok">Sugestão enviada, obrigado!</p>`;
    document.getElementById('form-sugestao').reset();
    carregarMinhas();
  });

  async function carregarMinhas(){
    const lista = document.getElementById('lista');
    const { data, error } = await supabase
      .from('sugestoes')
      .select('texto, lida, criado_em')
      .eq('autor_id', session.user.id)
      .order('criado_em', { ascending: false });

    if(error){ lista.innerHTML = `<p class="aviso erro">${error.message}</p>`; return; }
    if(!data.length){ lista.innerHTML = `<p class="vazio">Ainda não enviaste nenhuma sugestão.</p>`; return; }

    lista.innerHTML = data.map(s => `
      <article class="cartao">
        <span class="etiqueta ${s.lida ? 'publicado' : 'pendente'}">${s.lida ? 'Lida' : 'Por ler'}</span>
        <div class="meta">${new Date(s.criado_em).toLocaleDateString('pt-PT')}</div>
        <p>${esc(s.texto).replace(/\n/g,'<br>')}</p>
      </article>
    `).join('');
  }

  carregarMinhas();

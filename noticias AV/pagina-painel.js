import { supabase } from './supabase-config.js';

  const { data: { session } } = await supabase.auth.getSession();
  if(!session){ location.href = 'login.html?next=painel.html'; throw new Error('sem sessão'); }

  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const rotulo = { pendente: 'Pendente', publicado: 'Publicado', rejeitado: 'Rejeitado' };

  const { data, error } = await supabase
    .from('noticias')
    .select('titulo, estado, motivo_rejeicao, criado_em')
    .eq('autor_id', session.user.id)
    .order('criado_em', { ascending: false });

  const lista = document.getElementById('lista');
  if(error){
    lista.innerHTML = `<p class="aviso erro">${esc(error.message)}</p>`;
  } else if(!data.length){
    lista.innerHTML = `<p class="vazio">Ainda não submeteste nenhuma notícia.</p>`;
  } else {
    lista.innerHTML = data.map(n => `
      <article class="cartao">
        <span class="etiqueta ${n.estado}">${rotulo[n.estado]}</span>
        <h3>${esc(n.titulo)}</h3>
        <div class="meta">${new Date(n.criado_em).toLocaleDateString('pt-PT')}</div>
        ${n.estado === 'rejeitado' && n.motivo_rejeicao ? `<p><strong>Motivo:</strong> ${esc(n.motivo_rejeicao)}</p>` : ''}
      </article>
    `).join('');
  }

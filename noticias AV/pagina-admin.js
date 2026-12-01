import { supabase } from './supabase-config.js';
  import { enviarImagem } from './upload-imagem.js';

  // Escapa texto para não ser executado como HTML
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  const { data: { session } } = await supabase.auth.getSession();
  if(!session){ location.href = 'login.html?next=admin.html'; throw new Error('sem sessão'); }

  const { data: perfil } = await supabase.from('profiles').select('tipo').eq('id', session.user.id).single();
  if(perfil?.tipo !== 'admin'){
    document.body.innerHTML = '<main><p class="aviso erro">Acesso restrito a administradores.</p></main>';
    throw new Error('sem permissão');
  }

  // --- Separadores ---
  const abas = document.querySelectorAll('#abasAdmin .aba');
  function mostrarAba(nome){
    abas.forEach(b => b.classList.toggle('ativa', b.dataset.aba === nome));
    document.querySelectorAll('main > section[data-aba]').forEach(sec => { sec.hidden = sec.dataset.aba !== nome; });
  }
  abas.forEach(b => b.onclick = () => mostrarAba(b.dataset.aba));
  mostrarAba('pendentes');

  // --- Publicar notícia oficial ---
  document.getElementById('form-oficial').addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = document.getElementById('aviso-oficial');
    const botao = e.target.querySelector('button[type="submit"]');
    botao.disabled = true;
    let imagem_url = null;
    try {
      const f = document.getElementById('of-imagem').files[0];
      if(f) imagem_url = await enviarImagem(supabase, f);
    } catch(err){
      aviso.innerHTML = `<p class="aviso erro">Erro na imagem: ${esc(err.message)}</p>`;
      botao.disabled = false;
      return;
    }
    const { error } = await supabase.from('noticias').insert({
      autor_id: session.user.id,
      titulo: document.getElementById('of-titulo').value.trim(),
      corpo: document.getElementById('of-corpo').value.trim(),
      imagem_url,
      imagem_alt: imagem_url ? (document.getElementById('of-alt').value.trim() || null) : null,
      tipo: 'oficial',
      estado: 'publicado',
      publicado_em: new Date().toISOString(),
      expira_em: new Date(Date.now() + 90*24*60*60*1000).toISOString()
    });
    botao.disabled = false;
    if(error){
      aviso.innerHTML = `<p class="aviso erro">${esc(error.message)}</p>`;
      return;
    }
    aviso.innerHTML = `<p class="aviso ok">Publicado!</p>`;
    document.getElementById('form-oficial').reset();
    document.getElementById('of-previa').style.display = 'none';
    carregarPublicadas();
  });

  // Pré-visualização da imagem escolhida
  document.getElementById('of-imagem').addEventListener('change', (e) => {
    const previa = document.getElementById('of-previa');
    const f = e.target.files[0];
    if(f){ previa.src = URL.createObjectURL(f); previa.style.display = 'block'; }
    else { previa.style.display = 'none'; }
  });

  // --- Listar e moderar pendentes ---
  async function carregarPendentes(){
    const div = document.getElementById('pendentes');
    const { data, error } = await supabase
      .from('noticias')
      .select('id, titulo, corpo, imagem_url, criado_em, profiles(nome)')
      .eq('estado', 'pendente')
      .order('criado_em', { ascending: true });

    if(error){ div.innerHTML = `<p class="aviso erro">${error.message}</p>`; return; }
    document.getElementById('badgePend').textContent = data.length;
    if(!data.length){ div.innerHTML = `<p class="vazio">Sem notícias pendentes.</p>`; return; }

    div.innerHTML = data.map(n => `
      <article class="cartao" data-id="${n.id}">
        <h3>${esc(n.titulo)}</h3>
        <div class="meta">${esc(n.profiles?.nome ?? 'Aluno')} · ${new Date(n.criado_em).toLocaleDateString('pt-PT')}</div>
        ${n.imagem_url ? `<img src="${esc(n.imagem_url)}" alt="" style="max-width:240px;display:block;margin:8px 0;border-radius:8px">` : ''}
        <p>${esc(n.corpo).replace(/\n/g,'<br>')}</p>
        <button class="aprovar">Aprovar</button>
        <button class="secundario editar-pend">Editar</button>
        <button class="perigo rejeitar">Rejeitar</button>
      </article>
    `).join('');

    div.querySelectorAll('.aprovar').forEach(btn => btn.onclick = async () => {
      const id = btn.closest('article').dataset.id;
      await supabase.from('noticias').update({
        estado: 'publicado',
        publicado_em: new Date().toISOString(),
        expira_em: new Date(Date.now() + 90*24*60*60*1000).toISOString()
      }).eq('id', id);
      carregarPendentes();
      carregarPublicadas();
    });
    div.querySelectorAll('.rejeitar').forEach(btn => btn.onclick = async () => {
      const id = btn.closest('article').dataset.id;
      const motivo = prompt('Motivo da rejeição (opcional):') || null;
      await supabase.from('noticias').update({ estado: 'rejeitado', motivo_rejeicao: motivo }).eq('id', id);
      carregarPendentes(); carregarArquivo();
    });
    div.querySelectorAll('.editar-pend').forEach(btn => btn.onclick = () => {
      const art = btn.closest('article');
      const n = data.find(x => x.id === art.dataset.id);
      art.innerHTML = `
        <h3>Editar antes de aprovar</h3>
        <label>Título
          <input type="text" class="ep-titulo" maxlength="120" value="${esc(n.titulo)}">
        </label>
        <label>Texto
          <textarea class="ep-corpo">${esc(n.corpo)}</textarea>
        </label>
        <div class="ep-aviso"></div>
        <button type="button" class="ep-guardar">Guardar</button>
        <button type="button" class="secundario ep-cancelar">Cancelar</button>`;
      const aviso = art.querySelector('.ep-aviso');
      art.querySelector('.ep-cancelar').onclick = () => carregarPendentes();
      art.querySelector('.ep-guardar').onclick = async () => {
        const titulo = art.querySelector('.ep-titulo').value.trim();
        const corpo = art.querySelector('.ep-corpo').value.trim();
        if(!titulo || !corpo){ aviso.innerHTML = '<p class="aviso erro">O título e o texto não podem ficar vazios.</p>'; return; }
        const { error } = await supabase.from('noticias').update({ titulo, corpo }).eq('id', n.id);
        if(error){ aviso.innerHTML = `<p class="aviso erro">${esc(error.message)}</p>`; return; }
        carregarPendentes();
      };
    });
  }

  carregarPendentes();

  // --- Notícias publicadas (despublicar) + a expirar em breve (renovar) ---
  async function carregarPublicadas(){
    const divPub = document.getElementById('publicadas');
    const divExp = document.getElementById('expiram');
    const { data, error } = await supabase
      .from('noticias')
      .select('id, titulo, corpo, imagem_url, tipo, publicado_em, expira_em, profiles(nome)')
      .eq('estado', 'publicado')
      .order('publicado_em', { ascending: false });

    if(error){ divPub.innerHTML = divExp.innerHTML = `<p class="aviso erro">${error.message}</p>`; return; }

    const agora = Date.now();
    const quinzeDias = 15*24*60*60*1000;

    const expiram = data.filter(n => n.expira_em && (new Date(n.expira_em).getTime() - agora) <= quinzeDias );
    const ativas = data.filter(n => !n.expira_em || new Date(n.expira_em).getTime() > agora);

    divExp.innerHTML = expiram.length ? expiram.map(n => `
      <article class="cartao" data-id="${n.id}">
        <span class="etiqueta pendente">${new Date(n.expira_em).getTime() <= agora ? 'Expirada' : 'Expira em ' + Math.ceil((new Date(n.expira_em).getTime()-agora)/(24*60*60*1000)) + ' dias'}</span>
        <h3>${esc(n.titulo)}</h3>
        <div class="meta">${esc(n.profiles?.nome ?? 'Escola')} · válida até ${new Date(n.expira_em).toLocaleDateString('pt-PT')}</div>
        <button class="renovar">Renovar +90 dias</button>
      </article>
    `).join('') : '<p class="vazio">Nenhuma notícia a expirar em breve.</p>';

    divExp.querySelectorAll('.renovar').forEach(btn => btn.onclick = async () => {
      const id = btn.closest('article').dataset.id;
      await supabase.from('noticias').update({
        expira_em: new Date(Date.now() + 90*24*60*60*1000).toISOString()
      }).eq('id', id);
      carregarPublicadas();
    });

    divPub.innerHTML = ativas.length ? ativas.map(n => `
      <article class="cartao" data-id="${n.id}">
        <span class="etiqueta ${n.tipo}">${n.tipo === 'oficial' ? 'Oficial' : 'Aluno'}</span>
        <h3>${esc(n.titulo)}</h3>
        <div class="meta">${esc(n.profiles?.nome ?? 'Escola')} · ${n.expira_em ? 'válida até ' + new Date(n.expira_em).toLocaleDateString('pt-PT') : 'sem prazo'}</div>
        <button class="editar secundario">Editar</button>
        <button class="perigo despublicar">Despublicar</button>
      </article>
    `).join('') : '<p class="vazio">Sem notícias publicadas.</p>';

    divPub.querySelectorAll('.editar').forEach(btn => btn.onclick = () => {
      const art = btn.closest('article');
      const n = ativas.find(x => x.id === art.dataset.id);
      art.innerHTML = `
        <h3>Editar notícia</h3>
        <form class="form-edicao">
        <label>Título
          <input type="text" class="ed-titulo" maxlength="120" value="${esc(n.titulo)}">
        </label>
        <label>Texto
          <textarea class="ed-corpo">${esc(n.corpo)}</textarea>
        </label>
        ${n.imagem_url ? `<img src="${esc(n.imagem_url)}" alt="" style="max-width:240px;display:block;margin:8px 0;border-radius:8px">
        <label><input type="checkbox" class="ed-remover"> Remover imagem</label>` : ''}
        <label>${n.imagem_url ? 'Trocar imagem' : 'Adicionar imagem'}
          <input type="file" class="ed-ficheiro" accept="image/*">
        </label>
        <div class="ed-aviso"></div>
        <button class="ed-guardar">Guardar alterações</button>
        <button class="secundario ed-cancelar">Cancelar</button>
        </form>
      `;
      const aviso = art.querySelector('.ed-aviso');
      art.querySelector('.form-edicao').addEventListener('submit', (e) => e.preventDefault());

      art.querySelector('.ed-cancelar').onclick = (e) => { e.preventDefault(); carregarPublicadas(); };

      art.querySelector('.ed-guardar').onclick = async (e) => {
        e.preventDefault();
        const botao = e.currentTarget;
        const titulo = art.querySelector('.ed-titulo').value.trim();
        const corpo = art.querySelector('.ed-corpo').value.trim();
        if(!titulo || !corpo){
          aviso.innerHTML = '<p class="aviso erro">O título e o texto não podem ficar vazios.</p>';
          return;
        }
        botao.disabled = true;
        let imagem_url = n.imagem_url;
        try {
          const f = art.querySelector('.ed-ficheiro').files[0];
          if(f) imagem_url = await enviarImagem(supabase, f);
          else if(art.querySelector('.ed-remover')?.checked) imagem_url = null;
        } catch(err){
          aviso.innerHTML = `<p class="aviso erro">Erro na imagem: ${esc(err.message)}</p>`;
          botao.disabled = false;
          return;
        }
        const { error } = await supabase.from('noticias').update({ titulo, corpo, imagem_url }).eq('id', n.id);
        if(error){
          aviso.innerHTML = `<p class="aviso erro">${esc(error.message)}</p>`;
          botao.disabled = false;
          return;
        }
        carregarPublicadas();
      };
    });

    divPub.querySelectorAll('.despublicar').forEach(btn => btn.onclick = async () => {
      if(!confirm('Tens a certeza que queres retirar esta notícia do site?')) return;
      const id = btn.closest('article').dataset.id;
      await supabase.from('noticias').update({ estado: 'rejeitado', motivo_rejeicao: 'Retirada pelo admin' }).eq('id', id);
      carregarPublicadas(); carregarArquivo();
    });
  }

  carregarPublicadas();

  // --- Arquivo: republicar ou apagar ---
  async function carregarArquivo(){
    const div = document.getElementById('arquivo');
    const { data, error } = await supabase.from('noticias')
      .select('id, titulo, motivo_rejeicao, criado_em, profiles(nome)')
      .eq('estado', 'rejeitado').order('criado_em', { ascending: false }).limit(50);
    if(error){ div.innerHTML = `<p class="aviso erro">${esc(error.message)}</p>`; return; }
    div.innerHTML = data.length ? data.map(n => `
      <article class="cartao" data-id="${n.id}">
        <span class="etiqueta rejeitado">Rejeitada</span>
        <h3>${esc(n.titulo)}</h3>
        <div class="meta">${esc(n.profiles?.nome ?? 'Escola')} · ${esc(n.motivo_rejeicao ?? 'sem motivo')}</div>
        <button class="republicar">Republicar</button>
        <button class="perigo apagar">Apagar</button>
        <div class="arq-aviso"></div>
      </article>`).join('') : '<p class="vazio">Arquivo vazio.</p>';

    div.querySelectorAll('.republicar').forEach(btn => btn.onclick = async () => {
      const art = btn.closest('article');
      const { error } = await supabase.from('noticias').update({
        estado: 'publicado', motivo_rejeicao: null,
        publicado_em: new Date().toISOString(),
        expira_em: new Date(Date.now() + 90*24*60*60*1000).toISOString()
      }).eq('id', art.dataset.id);
      if(error){ art.querySelector('.arq-aviso').innerHTML = `<p class="aviso erro">${esc(error.message)}</p>`; return; }
      carregarArquivo(); carregarPublicadas();
    });
    div.querySelectorAll('.apagar').forEach(btn => btn.onclick = async () => {
      if(!confirm('Apagar para sempre esta notícia? Não dá para desfazer.')) return;
      const art = btn.closest('article');
      const { error } = await supabase.from('noticias').delete().eq('id', art.dataset.id);
      if(error){ art.querySelector('.arq-aviso').innerHTML = `<p class="aviso erro">${esc(error.message)}</p>`; return; }
      carregarArquivo();
    });
  }
  carregarArquivo();

  // --- Sugestões dos alunos ---
  async function carregarSugestoes(){
    const div = document.getElementById('sugestoes');
    const { data, error } = await supabase
      .from('sugestoes')
      .select('id, texto, lida, criado_em, profiles(nome)')
      .order('criado_em', { ascending: false });

    if(error){ div.innerHTML = `<p class="aviso erro">${error.message}</p>`; return; }
    if(!data.length){ div.innerHTML = `<p class="vazio">Ainda não há sugestões.</p>`; return; }

    div.innerHTML = data.map(s => `
      <article class="cartao" data-id="${s.id}">
        <span class="etiqueta ${s.lida ? 'publicado' : 'pendente'}">${s.lida ? 'Lida' : 'Por ler'}</span>
        <div class="meta">${esc(s.profiles?.nome ?? 'Aluno')} · ${new Date(s.criado_em).toLocaleDateString('pt-PT')}</div>
        <p>${esc(s.texto).replace(/\n/g,'<br>')}</p>
        ${!s.lida ? '<button class="marcar-lida secundario">Marcar como lida</button>' : ''}
      </article>
    `).join('');

    div.querySelectorAll('.marcar-lida').forEach(btn => btn.onclick = async () => {
      const id = btn.closest('article').dataset.id;
      await supabase.from('sugestoes').update({ lida: true }).eq('id', id);
      carregarSugestoes();
    });
  }

  carregarSugestoes();

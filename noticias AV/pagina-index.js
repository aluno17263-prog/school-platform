import { supabase } from './supabase-config.js';

  // Escapa texto para não ser executado como HTML
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  async function montarNav(){
    const { data: { session } } = await supabase.auth.getSession();
    const nav = document.getElementById('nav');
    if(session){
      const { data: perfil } = await supabase.from('profiles').select('tipo,nome').eq('id', session.user.id).single();
      nav.innerHTML = `
        <a href="painel.html">O meu painel</a>
        <a href="submeter.html">Escrever notícia</a>
        <a href="sugestoes.html">Sugestões</a>
        ${perfil?.tipo === 'admin' ? '<a href="admin.html">Admin</a>' : ''}
        <a href="#" id="sair">Sair</a>
      `;
      document.getElementById('sair').onclick = async (e) => {
        e.preventDefault();
        await supabase.auth.signOut();
        location.reload();
      };
    } else {
      nav.innerHTML = `<a href="login.html">Entrar</a> <a href="registo.html">Registar</a>`;
    }
  }

  function resumo(texto, tamanho){
    const limpo = texto.replace(/\s+/g,' ').trim();
    return limpo.length > tamanho ? limpo.slice(0, tamanho).trim() + '…' : limpo;
  }

  function etiquetaTipo(n){
    return `<span class="etiqueta ${n.tipo}">${n.tipo === 'oficial' ? 'Notícia Oficial' : 'Notícia de Aluno'}</span>`;
  }

  const TAMANHO = 10;
  const estado = { tipo:'', q:'', itens:[], mais:false };
  const feed = document.getElementById('feed');

  async function carregarFeed(reset = true){
    if(reset){ estado.itens = []; }
    const de = estado.itens.length;
    let query = supabase
      .from('noticias')
      .select('id, titulo, corpo, tipo, imagem_url, imagem_alt, criado_em, publicado_em, expira_em, profiles(nome)')
      .eq('estado', 'publicado')
      .or(`expira_em.is.null,expira_em.gt.${new Date().toISOString()}`)
      .order('publicado_em', { ascending: false })
      .range(de, de + TAMANHO);
    if(estado.tipo) query = query.eq('tipo', estado.tipo);
    if(estado.q) query = query.ilike('titulo', '%' + estado.q.replace(/[\\%_]/g, '\\$&') + '%');

    const { data, error } = await query;
    if(error){
      feed.innerHTML = `<p class="aviso erro">Erro ao carregar notícias: ${esc(error.message)}</p>`;
      return;
    }
    estado.mais = data.length > TAMANHO;
    estado.itens = estado.itens.concat(data.slice(0, TAMANHO));
    desenhar();
  }

  function desenhar(){
    const { itens } = estado;
    if(!itens.length){
      feed.innerHTML = `<p class="vazio">${estado.q || estado.tipo ? 'Nenhuma notícia encontrada.' : 'Ainda não há notícias publicadas.'}</p>`;
      return;
    }
    const comDestaque = !estado.q && !estado.tipo;
    const [destaque, ...resto] = comDestaque ? itens : [null, ...itens];

    const blocoDestaque = destaque ? `
      <article class="destaque revela${destaque.imagem_url ? ' com-imagem' : ''}" data-id="${destaque.id}">
        ${destaque.imagem_url ? `<img class="destaque-img" src="${esc(destaque.imagem_url)}" alt="${esc(destaque.imagem_alt)}">` : ''}
        <div class="destaque-conteudo">
          ${etiquetaTipo(destaque)}
          <h2><a class="link-noticia" href="noticia.html?id=${destaque.id}">${esc(destaque.titulo)}</a></h2>
          <div class="meta meta-clara">${esc(destaque.profiles?.nome ?? 'Escola')} · ${new Date(destaque.publicado_em).toLocaleDateString('pt-PT')}</div>
          <p>${esc(resumo(destaque.corpo, 220))}</p>
        </div>
      </article>` : '';

    const blocoResto = resto.length ? `
      <div class="grelha">
        ${resto.map(n => `
          <article class="cartao revela" data-id="${n.id}">
            ${n.imagem_url ? `<img src="${esc(n.imagem_url)}" alt="${esc(n.imagem_alt)}" class="cartao-img" loading="lazy" decoding="async">` : ''}
            <div class="cartao-corpo">
              ${etiquetaTipo(n)}
              <h3><a class="link-noticia" href="noticia.html?id=${n.id}">${esc(n.titulo)}</a></h3>
              <div class="meta">${esc(n.profiles?.nome ?? 'Escola')} · ${new Date(n.publicado_em).toLocaleDateString('pt-PT')}</div>
              <p>${esc(resumo(n.corpo, 130))}</p>
            </div>
          </article>`).join('')}
      </div>` : '';

    feed.innerHTML = blocoDestaque + blocoResto +
      (estado.mais ? '<button type="button" class="mais" id="btnMais">Ver mais notícias</button>' : '');

    feed.querySelectorAll('[data-id]').forEach(el => {
      el.style.cursor = 'pointer';
      el.addEventListener('click', () => { location.href = 'noticia.html?id=' + el.dataset.id; });
    });
    document.getElementById('btnMais')?.addEventListener('click', () => carregarFeed(false));

    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach(en => { if(en.isIntersecting){ en.target.classList.add('visivel'); observador.unobserve(en.target); } });
    }, { threshold: .15 });
    document.querySelectorAll('.revela').forEach(el => observador.observe(el));
  }

  document.querySelectorAll('.aba').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('.aba').forEach(b => b.classList.toggle('ativa', b === btn));
    estado.tipo = btn.dataset.tipo;
    carregarFeed();
  }));
  let espera;
  document.getElementById('pesquisa').addEventListener('input', (e) => {
    clearTimeout(espera);
    espera = setTimeout(() => { estado.q = e.target.value.trim(); carregarFeed(); }, 350);
  });

  // Cabeçalho comprime ao fazer scroll
  window.addEventListener('scroll', () => {
    document.querySelector('header.topo').classList.toggle('comprimido', window.scrollY > 30);
    const btn = document.getElementById('btnTopo');
    btn.classList.toggle('visivel', window.scrollY > 400);
  });
  document.getElementById('btnTopo').addEventListener('click', () => window.scrollTo({ top:0, behavior:'smooth' }));

  // Modal "Como funciona"
  const modalFundo = document.getElementById('modalFundo');
  const abrirModal = () => modalFundo.classList.add('visivel');
  const fecharModal = () => modalFundo.classList.remove('visivel');
  document.getElementById('btnComoFunciona').addEventListener('click', abrirModal);
  document.getElementById('modalFechar').addEventListener('click', fecharModal);
  document.getElementById('modalOk').addEventListener('click', fecharModal);
  modalFundo.addEventListener('click', (e) => { if(e.target === modalFundo) fecharModal(); });

  montarNav();
  carregarFeed();

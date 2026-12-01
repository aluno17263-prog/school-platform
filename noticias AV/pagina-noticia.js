import { supabase } from './supabase-config.js';

  const caixa = document.getElementById('noticia');
  const id = new URLSearchParams(location.search).get('id');

  async function carregar(){
    if(!id){
      caixa.innerHTML = '<a class="voltar" href="index.html">← Voltar às notícias</a><p>Notícia não encontrada.</p>';
      return;
    }
    const { data, error } = await supabase
      .from('noticias')
      .select('titulo, corpo, tipo, imagem_url, imagem_alt, publicado_em, profiles(nome)')
      .eq('id', id)
      .eq('estado', 'publicado')
      .or(`expira_em.is.null,expira_em.gt.${new Date().toISOString()}`)
      .single();

    if(error || !data){
      caixa.innerHTML = '<a class="voltar" href="index.html">← Voltar às notícias</a><p>Notícia não encontrada.</p>';
      return;
    }

    document.title = data.titulo + ' – Notícias Álvaro Velho';
    const resumo = data.corpo.replace(/\s+/g,' ').trim().slice(0,155);
    const meta1 = document.createElement('meta'); meta1.name='description'; meta1.content=resumo; document.head.append(meta1);
    const canon = document.createElement('link'); canon.rel='canonical'; canon.href=location.origin+'/noticia.html?id='+encodeURIComponent(id); document.head.append(canon);
    caixa.innerHTML = '';

    const voltar = document.createElement('a');
    voltar.className = 'voltar';
    voltar.href = 'index.html';
    voltar.textContent = '← Voltar às notícias';

    const etiqueta = document.createElement('span');
    etiqueta.className = 'etiqueta ' + data.tipo;
    etiqueta.textContent = data.tipo === 'oficial' ? 'Notícia Oficial' : 'Notícia de Aluno';

    const titulo = document.createElement('h2');
    titulo.textContent = data.titulo;

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = (data.profiles?.nome ?? 'Escola') + ' · ' + new Date(data.publicado_em).toLocaleDateString('pt-PT');

    caixa.append(voltar, etiqueta, titulo, meta);

    if(data.imagem_url){
      const img = document.createElement('img');
      img.className = 'noticia-img';
      img.style.cssText = 'display:block;width:auto;height:auto;max-width:100%;max-height:80vh;aspect-ratio:auto;object-fit:contain;margin:16px auto;border-radius:12px';
      img.src = data.imagem_url;
      img.alt = data.imagem_alt || '';
      caixa.append(img);
    }

    const corpo = document.createElement('div');
    corpo.className = 'noticia-corpo';
    corpo.textContent = data.corpo;
    caixa.append(corpo);
  }

  async function montarNav(){
    const { data: { session } } = await supabase.auth.getSession();
    const nav = document.getElementById('nav');
    nav.innerHTML = session
      ? '<a href="painel.html">O meu painel</a> <a href="submeter.html">Escrever notícia</a>'
      : '<a href="login.html">Entrar</a> <a href="registo.html">Registar</a>';
  }

  montarNav();
  carregar();

import { supabase } from './supabase-config.js';
  import { enviarImagem } from './upload-imagem.js';

  const { data: { session } } = await supabase.auth.getSession();
  if(!session){ location.href = 'login.html?next=submeter.html'; throw new Error('sem sessão'); }

  document.getElementById('form-noticia').addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = document.getElementById('aviso');
    const botao = e.target.querySelector('button[type="submit"]');
    botao.disabled = true;

    let imagem_url = null;
    try {
      const f = document.getElementById('imagem').files[0];
      if(f) imagem_url = await enviarImagem(supabase, f);
    } catch(err){
      aviso.innerHTML = `<p class="aviso erro">Erro na imagem: ${String(err.message).replace(/</g,"&lt;")}</p>`;
      botao.disabled = false;
      return;
    }

    const { error } = await supabase.from('noticias').insert({
      autor_id: session.user.id,
      titulo: document.getElementById('titulo').value.trim(),
      corpo: document.getElementById('corpo').value.trim(),
      imagem_url,
      imagem_alt: imagem_url ? (document.getElementById('imagem-alt').value.trim() || null) : null,
      tipo: 'aluno',
      estado: 'pendente'
    });

    botao.disabled = false;
    if(error){
      aviso.innerHTML = `<p class="aviso erro">${String(error.message).replace(/</g,"&lt;")}</p>`;
      return;
    }
    aviso.innerHTML = `<p class="aviso ok">Notícia submetida! Vê o estado no teu painel.</p>`;
    document.getElementById('form-noticia').reset();
    document.getElementById('previa').style.display = 'none';
  });

  // Pré-visualização da imagem escolhida
  document.getElementById('imagem').addEventListener('change', (e) => {
    const previa = document.getElementById('previa');
    const f = e.target.files[0];
    if(f){ previa.src = URL.createObjectURL(f); previa.style.display = 'block'; }
    else { previa.style.display = 'none'; }
  });

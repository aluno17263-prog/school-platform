// Envia uma foto escolhida pelo utilizador para o Supabase Storage
// e devolve o endereço público da imagem.

async function reduzir(ficheiro, max = 1600){
  const bmp = await createImageBitmap(ficheiro);
  const escala = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * escala);
  canvas.height = Math.round(bmp.height * escala);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.85));
}

export async function enviarImagem(supabase, ficheiro){
  if(!ficheiro.type.startsWith('image/')){
    throw new Error('O ficheiro tem de ser uma imagem.');
  }
  const { data: { session } } = await supabase.auth.getSession();
  if(!session) throw new Error('Precisas de ter sessão iniciada.');

  let blob;
  try {
    blob = await reduzir(ficheiro);
  } catch {
    throw new Error('Não consegui ler a imagem. Tenta outra foto (JPG ou PNG).');
  }

  const caminho = `${session.user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await supabase.storage.from('noticias').upload(caminho, blob, {
    contentType: 'image/jpeg',
    cacheControl: '31536000'
  });
  if(error) throw error;

  return supabase.storage.from('noticias').getPublicUrl(caminho).data.publicUrl;
}

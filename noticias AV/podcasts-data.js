// ✏️ EDITA AQUI: um bloco por vídeo (o mais recente primeiro).
// tipo      -> categoria que aparece em cima do vídeo: "Apresentação", "Podcast", "Entrevista"... (opcional)
// titulo    -> título do vídeo (obrigatório)
// youtube   -> link do YouTube (ex: "https://youtu.be/XXXXXXXXXXX") — recomendado
// ficheiro  -> OU nome do vídeo na pasta "podcasts/" (ex: "apresentacao.mp4"); deixa "" se usares youtube
// capa      -> imagem de capa (só para ficheiro mp4), na pasta "podcasts/". Opcional
// descricao -> texto curto (opcional)
// data      -> ex: "06/11/2026" (opcional)
// Se houver 2 ou mais tipos diferentes, aparecem botões para filtrar.
const EPISODIOS = [
  {
    tipo: "Apresentação",
    titulo: "PodcastTalk by AV News",
    youtube: "",
    ficheiro: "apresentacao.mp4",
    capa: "apresentacao.jpg",
    descricao: "Isto tudo só na AV News.",
    data: "06/11/2026"
  }
];

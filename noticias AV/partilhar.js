(() => {
  const st = document.createElement("style");
  st.textContent = `
    .partilhar-wrap{position:relative;display:inline-block;margin:8px 0 12px}
    .btn-partilhar{background:#1d4ed8;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-size:1rem;font-weight:600;cursor:pointer}
    .btn-partilhar:hover{background:#1e40af}
    .partilhar-menu{position:absolute;left:0;top:calc(100% + 6px);z-index:50;background:#fff;color:#222;border:1px solid #ddd;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.18);min-width:200px;padding:6px;display:none}
    .partilhar-menu.aberto{display:block}
    .partilhar-menu a,.partilhar-menu button{display:block;width:100%;text-align:left;background:none;border:0;padding:10px 12px;border-radius:8px;font:inherit;color:inherit;text-decoration:none;cursor:pointer}
    .partilhar-menu a:hover,.partilhar-menu button:hover{background:#f0f3fa}`;
  document.head.appendChild(st);

  const id = new URLSearchParams(location.search).get("id");
  if (!id) return;
  const link = `${location.origin}/n/${id}`;
  const getTitulo = () => document.querySelector("#noticia h2")?.textContent?.trim() || document.title;
  const telemovel = !!navigator.share && matchMedia("(pointer: coarse)").matches;

  const wrap = document.createElement("div");
  wrap.className = "partilhar-wrap";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "btn-partilhar";
  btn.className = "btn-partilhar";
  btn.textContent = "🔗 Partilhar";
  wrap.appendChild(btn);

  const menu = document.createElement("div");
  menu.className = "partilhar-menu";
  wrap.appendChild(menu);

  const copiar = async () => {
    try { await navigator.clipboard.writeText(link); } catch (e) { prompt("Copia o link:", link); }
    btn.textContent = "✅ Link copiado!";
    menu.classList.remove("aberto");
    setTimeout(() => (btn.textContent = "🔗 Partilhar"), 2500);
  };

  btn.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (telemovel) {
      try { await navigator.share({ title: getTitulo(), text: getTitulo(), url: link }); } catch (err) {}
      return;
    }
    const t = encodeURIComponent(getTitulo());
    const u = encodeURIComponent(link);
    menu.innerHTML = `
      <button type="button" data-copiar>📋 Copiar link</button>
      <a href="https://wa.me/?text=${t}%20${u}" target="_blank" rel="noopener">💬 WhatsApp</a>
      <a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">📘 Facebook</a>
      <a href="https://twitter.com/intent/tweet?text=${t}&url=${u}" target="_blank" rel="noopener">✖️ X (Twitter)</a>
      <a href="mailto:?subject=${t}&body=${u}">✉️ Email</a>`;
    menu.querySelector("[data-copiar]").addEventListener("click", copiar);
    menu.classList.toggle("aberto");
  });
  document.addEventListener("click", () => menu.classList.remove("aberto"));

  const colocar = () => {
    const h2 = document.querySelector("#noticia h2");
    if (h2 && !wrap.isConnected) h2.insertAdjacentElement("afterend", wrap);
  };
  colocar();
  new MutationObserver(colocar).observe(document.body, { childList: true, subtree: true });
})();

import { supabase } from './supabase-config.js';
  const traduz = (m) => ({'Invalid login credentials':'Email ou palavra-passe errados.','Email not confirmed':'Confirma primeiro o teu email (vê a caixa de entrada e o spam).','User already registered':'Este email já tem conta.','Database error saving new user':'Não foi possível criar a conta. Usa o email escolar.','Auth session missing!':'O link expirou. Pede um novo em «Esqueceste a palavra-passe?».'}[m] || m);

  document.getElementById('form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = document.getElementById('aviso');
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if(error){
      aviso.innerHTML = `<p class="aviso erro">${traduz(error.message)}</p>`;
      return;
    }
    const next = new URLSearchParams(location.search).get('next') || '';
    location.href = /^[a-z0-9-]+\.html$/i.test(next) ? next : 'index.html';
  });

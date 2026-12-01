import { supabase } from './supabase-config.js';
  const traduz = (m) => ({'Invalid login credentials':'Email ou palavra-passe errados.','Email not confirmed':'Confirma primeiro o teu email (vê a caixa de entrada e o spam).','User already registered':'Este email já tem conta.','Database error saving new user':'Não foi possível criar a conta. Usa o email escolar.','Auth session missing!':'O link expirou. Pede um novo em «Esqueceste a palavra-passe?».'}[m] || m);

  // O link do email já autentica automaticamente a sessão (Supabase trata isso via URL)
  document.getElementById('form-nova').addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = document.getElementById('aviso');
    const password = document.getElementById('password').value;

    const { error } = await supabase.auth.updateUser({ password });

    if(error){
      aviso.innerHTML = `<p class="aviso erro">${traduz(error.message)}</p>`;
      return;
    }
    aviso.innerHTML = `<p class="aviso ok">Palavra-passe atualizada! Já podes entrar com a nova password.</p>`;
    document.getElementById('form-nova').reset();
    setTimeout(() => { location.href = 'login.html'; }, 2000);
  });

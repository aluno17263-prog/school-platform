import { supabase, DOMINIOS_PERMITIDOS, emailPermitido } from './supabase-config.js';
  const traduz = (m) => ({'Invalid login credentials':'Email ou palavra-passe errados.','Email not confirmed':'Confirma primeiro o teu email (vê a caixa de entrada e o spam).','User already registered':'Este email já tem conta.','Database error saving new user':'Não foi possível criar a conta. Usa o email escolar.','Auth session missing!':'O link expirou. Pede um novo em «Esqueceste a palavra-passe?».'}[m] || m);

  document.getElementById('form-registo').addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = document.getElementById('aviso');
    aviso.innerHTML = '';

    const nome = document.getElementById('nome').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if(!emailPermitido(email)){
      aviso.innerHTML = `<p class="aviso erro">Usa o teu email escolar (${DOMINIOS_PERMITIDOS.map(d => '@' + d).join(' ou ')}).</p>`;
      return;
    }

    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { nome } }
    });

    if(error){
      aviso.innerHTML = `<p class="aviso erro">${traduz(error.message)}</p>`;
      return;
    }
    aviso.innerHTML = `<p class="aviso ok">Conta criada! Verifica o teu email para confirmar, depois faz login.</p>`;
    document.getElementById('form-registo').reset();
  });
